import createSvgIcon from "@mui/material/utils/createSvgIcon"

// Same glyphs as @mui/icons-material (ChevronLeft, ChevronRight, Close), inlined so the package needs no icon peer dependency.
export const ChevronLeftIcon = createSvgIcon(<path d="M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z" />, "ChevronLeft")
export const ChevronRightIcon = createSvgIcon(<path d="M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />, "ChevronRight")
export const CloseIcon = createSvgIcon(
  <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />,
  "Close"
)
