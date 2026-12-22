<?php

namespace App\Jobs;

use App\Modules\Assessments\Models\Assessment;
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
        $questions = $assessment->questions()->get(['id', 'title', 'question_type', 'config_json', 'weight']);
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
            foreach ($summary['distributions'] ?? [] as $id => $counts) {
                $html .= '<h2>'.$escape($questions->firstWhere('id', $id)?->title).'</h2><ul>';
                foreach ($counts as $label => $count) {
                    $html .= '<li>'.$escape($label).': '.$escape($count).'</li>';
                }
                $html .= '</ul>';
            }
            $pdf->loadHtml($html);
            $pdf->render();
            $contents = $pdf->output();
            $extension = 'pdf';
        } elseif ($report->format === 'xlsx') {
            $book = new Spreadsheet;
            $sheet = $book->getActiveSheet();
            $ids = $questions->pluck('id')->all();
            $sheet->fromArray($ids, null, 'A1');
            $rowNumber = 2;
            foreach (DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->where('is_encrypted', false)->orderBy('id')->cursor() as $row) {
                $answers = json_decode($row->payload_json, true) ?: [];
                $cells = array_map(fn ($id) => $answers[$id] ?? '', $ids);
                foreach ($cells as $index => $value) {
                    $value = is_scalar($value) ? (string) $value : json_encode($value, JSON_THROW_ON_ERROR);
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
            $ids = $questions->pluck('id')->all();
            fputcsv($stream, $ids, escape: '');
            foreach (DB::table('encrypted_responses')->where('assessment_id', $assessment->id)->where('is_encrypted', false)->orderBy('id')->cursor() as $row) {
                $answers = json_decode($row->payload_json, true) ?: [];
                $cells = [];
                foreach ($ids as $id) {
                    $v = $answers[$id] ?? '';
                    $v = is_scalar($v) ? (string) $v : json_encode($v, JSON_THROW_ON_ERROR);
                    // Prevent spreadsheet formula execution when opening CSV.
                    $cells[] = preg_match('/^[\s]*[=+\-@]/u', $v) ? "'".$v : $v;
                }
                fputcsv($stream, $cells, escape: '');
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
