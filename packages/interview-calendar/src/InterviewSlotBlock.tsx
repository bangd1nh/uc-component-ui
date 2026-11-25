import Box from "@mui/material/Box"
import IconButton from "@mui/material/IconButton"

import { minutesToPx } from "./weekCalendarLayout"
import { CloseIcon } from "./icons"
import type { WeekCalendarLabels } from "./labels"

type Props = {
  topMin: number
  heightMin: number
  timeLabel: string
  conflict: boolean
  /** Candidate mode: no remove button, and "Your new time" once the time differs from HR's. */
  mode: "recruiter" | "candidate"
  moved?: boolean
  draggable: boolean
  dragging: boolean
  onRemove?: () => void
  labels: WeekCalendarLabels
}

/** The one interview block: HR can remove it, the candidate can only drag it. */
const InterviewSlotBlock = ({
  topMin,
  heightMin,
  timeLabel,
  conflict,
  mode,
  moved = false,
  draggable,
  dragging,
  onRemove,
  labels,
}: Props) => {
  const title =
    mode === "candidate" && moved
      ? labels.yourNewTime
      : labels.interview

  return (
    <Box
      data-slot-block
      data-testid="interview-slot-block"
      sx={{
        position: "absolute",
        left: 2,
        right: 2,
        top: minutesToPx(topMin),
        height: minutesToPx(heightMin),
        px: "6px",
        overflow: "hidden",
        borderRadius: "6px",
        bgcolor: conflict ? "warning.main" : "primary.main",
        color: conflict ? "warning.contrastText" : "primary.contrastText",
        fontSize: 12,
        lineHeight: "16px",
        cursor: draggable ? (dragging ? "grabbing" : "grab") : "default",
        opacity: dragging ? 0.85 : 1,
        zIndex: 2,
        touchAction: "none",
        userSelect: "none",
      }}
    >
      <Box sx={{ fontWeight: 700, pr: onRemove ? "20px" : 0 }}>{title}</Box>
      <Box sx={{ fontSize: 11 }}>{timeLabel}</Box>
      {conflict ? (
        <Box sx={{ fontSize: 11, fontWeight: 600 }}>
          {labels.conflicts}
        </Box>
      ) : null}
      {onRemove ? (
        <IconButton
          data-slot-remove
          size="small"
          aria-label={labels.deleteSlot}
          onClick={onRemove}
          sx={{ position: "absolute", top: 0, right: 0, p: "2px", color: "inherit" }}
        >
          <CloseIcon sx={{ fontSize: 14 }} />
        </IconButton>
      ) : null}
    </Box>
  )
}

export default InterviewSlotBlock
