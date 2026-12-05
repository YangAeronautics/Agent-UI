export type CatalogImportItem = {
  id: string
  name: string
  kind: "skill" | "agent"
  sourcePath: string
  change: "add" | "update" | "unchanged" | "blocked"
  warnings: readonly string[]
  before?: string
  after?: string
}

export type CatalogImportPlan = {
  /** Opaque server-issued identifier. The consumer must revalidate it before writing. */
  id: string
  source: string
  commit: string
  license: string
  items: readonly CatalogImportItem[]
}

export function selectedImportIds(plan: CatalogImportPlan, selected: readonly string[]): string[] {
  const ids = new Set(selected)
  return [...new Set(plan.items.filter(item => ids.has(item.id) && (item.change === "add" || item.change === "update")).map(item => item.id))]
}
