import dayjs from "dayjs"
import timezone from "dayjs/plugin/timezone.js"
import utc from "dayjs/plugin/utc.js"

// Registered once here; import dayjs from this file wherever a time zone is involved.
dayjs.extend(utc)
dayjs.extend(timezone)

export default dayjs
