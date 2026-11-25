# @uc/interview-calendar

Week calendar (7 columns of 15-minute cells) for scheduling an interview, shared by the HR modal in
`uc-ats-react-app` (`mode="recruiter"`) and the candidate page in `uc-frontend-nextjs-v1` (`mode="candidate"`).
It is props-only (never fetches), keeps the interview-slot rules in `interviewSlot` (15-minute step, no past,
busy-time conflicts, time zones) and registers dayjs `utc` + `timezone` itself.

```tsx
import { WeekCalendar, defaultWeekCalendarLabels } from "@uc/interview-calendar"

<WeekCalendar
  mode="candidate"
  timeZone="Asia/Ho_Chi_Minh"
  durationMin={60}
  slot={slot}
  busy={busy}
  weekAnchor={weekAnchor}
  onWeekChange={setWeekAnchor}
  onSlotChange={setSlot}
  labels={{ busy: t("busy"), today: t("today") }} // optional, English by default
/>
```

All texts live in `WeekCalendarLabels`; pass any subset via `labels`. Peer dependencies: `react`, `react-dom`
(>=18), `@mui/material` (^5), `@emotion/react`, `@emotion/styled` (^11), `dayjs` (^1.11). The component uses the
host app's MUI theme (palette `primary`, `warning`, `grey`, `divider`, `action.hover`).
