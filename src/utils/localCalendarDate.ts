/**
 * Calendar date in the user's local timezone as YYYY-MM-DD.
 * Matches how scheduled daily doses are keyed (each user's "today" in the app).
 */
export function formatLocalDateKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
