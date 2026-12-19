import { Typography } from '@mui/material'
import PublicContentPage from '../components/PublicContentPage'
export default function PrivacyPolicyPage() {
  return <PublicContentPage eyebrow="Privacy" title="Privacy notice">
    <Typography paragraph>Information collected depends on the assessment mode and the services its creator enables.</Typography>
    <Typography variant="h5">Information and purpose</Typography>
    <Typography paragraph>Account information supports creator access. Responses support feedback and reporting. Eligibility records may be stored separately from anonymous responses.</Typography>
    <Typography variant="h5">Retention and access</Typography>
    <Typography paragraph>Creators configure assessment lifecycle and access. The service operator must publish deployment-specific retention periods, deletion controls and contact details before launch.</Typography>
    <Typography variant="h5">Sessions and receipts</Typography>
    <Typography paragraph>Creator sessions use a bearer token stored in browser session storage. Optional receipt addresses are processed separately from anonymous response content.</Typography>
    <Typography variant="h5">Limits of anonymity</Typography>
    <Typography paragraph>Network metadata, compromised devices, small groups and identifiable free text can reveal identity. Results below the configured minimum group size are suppressed for anonymous assessments.</Typography>
  </PublicContentPage>
}
