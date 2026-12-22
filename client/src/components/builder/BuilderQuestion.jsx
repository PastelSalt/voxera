import { Alert, Box, Button, ButtonBase, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from '@mui/material'
import { AnswerSettings, ChoiceFields } from './QuestionFields'
import RuleFields from './RuleFields'
import ScoreFields from './ScoreFields'
import { questionTypes } from '../../services/builderService'
import { previewLines, ruleChoices, ruleTriggers, writingHints } from '../../services/builderRules'
import { label } from '../../services/labels'
import QuestionTypeIcon from '../QuestionTypeIcon'
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded'

const withSettings = (onChange) => (fn) => onChange((x) => { x.config_json = { ...x.config_json }; fn(x.config_json) })

// "Shown only when question 1 is No."
function ruleSummary(question, sections) {
  const rule = question.visibility_rule
  const trigger = ruleTriggers(sections, question.id).find((t) => t.id === rule?.question_id)
  if (!trigger) return ''
  const shownFor = ruleChoices(trigger)?.find((c) => c.value === rule.value)?.label ?? rule.value
  const verb = rule.operator === 'not_equals' ? 'is not' : rule.operator === 'contains' ? 'includes' : 'is'
  return `Shown only when question ${trigger.number} ${verb} ${shownFor === undefined || shownFor === '' ? '(choose an answer)' : String(shownFor)}.`
}

function Body({ question, sections }) {
  const rule = ruleSummary(question, sections)
  return <>
    {previewLines(question).map((line) => <Typography key={line} variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>{line}</Typography>)}
    {rule && <Typography variant="body2" color="text.secondary">{rule}</Typography>}
  </>
}

// A question as it reads in the form. Choosing it opens it for editing; a published one stays as text.
export function QuestionBlock({ question, number, sections, locked, onSelect }) {
  const title = question.title || 'Untitled question'
  return <Box sx={{ position: 'relative', display: 'grid', gridTemplateColumns: '2rem 1fr', py: 1.5, px: 1.5, mx: -1.5, borderRadius: 1,
    ...(!locked && { '&:hover': { bgcolor: 'brand.actionSoft' }, '&:focus-within': { outline: '3px solid', outlineColor: 'primary.main' } }) }}>
    <Typography fontWeight={700}>{number}.</Typography>
    <Box minWidth={0}>
      <Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>
        {/* The button's click area stretches over the whole block, while its name stays the words shown. */}
        {locked ? title : <ButtonBase onClick={onSelect} aria-label={'Edit question ' + number + ': ' + title}
          sx={{ position: 'static', font: 'inherit', textAlign: 'left', verticalAlign: 'baseline', '&::after': { content: '""', position: 'absolute', inset: 0 } }}>{title}</ButtonBase>}
        {!question.required && <Typography component="span" color="text.secondary"> (optional)</Typography>}
      </Typography>
      <Body question={question} sections={sections} />
    </Box>
  </Box>
}

// The question being worked on, edited where it sits in the form.
export function QuestionEditor({ question, number, sections, mode, focus, onChange, onOpenSettings }) {
  const rule = ruleSummary(question, sections)
  return <Box sx={{ borderLeft: '4px solid', borderColor: 'primary.main', bgcolor: 'brand.actionSoft', borderRadius: 1, p: 2 }}>
    <Stack spacing={1.5}>
      <Typography variant="body2" fontWeight={700} color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}><QuestionTypeIcon type={question.question_type} />Question {number}, {label(question.question_type)}</Typography>
      <TextField label="Question" fullWidth multiline autoFocus={focus} value={question.title} onChange={(e) => onChange((x) => { x.title = e.target.value.replace(/\n/g, ' ') })}
        sx={{ '& .MuiInputBase-root': { bgcolor: 'background.paper', fontWeight: 700, fontSize: '1.1rem' } }} />
      {writingHints(question, mode).map((hint) => <Alert key={hint.id} severity="warning" variant="outlined" sx={{ py: 0, bgcolor: 'background.paper' }}>{hint.text}</Alert>)}
      <Box sx={{ '& .MuiInputBase-root': { bgcolor: 'background.paper' } }}>
        <ChoiceFields type={question.question_type} config={question.config_json || {}} onChange={withSettings(onChange)} />
      </Box>
      {rule && <Typography variant="body2" color="text.secondary">{rule}</Typography>}
      {onOpenSettings && <Button variant="outlined" sx={{ alignSelf: 'flex-start' }} onClick={onOpenSettings}>Question settings</Button>}
    </Stack>
  </Box>
}

// Everything about a question other than its words: beside the form on wide screens, a sheet on small ones.
export function QuestionSettings({ question, number, sections, scoring, first, last, onChange, onRetype, onMove, onDelete }) {
  return <Stack spacing={2.5}>
    <Typography variant="h6" component="h2">Question {number} settings</Typography>
    <TextField select size="small" label="Question type" value={question.question_type} onChange={(e) => onRetype(e.target.value)}
      sx={{ '& .MuiSelect-select': { display: 'flex', alignItems: 'center', gap: 1.5 } }}>
      {questionTypes.map((t) => <MenuItem key={t} value={t} sx={{ gap: 1.5 }}><QuestionTypeIcon type={t} />{label(t)}</MenuItem>)}
    </TextField>
    <FormControlLabel label="Required" control={<Switch checked={Boolean(question.required)} onChange={(e) => onChange((x) => { x.required = e.target.checked })} />} />
    <AnswerSettings type={question.question_type} config={question.config_json || {}} onChange={withSettings(onChange)} />
    <RuleFields rule={question.visibility_rule} triggers={ruleTriggers(sections, question.id)} onChange={(next) => onChange((x) => { x.visibility_rule = next })} />
    {scoring && <ScoreFields question={question} onChange={onChange} />}
    <Stack direction="row" flexWrap="wrap" gap={1} useFlexGap>
      <Button size="small" variant="outlined" disabled={first} onClick={() => onMove(-1)}>Move up</Button>
      <Button size="small" variant="outlined" disabled={last} onClick={() => onMove(1)}>Move down</Button>
      <Button size="small" color="error" startIcon={<DeleteRoundedIcon />} onClick={onDelete}>Delete</Button>
    </Stack>
  </Stack>
}
