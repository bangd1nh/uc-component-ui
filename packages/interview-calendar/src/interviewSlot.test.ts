import { describe, expect, it } from "vitest"

import {
  canPlaceSlot,
  conflictsWithBusy,
  formatSlotEmailLabel,
  formatSlotLabel,
  formatSlotTimeRange,
  isPastSlot,
  overlapsRange,
  shiftWeek,
  slotFromGridPoint,
  slotRange,
  snapToStep,
  startOfWeekDate,
  weekRangeUtc,
} from "./interviewSlot"

const HCM = "Asia/Ho_Chi_Minh"
const NY = "America/New_York"
const slot = (startUtc: string) => ({ startUtc })

describe("snapToStep", () => {
  it("rounds down to a 15-minute step of the local clock", () => {
    expect(snapToStep("2026-11-18T03:07:45.000Z", HCM, 15)).toBe("2026-11-18T03:00:00.000Z")
    expect(snapToStep("2026-11-18T03:29:59.000Z", HCM, 15)).toBe("2026-11-18T03:15:00.000Z")
  })

  it("follows the local clock for zones with a 30 or 45 minute offset", () => {
    // 03:20 UTC = 08:50 in Kolkata (+05:30) -> 08:45 local = 03:15 UTC.
    expect(snapToStep("2026-11-18T03:20:00.000Z", "Asia/Kolkata", 15)).toBe(
      "2026-11-18T03:15:00.000Z"
    )
    // 03:20 UTC = 09:05 in Kathmandu (+05:45) -> 09:00 local = 03:15 UTC.
    expect(snapToStep("2026-11-18T03:20:00.000Z", "Asia/Kathmandu", 15)).toBe(
      "2026-11-18T03:15:00.000Z"
    )
  })
})

describe("slotRange / overlapsRange", () => {
  it("builds [start, start + duration)", () => {
    const range = slotRange(slot("2026-11-18T03:00:00.000Z"), 45)
    expect(range.start.toISOString()).toBe("2026-11-18T03:00:00.000Z")
    expect(range.end.toISOString()).toBe("2026-11-18T03:45:00.000Z")
  })

  it("treats ranges that only touch as not overlapping", () => {
    const a = slotRange(slot("2026-11-18T03:00:00.000Z"), 60)
    const touching = slotRange(slot("2026-11-18T04:00:00.000Z"), 60)
    const inside = slotRange(slot("2026-11-18T03:30:00.000Z"), 15)
    expect(overlapsRange(a, touching)).toBe(false)
    expect(overlapsRange(a, inside)).toBe(true)
  })
})

describe("isPastSlot", () => {
  const now = new Date("2026-11-18T03:00:00.000Z")

  it("is past only when it starts before now", () => {
    expect(isPastSlot(slot("2026-11-18T02:45:00.000Z"), now)).toBe(true)
    expect(isPastSlot(slot("2026-11-18T03:00:00.000Z"), now)).toBe(false)
    expect(isPastSlot(slot("2026-11-18T03:15:00.000Z"), now)).toBe(false)
  })
})

describe("conflictsWithBusy", () => {
  const busy = [
    { start: "2026-11-18T03:30:00.000Z", end: "2026-11-18T04:30:00.000Z" },
    { start: "2026-11-19", end: "2026-11-20", allDay: true },
  ]

  it("conflicts with an overlapping timed event", () => {
    expect(conflictsWithBusy(slot("2026-11-18T03:00:00.000Z"), busy, 60)).toBe(true)
    expect(conflictsWithBusy(slot("2026-11-18T04:30:00.000Z"), busy, 60)).toBe(false)
  })

  it("never conflicts with an all-day event (R4)", () => {
    expect(conflictsWithBusy(slot("2026-11-19T03:00:00.000Z"), busy, 60)).toBe(false)
  })
})

describe("canPlaceSlot", () => {
  const now = new Date("2026-11-18T03:00:00.000Z")
  const busy = [{ start: "2026-11-18T05:00:00.000Z", end: "2026-11-18T06:00:00.000Z" }]
  const check = (startUtc: string, blockBusy: boolean) =>
    canPlaceSlot(slot(startUtc), { now, busy, blockBusy, durationMin: 60 })

  it("refuses the past in both modes", () => {
    expect(check("2026-11-18T02:00:00.000Z", false)).toBe("past")
    expect(check("2026-11-18T02:00:00.000Z", true)).toBe("past")
  })

  it("allows an overlap with a busy event for HR and blocks it for the candidate", () => {
    expect(check("2026-11-18T05:30:00.000Z", false)).toBe("ok")
    expect(check("2026-11-18T05:30:00.000Z", true)).toBe("busy")
  })

  it("accepts a free future time", () => {
    expect(check("2026-11-18T07:00:00.000Z", true)).toBe("ok")
  })
})

