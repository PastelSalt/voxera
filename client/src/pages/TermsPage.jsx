import { Typography } from '@mui/material'
import OperatorContact from '../components/OperatorContact'
import PublicContentPage from '../components/PublicContentPage'
export default function TermsPage() {
  return <PublicContentPage eyebrow="Legal" title="Terms of use">
    <Typography paragraph>Use Voxera for lawful, respectful assessment and feedback. Do not harass, discriminate, collect information without appropriate notice or attempt to identify anonymous respondents.</Typography>
    <Typography variant="h5">Creator responsibilities</Typography>
    <Typography paragraph>Choose an appropriate participation mode, explain access and retention expectations and avoid collecting unnecessary sensitive information.</Typography>
    <Typography variant="h5">Acceptable use</Typography>
    <Typography paragraph>Do not upload malicious content, bypass access controls, disrupt service or misuse responses. Report suspected security or privacy issues using the contact below.</Typography>
    <Typography variant="h5">Accounts and removal</Typography>
    <Typography paragraph>The operator may close assessments or suspend accounts that break these terms. You can delete your account at any time; the privacy notice says what is removed and when.</Typography>
    <Typography variant="h5">Frameworks and evaluation</Typography>
    <Typography paragraph>Framework mappings are informational aids. They do not constitute certification, legal advice or proof of compliance.</Typography>
    <OperatorContact />
  </PublicContentPage>
}
