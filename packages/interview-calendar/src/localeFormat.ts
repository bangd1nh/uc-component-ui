/** `en` (or no locale) keeps the dayjs output the app always had; any other locale goes through Intl. */
export const usesIntl = (locale?: string): locale is string =>
  Boolean(locale) && !/^en(-|$)/i.test(locale as string)

const intl = (
  instant: Date,
  timeZone: string,
  locale: string,
  options: Intl.DateTimeFormatOptions
): string => new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(instant)

/** `Th 4, 18 thg 11, 2026` */
export const intlDate = (instant: Date, timeZone: string, locale: string): string =>
  intl(instant, timeZone, locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  })

/** `Th 4, 19 thg 11` */
export const intlDayMonth = (instant: Date, timeZone: string, locale: string): string =>
  intl(instant, timeZone, locale, { weekday: "short", day: "numeric", month: "short" })

/** `10:00` (24-hour). */
export const intlTime = (instant: Date, timeZone: string, locale: string): string =>
  intl(instant, timeZone, locale, { hour: "2-digit", minute: "2-digit", hour12: false })

/** Column header: weekday short + day of month, e.g. `Th 2 30`. */
export const intlColumnHeader = (instant: Date, timeZone: string, locale: string): string =>
  `${intl(instant, timeZone, locale, { weekday: "short" })} ${intl(instant, timeZone, locale, { day: "numeric" })}`

/** Week title: `30 thg 11 – 6 thg 12, 2026`. */
export const intlWeekTitle = (first: Date, last: Date, timeZone: string, locale: string): string =>
  `${intl(first, timeZone, locale, { day: "numeric", month: "short" })} – ${intl(last, timeZone, locale, { day: "numeric", month: "short", year: "numeric" })}`

/** Hour axis label. */
export const intlHour = (instant: Date, timeZone: string, locale: string): string =>
  intl(instant, timeZone, locale, { hour: "2-digit", minute: "2-digit", hour12: false })
