import { ViewTransition, addTransitionType, startTransition, useEffect, useRef, useState } from 'react'
import { Alert, Box, Button, LinearProgress, Typography } from '@mui/material'
import { Foot } from '../MinimalParticipantShell'
import QuestionRenderer from './QuestionRenderer'
import { problemWith } from '../../services/answers'
import { saveParticipation, visibleQuestions } from '../../services/publicAssessmentService'
import { stepAt, stepDirection, stepsOf, waitsFor } from '../../services/steps'

function Progress({ at, of }) {
  return <Box>
    {of <= 12
      ? <Box aria-hidden="true" sx={{ display: 'flex', gap: 0.5 }}>{Array.from({ length: of }, (_, i) => <Box key={i} sx={{ flex: 1, height: 6, bgcolor: 'divider' }}>
          <Box sx={{ height: '100%', bgcolor: 'text.primary', transformOrigin: 'left', transform: i <= at ? 'scaleX(1)' : 'scaleX(0)', transition: 'transform 250ms ease-out' }} />
        </Box>)}</Box>
      : <LinearProgress variant="determinate" value={((at + 1) / of) * 100} aria-label="Progress" sx={{ height: 6 }} />}
    <Typography variant="body2" color="text.secondary" mt={1}>Question {at + 1} of {of}</Typography>
  </Box>
}

// One question on the screen at a time. `locked` keeps answers as they are while a send is retried.
// `seen` lists the questions already shown before someone came back from the review to change one,
// so that they can return there straight away.
export default function QuestionSteps({ assessment, session, seen, disabled, locked, busy, onUpload, finishLabel, onFinish, save = saveParticipation, titleAs = 'h1', stickyFoot = true, children }) {
  const [, redraw] = useState(0)
  const [problem, setProblem] = useState('')
  const heading = useRef(null)
  const moved = useRef(false)
  const steps = stepsOf(assessment, session.answers)
  const index = stepAt(steps, session.at)
  const question = steps[index]
  // Say where we are after moving, for people using a keyboard or a screen reader.
  useEffect(() => { if (moved.current) heading.current?.focus() }, [question?.id])
  if (!question) return <Alert severity="info">There are no questions to answer.</Alert>
  const finishing = index === steps.length - 1 || Boolean(seen && !waitsFor(steps, seen))
  const slide = { 'step-forward': 'step-forward', 'step-back': 'step-back', default: 'auto' }

  const go = (step, message = '') => {
    moved.current = true
    session.at = step.id
    save(session)
    startTransition(() => {
      addTransitionType(stepDirection(index, steps.indexOf(step)))
      setProblem(message)
      redraw((n) => n + 1)
    })
  }
  const answer = (value) => {
    session.answers[question.id] = value
    const shown = new Set(visibleQuestions(assessment, session.answers).map((q) => q.id))
    Object.keys(session.answers).forEach((id) => { if (!shown.has(id)) delete session.answers[id] })
    save(session)
    setProblem('')
    redraw((n) => n + 1)
  }
  const next = (event) => {
    event.preventDefault()
    if (disabled || busy) return
    // Finishing checks everything; a problem elsewhere takes the person to it.
    const wrong = (finishing ? steps : [question]).find((step) => problemWith(step, session.answers[step.id]))
    if (wrong) return go(wrong, problemWith(wrong, session.answers[wrong.id]))
    if (finishing) return onFinish()
    go(steps[index + 1])
  }

  return <Box component="form" noValidate onSubmit={next} sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
    <Typography component={titleAs} variant="body2" fontWeight={700} color="text.secondary">{assessment.title}</Typography>
    <Progress at={index} of={steps.length} />
    {children}
    {problem && <Alert severity="error">{problem}</Alert>}
    <ViewTransition key={question.id} default="none" enter={slide} exit={slide}>
    <Box pb={2}>
      {question.section && <Typography variant="body2" color="text.secondary">{question.section}</Typography>}
      <Typography ref={heading} tabIndex={-1} variant="h5" component="h2" sx={{ mb: 2, overflowWrap: 'anywhere', outline: 'none' }}>
        {question.title}{!question.required && <Typography component="span" color="text.secondary"> (optional)</Typography>}
      </Typography>
      <QuestionRenderer question={question} value={session.answers[question.id]} disabled={disabled || locked} onUpload={onUpload} onChange={answer} />
    </Box>
    </ViewTransition>
    <Foot sticky={stickyFoot}>
      <Box sx={{ display: 'flex', gap: 1.5 }}>
        {index > 0 && <Button variant="outlined" size="large" onClick={() => go(steps[index - 1])}>Back</Button>}
        <Button type="submit" variant="contained" size="large" disabled={disabled || busy} sx={{ flex: 1 }}>{finishing ? finishLabel : 'Continue'}</Button>
      </Box>
    </Foot>
  </Box>
}
