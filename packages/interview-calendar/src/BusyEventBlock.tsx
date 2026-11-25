import Box from "@mui/material/Box"

import { minutesToPx } from "./weekCalendarLayout"

type Props = {
  topMin: number
  heightMin: number
  /** Null in candidate mode (the title is private to the calendar's owner) and for untitled events. */
  title: string | null
  timeLabel?: string
}

/** A read-only busy time of the user's calendar. */
const BusyEventBlock = ({ topMin, heightMin, title, timeLabel }: Props) => (
  <Box
    data-testid="busy-event-block"
    sx={{
      position: "absolute",
      left: 2,
      right: 2,
      top: minutesToPx(topMin),
      height: minutesToPx(heightMin),
      px: "6px",
      overflow: "hidden",
      borderRadius: "6px",
      bgcolor: "grey.300",
      color: "text.secondary",
      fontSize: 12,
      lineHeight: "16px",
      pointerEvents: "none",
    }}
  >
    <Box component="span" sx={{ fontWeight: 600 }}>
      {title}
    </Box>
    {timeLabel ? <Box sx={{ fontSize: 11 }}>{timeLabel}</Box> : null}
  </Box>
)

export default BusyEventBlock
