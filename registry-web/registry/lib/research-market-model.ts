/**
 * 科研市场的数据契约与适配器接口。
 *
 * 字段与 Werden-Science `packages/core/bridge/src/market-routes.ts` 的 `market/*` 路由回包一一对应，
 * 由使用方实现 `ResearchMarketClient` 接上真实后端；画廊演示用内存假数据实现同一接口。
 */

export type ResearchMarketMode = "all" | "market" | "workshop"
export type ResearchMarketSection = "datasets" | "agents" | "skills" | "workshop"
export type ResearchMarketItemSource = "market" | "workshop" | "installed-dataset"

export interface MarketDatasetSummary {
  readonly id: string
  readonly name: string
  readonly category: string
  readonly sizeLabel: string
  readonly license: string
  readonly containsHumanOrPrivateData: boolean
  readonly summary: string
  readonly fileCount: number
  readonly cliCount?: number
}

export interface MarketPackAgent {
  readonly id: string
  readonly name: string
  readonly role: string
  readonly depthHint: "L1" | "L2"
  readonly readOnlyAuditor: boolean
}

export interface MarketPackSkill {
  readonly id: string
  readonly name: string
  readonly description: string
}

export interface MarketPack {
  readonly packId: string
  readonly name: string
  readonly version: string
  readonly author: string
  readonly license: string
  readonly category: string
  readonly summary: string
  readonly tags: readonly string[]
  readonly manifestSha256: string
  readonly datasets: readonly MarketDatasetSummary[]
  readonly agents: readonly MarketPackAgent[]
  readonly skills: readonly MarketPackSkill[]
}

export interface MarketPackPreview {
  readonly meta: {
    readonly id: string
    readonly name: string
    readonly version: string
    readonly author: string
    readonly license: string
    readonly category: string
    readonly summary: string
  }
  readonly manifestSha256: string
  readonly datasets: readonly MarketDatasetSummary[]
  readonly agents: readonly (MarketPackAgent & {
    readonly effectiveDefaultPermission: string
    readonly skills: readonly string[]
  })[]
  readonly skills: readonly MarketPackSkill[]
}

export interface WorkshopPack {
  readonly slug: string
  readonly valid: boolean
  readonly error?: string
  readonly preview?: MarketPackPreview
}

export interface MarketCatalog {
  readonly repo: string
  readonly packs: readonly MarketPack[]
  readonly installedDatasets: readonly MarketDatasetSummary[]
  readonly installedState: {
    readonly datasets: readonly string[]
    readonly agents: readonly string[]
    readonly skills: readonly string[]
  }
  readonly workshopPacks: readonly WorkshopPack[]
  readonly degraded: boolean
  readonly reason: string | null
}

export interface MarketItemDetail {
  readonly id: string
  readonly packId?: string
  readonly source: ResearchMarketItemSource
  readonly title?: string
  readonly summary?: string
  readonly category?: string
  readonly license?: string
  readonly sizeLabel?: string
  readonly containsHumanOrPrivateData?: boolean
  readonly readme: string
  readonly cliUsage: string
  readonly files: readonly { readonly path: string; readonly sizeBytes: number; readonly role: string }[]
}

export interface MarketInstallPreview {
  readonly source: "market" | "workshop"
  readonly packId: string
  readonly repo: string
  readonly preview: MarketPackPreview
  readonly runtimes: {
    readonly python: { readonly available: boolean; readonly version: string | null }
    readonly rscript: { readonly available: boolean; readonly version: string | null }
  }
}

export interface MarketInstallResult {
  readonly packId: string
  readonly installedDatasets: readonly string[]
  readonly installedSkills: readonly string[]
  readonly installedAgents: readonly string[]
}

export interface MarketAttachResult {
  readonly objectId: string
  readonly title: string
  readonly datasetPath: string
}

