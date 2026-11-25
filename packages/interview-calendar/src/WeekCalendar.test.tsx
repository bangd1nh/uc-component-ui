import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

import { createTheme, ThemeProvider } from "@mui/material/styles"

import { cleanup, fireEvent, render, screen } from "@testing-library/react"

import { WeekCalendar, type WeekCalendarProps } from "./WeekCalendar"

// Week of Mon 16 Nov 2026 in Ho Chi Minh; "now" is Monday 08:00 local.
const NOW = new Date("2026-11-16T01:00:00.000Z")
const ANCHOR = "2026-11-18T03:00:00.000Z"
const COLUMN_PX = 100
const ROW_PX = 16
// Point at `hour` o'clock (local) of column `column` (0 = Monday).
const point = (column: number, hour: number) => ({
  clientX: column * COLUMN_PX + 40,
  clientY: hour * 4 * ROW_PX + 1,
})

const slotAt = (iso: string) => ({ startUtc: iso })
const WED_10 = slotAt("2026-11-18T03:00:00.000Z")

beforeAll(() => {
  if (!("PointerEvent" in window)) {
    Object.defineProperty(window, "PointerEvent", { value: MouseEvent, configurable: true })
  }
})

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement
  ) {
    const isGrid = this.dataset.testid === "week-grid-columns"
    const width = isGrid ? COLUMN_PX * 7 : 0
    return {
      left: 0,
      top: 0,
      width,
      height: isGrid ? ROW_PX * 96 : 0,
      right: width,
      bottom: isGrid ? ROW_PX * 96 : 0,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const renderCalendar = (props: Partial<WeekCalendarProps> = {}) => {
  const onSlotChange = vi.fn()
  const onWeekChange = vi.fn()
  render(
    <ThemeProvider theme={createTheme()}>
      <WeekCalendar
        mode="recruiter"
        timeZone="Asia/Ho_Chi_Minh"
        durationMin={60}
        slot={null}
        busy={[]}
        weekAnchor={ANCHOR}
        onWeekChange={onWeekChange}
        onSlotChange={onSlotChange}
        now={NOW}
        {...props}
      />
    </ThemeProvider>
  )
  return { onSlotChange, onWeekChange, grid: screen.getByTestId("week-grid-columns") }
}

const press = (grid: HTMLElement, at: { clientX: number; clientY: number }) => {
  fireEvent.pointerDown(grid, { ...at, button: 0, pointerId: 1 })
  fireEvent.pointerUp(grid, { ...at, button: 0, pointerId: 1 })
}

describe("WeekCalendar recruiter mode (UC-3503 AC5)", () => {
  it("places the block where an empty cell is clicked", () => {
    const { onSlotChange, grid } = renderCalendar()

    press(grid, point(2, 10))

    expect(onSlotChange).toHaveBeenCalledWith({ startUtc: "2026-11-18T03:00:00.000Z" })
  })

  it("moves the one block to another cell instead of adding a second", () => {
    const { onSlotChange, grid } = renderCalendar({ slot: WED_10 })

    press(grid, point(3, 12))

    expect(onSlotChange).toHaveBeenCalledTimes(1)
    expect(onSlotChange).toHaveBeenCalledWith({ startUtc: "2026-11-19T05:00:00.000Z" })
    expect(screen.getAllByTestId("interview-slot-block")).toHaveLength(1)
  })

  it("replaces the default texts with the given labels", () => {
    renderCalendar({
      mode: "candidate",
      slot: WED_10,
      busy: [{ start: "2026-11-18T03:00:00.000Z", end: "2026-11-18T04:00:00.000Z", allDay: false, title: "Secret" }],
      labels: { busy: "Bận", today: "Hôm nay" },
    })

    expect(screen.getByText("Bận")).toBeInTheDocument()
    expect(screen.queryByText("Busy")).toBeNull()
    expect(screen.getByRole("button", { name: "Hôm nay" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Next week" })).toBeInTheDocument()
  })

  it("does not place in the past", () => {
    const { onSlotChange, grid } = renderCalendar()

    press(grid, point(0, 6))

    expect(onSlotChange).not.toHaveBeenCalled()
  })

  it("drags the block to a new time in 15-minute steps and snaps back from the past", () => {
    const { onSlotChange, grid } = renderCalendar({ slot: WED_10 })
    const block = screen.getByTestId("interview-slot-block")

    fireEvent.pointerDown(block, { ...point(2, 10), button: 0, pointerId: 1 })
    fireEvent.pointerMove(grid, { clientX: 340, clientY: 12 * 4 * ROW_PX + 4 })
    fireEvent.pointerUp(grid, { clientX: 340, clientY: 12 * 4 * ROW_PX + 4 })

    expect(onSlotChange).toHaveBeenCalledTimes(1)
    expect(onSlotChange.mock.calls[0][0].startUtc).toBe("2026-11-19T05:00:00.000Z")

    onSlotChange.mockClear()
    fireEvent.pointerDown(block, { ...point(2, 10), button: 0, pointerId: 1 })
    fireEvent.pointerUp(grid, { ...point(0, 6), button: 0, pointerId: 1 })
    expect(onSlotChange).not.toHaveBeenCalled()
  })

  it("removes the block with its X", () => {
    const { onSlotChange } = renderCalendar({ slot: WED_10 })

    fireEvent.click(screen.getByRole("button", { name: "Remove interview time" }))

    expect(onSlotChange).toHaveBeenCalledWith(null)
  })

  it("shows busy events with their title and warns when the block overlaps one", () => {
    renderCalendar({
      slot: WED_10,
      busy: [
        { start: "2026-11-18T03:30:00.000Z", end: "2026-11-18T04:30:00.000Z", title: "Team sync" },
      ],
    })

    expect(screen.getByText("Team sync")).toBeInTheDocument()
    expect(screen.getByText("Conflicts with your calendar")).toBeInTheDocument()
  })

  it("shows an all-day event as a chip and does not count it as a conflict (R4)", () => {
    renderCalendar({
      slot: WED_10,
      busy: [{ start: "2026-11-18", end: "2026-11-19", title: "Holiday", allDay: true }],
    })

    expect(screen.getByText("Holiday")).toBeInTheDocument()
    expect(screen.queryByText("Conflicts with your calendar")).toBeNull()
  })

  it("moves between weeks with Today, previous and next", () => {
    const { onWeekChange } = renderCalendar()

    fireEvent.click(screen.getByRole("button", { name: "Next week" }))
    expect(onWeekChange).toHaveBeenLastCalledWith("2026-11-22T17:00:00.000Z")
    fireEvent.click(screen.getByRole("button", { name: "Previous week" }))
    expect(onWeekChange).toHaveBeenLastCalledWith("2026-11-08T17:00:00.000Z")
    fireEvent.click(screen.getByRole("button", { name: "Today" }))
    expect(onWeekChange).toHaveBeenLastCalledWith(NOW.toISOString())
  })

  it("draws the same instant in the time zone it is given (AC7)", () => {
    renderCalendar({ slot: WED_10, timeZone: "America/New_York" })

    // 03:00 UTC is Tuesday 10:00 PM in New York.
    expect(screen.getByText("10:00 – 11:00 PM")).toBeInTheDocument()
  })
})

describe("WeekCalendar candidate mode", () => {
  const busy = [
    { start: "2026-11-19T05:00:00.000Z", end: "2026-11-19T06:00:00.000Z", title: "Secret" },
  ]

  it("does nothing when an empty cell is clicked", () => {
    const { onSlotChange, grid } = renderCalendar({ mode: "candidate", slot: WED_10 })

    press(grid, point(3, 15))

    expect(onSlotChange).not.toHaveBeenCalled()
  })

  it("shows Busy without titles and has no remove button", () => {
    renderCalendar({ mode: "candidate", slot: WED_10, busy })

    expect(screen.getByText("Busy")).toBeInTheDocument()
    expect(screen.queryByText("Secret")).toBeNull()
    expect(screen.queryByRole("button", { name: "Remove interview time" })).toBeNull()
  })

  it("sends a drop on a busy time back to where it was", () => {
    const { onSlotChange, grid } = renderCalendar({ mode: "candidate", slot: WED_10, busy })
    const block = screen.getByTestId("interview-slot-block")

    fireEvent.pointerDown(block, { ...point(2, 10), button: 0, pointerId: 1 })
    fireEvent.pointerUp(grid, { ...point(3, 12), button: 0, pointerId: 1 })

    expect(onSlotChange).not.toHaveBeenCalled()
  })

  it("moves the block to a free time", () => {
    const { onSlotChange, grid } = renderCalendar({ mode: "candidate", slot: WED_10, busy })
    const block = screen.getByTestId("interview-slot-block")

    fireEvent.pointerDown(block, { ...point(2, 10), button: 0, pointerId: 1 })
    fireEvent.pointerUp(grid, { ...point(3, 14), button: 0, pointerId: 1 })

    expect(onSlotChange).toHaveBeenCalledWith({ startUtc: "2026-11-19T07:00:00.000Z" })
  })

  it("cannot be dragged without onSlotChange", () => {
    const { grid } = renderCalendar({ mode: "candidate", slot: WED_10, onSlotChange: undefined })
    const block = screen.getByTestId("interview-slot-block")

    fireEvent.pointerDown(block, { ...point(2, 10), button: 0, pointerId: 1 })
    fireEvent.pointerUp(grid, { ...point(3, 14), button: 0, pointerId: 1 })

    expect(screen.getAllByTestId("interview-slot-block")).toHaveLength(1)
  })

  it("shows the proposed time dashed and labels the moved block", () => {
    renderCalendar({
      mode: "candidate",
      slot: slotAt("2026-11-19T07:00:00.000Z"),
      originalSlot: WED_10,
    })

    expect(screen.getByTestId("original-slot-ghost")).toHaveTextContent("Proposed")
    expect(screen.getByText("Your new time")).toBeInTheDocument()
  })

  it("renders dates and times in the given locale and keeps English otherwise", () => {
    renderCalendar({ slot: WED_10, locale: "vi" })

    expect(screen.getByText("16 thg 11 – 22 thg 11, 2026")).toBeInTheDocument()
    expect(screen.getByText("Thứ 2 16")).toBeInTheDocument()
    expect(screen.getByText("10:00 – 11:00")).toBeInTheDocument()
    expect(screen.getByText("08:00")).toBeInTheDocument()

    cleanup()
    renderCalendar({ slot: WED_10 })
    expect(screen.getByText("16 Nov – 22 Nov 2026")).toBeInTheDocument()
    expect(screen.getByText("Mon 16")).toBeInTheDocument()
    expect(screen.getByText("10:00 – 11:00 AM")).toBeInTheDocument()
  })
})
