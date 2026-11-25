import { useEffect, useMemo, useRef } from "react"

import { Box, Button, IconButton, Stack, Typography } from "@mui/material"

import BusyEventBlock from "./BusyEventBlock"
import InterviewSlotBlock from "./InterviewSlotBlock"
import OriginalSlotGhost from "./OriginalSlotGhost"
import useWeekCalendarPointer from "./useWeekCalendarPointer"
import {
  clipToDay,
  minutesToPx,
  WEEK_CALENDAR_GUTTER_PX,
  WEEK_CALENDAR_MIN_COLUMN_PX,
  WEEK_CALENDAR_OPEN_AT_MIN,
  WEEK_CALENDAR_ROW_PX,
} from "./weekCalendarLayout"
import dayjs from "./dayjsTimezone"
import { ChevronLeftIcon, ChevronRightIcon } from "./icons"
import { intlColumnHeader, intlHour, intlWeekTitle, usesIntl } from "./localeFormat"
import { defaultWeekCalendarLabels, type WeekCalendarLabels } from "./labels"
import {
  type CalendarBusyBlock,
  conflictsWithBusy,
  formatSlotTimeRange,
  type InterviewSlot,
  shiftWeek,
  slotRange,
  weekDays,
} from "./interviewSlot"

export type WeekCalendarProps = {
  mode: "recruiter" | "candidate"
  timeZone: string
  durationMin: number
  slot: InterviewSlot | null
  /** Candidate: the time HR proposed, drawn dashed once the slot moved (Phase D). */
  originalSlot?: InterviewSlot | null
  busy: CalendarBusyBlock[]
  /** Any instant of the shown week; controlled so the parent fetches the right week. */
  weekAnchor: string
  onWeekChange: (anchor: string) => void
  /** Not passed: view only. */
  onSlotChange?: (slot: InterviewSlot | null) => void
  now?: Date
  /** BCP 47 tag for dates and times (e.g. "vi"). Missing or "en*": English dayjs output. */
  locale?: string
  /** Visible texts; anything not given falls back to the English defaults. */
  labels?: Partial<WeekCalendarLabels>
}

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)

/**
 * UC-3503 AC5: shared week grid (7 columns of 15-minute cells) for HR (`recruiter`) and the
 * candidate page (`candidate`). Props only: it never fetches, so it also works on the public page.
 */