describe("formatSlotLabel (AC5, AC7)", () => {
  it("shows the same instant in the zone it is asked for", () => {
    const start = slot("2026-11-18T03:00:00.000Z")
    expect(formatSlotLabel(start, 60, HCM)).toBe("Wed, 18 Nov 2026 · 10:00 – 11:00 AM (GMT+07:00)")
    expect(formatSlotLabel(start, 60, NY)).toBe("Tue, 17 Nov 2026 · 10:00 – 11:00 PM (GMT-05:00)")
  })

  it("names both meridiems when the slot crosses noon", () => {
    expect(formatSlotLabel(slot("2026-11-18T04:30:00.000Z"), 60, HCM)).toBe(
      "Wed, 18 Nov 2026 · 11:30 AM – 12:30 PM (GMT+07:00)"
    )
  })

  it("follows daylight saving time (GMT-04:00 in summer, GMT-05:00 in winter)", () => {
    expect(formatSlotLabel(slot("2026-07-15T14:00:00.000Z"), 30, NY)).toContain("(GMT-04:00)")
    expect(formatSlotLabel(slot("2026-12-15T14:00:00.000Z"), 30, NY)).toContain("(GMT-05:00)")
  })

  it("exposes the time range alone for the block label", () => {
    expect(formatSlotTimeRange(slot("2026-11-18T03:00:00.000Z"), 60, HCM)).toBe("10:00 – 11:00 AM")
  })
})

describe("formatSlotEmailLabel (UC-3504 AC4)", () => {
  it("matches the line of the invitation email, with AM or PM on both times", () => {
    expect(formatSlotEmailLabel(slot("2026-11-18T03:00:00.000Z"), 60, HCM)).toBe(
      "Wed, 18 Nov 2026, 10:00 AM – 11:00 AM (GMT+07:00)"
    )
    expect(formatSlotEmailLabel(slot("2026-11-18T03:00:00.000Z"), 60, NY)).toBe(
      "Tue, 17 Nov 2026, 10:00 PM – 11:00 PM (GMT-05:00)"
    )
  })

  it("names the end day when the slot ends after midnight", () => {
    expect(formatSlotEmailLabel(slot("2026-11-18T16:30:00.000Z"), 60, HCM)).toBe(
      "Wed, 18 Nov 2026, 11:30 PM – Thu, 19 Nov 2026, 12:30 AM (GMT+07:00)"
    )
  })
})

describe("weeks", () => {
  it("starts the week on Monday in the given zone", () => {
    // Wed 18 Nov 2026 in Ho Chi Minh -> Monday 16 Nov.
    expect(startOfWeekDate("2026-11-18T03:00:00.000Z", HCM)).toBe("2026-11-16")
    // Sunday 22 Nov 23:30 in Ho Chi Minh still belongs to that week.
    expect(startOfWeekDate("2026-11-22T16:30:00.000Z", HCM)).toBe("2026-11-16")
    // The same instant is already Monday 23 Nov in Sydney.
    expect(startOfWeekDate("2026-11-22T16:30:00.000Z", "Australia/Sydney")).toBe("2026-11-23")
  })

  it("gives the week as ISO UTC instants of local midnights", () => {
    expect(weekRangeUtc("2026-11-18T03:00:00.000Z", HCM)).toEqual({
      from: "2026-11-15T17:00:00.000Z",
      to: "2026-11-22T17:00:00.000Z",
    })
  })

  it("stays under the 8 day limit of the API across a DST change", () => {
    const { from, to } = weekRangeUtc("2026-03-10T12:00:00.000Z", NY)
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000
    expect(days).toBeGreaterThan(6.9)
    expect(days).toBeLessThan(8)
  })

  it("moves by whole weeks", () => {
    const next = shiftWeek("2026-11-18T03:00:00.000Z", 1, HCM)
    expect(startOfWeekDate(next, HCM)).toBe("2026-11-23")
    expect(startOfWeekDate(shiftWeek(next, -2, HCM), HCM)).toBe("2026-11-09")
  })
})

describe("slotFromGridPoint", () => {
  it("turns a column date and minutes from midnight into a snapped slot", () => {
    expect(slotFromGridPoint("2026-11-18", 10 * 60 + 7, HCM)).toEqual({
      startUtc: "2026-11-18T03:00:00.000Z",
    })
    expect(slotFromGridPoint("2026-11-18", 10 * 60 + 7, NY)).toEqual({
      startUtc: "2026-11-18T15:00:00.000Z",
    })
  })
})

describe("locale (vi)", () => {
  const WED_10 = slot("2026-11-18T03:00:00.000Z")

  it("keeps the English output for no locale, en and en-US", () => {
    const english = formatSlotLabel(WED_10, 60, HCM)
    expect(english).toBe("Wed, 18 Nov 2026 · 10:00 – 11:00 AM (GMT+07:00)")
    expect(formatSlotLabel(WED_10, 60, HCM, "en")).toBe(english)
    expect(formatSlotLabel(WED_10, 60, HCM, "en-US")).toBe(english)
  })

  it("formats the label, time range and email label with Intl for vi", () => {
    expect(formatSlotLabel(WED_10, 60, HCM, "vi")).toBe(
      "Thứ 4, 18 thg 11, 2026 · 10:00 – 11:00 (GMT+07:00)"
    )
    expect(formatSlotTimeRange(WED_10, 60, HCM, "vi-VN")).toBe("10:00 – 11:00")
    expect(formatSlotEmailLabel(WED_10, 60, HCM, "vi")).toBe(
      "Thứ 4, 18 thg 11, 2026, 10:00 – 11:00 (GMT+07:00)"
    )
  })

  it("names the end day when a vi slot crosses midnight", () => {
    expect(formatSlotTimeRange(slot("2026-11-18T16:30:00.000Z"), 60, HCM, "vi")).toBe(
      "23:30 – Thứ 5, 19 thg 11 00:30"
    )
  })
})
