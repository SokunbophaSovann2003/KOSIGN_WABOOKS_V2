/**
 * Shared default for list/report filter date-range pickers.
 *
 * Every "date rank" (Start ~ End range filter) across the app defaults to the
 * last N days, anchored to today: End = today, Start = today − N days.
 * Keeping this in one place means all filter toolbars start on the same window.
 *
 * Note: this anchors to the real "today". Because prototype mock data can be
 * older than 30 days, a screen may load empty until its mock data is refreshed.
 */
export function lastNDaysRange(days = 30): { fromIso: string; toIso: string } {
  const to = new Date()
  const from = new Date(to)
  from.setDate(from.getDate() - days)
  return { fromIso: from.toISOString(), toIso: to.toISOString() }
}

/** Convenience: the canonical last-30-days default range. */
export const DEFAULT_FILTER_RANGE = lastNDaysRange(30)
