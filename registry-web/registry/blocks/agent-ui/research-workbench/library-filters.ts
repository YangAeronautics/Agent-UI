import type { SentenceItem } from "./library-contract"

export function filterSentences(
  items: SentenceItem[],
  section: string,
  intent: string,
  query: string,
) {
  const needle = query.trim().toLowerCase()
  return items.filter(
    (item) =>
      (!section || item.section === section) &&
      (!intent || item.intent === intent) &&
      `${item.text} ${item.source}`.toLowerCase().includes(needle),
  )
}
