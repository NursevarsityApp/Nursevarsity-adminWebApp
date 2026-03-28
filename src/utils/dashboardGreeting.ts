/** Localized weekday + date, e.g. "Thursday, August 22, 2024" */
export function formatDashboardLongDate(d: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(d)
}

export function greetingPhrase(hour: number = new Date().getHours()): string {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function firstNameFromFullName(name: string | undefined | null): string {
  if (!name?.trim()) return 'there'
  return name.trim().split(/\s+/)[0] ?? 'there'
}
