/**
 * 科研市场的数据契约与适配器接口。
 *
 * 市场部分对应社区仓库 `YangAeronautics/werden-science-community`（`registry.json` schemaVersion 2）
 * 与 Werden-Science bridge 的 `community/*`、`agents/*`、`skills/*`、`plugins/*` 路由；
 * 创造工坊部分对应 `market/*` 路由里的本地 `workshop/` 草稿包。
 * 使用方实现 `ResearchMarketClient` 接上真实后端；画廊演示用内存假数据实现同一接口。
 */

export type ResearchMarketMode = "all" | "market" | "workshop"
export type ResearchMarketSection = "agents" | "skills" | "plugins" | "workshop"
export type CommunityItemKind = "agent" | "skill" | "plugin"

export const COMMUNITY_REPO = "YangAeronautics/werden-science-community"
export const COMMUNITY_CONTRIBUTING_URL = `https://github.com/${COMMUNITY_REPO}/blob/main/CONTRIBUTING.md`

/* ---------- 市场：社区仓库条目 ---------- */

/** `registry.json` 里的一条。 */
export interface CommunityItem {
  readonly kind: CommunityItemKind
  readonly id: string
  readonly version: string
  readonly name: string
  readonly description: string
  readonly license: string
  readonly publisher: string
  readonly sha256: string
  readonly bytes: number
  readonly path: string
}

/** 本机已安装的 Skill（`skills/local-list`）。 */
export interface LocalSkill {
  readonly id: string
  readonly description: string
}

/** 宿主已发现的插件（`catalog/plugins-and-mcps` 里 kind 为 plugin 的行）。 */
export interface HostPlugin {
  readonly id: string
  readonly name: string
  readonly status: "available" | "unavailable"
  readonly hostStatus: string | null
}

export interface MarketFinding {
  readonly code: string
  readonly message: string
  readonly severity: "error" | "warning"
}

export interface MarketPublisher {
  readonly id: string
  readonly displayName: string
}

export interface AgentImportPreview {
  readonly kind: "agent"
  readonly manifest: {
    readonly id: string
    readonly name: string
    readonly version: string
    readonly license: string
    readonly description: string
    readonly entryAgentId: string
    readonly publisher: MarketPublisher
    readonly permissions: {
      readonly dataScopes: readonly string[]
      readonly write: string
      readonly network: string
      readonly subprocess: boolean
      readonly credentials: readonly string[]
    }
    readonly dependencies: {
      readonly skills: readonly string[]
      readonly plugins: readonly string[]
      readonly mcp: readonly string[]
    }
  }
  readonly agents: readonly { readonly id: string; readonly name: string; readonly role: string }[]
  readonly findings: readonly MarketFinding[]
  readonly canConfirm: boolean
  readonly previewToken?: string
  /** 与本机已有智能体冲突的 id。非空时必须选择重命名才能导入。 */
  readonly conflicts?: readonly string[]
  readonly sha256?: string
}

export interface SkillImportPreview {
  readonly kind: "skill"
  readonly manifest: {
    readonly id: string
    readonly name: string
    readonly version: string
    readonly license: string
    readonly description: string
    readonly publisher: MarketPublisher
  }
  /** SKILL.md 正文。 */
  readonly content: string
  readonly sha256: string
  readonly bytes: number
  readonly findings: readonly MarketFinding[]
  readonly canConfirm: boolean
  readonly previewToken?: string
  readonly conflicts?: readonly string[]
  /** 上传预览时返回的投稿包，供下载后提交到社区仓库。 */
  readonly archiveBase64?: string
  readonly filename?: string
}

export type MarketImportPreview = AgentImportPreview | SkillImportPreview

export interface PluginManifestPreview {
  readonly manifest: {
    readonly id: string
    readonly name: string
    readonly version: string
    readonly license: string
    readonly description: string
  }
  /** 在社区仓库里的投稿路径。 */
  readonly path: string
  /** 规范化后的清单 JSON。 */
  readonly content: string
  readonly canConfirm: boolean
  readonly findings: readonly MarketFinding[]
}

export interface SkillUploadMeta {
  publisherId: string
  publisherName: string
  version: string
  license: string
}

export const UPLOAD_LICENSES = ["MIT", "Apache-2.0", "BSD-3-Clause", "CC-BY-4.0", "CC0-1.0"] as const

/* ---------- 创造工坊：本地 workshop/ 草稿包 ---------- */

export interface WorkshopDatasetSummary {
  readonly id: string
  readonly name: string
  readonly containsHumanOrPrivateData: boolean
}

export interface WorkshopPackPreview {
  readonly meta: {
    readonly id: string
    readonly name: string
    readonly version: string
    readonly author: string
    readonly license: string
    readonly summary: string
  }
  readonly manifestSha256: string
  /** 数据集只随工坊草稿包装到本机；社区仓库暂不分发数据集。 */
  readonly datasets: readonly WorkshopDatasetSummary[]
  readonly agents: readonly {
    readonly id: string
    readonly name: string
    readonly depthHint: "L1" | "L2"
    readonly readOnlyAuditor: boolean
    readonly effectiveDefaultPermission: string
  }[]
  readonly skills: readonly { readonly id: string; readonly name: string }[]
}