export interface MarketExportReceipt {
  readonly packId: string
  readonly sha256: string
  readonly byteLength: number
  readonly zipPath: string
  readonly catalogEntryPath: string
  readonly pr: {
    readonly status: "not_requested" | "credentials_missing" | "created" | "failed"
    readonly url?: string
    readonly degraded: boolean
    readonly reason: string | null
  }
}

/** 市场后端适配器。每个方法失败时抛出带可读 `message` 的错误，组件会原样显示。 */
export interface ResearchMarketClient {
  catalog(input: { repo: string }): Promise<MarketCatalog>
  itemDetail(input: {
    source: ResearchMarketItemSource
    id: string
    datasetId?: string
    repo: string
  }): Promise<MarketItemDetail>
  previewInstall(input: { source: "market" | "workshop"; packId: string; repo: string }): Promise<MarketInstallPreview>
  confirmInstall(input: {
    source: "market" | "workshop"
    packId: string
    reviewedPermissions: true
    repo: string
  }): Promise<MarketInstallResult>
  attachDataset(input: {
    datasetId: string
    topicId: string
    packId?: string
    source?: ResearchMarketItemSource
    repo: string
  }): Promise<MarketAttachResult>
  exportPack(input: { packId: string; createGithubPr: boolean; repo: string }): Promise<MarketExportReceipt>
}

export const DEFAULT_MARKET_REPO = "YangAeronautics/werden-science-agents"

export function formatMarketBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function matches(q: string, ...fields: readonly string[]): boolean {
  return !q || fields.some((f) => f.toLowerCase().includes(q))
}

export interface MarketDatasetCard extends MarketDatasetSummary {
  readonly packId: string
  readonly source: ResearchMarketItemSource
  readonly installed: boolean
}

/** 合并市场包、工坊草稿与已安装数据集，按 id 去重（市场优先）。 */
export function collectDatasetCards(catalog: MarketCatalog | null, query: string): MarketDatasetCard[] {
  const q = query.trim().toLowerCase()
  const map = new Map<string, MarketDatasetCard>()
  const installedIds = new Set(catalog?.installedState.datasets ?? [])
  for (const pack of catalog?.packs ?? []) {
    for (const ds of pack.datasets) {
      map.set(ds.id, { ...ds, packId: pack.packId, source: "market", installed: installedIds.has(ds.id) })
    }
  }
  for (const wp of catalog?.workshopPacks ?? []) {
    if (!wp.valid || !wp.preview) continue
    for (const ds of wp.preview.datasets) {
      if (!map.has(ds.id)) {
        map.set(ds.id, { ...ds, packId: wp.slug, source: "workshop", installed: installedIds.has(ds.id) })
      }
    }
  }
  for (const inst of catalog?.installedDatasets ?? []) {
    if (!map.has(inst.id)) {
      map.set(inst.id, { ...inst, packId: inst.id, source: "installed-dataset", installed: true })
    }
  }
  return [...map.values()].filter((d) => matches(q, d.name, d.id, d.category, d.summary))
}

export function collectAgentTeams(catalog: MarketCatalog | null, query: string): MarketPack[] {
  const q = query.trim().toLowerCase()
  return (catalog?.packs ?? []).filter(
    (pack) =>
      pack.agents.length > 0 &&
      (matches(q, pack.name, pack.packId, pack.summary) || pack.agents.some((a) => matches(q, a.name))),
  )
}

export interface MarketSkillCard extends MarketPackSkill {
  readonly packId: string
  readonly packName: string
  readonly installed: boolean
}

export function collectSkillCards(catalog: MarketCatalog | null, query: string): MarketSkillCard[] {
  const q = query.trim().toLowerCase()
  const installed = new Set(catalog?.installedState.skills ?? [])
  const out: MarketSkillCard[] = []
  for (const pack of catalog?.packs ?? []) {
    for (const sk of pack.skills) {
      if (matches(q, sk.name, sk.id, sk.description)) {
        out.push({ ...sk, packId: pack.packId, packName: pack.name, installed: installed.has(sk.id) })
      }
    }
  }
  return out
}
