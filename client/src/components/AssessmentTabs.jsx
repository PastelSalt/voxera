import { LinkTabs } from './ui'

const TABS = [['overview', 'Overview', ''], ['builder', 'Questions', '/builder'], ['participants', 'Participants', '/participants'],
  ['results', 'Results', '/results'], ['share', 'Share', '/share']]

// The parts of one assessment. `guard` can stop a move that would lose unsaved work.
export default function AssessmentTabs({ id, current, guard }) {
  return <LinkTabs label="Assessment pages" current={current} guard={guard} tabs={TABS.map(([key, text, path]) => [key, text, '/assessments/' + id + path])} />
}
