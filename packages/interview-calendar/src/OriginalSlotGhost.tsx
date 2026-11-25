import Box from "@mui/material/Box"

import { minutesToPx } from "./weekCalendarLayout"

type Props = { topMin: number; heightMin: number; label: string }

/** Candidate page: where HR first proposed the interview, once the candidate moved it. */
const OriginalSlotGhost = ({ topMin, heightMin, label }: Props) => (
  <Box
      data-testid="original-slot-ghost"
      sx={{
        position: "absolute",
        left: 2,
        right: 2,
        top: minutesToPx(topMin),
        height: minutesToPx(heightMin),
        px: "6px",
        borderRadius: "6px",
        border: "1.5px dashed",
        borderColor: "primary.main",
        color: "primary.main",
        fontSize: 12,
        lineHeight: "16px",
        pointerEvents: "none",
      }}
    >
      {label}
  </Box>
)

export default OriginalSlotGhost
