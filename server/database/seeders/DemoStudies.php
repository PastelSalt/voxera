<?php

namespace Database\Seeders;

/**
 * The made-up studies behind the demo account: the questions asked and the answers given.
 * Nothing here is real, and nothing says who answered.
 */
class DemoStudies
{
    private const AGREE = ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'];

    private const PARTS = ['Poor', 'Fair', 'Good', 'Excellent'];

    /** Sections of the course review: [title, [[key, question, type, required, config], ...]] */
    public static function courseReview(): array
    {
        return [
            ['The course', [
                ['useful', 'How useful were the lessons?', 'rating_scale', true, ['max_rating' => 5, 'low_label' => 'Not useful', 'high_label' => 'Very useful']],
                ['pace', 'The pace was right for me', 'likert_scale', true, ['scale_points' => self::AGREE]],
                ['parts', 'Rate each part of the course', 'matrix', true, ['rows' => ['Lectures', 'Exercises', 'Feedback'], 'columns' => self::PARTS]],
                ['recommend', 'How likely are you to recommend it?', 'linear_scale', true, ['min' => 0, 'max' => 10, 'low_label' => 'Not likely', 'high_label' => 'Very likely']],
                ['helped', 'What helped you learn?', 'multiple_select', true, ['options' => ['Worked examples', 'Group work', 'Slides', 'Office hours']]],
                ['time', 'Put these in order of the time they deserve', 'ranking', true, ['options' => ['Theory', 'Practice', 'Review']]],
            ]],
            ['Your week', [
                ['hours', 'Hours a week you spent on it outside class', 'number', true, ['min' => 0, 'max' => 40, 'integer' => true]],
                ['notice', 'Were deadlines announced early enough?', 'yes_no_na', true, []],
                ['keep', 'One thing to keep', 'short_answer', true, []],
                ['change', 'What should change next term?', 'long_answer', false, []],
            ]],
        ];
    }

    public static function courseReviewAnswers(int $count): array
    {
        $useful = [4, 5, 3, 4, 5, 4, 4, 2, 5, 4, 3, 5, 4, 4];
        $pace = [3, 4, 2, 3, 3, 4, 3, 1, 4, 3, 2, 4, 3, 3];
        $recommend = [8, 10, 6, 7, 9, 8, 9, 4, 10, 8, 5, 9, 7, 8];
        $hours = [4, 6, 3, 5, 8, 4, 5, 2, 7, 5, 3, 6, 4, 5];
        $helped = [['Worked examples'], ['Worked examples', 'Group work'], ['Slides'], ['Worked examples', 'Office hours'], ['Group work']];
        $order = [['Practice', 'Theory', 'Review'], ['Practice', 'Review', 'Theory'], ['Theory', 'Practice', 'Review']];
        $keep = ['The worked examples', 'Short exercises in class', 'The summary at the end of each lesson', 'Group work', 'Examples from real projects',
            'Being able to ask questions any time', 'The practice quizzes', 'Slides posted before class', 'The pace of the first half', 'Office hours',
            'The reading list', 'Live demonstrations', 'Feedback on drafts', 'The final project'];
        $change = ['More time for the second unit.', 'Return marked work sooner.', 'One worked example for each exercise.', null,
            'Fewer slides and more practice.', null, 'Share the deadlines in one calendar.', 'The last two weeks felt rushed.', null,
            'Record the harder lessons.', 'More time for questions.', null, 'Explain how the project is marked.', null];

        $rows = [];
        for ($i = 0; $i < $count; $i++) {
            $rows[] = array_filter([
                'useful' => $useful[$i % 14],
                'pace' => self::AGREE[$pace[$i % 14]],
                'parts' => ['Lectures' => self::PARTS[[2, 3, 1, 2, 3][$i % 5]], 'Exercises' => self::PARTS[[3, 2, 2, 3, 1, 3, 2][$i % 7]], 'Feedback' => self::PARTS[[1, 2, 0, 2][$i % 4]]],
                'recommend' => $recommend[$i % 14],
                'helped' => $helped[$i % 5],
                'time' => $order[$i % 3],
                'hours' => $hours[$i % 14],
                'notice' => ['yes', 'yes', 'no', 'yes', 'na', 'yes'][$i % 6],
                'keep' => $keep[$i % 14],
                'change' => $change[$i % 14],
            ], fn ($value) => $value !== null);
        }

        return $rows;
    }

