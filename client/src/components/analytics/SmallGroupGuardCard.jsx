import { Alert } from '@mui/material'
export default function SmallGroupGuardCard({ count, minimum = 5 }) { return <Alert severity="warning">Detailed breakdowns are hidden because fewer than {minimum} anonymous responses have been received. Current total: {count}. This protects respondents from identification.</Alert> }
