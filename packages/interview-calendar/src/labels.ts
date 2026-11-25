export type WeekCalendarLabels = {
  calendar: string
  today: string
  previousWeek: string
  nextWeek: string
  allDay: string
  interview: string
  conflicts: string
  busy: string
  noTitle: string
  deleteSlot: string
  yourNewTime: string
  proposed: string
}

export const defaultWeekCalendarLabels: WeekCalendarLabels = {
  calendar: "Interview calendar",
  today: "Today",
  previousWeek: "Previous week",
  nextWeek: "Next week",
  allDay: "All day",
  interview: "Interview",
  conflicts: "Conflicts with your calendar",
  busy: "Busy",
  noTitle: "(No title)",
  deleteSlot: "Remove interview time",
  yourNewTime: "Your new time",
  proposed: "Proposed",
}