export const WeekCalendar = ({
  mode,
  timeZone,
  durationMin,
  slot,
  originalSlot,
  busy,
  weekAnchor,
  onWeekChange,
  onSlotChange,
  now,
  labels: labelOverrides,
  locale,
}: WeekCalendarProps) => {
  const labels = useMemo(
    () => ({ ...defaultWeekCalendarLabels, ...labelOverrides }),
    [labelOverrides]
  )
  const clock = now ?? new Date()
  const scrollRef = useRef<HTMLDivElement>(null)
  const prevRef = useRef<HTMLButtonElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const days = useMemo(() => weekDays(weekAnchor, timeZone), [weekAnchor, timeZone])
  const isCandidate = mode === "candidate"

  const { columnsRef, preview, dragging, handlers } = useWeekCalendarPointer({
    mode,
    timeZone,
    durationMin,
    slot,
    busy,
    now: clock,
    days,
    weekAnchor,
    onSlotChange,
    onWeekChange,
    prevRef,
    nextRef,
  })

  // Opens on 8:00 AM, or on the proposed time when the candidate page already has one.
  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const local = isCandidate && slot ? dayjs(slot.startUtc).tz(timeZone) : null
    const minutes = local ? local.hour() * 60 + local.minute() : WEEK_CALENDAR_OPEN_AT_MIN
    el.scrollTop = Math.max(0, minutesToPx(minutes) - WEEK_CALENDAR_ROW_PX * 2)
    // Only on mount: later week changes keep the scroll position.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shown = preview ?? slot
  const shownRange = shown ? slotRange(shown, durationMin) : null
  const conflict = shown && !isCandidate ? conflictsWithBusy(shown, busy, durationMin) : false
  const draggable = Boolean(onSlotChange)
  const timedBusy = busy.filter((event) => !event.allDay)
  const allDayBusy = isCandidate ? [] : busy.filter((event) => event.allDay)

  const first = dayjs.tz(days[0], timeZone)
  const last = dayjs.tz(days[6], timeZone)
  const weekLabel = usesIntl(locale)
    ? intlWeekTitle(first.toDate(), last.toDate(), timeZone, locale)
    : `${first.format("D MMM")} – ${last.format("D MMM YYYY")}`
  const todayDate = dayjs(clock).tz(timeZone).format("YYYY-MM-DD")
  const gridWidth = { minWidth: WEEK_CALENDAR_GUTTER_PX + 7 * WEEK_CALENDAR_MIN_COLUMN_PX }

  const moveWeek = (weeks: number) => onWeekChange(shiftWeek(weekAnchor, weeks, timeZone))

  return (
    <Stack
      gap={1}
      role="group"
      aria-label={labels.calendar}
    >
      <Stack direction="row" alignItems="center" gap={1}>
        <Button
          size="small"
          onClick={() => onWeekChange(clock.toISOString())}
          sx={{
            height: "48px",
            px: "22px",
            borderRadius: "999px",
            color: "text.primary",
            border: "1px solid",
            borderColor: "text.primary",
            textTransform: "none",
            fontWeight: 600,
            "&:hover": { bgcolor: "text.primary", color: "white" },
          }}
        >
          {labels.today}
        </Button>
        <IconButton
          ref={prevRef}
          size="small"
          aria-label={labels.previousWeek}
          onClick={() => moveWeek(-1)}
        >
          <ChevronLeftIcon />
        </IconButton>
        <IconButton
          ref={nextRef}
          size="small"
          aria-label={labels.nextWeek}
          onClick={() => moveWeek(1)}
        >
          <ChevronRightIcon />
        </IconButton>
        <Typography sx={{ fontWeight: 600 }}>{weekLabel}</Typography>
      </Stack>

      <Box
        ref={scrollRef}
        sx={{
          maxHeight: 480,
          overflow: "auto",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "10px",
        }}
      >
        <Box sx={gridWidth}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: `${WEEK_CALENDAR_GUTTER_PX}px repeat(7, minmax(0, 1fr))`,
              position: "sticky",
              top: 0,
              zIndex: 3,
              bgcolor: "background.paper",
              borderBottom: "1px solid",
              borderColor: "divider",
            }}
          >
            <Box />
            {days.map((date, index) => {
              const day = dayjs.tz(date, timeZone)
              const chips = allDayBusy.filter((event) => event.start <= date && date < event.end)
              return (
                <Box key={date} sx={{ px: "4px", py: "6px", textAlign: "center" }}>
                  <Typography
                    variant="caption"
                    color={date === todayDate ? "primary.main" : "text.secondary"}
                    sx={{ fontWeight: 600 }}
                  >
                    {usesIntl(locale) ? intlColumnHeader(day.toDate(), timeZone, locale) : day.format("ddd D")}
                  </Typography>
                  {chips.map((event, chipIndex) => (
                    <Box
                      key={`${index}-${chipIndex}`}
                      title={labels.allDay}
                      sx={{
                        mt: "2px",
                        px: "6px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        borderRadius: "4px",
                        bgcolor: "grey.300",
                        color: "text.secondary",
                        fontSize: 11,
                        lineHeight: "16px",
                      }}
                    >
                      {event.title || labels.noTitle}
                    </Box>
                  ))}
                </Box>
              )
            })}
          </Box>

          <Box sx={{ display: "grid", gridTemplateColumns: `${WEEK_CALENDAR_GUTTER_PX}px 1fr` }}>
            <Box>
              {HOURS.map((hour) => (
                <Box
                  key={hour}
                  sx={{
                    height: WEEK_CALENDAR_ROW_PX * 4,
                    pr: "6px",
                    textAlign: "right",
                    fontSize: 11,
                    color: "text.secondary",
                  }}
                >
                  {hour === 0
                    ? ""
                    : usesIntl(locale)
                      ? intlHour(dayjs.utc().hour(hour).minute(0).toDate(), "UTC", locale)
                      : dayjs().hour(hour).minute(0).format("h A")}
                </Box>
              ))}
            </Box>
            <Box
              ref={columnsRef}
              data-testid="week-grid-columns"
              {...handlers}
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                touchAction: dragging ? "none" : "pan-y",
                cursor: isCandidate || !onSlotChange ? "default" : "pointer",
              }}
            >
              {days.map((date) => {
                const dayStart = dayjs.tz(date, timeZone).toDate()
                const dayEnd = dayjs
                  .tz(dayjs.utc(date).add(1, "day").format("YYYY-MM-DD"), timeZone)
                  .toDate()
                const pastMin = Math.min(
                  24 * 60,
                  Math.max(0, (clock.getTime() - dayStart.getTime()) / 60_000)
                )
                const slotClip = shownRange ? clipToDay(shownRange, dayStart, dayEnd) : null
                const ghostClip =
                  originalSlot && slot && originalSlot.startUtc !== slot.startUtc
                    ? clipToDay(slotRange(originalSlot, durationMin), dayStart, dayEnd)
                    : null
                return (
                  <Box
                    key={date}
                    data-date={date}
                    sx={{
                      position: "relative",
                      height: WEEK_CALENDAR_ROW_PX * 96,
                      borderLeft: "1px solid",
                      borderColor: "divider",
                      backgroundImage: (theme) =>
                        `repeating-linear-gradient(to bottom, transparent 0, transparent ${WEEK_CALENDAR_ROW_PX * 4 - 1}px, ${theme.palette.divider} ${WEEK_CALENDAR_ROW_PX * 4 - 1}px, ${theme.palette.divider} ${WEEK_CALENDAR_ROW_PX * 4}px)`,
                    }}
                  >
                    {pastMin > 0 ? (
                      <Box
                        data-testid="past-area"
                        sx={{
                          position: "absolute",
                          inset: "0 0 auto 0",
                          height: minutesToPx(pastMin),
                          bgcolor: "action.hover",
                          pointerEvents: "none",
                        }}
                      />
                    ) : null}
                    {timedBusy.map((event, index) => {
                      const range = { start: new Date(event.start), end: new Date(event.end) }
                      const clip = clipToDay(range, dayStart, dayEnd)
                      if (!clip) return null
                      return (
                        <BusyEventBlock
                          key={`${event.start}-${index}`}
                          {...clip}
                          title={
                            isCandidate
                              ? labels.busy
                              : event.title || labels.noTitle
                          }
                          timeLabel={
                            isCandidate
                              ? undefined
                              : formatSlotTimeRange(
                                  { startUtc: range.start.toISOString() },
                                  (range.end.getTime() - range.start.getTime()) / 60_000,
                                  timeZone,
                                  locale
                                )
                          }
                        />
                      )
                    })}
                    {ghostClip ? <OriginalSlotGhost {...ghostClip} label={labels.proposed} /> : null}
                    {slotClip && shown ? (
                      <InterviewSlotBlock
                        {...slotClip}
                        mode={mode}
                        labels={labels}
                        timeLabel={formatSlotTimeRange(shown, durationMin, timeZone, locale)}
                        conflict={conflict}
                        moved={Boolean(originalSlot && originalSlot.startUtc !== shown.startUtc)}
                        draggable={draggable}
                        dragging={dragging}
                        onRemove={
                          !isCandidate && onSlotChange && !dragging
                            ? () => onSlotChange(null)
                            : undefined
                        }
                      />
                    ) : null}
                  </Box>
                )
              })}
            </Box>
          </Box>
        </Box>
      </Box>
    </Stack>
  )
}
