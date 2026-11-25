import dayjs from "./dayjsTimezone"
import { intlDate, intlDayMonth, intlTime, usesIntl } from "./localeFormat"

/** UC-3503: the interview time is one start instant; the end always comes from the duration. */
export type InterviewSlot = { startUtc: string }

export type CalendarBusyBlock = {
  start: string
  end: string
  title?: string | null
  /** All-day events carry `YYYY-MM-DD` dates and never count as a conflict (R4). */
  allDay?: boolean
}

export type SlotRange = { start: Date; end: Date }

export const SLOT_STEP_MIN = 15

const MINUTE_MS = 60_000
const DATE_FORMAT = "YYYY-MM-DD"

/** Rounds down to a multiple of `step` minutes on the local clock of `timeZone`. */
export const snapToStep = (
  instant: Date | string,
  timeZone: string,
  step: number = SLOT_STEP_MIN
): string => {
  const offsetMin = dayjs(instant).tz(timeZone).utcOffset()
  const localMs = dayjs(instant).valueOf() + offsetMin * MINUTE_MS
  const flooredMs = Math.floor(localMs / (step * MINUTE_MS)) * step * MINUTE_MS
  return new Date(flooredMs - offsetMin * MINUTE_MS).toISOString()
}

/** The slot at a point of a day column: `date` is the column day, `minutes` from its midnight. */
export const slotFromGridPoint = (
  date: string,
  minutes: number,
  timeZone: string
): InterviewSlot => ({
  startUtc: snapToStep(
    new Date(dayjs.tz(date, timeZone).valueOf() + minutes * MINUTE_MS),
    timeZone
  ),
})

export const slotRange = (slot: InterviewSlot, durationMin: number): SlotRange => {
  const start = new Date(slot.startUtc)
  return { start, end: new Date(start.getTime() + durationMin * MINUTE_MS) }
}

/** AC5: a time that already started cannot be placed or dropped on. */
export const isPastSlot = (slot: InterviewSlot, now: Date): boolean =>
  new Date(slot.startUtc).getTime() < now.getTime()

export const overlapsRange = (a: SlotRange, b: SlotRange): boolean =>
  a.start < b.end && b.start < a.end

/** Only timed events count: an all-day chip is shown to HR but never conflicts (R4). */
export const conflictsWithBusy = (
  slot: InterviewSlot,
  busy: CalendarBusyBlock[],
  durationMin: number
): boolean => {
  const range = slotRange(slot, durationMin)
  return busy.some(
    (event) =>
      !event.allDay &&
      overlapsRange(range, { start: new Date(event.start), end: new Date(event.end) })
  )
}

type PlaceOptions = {
  now: Date
  busy: CalendarBusyBlock[]
  durationMin: number
  /** True on the candidate page (UC-3509 AC1); HR may overlap and only gets a warning. */
  blockBusy: boolean
}

export const canPlaceSlot = (
  slot: InterviewSlot,
  { now, busy, durationMin, blockBusy }: PlaceOptions
): "past" | "busy" | "ok" => {
  if (isPastSlot(slot, now)) return "past"
  if (blockBusy && conflictsWithBusy(slot, busy, durationMin)) return "busy"
  return "ok"
}

/** `10:00 – 11:00 AM`, or `11:30 AM – 12:30 PM` when it crosses noon. */
export const formatSlotTimeRange = (
  slot: InterviewSlot,
  durationMin: number,
  timeZone: string,
  locale?: string
): string => {
  const { start, end } = slotRange(slot, durationMin)
  const localStart = dayjs(start).tz(timeZone)
  const localEnd = dayjs(end).tz(timeZone)
  if (usesIntl(locale)) {
    const endDay = localStart.isSame(localEnd, "day") ? "" : `${intlDayMonth(end, timeZone, locale)} `
    return `${intlTime(start, timeZone, locale)} – ${endDay}${intlTime(end, timeZone, locale)}`
  }
  const sameMeridiem = localStart.format("A") === localEnd.format("A")
  const startText = localStart.format(sameMeridiem ? "h:mm" : "h:mm A")
  const endDay = localStart.isSame(localEnd, "day") ? "" : `${localEnd.format("ddd, D MMM")} `
  return `${startText} – ${endDay}${localEnd.format("h:mm A")}`
}

