import type { ReactNode } from "react"

export const libraryViews = [
  { id: "papers", label: "论文库" },
  { id: "materials", label: "图表素材" },
  { id: "sentences", label: "文字原句" },
  { id: "experiments", label: "实验指标" },
] as const
export type LibraryView = (typeof libraryViews)[number]["id"]
export interface SentenceItem {
  id: string
  text: string
  source: string
  section: string
  intent: string
}
export interface MetricItem {
  id: string
  title: string
  value: string
  source: string
}
export type IngestStage =
  | "queued"
  | "parsing"
  | "deriving"
  | "embedding"
  | "ready"
  | "degraded"
  | "failed"
  | "paused"
export interface IngestJob {
  sourceId: string
  title: string
  stage: IngestStage
  parseDone: boolean
  deriveDone: boolean
  embedDone: boolean
  extractor?: string
  errorCode?: string
}
export interface IngestSnapshot {
  running: boolean
  paused: boolean
  done: number
  total: number
  jobs: IngestJob[]
  mineruChannel?: string
}
export type IngestAction =
  | { action: "scan" | "pause" | "resume" | "retry-failed" }
  | { action: "retry-one" | "prioritize"; sourceId: string }
export interface LibraryData {
  /** Preserve host-specific readers and editors within the shared view frame. */
  renderView?: (view: LibraryView, query: string) => ReactNode
  sentences?: SentenceItem[]
  experiments?: MetricItem[]
  loading?: boolean
  feedback?: string
  onSearch?: (view: LibraryView, query: string) => void
  onOpenSentence?: (id: string) => void
  onUseSentence?: (id: string) => void
  onOpenExperiment?: (id: string) => void
  ingest?: IngestSnapshot
  onControl?: (action: IngestAction) => void
}
export type PackageId = "text" | "vision"
export interface PackageStatus {
  status: "missing" | "downloading" | "paused" | "ready" | "failed"
  received?: number
  total?: number
  bytesPerSecond?: number
  verified?: boolean
  reason?: string
}
export interface EnginePrefs {
  autoIngest: boolean
  allowCloudUpload: boolean
  mineruChannel: "auto" | "local" | "cloud"
  digupDownloadSource: "huggingface" | "hf-mirror" | "local"
  defaultModel: string
  visionModel: string
}
export type EngineCommand =
  | "speed"
  | "directory"
  | "reindex"
  | "probe-local"
  | "test-cloud"
export type PackageAction = "download" | "pause" | "resume" | "verify"
export type KeyName = "mineruApiKey" | "visionApiKey"
export interface ModelSettingsData {
  prefs?: Partial<EnginePrefs>
  credentials?: Partial<
    Record<KeyName, { configured: boolean; maskedHint?: string }>
  >
  packages?: Partial<Record<PackageId, PackageStatus>>
  runtime?: string
  hardware?: string
  directory?: string
  indexedFigures?: number
  indexedTexts?: number
  models?: Array<{ id: string; label: string }>
  feedback?: string
  onPreferences?: (patch: Partial<EnginePrefs>) => void
  onCredential?: (name: KeyName, value: string | null) => void
  onPackage?: (id: PackageId, action: PackageAction) => void
  onCommand?: (command: EngineCommand) => void
}
