import ArrowDropDownCircleRounded from '@mui/icons-material/ArrowDropDownCircleRounded'
import AttachFileRounded from '@mui/icons-material/AttachFileRounded'
import CalendarMonthRounded from '@mui/icons-material/CalendarMonthRounded'
import CheckBoxRounded from '@mui/icons-material/CheckBoxRounded'
import ChecklistRounded from '@mui/icons-material/ChecklistRounded'
import FormatListNumberedRounded from '@mui/icons-material/FormatListNumberedRounded'
import GridOnRounded from '@mui/icons-material/GridOnRounded'
import LinearScaleRounded from '@mui/icons-material/LinearScaleRounded'
import NotesRounded from '@mui/icons-material/NotesRounded'
import NumbersRounded from '@mui/icons-material/NumbersRounded'
import RadioButtonCheckedRounded from '@mui/icons-material/RadioButtonCheckedRounded'
import ScheduleRounded from '@mui/icons-material/ScheduleRounded'
import SentimentSatisfiedRounded from '@mui/icons-material/SentimentSatisfiedRounded'
import ShortTextRounded from '@mui/icons-material/ShortTextRounded'
import StarRounded from '@mui/icons-material/StarRounded'
import ThumbsUpDownRounded from '@mui/icons-material/ThumbsUpDownRounded'
import ToggleOnRounded from '@mui/icons-material/ToggleOnRounded'

const ICONS = {
  multiple_choice: RadioButtonCheckedRounded,
  multiple_select: ChecklistRounded,
  short_answer: ShortTextRounded,
  long_answer: NotesRounded,
  true_false: ToggleOnRounded,
  yes_no_na: ThumbsUpDownRounded,
  rating_scale: StarRounded,
  likert_scale: SentimentSatisfiedRounded,
  linear_scale: LinearScaleRounded,
  dropdown: ArrowDropDownCircleRounded,
  checkbox: CheckBoxRounded,
  date: CalendarMonthRounded,
  ranking: FormatListNumberedRounded,
  file_attachment: AttachFileRounded,
  number: NumbersRounded,
  time: ScheduleRounded,
  matrix: GridOnRounded,
}

// Always shown beside the name of the type, never instead of it.
export default function QuestionTypeIcon({ type, ...props }) {
  const Icon = ICONS[type] || ShortTextRounded
  return <Icon fontSize="small" {...props} />
}
