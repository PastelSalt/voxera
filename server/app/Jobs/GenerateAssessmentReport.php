<?php

namespace App\Jobs;

use App\Modules\Assessments\Models\Assessment;
use App\Modules\Assessments\Services\QuestionSchema;
use App\Modules\Assessments\Services\ResultPrivacy;
use Dompdf\Dompdf;
use Dompdf\Options;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use RuntimeException;
use Throwable;

class GenerateAssessmentReport implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [10, 60];

    public int $timeout = 80;

    public function __construct(public string $reportId) {}

    public function handle(ResultPrivacy $privacy): void
    {
        $report = DB::table('reports')->where('id', $this->reportId)->first();
        if (! $report || $report->status !== 'queued') {
            return;
        }
        $assessment = Assessment::find($report->assessment_id);
        if (! $assessment || $assessment->configuration->e2ee_enabled || $privacy->suppressed($assessment)) {
            DB::table('reports')->where('id', $this->reportId)->update(['status' => 'failed', 'updated_at' => now()]);

            return;
        }
        $included = $assessment->accepted_responses_count;
        $hidden = array_flip($privacy->withheldQuestions($assessment));
        $questions = $assessment->questions()->get(['id', 'title', 'question_type', 'config_json', 'weight']);
        // A grid takes one column per row, so each row can be analysed on its own.
        $columns = $questions->flatMap(fn ($question) => $question->question_type === 'matrix'
            ? array_map(fn ($row) => [$question->id."[$row]", $question->id, $row], $question->config_json['rows'] ?? [])
            : [[$question->id, $question->id, null]])->all();
        $optOut = $questions->mapWithKeys(fn ($question) => [$question->id => QuestionSchema::OPT_OUT_LABELS[$question->config_json['opt_out'] ?? ''] ?? null]);
        $cells = fn (array $answers) => array_map(function (array $column) use ($answers, $optOut) {
            [, $id, $row] = $column;
            $value = $answers[$id] ?? '';
            if ($row !== null) {
                $value = is_array($value) ? ($value[$row] ?? '') : '';
            }

            if ($value === QuestionSchema::OPT_OUT) {
                return $optOut[$id] ?? $value;
            }

            return is_scalar($value) ? (string) $value : json_encode($value, JSON_THROW_ON_ERROR);
        }, $columns);
        if ($report->format === 'json_codebook') {
            $contents = json_encode($questions, JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
            $extension = 'json';
        } elseif ($report->format === 'pdf') {
            $options = new Options;
            $options->setIsRemoteEnabled(false);
            $options->setIsPhpEnabled(false);
            $pdf = new Dompdf($options);
            $escape = fn ($value) => htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
            $summary = $privacy->summary($assessment);
            $html = '<h1>'.$escape($assessment->title).'</h1><p>Responses: '.$escape($assessment->accepted_responses_count).'</p>';
            if ($summary['weighted_score_avg'] !== null) {
                $html .= '<p>Weighted score: '.$escape($summary['weighted_score_avg']).'%</p>';
            }
            $declined = fn ($id) => QuestionSchema::OPT_OUT_LABELS[$questions->firstWhere('id', $id)?->config_json['opt_out'] ?? ''] ?? QuestionSchema::OPT_OUT;
            $named = fn ($label, $id) => $label === QuestionSchema::OPT_OUT ? $declined($id) : $label;
            foreach ($summary['distributions'] ?? [] as $id => $counts) {
                $html .= '<h2>'.$escape($questions->firstWhere('id', $id)?->title).'</h2><ul>';
                foreach ($counts as $label => $count) {
                    $html .= '<li>'.$escape($named($label, $id)).': '.$escape($count).'</li>';
                }
                $html .= '</ul>';
            }
            $title = fn ($id) => '<h2>'.$escape($questions->firstWhere('id', $id)?->title).'</h2>';
            foreach ($summary['numbers'] ?? [] as $id => $number) {
                $html .= $title($id).'<p>Answers: '.$escape($number['count']).', average: '.$escape($number['average'] ?? '-')
                    .', declined: '.$escape($number['opted_out']).'</p>';
            }
            foreach ($summary['matrices'] ?? [] as $id => $rows) {
                $html .= $title($id);
                foreach ($rows as $name => $counts) {
                    $html .= '<h3>'.$escape($name).'</h3><ul>';
                    foreach ($counts as $label => $count) {
                        $html .= '<li>'.$escape($named($label, $id)).': '.$escape($count).'</li>';
                    }
                    $html .= '</ul>';
                }
            }
            $pdf->loadHtml($html);
            $pdf->render();
            $contents = $pdf->output();
            $extension = 'pdf';
        } elseif ($report->format === 'xlsx') {
            $book = new Spreadsheet;
            $sheet = $book->getActiveSheet();
            $sheet->fromArray(array_column($columns, 0), null, 'A1');
            $rowNumber = 2;
            foreach (DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->where('is_encrypted', false)->orderBy('id')->cursor() as $row) {
                $answers = array_diff_key(json_decode($row->payload_json, true) ?: [], $hidden);
                foreach ($cells($answers) as $index => $value) {
                    $sheet->setCellValueExplicit([$index + 1, $rowNumber], $value, DataType::TYPE_STRING);
                }
                $rowNumber++;
            }
            $temp = tempnam(sys_get_temp_dir(), 'voxera-report-');
            if ($temp === false) {
                throw new RuntimeException('Temporary file creation failed.');
            }
            try {
                (new Xlsx($book))->save($temp);
                $contents = file_get_contents($temp);
                if ($contents === false) {
                    throw new RuntimeException('Report read failed.');
                }
            } finally {
                unlink($temp);
                $book->disconnectWorksheets();
            }
            $extension = 'xlsx';
        } else {
            $stream = fopen('php://temp', 'w+');
            fputcsv($stream, array_column($columns, 0), escape: '');
            foreach (DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->where('is_encrypted', false)->orderBy('id')->cursor() as $row) {
                $answers = array_diff_key(json_decode($row->payload_json, true) ?: [], $hidden);
                // Prevent spreadsheet formula execution when opening CSV.
                fputcsv($stream, array_map(fn ($v) => preg_match('/^[\s]*[=+\-@]/u', $v) ? "'".$v : $v, $cells($answers)), escape: '');
            }
            rewind($stream);
            $contents = stream_get_contents($stream);
            fclose($stream);
            $extension = 'csv';
        }
        $path = 'reports/'.$this->reportId.'.'.$extension;
        // Retention and deletion lock the assessment too: a file built from removed data must not be saved.
        DB::transaction(function () use ($report, $included, $path, $contents) {
            $current = Assessment::whereKey($report->assessment_id)->lockForUpdate()->first();
            $row = DB::table('reports')->where('id', $this->reportId)->lockForUpdate()->first();
            if (! $row || $row->status !== 'queued') {
                return;
            }
            if (! $current || $current->accepted_responses_count < $included) {
                DB::table('reports')->where('id', $this->reportId)->update(['status' => 'expired', 'updated_at' => now()]);

                return;
            }
            if (! Storage::disk(config('voxera.disk'))->put($path, $contents)) {
                throw new RuntimeException('Report storage failed.');
            }
            DB::table('reports')->where('id', $this->reportId)->update(['status' => 'ready', 'storage_key' => $path,
                'expires_at' => now()->addMinutes(15), 'updated_at' => now()]);
        });
    }

    public function failed(?Throwable $exception): void
    {
        DB::table('reports')->where('id', $this->reportId)->update(['status' => 'failed', 'updated_at' => now()]);
    }
}
