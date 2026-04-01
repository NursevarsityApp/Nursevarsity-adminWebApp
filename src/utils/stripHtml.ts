/**
 * Convert HTML (or mixed text) to a single-line plain string for list/card previews.
 */
export function stripHtmlToPlainText(html: string): string {
  if (!html || typeof html !== 'string') return ''
  if (typeof document === 'undefined') {
    return html
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  }
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const text = doc.body.textContent ?? ''
  return text.replace(/\s+/g, ' ').trim()
}

export function plainTextExcerpt(source: string, maxLen: number): string {
  const plain = stripHtmlToPlainText(source)
  if (plain.length <= maxLen) return plain
  const cut = plain.slice(0, maxLen).trimEnd()
  return `${cut}…`
}
