/** One 15-minute cell is this tall; a day column is 96 of them. */
export const WEEK_CALENDAR_ROW_PX = 16
export const WEEK_CALENDAR_STEP_MIN = 15
export const WEEK_CALENDAR_GUTTER_PX = 56
export const WEEK_CALENDAR_MIN_COLUMN_PX = 96
export const WEEK_CALENDAR_DAY_MIN = 24 * 60
/** The grid opens scrolled to 8:00 AM. */
export const WEEK_CALENDAR_OPEN_AT_MIN = 8 * 60

export const minutesToPx = (minutes: number): number =>
  (minutes / WEEK_CALENDAR_STEP_MIN) * WEEK_CALENDAR_ROW_PX

export const pxToMinutes = (px: number): number =>
  (px / WEEK_CALENDAR_ROW_PX) * WEEK_CALENDAR_STEP_MIN

/** Where a [start, end) range sits in a day column, or null when it misses that day. */
export const clipToDay = (
  range: { start: Date; end: Date },
  dayStart: Date,
  dayEnd: Date
): { topMin: number; heightMin: number } | null => {
  const start = Math.max(range.start.getTime(), dayStart.getTime())
  const end = Math.min(range.end.getTime(), dayEnd.getTime())
  if (end <= start) return null
  return {
    topMin: (start - dayStart.getTime()) / 60_000,
    heightMin: (end - start) / 60_000,
  }
}
