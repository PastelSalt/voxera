import { Typography } from '@mui/material'
import OperatorContact from '../components/OperatorContact'
import PublicContentPage from '../components/PublicContentPage'

const sections = [
  ['Who decides what happens to your answers', [
    'The creator of an assessment decides what it asks and why. Before you answer, its first page names who is asking, how to contact them and how long answers are kept.',
    'The operator of this installation stores the answers for them.',
  ]],
  ['What is collected', [
    'Creators give a name, email address and password. The password is stored only as a hash.',
    'Participants give their answers and any files they upload. Where membership is tracked, the creator also enters an identifier for each invited person.',
    'An optional receipt email address is stored encrypted, apart from the answers, and removed once the receipt is sent or after one day.',
  ]],
  ['What anonymous means here', [
    'Answers are stored without your account, name, invitation code, IP address or browser details, and are dated to the day only.',
    'While you are answering, your submission token is linked to your invitation code. Sending your answers deletes that link.',
    'A creator who tracks membership can see who has submitted, but not which answers are theirs.',
    'This hides you from creators and other participants. Whoever operates the database could still work out connections from the order in which records were written, from backups or from server logs.',
    'What you write or upload can identify you, whatever the mode.',
  ]],
  ['What we cannot promise', [
    'Voxera has had no independent security review or legal review, and neither has this notice.',
    'A small group, a way of writing, or a detail in an answer or file can point to a person, even above the minimum group size.',
    'The hosting provider may keep its own logs of requests, including IP addresses. Voxera does not store them with answers.',
    'An invitation sent by email sits in the creator’s sent mail and in your inbox, with the code. Whoever can read either can use the code, and the creator knows who was sent which code.',
  ]],
  ['When creators see results', [
    'For anonymous assessments, totals and answers are shown only after the assessment or live session closes, and only when at least the minimum number of people answered. The creator sets the minimum: at least three, and five unless changed.',
    'Written answers and uploads can identify people, so they wait for a second minimum: at least three, and ten unless changed.',
    'While it is open, the creator sees how many responses have arrived.',
  ]],
  ['Encryption', [
    'Connections to a hosted installation use HTTPS. End-to-end encryption of answers is switched off until it has had an independent security review, so the server can read what you submit.',
  ]],
  ['How long it is kept', [
    'A creator states, before publishing, how many days after closing the answers are deleted.',
    'A deleted assessment, with its answers and files, is removed permanently after 30 days.',
    'Submission tokens last 30 minutes, export files 15 minutes, unused uploads one day and duplicate-submission checks three days.',
    'Backups may keep removed data for longer, for as long as the operator keeps them.',
  ]],
  ['Deleting your data', [
    'Creators can delete an assessment or their whole account. Deleting an account removes their name and email at once, closes their assessments and deletes them after 30 days. Activity records of account actions remain, without the name.',
    'Participants can ask the creator or operator to remove a response. Because anonymous answers are not linked to a person, a particular one may be impossible to find.',
  ]],
  ['Your rights', [
    'Under the Data Privacy Act of 2012 (Republic Act 10173) you may ask what is held about you, have it corrected, object to its use, ask for it to be removed or blocked, receive a copy, and claim damages for misuse.',
    'Creators can download a copy of their account data from Settings.',
    'Ask the creator named on the first page, or the operator below. You may also complain to the National Privacy Commission at privacy.gov.ph.',
  ]],
  ['Sessions', [
    'Creators stay signed in with a token held in the browser tab. Unsent answers are kept in the tab too, so a reload does not lose them, and are removed once sent.',
  ]],
]

export default function PrivacyPolicyPage() {
  return <PublicContentPage title="Privacy notice">
    {sections.map(([title, paragraphs]) => <section key={title}>
      <Typography variant="h5">{title}</Typography>
      {paragraphs.map((text) => <Typography paragraph key={text}>{text}</Typography>)}
    </section>)}
    <OperatorContact />
  </PublicContentPage>
}