/** `Wed, 18 Nov 2026 · 10:00 – 11:00 AM (GMT+07:00)`: the Interview time line, emails and pages. */
export const formatSlotLabel = (
  slot: InterviewSlot,
  durationMin: number,
  timeZone: string,
  locale?: string
): string => {
  const localStart = dayjs(slot.startUtc).tz(timeZone)
  const dateText = usesIntl(locale)
    ? intlDate(new Date(slot.startUtc), timeZone, locale)
    : localStart.format("ddd, D MMM YYYY")
  return `${dateText} · ${formatSlotTimeRange(slot, durationMin, timeZone, locale)} (GMT${localStart.format("Z")})`
}

/** `Wed, 18 Nov 2026, 10:00 AM – 11:00 AM (GMT+07:00)`: the same line the invitation email carries. */
export const formatSlotEmailLabel = (
  slot: InterviewSlot,
  durationMin: number,
  timeZone: string,
  locale?: string
): string => {
  const { start, end } = slotRange(slot, durationMin)
  const localStart = dayjs(start).tz(timeZone)
  const localEnd = dayjs(end).tz(timeZone)
  if (usesIntl(locale)) {
    const endDay = localStart.isSame(localEnd, "day") ? "" : `${intlDate(end, timeZone, locale)}, `
    return `${intlDate(start, timeZone, locale)}, ${intlTime(start, timeZone, locale)} – ${endDay}${intlTime(end, timeZone, locale)} (GMT${localStart.format("Z")})`
  }
  const endDay = localStart.isSame(localEnd, "day") ? "" : `${localEnd.format("ddd, D MMM YYYY")}, `
  return `${localStart.format("ddd, D MMM YYYY, h:mm A")} – ${endDay}${localEnd.format("h:mm A")} (GMT${localStart.format("Z")})`
}

/** Monday of the week that holds `anchor`, as `YYYY-MM-DD` in `timeZone`. */
export const startOfWeekDate = (anchor: Date | string, timeZone: string): string => {
  const local = dayjs(anchor).tz(timeZone)
  const daysSinceMonday = (local.day() + 6) % 7
  return dayjs.utc(local.format(DATE_FORMAT)).subtract(daysSinceMonday, "day").format(DATE_FORMAT)
}

/** The seven `YYYY-MM-DD` columns of the week that holds `anchor`. */
export const weekDays = (anchor: Date | string, timeZone: string): string[] => {
  const monday = dayjs.utc(startOfWeekDate(anchor, timeZone))
  return Array.from({ length: 7 }, (_, index) => monday.add(index, "day").format(DATE_FORMAT))
}

/** Local midnight of Monday, as an ISO instant: the new `weekAnchor` after moving `weeks`. */
export const shiftWeek = (anchor: Date | string, weeks: number, timeZone: string): string =>
  dayjs
    .tz(
      dayjs
        .utc(startOfWeekDate(anchor, timeZone))
        .add(weeks * 7, "day")
        .format(DATE_FORMAT),
      timeZone
    )
    .toISOString()

/** What the API needs for a week: local Monday 00:00 to the next Monday 00:00, in UTC. */
export const weekRangeUtc = (
  anchor: Date | string,
  timeZone: string
): { from: string; to: string } => {
  const monday = startOfWeekDate(anchor, timeZone)
  return {
    from: dayjs.tz(monday, timeZone).toISOString(),
    to: dayjs.tz(dayjs.utc(monday).add(7, "day").format(DATE_FORMAT), timeZone).toISOString(),
  }
}