export interface WorkshopPack {
  readonly slug: string
  readonly valid: boolean
  readonly error?: string
  readonly preview?: WorkshopPackPreview
}

export interface WorkshopInstallPreview {
  readonly slug: string
  readonly preview: WorkshopPackPreview
  readonly runtimes: {
    readonly python: { readonly available: boolean; readonly version: string | null }
    readonly rscript: { readonly available: boolean; readonly version: string | null }
  }
}

export interface WorkshopInstallResult {
  readonly installedDatasets: readonly string[]
  readonly installedSkills: readonly string[]
  readonly installedAgents: readonly string[]
}

export interface WorkshopExportReceipt {
  readonly packId: string
  readonly sha256: string
  readonly byteLength: number
  readonly zipPath: string
  /** 社区仓库里的投稿路径，`packages/<发布者>/<id>/<版本>/`。 */
  readonly communityPath: string
  readonly pr: {
    readonly status: "not_requested" | "credentials_missing" | "created" | "failed"
    readonly url?: string
    readonly reason: string | null
  }
}

/* ---------- 适配器 ---------- */

/**
 * 市场后端适配器。每个方法失败时抛出带可读 `message` 的错误，组件会原样显示。
 * `signal` 用于取消过期请求；实现方应把它透传给网络层。
 */
export interface ResearchMarketClient {
  /** 社区索引；失败时组件显示降级，但仍展示本机与宿主数据。 */
  searchCommunity(input: { query: string }, signal?: AbortSignal): Promise<readonly CommunityItem[]>
  localSkills(signal?: AbortSignal): Promise<readonly LocalSkill[]>
  hostPlugins(signal?: AbortSignal): Promise<readonly HostPlugin[]>
  previewCommunity(item: Pick<CommunityItem, "kind" | "id" | "version" | "sha256">): Promise<MarketImportPreview>
  confirmAgentImport(input: { previewToken: string; conflict: "rename" | "reject" }): Promise<{ entryAgentId: string; agentNames: readonly string[] }>
  confirmSkillImport(input: { previewToken: string }): Promise<{ installed: string; version: string }>
  /** 下载社区条目原件（zip，或插件的清单 JSON）。返回 base64 与文件名。 */
  downloadCommunity(item: Pick<CommunityItem, "id" | "version" | "sha256">): Promise<{ filename: string; mime: string; base64: string }>
  previewSkillUpload(input: { content: string } & SkillUploadMeta): Promise<SkillImportPreview>
  previewPluginUpload(input: { content: string }): Promise<PluginManifestPreview>

  workshopPacks(signal?: AbortSignal): Promise<readonly WorkshopPack[]>
  previewWorkshopInstall(input: { slug: string }): Promise<WorkshopInstallPreview>
  confirmWorkshopInstall(input: { slug: string }): Promise<WorkshopInstallResult>
  exportWorkshopPack(input: { slug: string; createPullRequest: boolean }): Promise<WorkshopExportReceipt>
}

/* ---------- 纯函数 ---------- */

export function formatMarketBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function matches(q: string, ...fields: readonly string[]): boolean {
  return !q || fields.some((f) => f.toLowerCase().includes(q))
}

/** 社区 id 形如 `community/<publisher>/<name>`；本机 Skill 只记最后一段。 */
export function communityShortId(id: string): string {
  return id.split("/").at(-1) ?? id
}

export function filterCommunity(
  items: readonly CommunityItem[],
  kind: CommunityItemKind,
  query: string,
): CommunityItem[] {
  const q = query.trim().toLowerCase()
  return items.filter(
    (item) => item.kind === kind && matches(q, item.name, item.description, item.publisher, item.license, item.id),
  )
}

export function filterLocalSkills(skills: readonly LocalSkill[], community: readonly CommunityItem[], query: string): LocalSkill[] {
  const q = query.trim().toLowerCase()
  const fromCommunity = new Set(community.filter((c) => c.kind === "skill").map((c) => communityShortId(c.id)))
  // 社区里已有对应条目的本机 Skill 由社区卡片显示「已安装」，这里只列本机独有的。
  return skills.filter((s) => !fromCommunity.has(s.id) && matches(q, s.id, s.description))
}

export function filterHostPlugins(plugins: readonly HostPlugin[], query: string): HostPlugin[] {
  const q = query.trim().toLowerCase()
  return plugins.filter((p) => matches(q, p.name, p.id))
}

/** 社区仓库的投稿目录。 */
export function communityPackagePath(publisherId: string, id: string, version: string): string {
  return `packages/${publisherId}/${communityShortId(id)}/${version}/`
}
