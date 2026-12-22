import { Typography } from '@mui/material'
import { operatorContact } from '../services/operator'
export default function OperatorContact() {
  return <><Typography variant="h5">Contact</Typography>
    <Typography paragraph>{operatorContact
      ? 'This installation of Voxera is run by: ' + operatorContact + '. Send privacy questions, deletion requests and security reports there.'
      : 'Send privacy questions, deletion requests and security reports to the person or organisation that shared the assessment with you, or that runs this installation of Voxera.'}</Typography></>
}
