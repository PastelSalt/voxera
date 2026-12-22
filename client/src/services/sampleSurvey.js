// A made-up survey and made-up totals for the demo page. No React and no server, so it works anywhere.

export const SAMPLE = {
  title: 'Seminar day feedback (sample)',
  participation_mode: 'fully_anonymous',
  e2ee_enabled: false,
  about: { controller_name: 'Sample Student Affairs Office', min_group_size: 5, retention_days: 90 },
  sections: [{ title: 'Seminar day', questions: [
    { id: 'useful', title: 'How useful was the seminar?', question_type: 'rating_scale', required: true,
      config_json: { max_rating: 5, low_label: 'Not useful', high_label: 'Very useful' } },
    { id: 'best', title: 'Which part helped most?', question_type: 'multiple_choice', required: true,
      config_json: { options: ['Talks', 'Group work', 'Question time'] } },
    { id: 'rate', title: 'Rate the arrangements', question_type: 'matrix', required: true,
      config_json: { rows: ['Venue', 'Schedule'], columns: ['Poor', 'Fair', 'Good'] } },
    { id: 'again', title: 'Would you come again?', question_type: 'yes_no_na', required: true, config_json: {} },
    { id: 'why', title: 'What would change your mind?', question_type: 'short_answer', required: false, config_json: {},
      visibility_rule: { question_id: 'again', operator: 'equals', value: 'no' } },
  ] }],
}

export const RESPONDENTS = 24

export const COUNTS = {
  useful: { 1: 1, 2: 2, 3: 5, 4: 10, 5: 6 },
  best: { Talks: 7, 'Group work': 13, 'Question time': 4 },
  again: { yes: 18, no: 4, na: 2 },
}

export const GRID_COUNTS = {
  rate: { Venue: { Poor: 3, Fair: 6, Good: 15 }, Schedule: { Poor: 8, Fair: 9, Good: 7 } },
}

export const COMMENTS = ['Longer breaks between the talks.', 'Share the slides before the day.', 'Start later in the morning.']
