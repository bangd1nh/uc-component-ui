import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  pxToMinutes,
  WEEK_CALENDAR_DAY_MIN,
  WEEK_CALENDAR_STEP_MIN,
} from "./weekCalendarLayout"
import dayjs from "./dayjsTimezone"
import {
  type CalendarBusyBlock,
  canPlaceSlot,
  type InterviewSlot,
  shiftWeek,
  slotFromGridPoint,
} from "./interviewSlot"

/** Holding a dragged block on the week arrows this long flips the week. */
const WEEK_FLIP_MS = 600

type Params = {
  mode: "recruiter" | "candidate"
  timeZone: string
  durationMin: number
  slot: InterviewSlot | null
  busy: CalendarBusyBlock[]
  now: Date
  /** The seven `YYYY-MM-DD` columns. */
  days: string[]
  weekAnchor: string
  onSlotChange?: (slot: InterviewSlot | null) => void
  onWeekChange: (anchor: string) => void
  prevRef: RefObject<HTMLElement>
  nextRef: RefObject<HTMLElement>
}

type Drag = { grabOffsetMin: number }

const isInside = (element: HTMLElement | null, x: number, y: number): boolean => {
  const rect = element?.getBoundingClientRect()
  return Boolean(
    rect && rect.width > 0 && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
  )
}

/**
 * Pointer interaction of the week grid. HR mode: pressing an empty cell places the one block
 * there (or moves it), dragging a block moves it. Candidate mode: only dragging the block, and
 * never onto a busy time. A drop that is not allowed snaps back by not committing.
 */
const useWeekCalendarPointer = ({
  mode,
  timeZone,
  durationMin,
  slot,
  busy,
  now,
  days,
  weekAnchor,
  onSlotChange,
  onWeekChange,
  prevRef,
  nextRef,
}: Params) => {
  const columnsRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<Drag | null>(null)
  const edgeRef = useRef<{ direction: -1 | 1; timer: number } | null>(null)
  const anchorRef = useRef(weekAnchor)
  anchorRef.current = weekAnchor
  const [preview, setPreview] = useState<InterviewSlot | null>(null)

  const stopEdgeFlip = () => {
    if (edgeRef.current) window.clearInterval(edgeRef.current.timer)
    edgeRef.current = null
  }
  useEffect(() => stopEdgeFlip, [])

  const columnOf = (clientX: number, rect: DOMRect) =>
    Math.min(6, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * 7)))

  const pointerMinutes = (clientY: number, rect: DOMRect) => pxToMinutes(clientY - rect.top)

  const slotAt = (event: ReactPointerEvent, grabOffsetMin: number): InterviewSlot | null => {
    const rect = columnsRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return null
    const minutes = Math.min(
      WEEK_CALENDAR_DAY_MIN - WEEK_CALENDAR_STEP_MIN,
      Math.max(0, pointerMinutes(event.clientY, rect) - grabOffsetMin)
    )
    return slotFromGridPoint(days[columnOf(event.clientX, rect)], minutes, timeZone)
  }

  const flipWeekWhileOverArrow = (event: ReactPointerEvent) => {
    const direction = isInside(prevRef.current, event.clientX, event.clientY)
      ? -1
      : isInside(nextRef.current, event.clientX, event.clientY)
        ? 1
        : null
    if (direction === (edgeRef.current?.direction ?? null)) return
    stopEdgeFlip()
    if (!direction) return
    edgeRef.current = {
      direction,
      timer: window.setInterval(
        () => onWeekChange(shiftWeek(anchorRef.current, direction, timeZone)),
        WEEK_FLIP_MS
      ),
    }
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement
    if (!onSlotChange || event.button !== 0 || target.closest("[data-slot-remove]")) return
    const rect = columnsRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return

    if (target.closest("[data-slot-block]") && slot) {
      const column = columnOf(event.clientX, rect)
      const dayStartMs = dayjs.tz(days[column], timeZone).valueOf()
      const blockStartMin = (new Date(slot.startUtc).getTime() - dayStartMs) / 60_000
      dragRef.current = { grabOffsetMin: pointerMinutes(event.clientY, rect) - blockStartMin }
      setPreview(slot)
    } else if (mode === "recruiter") {
      const placed = slotAt(event, 0)
      if (!placed) return
      dragRef.current = { grabOffsetMin: 0 }
      setPreview(placed)
    } else {
      return
    }
    columnsRef.current?.setPointerCapture?.(event.pointerId)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const next = slotAt(event, drag.grabOffsetMin)
    if (next) setPreview((current) => (current?.startUtc === next.startUtc ? current : next))
    flipWeekWhileOverArrow(event)
  }

  const finishDrag = (event: ReactPointerEvent<HTMLElement>, commit: boolean) => {
    const drag = dragRef.current
    if (!drag) return
    const dropped = slotAt(event, drag.grabOffsetMin) ?? preview
    dragRef.current = null
    stopEdgeFlip()
    setPreview(null)
    columnsRef.current?.releasePointerCapture?.(event.pointerId)
    if (!commit || !dropped || dropped.startUtc === slot?.startUtc) return
    const verdict = canPlaceSlot(dropped, {
      now,
      busy,
      durationMin,
      blockBusy: mode === "candidate",
    })
    if (verdict === "ok") onSlotChange?.(dropped)
  }

  return {
    columnsRef,
    preview,
    dragging: preview !== null,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (event: ReactPointerEvent<HTMLElement>) => finishDrag(event, true),
      onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => finishDrag(event, false),
    },
  }
}

export default useWeekCalendarPointer
