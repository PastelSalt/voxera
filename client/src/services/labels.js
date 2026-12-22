// What people read for each value the API stores. Anything not listed is written as a sentence.
const NAMES = {
  anonymous_visible_membership: 'Anonymous, visible membership',
  yes_no_na: 'Yes, no or N/A',
  matrix: 'Grid',
  true_false: 'True or false',
  na: 'N/A',
  csv: 'CSV',
  xlsx: 'Excel (XLSX)',
  pdf: 'PDF',
  json_codebook: 'JSON codebook',
  org_admin: 'Administrator',
  platform_admin: 'Platform admin',
  dismiss: 'Dismiss the report',
  close_assessment: 'Close the assessment',
  suspend_creator: 'Suspend the creator',
}

export function label(value) {
  if (value === undefined || value === null || value === '') return ''
  const words = String(value).replace(/[_-]+/g, ' ')
  return NAMES[value] || words.charAt(0).toUpperCase() + words.slice(1)
}