    public static function openDay(): array
    {
        return [
            ['Your visit', [
                ['session', 'Which session did you attend?', 'multiple_choice', true, ['options' => ['Campus tour', 'Course talks', 'Student panel']]],
                ['heard', 'How did you hear about the open day?', 'dropdown', true, ['options' => ['School', 'Friend or family', 'Social media', 'Website']]],
                ['date', 'Which day did you come?', 'date', true, []],
                ['arrived', 'What time did you arrive?', 'time', false, []],
                ['found', 'The venue was easy to find', 'true_false', true, []],
                ['why', 'What made it hard to find?', 'short_answer', false, [], ['found', false]],
                ['photo', 'Add a photo of anything we should fix', 'file_attachment', false, ['max_files' => 1, 'mime_categories' => ['image']]],
                ['quote', 'You may quote my comment without my name', 'checkbox', false, []],
            ]],
        ];
    }

    public static function openDayAnswers(int $count): array
    {
        $rows = [];
        for ($i = 0; $i < $count; $i++) {
            $found = $i % 4 !== 3;
            $rows[] = array_filter([
                'session' => ['Campus tour', 'Course talks', 'Student panel'][$i % 3],
                'heard' => ['School', 'Friend or family', 'Social media', 'Website'][$i % 4],
                'date' => '2026-12-05',
                'arrived' => ['09:00', '09:30', '10:15', '13:00'][$i % 4],
                'found' => $found,
                'why' => $found ? null : 'The signs stopped at the main gate.',
                'quote' => $i % 2 === 0,
            ], fn ($value) => $value !== null);
        }

        return $rows;
    }

    public static function workplacePulse(): array
    {
        return [
            ['This month', [
                ['energy', 'How has your energy been this month?', 'rating_scale', true, ['max_rating' => 5, 'low_label' => 'Very low', 'high_label' => 'Very high']],
                ['clear', 'I know what is expected of me', 'likert_scale', true, ['scale_points' => self::AGREE]],
                ['tools', 'Do you have what you need to do your work?', 'yes_no_na', true, []],
                ['meetings', 'Hours in meetings last week', 'number', true, ['min' => 0, 'max' => 60]],
                ['better', 'What would make next month better?', 'long_answer', true, []],
            ]],
        ];
    }

    public static function workplacePulseAnswers(int $count): array
    {
        $better = ['Fewer meetings on Fridays.', 'Clearer priorities at the start of the week.', 'A quiet room for focused work.', 'Faster replies on requests.',
            'Time set aside for training.', 'One place to see deadlines.', 'More notice before changes.', 'A second screen.', 'Shorter status meetings.',
            'Cover when someone is away.', 'Written notes after decisions.', 'A lighter end of month.'];
        $rows = [];
        for ($i = 0; $i < $count; $i++) {
            $rows[] = [
                'energy' => [3, 4, 2, 3, 4, 3, 5, 2, 3, 4, 3, 3][$i % 12],
                'clear' => self::AGREE[[3, 4, 2, 3, 3, 1, 4, 3, 2, 3, 4, 3][$i % 12]],
                'tools' => ['yes', 'yes', 'no', 'yes'][$i % 4],
                'meetings' => [8, 12, 15, 6, 10, 9, 14, 7, 11, 5, 13, 10][$i % 12],
                'better' => $better[$i % 12],
            ];
        }

        return $rows;
    }
}
