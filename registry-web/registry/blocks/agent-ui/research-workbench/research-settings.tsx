"use client"

import * as React from "react"
import {
  AlertTriangleIcon,
  BookCheckIcon,
  BotIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  DatabaseIcon,
  FileCheck2Icon,
  FolderTreeIcon,
  GaugeIcon,
  HardDriveIcon,
  NetworkIcon,
  PaletteIcon,
  PencilLineIcon,
  PlusIcon,
  PuzzleIcon,
  RefreshCwIcon,
  SettingsIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserRoundIcon,
  WalletIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { EngineSettings, ModelRoutingSettings } from "./model-settings"
import { cn } from "@/registry/lib/utils"
import { Alert, AlertDescription, AlertTitle } from "@/registry/ui/alert"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Input } from "@/registry/ui/input"
import { Progress } from "@/registry/ui/progress"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui/select"
import { Switch } from "@/registry/ui/switch"
import { Textarea } from "@/registry/ui/textarea"
import { PortalContainerProvider } from "../../../ui/portal-container"

import {
  PathCopyChip,
  ReadinessBadge,
  SectionLabel,
  SegmentedSetting,
  ServiceAccordionCard,
  SettingsCard,
  SettingsRow,
  StatusDot,
} from "./settings-primitives"
import { researchContributionViews } from "./research-types"
import type {
  DiagnosticsRecheckOutcome,
  Readiness,
  RecheckDiagnosticsHandler,
  ResearchAgent,
  ResearchAgentTone,
  ResearchDiagnostics,
  ResearchDensity,
  ResearchDossierMetrics,
  ResearchPreferences,
  ResearchReadingScale,
  ResearchSettingsProps,
  ResearchSettingsTab,
  ResearchSkin,
  ResearchTopic,
  ResearcherProfileData,
} from "./research-types"

const NAV_GROUPS: Array<{
  label: string
  items: Array<{ id: string; label: string; icon: LucideIcon }>
}> = [
  {
    label: "个人与界面",
    items: [
      { id: "profile", label: "研究者档案", icon: UserRoundIcon },
      { id: "appearance", label: "外观与阅读", icon: PaletteIcon },
    ],
  },
  {
    label: "科研工作流与引擎",
    items: [
      { id: "workflow", label: "科研偏好与严谨度", icon: SettingsIcon },
      { id: "models", label: "模型路由", icon: SparklesIcon },
      { id: "engines", label: "文献解析与检索", icon: NetworkIcon },
    ],
  },
  {
    label: "底座与诊断",
    items: [{ id: "storage", label: "数据仓与环境诊断", icon: DatabaseIcon }],
  },
]

const PAGE_TITLES: Record<ResearchSettingsTab, string> = {
  account: "Werden 云账号与充值",
  profile: "研究者档案",
  appearance: "外观与阅读",
  workflow: "科研偏好与严谨度",
  models: "模型路由",
  engines: "文献解析与检索",
  storage: "数据仓与环境诊断",
}

const TAB_HINTS: Partial<Record<ResearchSettingsTab, string>> = {
  account: "云钱包余额、兑换码与支付渠道",
  profile: "跨课题画像与 AI 辅助声明",
  appearance: "皮肤、明暗与动效",
  workflow: "证据纪律、协作策略与写作体例",
  models: "对话与任务模型路由",
  engines: "版面解析、语义检索与学术源",
  storage: "唯一数据根与服务自检",
}

function formatSettingsYuan(microCny: number | undefined | null): string {
  const value = typeof microCny === "number" && Number.isFinite(microCny) ? microCny : 0
  return `¥${(value / 1_000_000).toFixed(2)}`
}

const ACADEMIC_STAGES: ResearcherProfileData["academicStage"][] = [
  "本科生",
  "硕士研究生",
  "博士研究生",
  "青年学者",
]

const DEFAULT_PREFERENCES: ResearchPreferences = {
  auditBeforeReportWrite: true,
  defaultPageCitations: true,
  notifyApprovals: true,
  notifyLongTasks: true,
  notifySound: false,
  reducedMotion: false,
  readingScale: "normal",
  canvasCreatePolicy: "propose",
  citationStyle: "apa",
}

const TONE_BAR_BG: Record<ResearchAgentTone, string> = {
  1: "bg-chart-1",
  2: "bg-chart-2",
  3: "bg-chart-3",
  4: "bg-chart-4",
  5: "bg-chart-5",
}

/** 15 套常见期刊/会议版面预设；供绘图与写作分身读取默认值。 */
const JOURNAL_PRESETS: Array<{ id: string; label: string; group: string }> = [
  { id: "nature", label: "Nature 单栏 / 双栏", group: "综合顶刊" },
  { id: "science", label: "Science", group: "综合顶刊" },
  { id: "cell", label: "Cell Press", group: "综合顶刊" },
  { id: "pnas", label: "PNAS", group: "综合顶刊" },
  { id: "lancet", label: "The Lancet", group: "医学" },
  { id: "nejm", label: "NEJM", group: "医学" },
  { id: "ieee", label: "IEEE Transactions", group: "工程与计算" },
  { id: "acm", label: "ACM 双栏", group: "工程与计算" },
  { id: "neurips", label: "NeurIPS", group: "工程与计算" },
  { id: "icml", label: "ICML", group: "工程与计算" },
  { id: "iclr", label: "ICLR", group: "工程与计算" },
  { id: "cvpr", label: "CVPR", group: "工程与计算" },
  { id: "chi", label: "ACM CHI", group: "工程与计算" },
  { id: "elsevier", label: "Elsevier 通用", group: "通用模板" },
  { id: "springer-lncs", label: "Springer LNCS", group: "通用模板" },
]

/** 色盲与灰阶安全的科研色板，色块仅供预览。 */
const PLOT_PALETTES: Array<{ id: string; label: string; swatches: string[] }> = [
  { id: "okabe-ito", label: "Okabe-Ito", swatches: ["oklch(0.62 0.16 45)", "oklch(0.72 0.14 210)", "oklch(0.72 0.16 140)", "oklch(0.80 0.14 90)", "oklch(0.55 0.14 300)"] },
  { id: "tol-bright", label: "Tol Bright", swatches: ["oklch(0.66 0.19 45)", "oklch(0.70 0.14 215)", "oklch(0.70 0.17 140)", "oklch(0.82 0.13 95)", "oklch(0.58 0.16 330)"] },
  { id: "tol-muted", label: "Tol Muted", swatches: ["oklch(0.60 0.10 45)", "oklch(0.62 0.08 215)", "oklch(0.62 0.10 140)", "oklch(0.72 0.09 95)", "oklch(0.55 0.10 330)"] },
  { id: "viridis", label: "Viridis", swatches: ["oklch(0.35 0.11 280)", "oklch(0.48 0.12 250)", "oklch(0.58 0.12 200)", "oklch(0.70 0.14 140)", "oklch(0.86 0.16 95)"] },
  { id: "cividis", label: "Cividis", swatches: ["oklch(0.28 0.05 265)", "oklch(0.42 0.06 250)", "oklch(0.58 0.07 190)", "oklch(0.72 0.10 110)", "oklch(0.88 0.14 95)"] },
  { id: "grayscale", label: "灰阶安全", swatches: ["oklch(0.30 0 0)", "oklch(0.45 0 0)", "oklch(0.60 0 0)", "oklch(0.75 0 0)", "oklch(0.88 0 0)"] },
]

const CITATION_STYLES: Array<{ id: ResearchPreferences["citationStyle"]; label: string }> = [
  { id: "apa", label: "APA" },
  { id: "ieee", label: "IEEE" },
  { id: "gbt7714", label: "GB/T 7714" },
  { id: "bibtex", label: "BibTeX" },
]

const READING_SCALES: Array<{ id: ResearchReadingScale; label: string }> = [
  { id: "small", label: "小" },
  { id: "normal", label: "标准" },
  { id: "large", label: "大" },
]

/** 三套皮肤的微缩骨架样本（OKLCH 静态样本，明暗各自一套，不跟随外层翻转）。 */
const SKIN_SAMPLE: Record<
  ResearchSkin,
  Record<"light" | "dark", { frame: string; stage: string; card: string; line: string; accent: string }>
> = {
  studio: {
    light: { frame: "oklch(0.94 0.004 260)", stage: "oklch(0.978 0.002 260)", card: "oklch(1 0 0)", line: "oklch(0.24 0.006 260)", accent: "oklch(0.55 0.22 263)" },
    dark: { frame: "oklch(0.165 0.004 260)", stage: "oklch(0.235 0.005 260)", card: "oklch(0.285 0.006 260)", line: "oklch(0.95 0.002 260)", accent: "oklch(0.62 0.21 260)" },
  },
  caffeine: {
    light: { frame: "oklch(0.932 0.010 72)", stage: "oklch(0.974 0.005 75)", card: "oklch(0.996 0.002 75)", line: "oklch(0.25 0.012 50)", accent: "oklch(0.4341 0.0392 41.99)" },
    dark: { frame: "oklch(0.20 0.008 55)", stage: "oklch(0.228 0.008 55)", card: "oklch(0.268 0.010 55)", line: "oklch(0.949 0.006 75)", accent: "oklch(0.76 0.14 72)" },
  },
  mono: {
    light: { frame: "oklch(0.90 0 0)", stage: "oklch(0.965 0 0)", card: "oklch(1 0 0)", line: "oklch(0.18 0 0)", accent: "oklch(0.36 0 0)" },
    dark: { frame: "oklch(0.15 0 0)", stage: "oklch(0.22 0 0)", card: "oklch(0.27 0 0)", line: "oklch(0.92 0 0)", accent: "oklch(0.75 0 0)" },
  },
}

const SKIN_META: Array<{ id: ResearchSkin; title: string; hint: string }> = [
  { id: "studio", title: "Studio", hint: "理性科研蓝，层次清晰" },
  { id: "caffeine", title: "Caffeine", hint: "暖纸护眼，适合长文精读" },
  { id: "mono", title: "Mono", hint: "等宽线框，高对比无阴影" },
]

function formatCompactCount(value: number | null): string {
  if (value === null) return "未统计"
  if (value < 1_000) return String(value)
  if (value < 1_000_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`
  return `${(value / 1_000_000).toFixed(2).replace(/\.00$/, "")}M`
}

function SkinPreviewTile({
  skin,
  mode,
  title,
  hint,
  selected,
  onClick,
}: {
  skin: ResearchSkin
  mode: "light" | "dark"
  title: string
  hint: string
  selected: boolean
  onClick: () => void
}) {
  const palette = SKIN_SAMPLE[skin][mode]
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex cursor-pointer flex-col gap-2 rounded-xl border p-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
        selected
          ? "border-primary bg-card ring-2 ring-primary/20"
          : "border-border/80 bg-card/60 hover:bg-accent/40"
      )}
    >
      <span
        className="flex h-16 overflow-hidden rounded-lg border border-border/70 p-1 pl-0"
        style={{ background: palette.frame }}
      >
        <span className="w-5 shrink-0" style={{ background: palette.frame }} />
        <span
          className="flex flex-1 flex-col gap-1.5 rounded-md p-1.5"
          style={{ background: palette.stage }}
        >
          <span className="h-1.5 w-8 rounded-full opacity-85" style={{ background: palette.line }} />
          <span className="h-1.5 w-12 rounded-full opacity-40" style={{ background: palette.line }} />
          <span
            className="mt-auto flex h-4 items-center rounded-sm px-1.5"
            style={{ background: palette.card }}
          >
            <span className="h-1.5 w-6 rounded-full opacity-75" style={{ background: palette.accent }} />
          </span>
        </span>
      </span>
      <span className="flex items-start justify-between gap-1 px-0.5">
        <span className="flex min-w-0 flex-col">
          <span className="text-xs font-medium text-foreground">{title}</span>
          <span className="truncate text-xs text-muted-foreground">{hint}</span>
        </span>
        {selected ? <CheckIcon aria-hidden className="mt-0.5 size-3.5 shrink-0 text-primary" /> : null}
      </span>
    </button>
  )
}

function worst(readiness: Readiness[]): Readiness | undefined {
  if (readiness.includes("failed")) return "failed"
  if (readiness.some((item) => item !== "ready")) return "missing"
  return undefined
}

/** 页签左侧状态点：只有真正未就绪时才亮，避免变成装饰。 */
function tabIssue(
  diagnostics: ResearchDiagnostics | null | undefined,
  tab: ResearchSettingsTab
): Readiness | undefined {
  if (!diagnostics) return undefined
  const ids: Partial<Record<ResearchSettingsTab, string[]>> = {
    models: ["model", "vision"],
    engines: ["mineru", "digup"],
    storage: diagnostics.checks.map((check) => check.id),
  }
  const targets = ids[tab]
  if (!targets) return undefined
  return worst(
    diagnostics.checks.filter((check) => targets.includes(check.id)).map((check) => check.status)
  )
}

function buildDeclaration(
  profile: ResearcherProfileData,
  metrics: ResearchDossierMetrics | null | undefined
): string {
  const lines = [
    `# AI 辅助科研声明（草稿）`,
    "",
    `- 研究者：${profile.userName || "未填写"}${profile.institution ? `（${profile.institution}）` : ""}`,
    `- 学术阶段：${profile.academicStage}`,
    `- 生成时间：${new Date().toISOString().slice(0, 10)}`,
    "",
    "本声明由 Werden 科研工作台按真实运行账本聚合，供论文致谢 / 投稿声明参考：",
    "",
  ]
  if (metrics) {
    lines.push(
      `- 已核实原文锚点：${metrics.anchors.verified} 条（摘要降级 ${metrics.anchors.abstractOnly}，待对齐 ${metrics.anchors.stale}）`,
      `- 入库文献：${metrics.papersCount} 篇，其中已解析 ${metrics.parsedPapersCount} 篇`,
      `- 通过出处审计的交付物：${metrics.deliverablesCount} 件`,
      `- 累计科研 Token：${metrics.totalTokens === null ? "宿主未统计" : metrics.totalTokens}`
    )
  } else {
    lines.push("- 统计账本当前不可用，未获取任何数值。")
  }
  lines.push("", "所有结论均由研究者本人复核并对最终稿负责。")
  return lines.join("\n")
}

/**
 * Tab 1「研究者档案」：跨课题画像 + 可核查的人机科研贡献账本。
 * 所有数字来自 `<UserScienceRoot>/.werden` 事实账本；宿主未统计时如实留空。
 */
function ResearcherProfileSection({
  profile,
  onSaveProfile,
  metrics,
  topics,
  onCopyDeclaration,
}: {
  profile: ResearcherProfileData
  onSaveProfile: (next: ResearcherProfileData) => void
  metrics: ResearchDossierMetrics | null | undefined
  topics: ResearchTopic[]
  onCopyDeclaration: (text: string) => void
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState<ResearcherProfileData>(profile)
  const [tagInput, setTagInput] = React.useState("")
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null)

  React.useEffect(() => {
    setDraft(profile)
  }, [profile])

  const allNodes = topics.flatMap((topic) => topic.nodes)
  const stageCounts = [
    { key: "idea", label: "构想与选题", count: allNodes.filter((n) => n.kind === "idea").length, bar: "bg-chart-1" },
    { key: "survey", label: "文献与证据", count: allNodes.filter((n) => n.kind === "survey").length, bar: "bg-chart-2" },
    { key: "experiment", label: "实验与验证", count: allNodes.filter((n) => n.kind === "experiment").length, bar: "bg-chart-3" },
    {
      key: "manuscript",
      label: "成稿与汇报",
      count: allNodes.filter((n) => n.kind === "manuscript" || n.kind === "patent" || n.kind === "deck").length,
      bar: "bg-chart-4",
    },
  ]
  const totalStageNodes = stageCounts.reduce((acc, item) => acc + item.count, 0)
  const activityDays = metrics?.activityDays ?? []
  const maxRuns = Math.max(1, ...activityDays.map((day) => day.runs))
  const hoveredDay = hoverIdx !== null ? activityDays[hoverIdx] : undefined

  function addInterest() {
    const clean = tagInput.trim()
    if (!clean || draft.interests.includes(clean)) return
    setDraft((prev) => ({ ...prev, interests: [...prev.interests, clean] }))
    setTagInput("")
  }

  return (
    <div data-slot="research-settings-profile" className="flex flex-col gap-4">
      <section className="overflow-hidden rounded-2xl bg-muted">
        <div
          aria-hidden
          className="h-20 w-full"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in oklab, var(--chart-2) 32%, var(--card)), color-mix(in oklab, var(--chart-1) 18%, var(--card)), color-mix(in oklab, var(--chart-4) 16%, var(--card)))",
          }}
        />
        <div className="relative -mt-8 flex flex-col gap-3.5 px-5 pb-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <span
              aria-hidden
              className="flex size-14 items-center justify-center rounded-2xl border-2 border-card text-lg font-semibold text-primary-foreground shadow-xs"
              style={{
                background: "linear-gradient(135deg, var(--chart-2), var(--chart-3), var(--chart-4))",
              }}
            >
              {(editing ? draft.userName : profile.userName).slice(0, 1) || "研"}
            </span>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Badge variant="secondary">{topics.length} 个在研课题</Badge>
              {profile.revision !== undefined ? <Badge variant="outline">画像修订 v{profile.revision}</Badge> : null}
              {!editing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  data-slot="research-profile-edit"
                  onClick={() => setEditing(true)}
                >
                  <PencilLineIcon aria-hidden />
                  编辑画像
                </Button>
              ) : null}
            </div>
          </div>

          {editing ? (
            <div
              data-slot="research-profile-editor"
              className="grid gap-3 rounded-xl border border-border/70 bg-background p-3.5"
            >
              <div className="grid gap-3 @lg/settings-body:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  称呼 / 署名
                  <Input
                    value={draft.userName}
                    onChange={(event) => setDraft((prev) => ({ ...prev, userName: event.target.value }))}
                    placeholder="你的名字"
                  />
                </label>
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  所属机构 / 实验室（可选）
                  <Input
                    value={draft.institution ?? ""}
                    onChange={(event) => setDraft((prev) => ({ ...prev, institution: event.target.value }))}
                    placeholder="如：北京航空航天大学 · 气动热力学实验室"
                  />
                </label>
              </div>

              <div className="grid gap-1 text-xs font-medium text-muted-foreground">
                <span>学术阶段（决定小准解释的颗粒度）</span>
                <SegmentedSetting
                  ariaLabel="学术阶段"
                  value={draft.academicStage}
                  options={ACADEMIC_STAGES.map((stage) => ({ id: stage, label: stage }))}
                  onChange={(stage) => setDraft((prev) => ({ ...prev, academicStage: stage }))}
                />
              </div>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                当前研究主线与跨课题记忆提示（注入总控与各分身上下文）
                <Textarea
                  rows={2}
                  value={draft.headline}
                  onChange={(event) => setDraft((prev) => ({ ...prev, headline: event.target.value }))}
                  placeholder="描述正在攻关的方向、方法偏好与严谨度要求…"
                />
              </label>

              <div className="grid gap-1.5 text-xs font-medium text-muted-foreground">
                <span>长期关注关键词</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {draft.interests.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card px-2.5 py-0.5 text-xs text-foreground"
                    >
                      {tag}
                      <button
                        type="button"
                        aria-label={`移除关键词 ${tag}`}
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, interests: prev.interests.filter((item) => item !== tag) }))
                        }
                        className="cursor-pointer rounded-full p-0.5 text-muted-foreground hover:text-foreground"
                      >
                        <XIcon className="size-3" />
                      </button>
                    </span>
                  ))}
                  <div className="flex items-center gap-1">
                    <Input
                      value={tagInput}
                      onChange={(event) => setTagInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter") return
                        event.preventDefault()
                        addInterest()
                      }}
                      placeholder="新增关键词…"
                    />
                    <Button type="button" variant="outline" size="icon-sm" aria-label="添加关键词" onClick={addInterest}>
                      <PlusIcon aria-hidden />
                    </Button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setDraft(profile)
                    setEditing(false)
                  }}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  data-slot="research-profile-save"
                  disabled={!draft.userName.trim()}
                  onClick={() => {
                    onSaveProfile({
                      ...draft,
                      userName: draft.userName.trim(),
                      institution: (draft.institution ?? "").trim(),
                      headline: draft.headline.trim(),
                    })
                    setEditing(false)
                  }}
                >
                  保存研究者画像
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight text-card-foreground">{profile.userName}</h3>
                <Badge variant="outline">{profile.academicStage}</Badge>
                {profile.institution ? (
                  <span className="text-xs text-muted-foreground">{profile.institution}</span>
                ) : null}
              </div>
              <p className="text-sm/relaxed text-muted-foreground">
                {profile.headline || "尚未填写研究方向简介，点击右上角「编辑画像」补充后可由小准跨课题自动引用。"}
              </p>
              {profile.interests.length > 0 ? (
                <div className="mt-0.5 flex flex-wrap gap-1.5">
                  {profile.interests.map((tag) => (
                    <span key={tag} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3.5 rounded-2xl bg-muted p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-card-foreground">人机科研贡献与证据核验账本</h4>
            <p className="text-xs text-muted-foreground">
              统计自真实事实库与运行账本，支撑论文 AI 辅助声明复盘
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">实时聚合</Badge>
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-slot="research-declaration-copy"
              onClick={() => onCopyDeclaration(buildDeclaration(profile, metrics))}
            >
              复制 AI 辅助声明
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 @xl/settings-body:grid-cols-4">
          <div className="flex flex-col gap-1 rounded-xl bg-background px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <BookCheckIcon className="size-3.5 text-success" />
              已核实原文锚点
            </span>
            <span className="text-lg font-semibold tabular-nums text-card-foreground">
              {metrics ? metrics.anchors.verified : 0}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {metrics ? `摘要降级 ${metrics.anchors.abstractOnly} · 待对齐 ${metrics.anchors.stale}` : "尚无解析锚点"}
            </span>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-background px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <DatabaseIcon className="size-3.5 text-info" />
              入库与已解析文献
            </span>
            <span className="text-lg font-semibold tabular-nums text-card-foreground">
              {metrics ? `${metrics.parsedPapersCount} / ${metrics.papersCount}` : "0 / 0"}
            </span>
            <span className="truncate text-xs text-muted-foreground">跨课题去重共享 PDF 库</span>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-background px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <FileCheck2Icon className="size-3.5 text-chart-2" />
              定稿交付物
            </span>
            <span className="text-lg font-semibold tabular-nums text-card-foreground">
              {metrics ? metrics.deliverablesCount : 0}
            </span>
            <span className="truncate text-xs text-muted-foreground">通过出处审计的交付物</span>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-background px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <SparklesIcon className="size-3.5 text-chart-3" />
              累计科研 Token
            </span>
            <span className="text-lg font-semibold tabular-nums text-card-foreground">
              {formatCompactCount(metrics ? metrics.totalTokens : null)}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {metrics?.totalSessions != null ? `关联 ${metrics.totalSessions} 个真实会话` : "宿主未提供用量时如实留空"}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-xl bg-background/70 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-card-foreground">在研画布节点闭环分布（构想 → 证据 → 实验 → 成稿）</span>
            <span className="tabular-nums text-muted-foreground">共 {totalStageNodes} 个节点</span>
          </div>
          {totalStageNodes > 0 ? (
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
              {stageCounts.map((stage) =>
                stage.count > 0 ? (
                  <span
                    key={stage.key}
                    style={{ width: `${(stage.count / totalStageNodes) * 100}%` }}
                    className={cn("h-full", stage.bar)}
                  />
                ) : null
              )}
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2 text-xs @lg/settings-body:grid-cols-4">
            {stageCounts.map((stage) => (
              <div key={stage.key} className="flex items-center gap-1.5">
                <span className={cn("size-2 shrink-0 rounded-full", stage.bar)} />
                <span className="truncate text-muted-foreground">{stage.label}</span>
                <span className="ml-auto font-medium tabular-nums text-card-foreground">{stage.count}</span>
              </div>
            ))}
          </div>
        </div>

        {activityDays.length > 0 ? (
          <div className="grid gap-3 @xl/settings-body:grid-cols-2">
            <div className="flex flex-col justify-between gap-2 rounded-xl bg-background/70 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-card-foreground">近期科研运行轨迹</span>
                <span className="truncate text-xs tabular-nums text-muted-foreground">
                  {hoveredDay
                    ? `${hoveredDay.date} · ${hoveredDay.runs} 次运行${hoveredDay.verifiedCitations !== undefined ? ` · 核实 ${hoveredDay.verifiedCitations} 处引文` : ""}`
                    : `最近 ${activityDays.length} 个活跃日`}
                </span>
              </div>
              <div className="flex h-20 items-end gap-1 pt-2" onMouseLeave={() => setHoverIdx(null)}>
                {activityDays.map((day, idx) => {
                  const pct = day.runs === 0 ? 8 : Math.max(16, Math.round((day.runs / maxRuns) * 100))
                  return (
                    <button
                      key={day.date}
                      type="button"
                      aria-label={`${day.date} 运行 ${day.runs} 次`}
                      onMouseEnter={() => setHoverIdx(idx)}
                      onFocus={() => setHoverIdx(idx)}
                      className="flex h-full min-w-0 flex-1 cursor-pointer items-end outline-none"
                    >
                      <span
                        style={{ height: `${pct}%` }}
                        className={cn(
                          "block w-full rounded-sm transition-colors motion-reduce:transition-none",
                          day.runs === 0 ? "bg-muted" : hoverIdx === idx ? "bg-chart-2" : "bg-chart-3/80"
                        )}
                      />
                    </button>
                  )
                })}
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{activityDays[0]?.date}</span>
                <span>{activityDays[activityDays.length - 1]?.date}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl bg-background/70 p-3">
              <span className="text-xs font-medium text-card-foreground">专业分身协作明细</span>
              <div className="flex flex-col gap-2">
                {(metrics?.agentUsage ?? []).map((item, idx) => {
                  const tone = item.tone ?? (((idx % 5) + 1) as ResearchAgentTone)
                  const maxAgentRuns = Math.max(1, ...(metrics?.agentUsage ?? []).map((usage) => usage.runs))
                  return (
                    <div key={item.agentId} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-card-foreground">{item.name}</span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {item.runs} 次 · {formatCompactCount(item.tokens)} Token
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <span
                          style={{ width: `${Math.max(8, Math.round((item.runs / maxAgentRuns) * 100))}%` }}
                          className={cn("block h-full rounded-full", TONE_BAR_BG[tone])}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>尚无智能体运行记录</EmptyTitle>
              <EmptyDescription>
                发起首轮文献检索、PDF 解析或出处审计后，这里会按真实运行账本展示每日轨迹与各专业分身贡献，绝不画伪造热力图。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  )
}

function AppearanceSection({
  skin,
  colorMode,
  resolvedColorMode,
  density,
  preferences,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
  onPreferencesChange,
}: {
  skin: ResearchSkin
  colorMode: "system" | "light" | "dark"
  resolvedColorMode: "light" | "dark"
  density: ResearchDensity
  preferences: ResearchPreferences
  onSkinChange: (skin: ResearchSkin) => void
  onColorModeChange: (mode: "system" | "light" | "dark") => void
  onDensityChange: (density: ResearchDensity) => void
  onPreferencesChange: (patch: Partial<ResearchPreferences>) => void
}) {
  return (
    <div className="flex flex-col gap-4" data-slot="research-settings-appearance">
      <div className="flex flex-col gap-2">
        <SectionLabel>主题皮肤（随当前明暗同步预览）</SectionLabel>
        <div className="grid grid-cols-1 gap-3 @md/settings-body:grid-cols-3">
          {SKIN_META.map((item) => (
            <SkinPreviewTile
              key={item.id}
              skin={item.id}
              mode={resolvedColorMode}
              title={item.title}
              hint={item.hint}
              selected={skin === item.id}
              onClick={() => onSkinChange(item.id)}
            />
          ))}
        </div>
      </div>

      <SettingsCard>
        <SettingsRow
          label="明暗外观"
          description={
            colorMode === "system"
              ? `当前跟随宿主：${resolvedColorMode === "dark" ? "深色" : "浅色"}`
              : "已手动覆盖，可随时改回跟随宿主"
          }
        >
          <SegmentedSetting
            ariaLabel="明暗外观"
            value={colorMode}
            options={[
              { id: "system", label: "跟随宿主" },
              { id: "light", label: "浅色" },
              { id: "dark", label: "深色" },
            ]}
            onChange={onColorModeChange}
          />
        </SettingsRow>
        <SettingsRow label="界面密度" description="等比调节留白与列表呼吸度，不改变字号可读性。">
          <SegmentedSetting
            ariaLabel="界面密度"
            value={density}
            options={[
              { id: "compact", label: "紧凑" },
              { id: "default", label: "标准" },
              { id: "comfortable", label: "舒展" },
            ]}
            onChange={onDensityChange}
          />
        </SettingsRow>
        <SettingsRow
          label="阅读字号"
          description="作用于论文精读与调研报告的正文段落。"
        >
          <SegmentedSetting
            ariaLabel="阅读字号"
            value={preferences.readingScale}
            options={READING_SCALES}
            onChange={(scale) => onPreferencesChange({ readingScale: scale })}
          />
        </SettingsRow>
        <SettingsRow
          label="减少动效"
          description="关闭流式脉冲、缩放与过渡动画；默认也会尊重系统的无障碍偏好。"
        >
          <Switch
            aria-label="减少动效"
            checked={preferences.reducedMotion}
            onCheckedChange={(value) => onPreferencesChange({ reducedMotion: value })}
          />
        </SettingsRow>
      </SettingsCard>

      <p className="ps-1 text-xs/relaxed text-muted-foreground">
        以上视觉设置只作用于科研工作台，返回 DSH 原生会话时会自动还原宿主的界面外观。
      </p>
    </div>
  )
}

function WorkflowSection({
  preferences,
  onPreferencesChange,
  agents,
  onOpenCapabilities,
}: {
  preferences: ResearchPreferences
  onPreferencesChange: (patch: Partial<ResearchPreferences>) => void
  agents: ResearchAgent[]
  onOpenCapabilities?: (() => void) | undefined
}) {
  const agentOptions = agents
  return (
    <div className="flex flex-col gap-4" data-slot="research-settings-workflow">
      <div className="flex flex-col gap-2">
        <SectionLabel>证据可回溯与出处纪律</SectionLabel>
        <SettingsCard>
          <SettingsRow
            label="定稿前强制出处审计"
            description="生成或冻结文献调研报告与论文段落前，自动核验每条核心结论是否绑定已核实的原文锚点。"
          >
            <Switch
              aria-label="定稿前强制出处审计"
              checked={preferences.auditBeforeReportWrite}
              onCheckedChange={(value) => onPreferencesChange({ auditBeforeReportWrite: value })}
            />
          </SettingsRow>
          <SettingsRow
            label="正文默认渲染页级引用角标"
            description="引文展示为可悬停核对原文、点击跳到右栏定位的交互角标。"
          >
            <Switch
              aria-label="正文默认渲染页级引用角标"
              checked={preferences.defaultPageCitations}
              onCheckedChange={(value) => onPreferencesChange({ defaultPageCitations: value })}
            />
          </SettingsRow>
          <SettingsRow
            label="降级与无全文显式标示"
            description="仅读到摘要或纯文本降级时始终显式标注，这是不可关闭的科研可信底线。"
          >
            <Badge variant="secondary">
              <ShieldCheckIcon aria-hidden className="size-3" />
              始终开启
            </Badge>
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel>课题画布与协作</SectionLabel>
        <SettingsCard>
          <SettingsRow label="默认起步智能体" description="新开课题会话默认选中的 Preset。">
            <div className="flex items-center gap-2">
              <Select
                value={preferences.defaultStartAgentId && preferences.defaultStartAgentId.length > 0 ? preferences.defaultStartAgentId : "__auto"}
                onValueChange={(value) =>
                  onPreferencesChange({ defaultStartAgentId: value === "__auto" ? "" : value })
                }
              >
                <SelectTrigger size="sm" className="w-52" aria-label="默认起步智能体">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__auto">小准 · 课题总控（推荐）</SelectItem>
                  {agentOptions.map((agent) => (
                    <SelectItem key={agent.id} value={agent.id}>
                      {agent.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {onOpenCapabilities ? (
                <Button type="button" variant="ghost" size="xs" onClick={onOpenCapabilities}>
                  <BotIcon aria-hidden />
                  管理团队与预设
                </Button>
              ) : null}
            </div>
          </SettingsRow>
          <SettingsRow
            label="画布新增对象策略"
            description="建点必须经确认，绝不静默往画布塞节点。"
          >
            <SegmentedSetting
              ariaLabel="画布新增对象策略"
              value={preferences.canvasCreatePolicy}
              options={[
                { id: "propose", label: "提案确认后上画布" },
                { id: "draft-only", label: "仅在对话中生成草稿" },
              ]}
              onChange={(policy) => onPreferencesChange({ canvasCreatePolicy: policy })}
            />
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel>通知与中断提醒</SectionLabel>
        <SettingsCard>
          <SettingsRow label="关键决策提醒" description="需要工具审批或确认画布建点提案时提示。">
            <Switch
              aria-label="关键决策提醒"
              checked={preferences.notifyApprovals}
              onCheckedChange={(value) => onPreferencesChange({ notifyApprovals: value })}
            />
          </SettingsRow>
          <SettingsRow label="长任务完成提醒" description="PDF 批量解析、实验或证明结束时提示。">
            <Switch
              aria-label="长任务完成提醒"
              checked={preferences.notifyLongTasks}
              onCheckedChange={(value) => onPreferencesChange({ notifyLongTasks: value })}
            />
          </SettingsRow>
          <SettingsRow label="完成提示音" description="长任务结束时轻响一声，默认关闭。">
            <Switch
              aria-label="完成提示音"
              checked={preferences.notifySound}
              onCheckedChange={(value) => onPreferencesChange({ notifySound: value })}
            />
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel>学术写作与制图默认体例</SectionLabel>
        <SettingsCard>
          <SettingsRow label="默认目标期刊版面" description="绘图与写作分身按这套版面建画布与排图。">
            <Select
              value={preferences.defaultJournalPreset && preferences.defaultJournalPreset.length > 0 ? preferences.defaultJournalPreset : "__default"}
              onValueChange={(value) =>
                onPreferencesChange({ defaultJournalPreset: value === "__default" ? "" : value })
              }
            >
              <SelectTrigger size="sm" className="w-60" aria-label="默认目标期刊版面">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__default">未指定（按目标期刊临时选择）</SelectItem>
                {[...new Set(JOURNAL_PRESETS.map((preset) => preset.group))].map((group) => (
                  <SelectGroup key={group}>
                    <SelectLabel>{group}</SelectLabel>
                    {JOURNAL_PRESETS.filter((preset) => preset.group === group).map((preset) => (
                      <SelectItem key={preset.id} value={preset.id}>
                        {preset.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </SettingsRow>
          <SettingsRow stacked label="默认科研图表色板" description="色盲与灰阶安全；基线保持中性灰。">
            <div className="grid w-full gap-1.5 pt-1 @md/settings-body:grid-cols-2">
              {PLOT_PALETTES.map((palette) => {
                const selected =
                  (preferences.defaultPlotPalette && preferences.defaultPlotPalette.length > 0
                    ? preferences.defaultPlotPalette
                    : "okabe-ito") === palette.id
                return (
                  <button
                    key={palette.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onPreferencesChange({ defaultPlotPalette: palette.id })}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg border px-2 py-1.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                      selected ? "border-primary bg-background" : "border-border/70 bg-background/60 hover:bg-accent/40"
                    )}
                  >
                    <span className="flex overflow-hidden rounded-sm">
                      {palette.swatches.map((color, idx) => (
                        <span key={idx} aria-hidden className="h-4 w-3" style={{ background: color }} />
                      ))}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-xs text-foreground">{palette.label}</span>
                    {selected ? <CheckIcon aria-hidden className="size-3.5 shrink-0 text-primary" /> : null}
                  </button>
                )
              })}
            </div>
          </SettingsRow>
          <SettingsRow label="默认文献引用体例" description="生成 .bib 与正文引文时使用的格式。">
            <SegmentedSetting
              ariaLabel="默认文献引用体例"
              value={preferences.citationStyle}
              options={CITATION_STYLES}
              onChange={(style) => onPreferencesChange({ citationStyle: style })}
            />
          </SettingsRow>
        </SettingsCard>
      </div>
    </div>
  )
}

function DiagnosticRow({
  check,
  onAction,
  actionAvailable,
}: {
  check: ResearchDiagnostics["checks"][number]
  onAction?: ((action: "return-dsh" | "open-engines" | "open-models") => void) | undefined
  actionAvailable: boolean
}) {
  const icon =
    check.id === "workspace"
      ? HardDriveIcon
      : check.id === "model"
        ? BotIcon
        : check.id === "vision"
          ? SparklesIcon
          : check.id === "digup"
            ? GaugeIcon
            : check.id === "mineru"
              ? FileCheck2Icon
              : check.id === "math"
                ? ShieldCheckIcon
                : FolderTreeIcon
  return (
    <ServiceAccordionCard
      icon={icon}
      title={check.label}
      summary={check.summary}
      status={check.status}
      defaultOpen={check.status === "failed"}
      {...(check.action && onAction && actionAvailable
        ? {
            action: (
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => onAction(check.action!.id)}
              >
                {check.action.label}
              </Button>
            ),
          }
        : {})}
    >
      <p>{check.detail}</p>
      {check.details?.map((line) => (
        <p key={line} className="flex items-start gap-1.5 break-all">
          <span aria-hidden className="mt-1 size-1 shrink-0 rounded-full bg-muted-foreground/60" />
          {line}
        </p>
      ))}
    </ServiceAccordionCard>
  )
}

/**
 * Minimum time the recheck button stays in its busy state.
 *
 * The bridge answers `/werden/api/diagnostics` from the local host in a few milliseconds. Without
 * a floor, `setRechecking(true)` and the reset in `finally` are committed in the same React pass,
 * so `aria-busy` stays "false" and the label never leaves 「重新检测」 — i.e. the run looks like a
 * click that did nothing.
 */
const RECHECK_MIN_BUSY_MS = 450

/** Turns whatever the host returned into the one line the live region announces. */
function describeRecheckOutcome(outcome: void | boolean | DiagnosticsRecheckOutcome): string {
  if (outcome === true) return "环境自检已完成"
  if (outcome === false) return "环境自检失败：HOST_REPORTED_FAILURE"
  if (typeof outcome === "object" && outcome !== null) {
    if (outcome.ok === true) return "环境自检已完成"
    const code = outcome.code && outcome.code.length > 0 ? outcome.code : "DIAGNOSTICS_FAILED"
    return outcome.message ? `环境自检失败：${code}（${outcome.message}）` : `环境自检失败：${code}`
  }
  // A host that returns nothing cannot claim a fresh result; say so instead of faking success.
  return "已触发环境自检，但宿主未回报结果"
}

/** Stable code for a thrown bridge error, so the announcement never degrades to 「请稍后重试」. */
function recheckErrorCode(error: unknown): string {
  if (error && typeof error === "object") {
    const code = (error as { code?: unknown }).code
    if (typeof code === "string" && code.length > 0) return code
    const status = (error as { status?: unknown }).status
    if (typeof status === "number") return `HTTP_${status}`
  }
  return "RECHECK_THREW"
}

function StorageSection({
  storageRoot,
  diagnostics,
  checks,
  components,
  onRecheckDiagnostics,
  onDiagnosticAction,
  onExportTopic,
  onCopyDiagnostics,
  onFlash,
}: {
  storageRoot?: string | undefined
  diagnostics?: ResearchDiagnostics | null | undefined
  checks: NonNullable<ResearchSettingsProps["checks"]>
  components: React.ReactNode
  /** Returns a promise when the host can report completion; `false` / `{ ok: false }` means it failed. */
  onRecheckDiagnostics?: RecheckDiagnosticsHandler | undefined
  onDiagnosticAction?: ((action: "return-dsh" | "open-engines" | "open-models") => void) | undefined
  onExportTopic?: (() => void) | undefined
  onCopyDiagnostics: () => void
  /** Pushes a visible + announced one-liner into the settings live region. */
  onFlash: (text: string, options?: { sticky?: boolean }) => void
}) {
  const [rechecking, setRechecking] = React.useState(false)
  const inFlight = React.useRef(false)
  const alive = React.useRef(true)
  React.useEffect(() => () => {
    // A recheck can outlive the dialog; never flash into an unmounted live region.
    alive.current = false
  }, [])
  const flashIfAlive = (text: string, options?: { sticky?: boolean }) => {
    if (alive.current) onFlash(text, options)
  }
  const flashCopy = (label: string) => (copied: boolean) =>
    flashIfAlive(copied ? `已复制${label}` : `无法复制${label}，当前环境不允许写剪贴板`)
  async function recheck() {
    // State alone is not a lock: two clicks in the same batch would both read `rechecking === false`.
    if (!onRecheckDiagnostics || inFlight.current) return
    inFlight.current = true
    setRechecking(true)
    /*
     * The progress line is sticky for the same reason the result is: this host really can take
     * 10 s+ to answer `/werden/api/diagnostics`. As an auto-erasing toast it vanished at 1.6 s and
     * left the live region empty for the rest of the run, so a slow recheck looked like a dead
     * click until it finished. The outcome below always replaces it.
     */
    flashIfAlive("正在重新检测本地环境…", { sticky: true })
    try {
      /*
       * Hold the busy state for at least one paint. The bridge answers `diagnostics` from the
       * local host in a few milliseconds, so `setRechecking(true)` here and the `finally` reset
       * below used to land in the same React commit: 「检测中…」 never reached the DOM and
       * `aria-busy` stayed "false" for the whole run — measured in a real browser as “no loading
       * state at all”, which is exactly what a same-commit state flip produces.
       */
      const [outcome] = await Promise.all([
        Promise.resolve().then(() => onRecheckDiagnostics()),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, RECHECK_MIN_BUSY_MS)
        }),
      ])
      /*
       * Every outcome is written as a sticky message. The old flow reused the 「已保存」 toast,
       * which auto-erased after 1.6 s: by the time anyone looked (a 2.5 s sample, a screen reader,
       * a screenshot) the live region was empty again and the click read as a no-op.
       */
      flashIfAlive(describeRecheckOutcome(outcome), { sticky: true })
    } catch (error) {
      flashIfAlive(`环境自检失败：${recheckErrorCode(error)}`, { sticky: true })
    } finally {
      inFlight.current = false
      if (alive.current) setRechecking(false)
    }
  }
  const root = diagnostics?.storageRoot ?? storageRoot ?? "宿主尚未提供数据仓路径"
  const ready = diagnostics?.checks.filter((check) => check.status === "ready").length ?? checks.filter((check) => check.status === "ready").length
  const total = diagnostics?.checks.length ?? checks.length
  const coreIds = ["workspace", "model", "vision"]
  const core = diagnostics?.checks.filter((check) => coreIds.includes(check.id)) ?? []
  const domain = diagnostics?.checks.filter((check) => !coreIds.includes(check.id)) ?? []
  return (
    <div className="flex flex-col gap-4" data-slot="research-settings-storage">
      <div className="flex flex-col gap-2">
        <SectionLabel>单一科研数据仓（&lt;UserScienceRoot&gt;）</SectionLabel>
        <SettingsCard>
          <SettingsRow stacked label="数据仓根路径" description="所有课题共用同一个数据根，切换课题绝不切换操作系统目录。">
            <div className="pt-1">
              <PathCopyChip label="数据仓根路径" value={root} onCopyResult={flashCopy("数据仓根路径")} />
            </div>
          </SettingsRow>
          <SettingsRow label="objects/&lt;objectId&gt;/" description="8 类科研对象的版本化唯一真身（草稿、冻结版本与附件）。">
            <PathCopyChip label="对象目录" value="objects/<objectId>/" onCopyResult={flashCopy("对象目录路径")} />
          </SettingsRow>
          <SettingsRow label="library/{papers,materials}/" description="跨课题哈希去重共享的论文 PDF、不可变解析产物与素材池。">
            <PathCopyChip label="共享库目录" value="library/{papers,materials}/" onCopyResult={flashCopy("共享库路径")} />
          </SettingsRow>
          <SettingsRow label="topics/&lt;topic-slug&gt;/" description="按需导出的人类可读课题交付包，平时不双写。">
            <PathCopyChip label="课题目录" value="topics/<topic-slug>/" onCopyResult={flashCopy("课题目录路径")} />
          </SettingsRow>
          <SettingsRow label=".werden/" description="SQLite 事实账本、证据锚点、会话绑定、画像与可重建索引。">
            <PathCopyChip label="控制面目录" value=".werden/" onCopyResult={flashCopy("控制面目录路径")} />
          </SettingsRow>
          <SettingsRow label="导出当前课题交付包" description="把当前课题的文稿、表格与图表复制成人类可读目录。">
            {onExportTopic ? (
              <Button type="button" size="xs" variant="outline" onClick={onExportTopic}>
                <FolderTreeIcon aria-hidden />
                导出交付包
              </Button>
            ) : (
              <span className="text-xs text-muted-foreground">先在左栏选中一个课题</span>
            )}
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-end justify-between gap-2">
          <SectionLabel>环境健康度与运行诊断</SectionLabel>
          {onRecheckDiagnostics ? (
            <Button
              type="button"
              size="xs"
              variant="outline"
              disabled={rechecking}
              aria-busy={rechecking}
              data-slot="research-diagnostics-recheck"
              onClick={() => void recheck()}
            >
              <RefreshCwIcon aria-hidden />
              {rechecking ? "检测中…" : "重新检测"}
            </Button>
          ) : null}
        </div>

        {diagnostics ? (
          <>
            <div className="flex flex-col gap-2 rounded-2xl bg-muted p-5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-card-foreground">
                  已就绪 {ready} / {total} 项
                </span>
                {diagnostics.degraded ? (
                  <Badge variant="outline">
                    <AlertTriangleIcon aria-hidden className="size-3" />
                    {diagnostics.reason ?? "存在未就绪项"}
                  </Badge>
                ) : (
                  <Badge variant="secondary">全部就绪</Badge>
                )}
              </div>
              <Progress
                aria-label="环境健康度"
                value={total === 0 ? 100 : Math.round((100 * ready) / total)}
              />
            </div>
            {core.length > 0 ? (
              <div className="flex flex-col gap-2">
                <SectionLabel>核心底座</SectionLabel>
                {core.map((check) => (
                  <DiagnosticRow
                    key={check.id}
                    check={check}
                    actionAvailable={Boolean(onDiagnosticAction)}
                    onAction={onDiagnosticAction}
                  />
                ))}
              </div>
            ) : null}
            {domain.length > 0 ? (
              <div className="flex flex-col gap-2">
                <SectionLabel>专业领域引擎（未启用的子组件不显示）</SectionLabel>
                {domain.map((check) => (
                  <DiagnosticRow
                    key={check.id}
                    check={check}
                    actionAvailable={Boolean(onDiagnosticAction)}
                    onAction={onDiagnosticAction}
                  />
                ))}
              </div>
            ) : null}
          </>
        ) : checks.length > 0 ? (
          <SettingsCard>
            {checks.map((check) => (
              <SettingsRow key={check.id} label={check.label} description={check.detail}>
                <div className="flex items-center gap-1.5">
                  {check.status === "ready" ? (
                    <CheckCircle2Icon className="size-4 text-success" />
                  ) : (
                    <ShieldAlertIcon className="size-4 text-warning" />
                  )}
                  <ReadinessBadge status={check.status} />
                </div>
              </SettingsRow>
            ))}
          </SettingsCard>
        ) : (
          <p className="ps-1 text-xs text-muted-foreground">尚未获取诊断结果，点击「重新检测」再试。</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <SectionLabel>已加载的科研子组件</SectionLabel>
        <SettingsCard>
          <SettingsRow
            label="子组件清单"
            description="子组件的启停归 DSH 插件管理页；停用后对应诊断项会自动消失。"
          >
            <div className="flex flex-wrap justify-end gap-1">{components}</div>
          </SettingsRow>
          <Collapsible>
            <SettingsRow
              stacked
              label={
                <CollapsibleTrigger asChild>
                  <Button type="button" size="xs" variant="ghost" data-slot="settings-collapsible-trigger" className="-ms-2">
                    高级与诊断信息
                    <ChevronDownIcon aria-hidden />
                  </Button>
                </CollapsibleTrigger>
              }
              description="排障时复制这段脱敏摘要给维护者。"
            >
              <CollapsibleContent>
                <div className="flex flex-col items-start gap-1.5 text-xs text-muted-foreground">
                  <span>Bridge：{diagnostics ? "已接通" : "状态未知"}</span>
                  <span>SQLite Schema：{diagnostics ? `v${diagnostics.schemaVersion}` : "未报告"}</span>
                  <span>数据目录布局：{diagnostics ? `v${diagnostics.layoutVersion}` : "未报告"}</span>
                  <Button type="button" size="xs" variant="outline" onClick={onCopyDiagnostics}>
                    复制诊断摘要
                  </Button>
                </div>
              </CollapsibleContent>
            </SettingsRow>
          </Collapsible>
        </SettingsCard>
      </div>
    </div>
  )
}

function ResearchSettings({
  modelSettings,
  settingsSections,
  skin,
  colorMode,
  resolvedColorMode = colorMode === "dark" ? "dark" : "light",
  density,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
  preferences: preferencesProp,
  onPreferencesChange,
  storageRoot,
  checks = [],
  diagnostics,
  onRecheckDiagnostics,
  onDiagnosticAction,
  onExportTopic,
  profile: profileProp,
  onSaveProfile,
  dossierMetrics,
  open = true,
  onOpenChange,
  embedded = false,
  initialTab = "profile",
  userName = "",
  userRole = "",
  dossierHeadline = "",
  dossierInterests = [],
  topics = [],
  agents = [],
  onOpenCapabilities,
  hostDrawerNotice,
  account,
  accountActions,
  onOpenAccountModal,
  className,
}: ResearchSettingsProps) {
  const [selectedTab, setTab] = React.useState<string>(initialTab)
  const [modalPortalEl, setModalPortalEl] = React.useState<HTMLDivElement | null>(null)
  const [redeemInput, setRedeemInput] = React.useState("")
  const [accountBusy, setAccountBusy] = React.useState(false)
  const [accountFeedback, setAccountFeedback] = React.useState<string | null>(null)
  const [accountError, setAccountError] = React.useState<string | null>(null)
  const sections = researchContributionViews(settingsSections)
  const activeSection = sections.get(selectedTab)
  /**
   * 内置页与贡献页的 id 空间不相交（贡献页键为 `contribution:<id>`）。
   * 解析不到就如实算「未就绪」，绝不静默回落到 `initialTab` —— 那会让点击贡献页签后
   * 右侧仍旧停在上一页，用户再点也没有反应。
   */
  const tab: ResearchSettingsTab | undefined = Object.hasOwn(PAGE_TITLES, selectedTab)
    ? (selectedTab as ResearchSettingsTab)
    : undefined
  /** Built-in content is skipped while a contributed section owns the pane. */
  const builtInTab: ResearchSettingsTab | undefined = activeSection ? undefined : tab
  /** 既不是内置页也不是已注册的贡献页：渲染明确空态，而不是别的页。 */
  const missingSection = activeSection === undefined && tab === undefined
  const navGroups = sections.size ? [
    ...NAV_GROUPS,
    {
      label: "扩展设置",
      items: Array.from(sections, ([id, section]) => ({ id, label: section.label, icon: PuzzleIcon })),
    },
  ] : NAV_GROUPS
  const [savedLabel, setSavedLabel] = React.useState<string | null>(null)
  const [localPrefs, setLocalPrefs] = React.useState<ResearchPreferences>({
    ...DEFAULT_PREFERENCES,
    ...(preferencesProp ?? {}),
  })
  const [localProfile, setLocalProfile] = React.useState<ResearcherProfileData>({
    userName,
    academicStage:
      userRole === "本科生" || userRole === "硕士研究生" || userRole === "博士研究生" || userRole === "青年学者"
        ? userRole
        : "硕士研究生",
    institution: "",
    headline: dossierHeadline,
    interests: dossierInterests,
    revision: 1,
  })
  const timerRef = React.useRef<number | null>(null)

  const prefs = preferencesProp ? { ...DEFAULT_PREFERENCES, ...preferencesProp } : localPrefs
  const activeProfile = profileProp ?? localProfile

  React.useEffect(() => {
    setTab(initialTab)
  }, [initialTab, open])

  React.useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  React.useEffect(() => {
    if (!open || embedded) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange?.(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, embedded, onOpenChange])

  function flashSaved(text = "偏好已保存", options: { sticky?: boolean } = {}) {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    /*
     * 先清空再上字：`aria-live` 只播报**内容真正发生变化**的节点。以前重复点同一个
     * 复制按钮 / 重新检测时两句话完全一样，DOM 没变，屏幕阅读器一声不响（视觉上倒是
     * 会闪）。空一拍再写回，保证每次都有可播报的文本变化。
     */
    setSavedLabel(null)
    timerRef.current = window.setTimeout(() => {
      setSavedLabel(text)
      if (options.sticky) {
        /*
         * 环境自检的结果是“当前状态”，不是一闪而过的提示：自动擦除会让 1.6 s 之后
         * 采样到的 live region 变成空字符串，看上去就像点击没发生。
         */
        timerRef.current = null
        return
      }
      timerRef.current = window.setTimeout(() => {
        setSavedLabel(null)
        timerRef.current = null
      }, prefs.reducedMotion ? 700 : 1600)
    }, 16)
  }

  function updatePref(patch: Partial<ResearchPreferences>) {
    setLocalPrefs((prev) => ({ ...prev, ...patch }))
    onPreferencesChange?.(patch)
    flashSaved()
  }

  function handleSaveProfile(next: ResearcherProfileData) {
    const updated = { ...next, revision: (activeProfile.revision ?? 0) + 1 }
    setLocalProfile(updated)
    onSaveProfile?.(updated)
    flashSaved("研究者画像已保存")
  }

  async function copyText(text: string, message: string) {
    try {
      // `clipboard?.writeText` resolving to `undefined` used to be reported as a successful copy.
      const write = navigator.clipboard?.writeText
      if (typeof write !== "function") throw new Error("CLIPBOARD_UNAVAILABLE")
      await write.call(navigator.clipboard, text)
      flashSaved(message)
    } catch {
      flashSaved("当前环境不允许写剪贴板")
    }
  }

  /** 云账号分组只在宿主传入 account 时出现，且始终排在最前。 */
  const visibleNavGroups = React.useMemo(() => {
    if (account === undefined || account === null) return navGroups
    return [
      {
        label: "云账号与计费",
        items: [{ id: "account" as const, label: "云账号与充值", icon: WalletIcon }],
      },
      ...navGroups,
    ]
  }, [account, navGroups])

  if (!open && !embedded) return null

  const activeTabKey = selectedTab
  const components = (diagnostics?.components ?? []).map((component) => (
    <Badge key={component} variant="outline">
      {component}
    </Badge>
  ))

  const modalBody = (
    <div
      role={embedded ? undefined : "dialog"}
      aria-modal={embedded ? undefined : true}
      aria-label="科研工作台设置"
      data-slot="research-settings"
      data-density={density}
      className={cn(
        "@container/settings relative flex w-full overflow-hidden rounded-2xl border border-border/80 bg-background text-foreground shadow-2xl outline-none",
        embedded ? "h-full min-h-0 rounded-none border-0 shadow-none" : "h-[min(42rem,calc(100%-2rem))] max-w-5xl",
        className
      )}
    >
      <nav
        aria-label="设置分区"
        className="hidden w-56 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border/70 bg-sidebar p-3 text-sidebar-foreground @2xl/settings:flex"
      >
        {visibleNavGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <span className="px-2 pt-1 text-xs font-medium text-muted-foreground">{group.label}</span>
            {group.items.map((item) => {
              const Icon = item.icon
              const selected = activeTabKey === item.id
              const issue =
                item.id === activeTabKey ? tabIssue(diagnostics, item.id as ResearchSettingsTab) : undefined
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  data-slot="research-settings-tab"
                  data-tab={item.id}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    selected
                      ? "bg-card font-medium text-card-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon aria-hidden className="size-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {issue ? <StatusDot status={issue} /> : null}
                </button>
              )
            })}
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-1.5 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <span className="px-2">
            已启用 {diagnostics?.components.length ?? 0} 个科研子组件
          </span>
          <span className="px-2">宿主凭据与插件由 DSH 管理</span>
        </div>
      </nav>

      <div className="@container/settings-body flex min-w-0 flex-1 flex-col bg-background">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
          <div className="flex min-w-0 flex-col">
            <h2 className="truncate text-base font-semibold tracking-tight">
              {activeSection ? activeSection.label : builtInTab ? PAGE_TITLES[builtInTab] : selectedTab}
            </h2>
            {activeSection ? null : tab && TAB_HINTS[tab] ? (
              <p className="truncate text-xs text-muted-foreground">{TAB_HINTS[tab]}</p>
            ) : null}
          </div>
          {!embedded && onOpenChange ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="关闭设置窗"
              data-slot="research-settings-close"
              onClick={() => onOpenChange(false)}
            >
              <XIcon aria-hidden />
            </Button>
          ) : null}
        </header>

        <div
          data-hide-scrollbar=""
          className="flex gap-1 overflow-x-auto border-b border-border/60 px-4 py-2 @2xl/settings:hidden"
        >
          {visibleNavGroups.flatMap((group) => group.items).map((item) => {
            const issue =
              item.id === activeTabKey ? tabIssue(diagnostics, item.id as ResearchSettingsTab) : undefined
            return (
              <button
                key={item.id}
                type="button"
                aria-current={activeTabKey === item.id ? "page" : undefined}
                data-slot="research-settings-tab"
                data-tab={item.id}
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors motion-reduce:transition-none",
                  activeTabKey === item.id
                    ? "bg-card text-card-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
                {issue ? <StatusDot status={issue} /> : null}
              </button>
            )
          })}
        </div>

        <div
          data-hide-scrollbar=""
          className="min-h-0 flex-1 overflow-y-auto px-5 py-5"
        >
          {hostDrawerNotice ? (
            <Alert data-slot="research-settings-drawer-notice" className="mb-4">
              <AlertTriangleIcon aria-hidden />
              <AlertTitle>窄屏下宿主左栏抽屉仍开启</AlertTitle>
              <AlertDescription>{hostDrawerNotice}</AlertDescription>
            </Alert>
          ) : null}
          {activeSection ? (
            <section key={selectedTab} aria-label={activeSection.label} data-slot="research-settings-section">
              {activeSection.content}
            </section>
          ) : null}
          {missingSection ? (
            <Empty data-slot="research-settings-missing" className="border-0">
              <EmptyHeader>
                <EmptyTitle>这个设置分区尚未就绪</EmptyTitle>
                <EmptyDescription>
                  当前宿主没有提供「{selectedTab}」。请确认对应的科研子组件已启用；
                  停用或尚未加载的分区不会借用其它页的内容。
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
{builtInTab === "account" ? (
            <div data-slot="research-settings-account" className="flex flex-col gap-4">
              {!account ? (
                <SettingsCard>
                  <SettingsRow
                    label="Werden 云账号插件未启用"
                    description="当前仅使用 DSH 官方与本地自配模型。"
                  />
                </SettingsCard>
              ) : account.status !== "authenticated" ? (
                <div className="flex flex-col gap-3">
                  <SectionLabel>Werden 云聚合模型账号</SectionLabel>
                  <SettingsCard>
                    <SettingsRow
                      label={account.status === "offline_degraded" ? "云账号服务暂不可达" : "尚未登录云账号"}
                      description={
                        account.degradedReason ??
                        "登录后可按人民币余额透明计费调用 Claude、OpenAI、Gemini、DeepSeek 等聚合模型；注册初始余额为 ¥0.00，可通过兑换码或对公转账充值。"
                      }
                    >
                      <Button
                        type="button"
                        size="sm"
                        data-slot="research-settings-account-login"
                        onClick={() => onOpenAccountModal?.("auth")}
                      >
                        登录 / 注册
                      </Button>
                    </SettingsRow>
                  </SettingsCard>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    <SectionLabel>账户与人民币钱包</SectionLabel>
                    <SettingsCard>
                      <SettingsRow
                        label={account.user?.email ?? "已登录云账号"}
                        description={
                          account.activeOrg
                            ? `当前计费钱包：${account.activeOrg.name}（${account.activeOrg.kind === "lab" ? "课题组" : "个人"}）`
                            : "个人人民币钱包"
                        }
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-base font-semibold text-foreground tabular-nums">
                            {formatSettingsYuan(account.wallet?.totalMicroCny)}
                          </span>
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => onOpenAccountModal?.("recharge")}
                          >
                            充值
                          </Button>
                        </div>
                      </SettingsRow>
                      <SettingsRow
                        label="余额构成（扣费顺序：赠金优先 → 实充）"
                        description="仅实充余额计入可开具增值税发票额度"
                      >
                        <div className="flex items-center gap-2 text-xs tabular-nums">
                          <Badge variant="secondary">
                            实充 {formatSettingsYuan(account.wallet?.cashMicroCny)}
                          </Badge>
                          <Badge variant="outline">
                            赠金 {formatSettingsYuan(account.wallet?.promoMicroCny)}
                          </Badge>
                        </div>
                      </SettingsRow>
                      {account.orgs && account.orgs.length > 1 ? (
                        <SettingsRow
                          label="切换计费钱包"
                          description="在个人钱包与课题组共享钱包之间切换"
                        >
                          <div className="flex flex-wrap gap-1">
                            {account.orgs.map((org) => (
                              <Button
                                key={org.id}
                                type="button"
                                size="xs"
                                variant={org.id === account.activeOrg?.id ? "default" : "outline"}
                                disabled={accountBusy}
                                onClick={() => {
                                  if (!accountActions?.onSwitchOrg) return
                                  setAccountBusy(true)
                                  setAccountError(null)
                                  void accountActions
                                    .onSwitchOrg(org.id)
                                    .then(() => flashSaved(`已切换至 ${org.name}`))
                                    .catch((err) =>
                                      setAccountError(err instanceof Error ? err.message : String(err))
                                    )
                                    .finally(() => setAccountBusy(false))
                                }}
                              >
                                {org.name}
                              </Button>
                            ))}
                          </div>
                        </SettingsRow>
                      ) : null}
                    </SettingsCard>
                  </div>

                  <div className="flex flex-col gap-2">
                    <SectionLabel>兑换码充值与支付渠道</SectionLabel>
                    <SettingsCard>
                      <SettingsRow
                        label="输入兑换码立即入账"
                        description="输入管理员发放的充值码（如 WD-XXXX-XXXX-XXXX）"
                      >
                        <form
                          className="flex items-center gap-1.5"
                          onSubmit={(event) => {
                            event.preventDefault()
                            const code = redeemInput.trim()
                            if (!code || !accountActions?.onRedeem) return
                            setAccountBusy(true)
                            setAccountError(null)
                            setAccountFeedback(null)
                            void accountActions
                              .onRedeem(code)
                              .then((res) => {
                                setRedeemInput("")
                                setAccountFeedback(
                                  `已入账 ${formatSettingsYuan(res.creditedMicroCny)}，当前余额 ${formatSettingsYuan(res.wallet.totalMicroCny)}`
                                )
                                flashSaved("兑换码核销成功")
                              })
                              .catch((err) =>
                                setAccountError(err instanceof Error ? err.message : String(err))
                              )
                              .finally(() => setAccountBusy(false))
                          }}
                        >
                          <Input
                            value={redeemInput}
                            onChange={(e) => setRedeemInput(e.target.value)}
                            placeholder="WD-XXXX-XXXX-XXXX"
                            className="h-8 w-44"
                          />
                          <Button type="submit" size="xs" disabled={accountBusy || !redeemInput.trim()}>
                            兑换
                          </Button>
                        </form>
                      </SettingsRow>
                      <SettingsRow
                        label="在线支付状态"
                        description={
                          account.paymentCapabilities?.wechatPay || account.paymentCapabilities?.alipay
                            ? "已开通在线扫码充值，可在充值弹窗发起支付。"
                            : "微信支付 / 支付宝正在接入办理中，当前支持兑换码与高校科研经费对公转账。"
                        }
                      >
                        <Badge variant="outline">
                          {account.paymentCapabilities?.wechatPay || account.paymentCapabilities?.alipay
                            ? "已开通"
                            : "办理中"}
                        </Badge>
                      </SettingsRow>
                      <SettingsRow
                        label="会话安全"
                        description="退出登录将同步吊销本地凭据与云端会话令牌"
                      >
                        <div className="flex items-center gap-1.5">
                          {accountActions?.onRefresh ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              disabled={accountBusy}
                              onClick={() => {
                                setAccountBusy(true)
                                setAccountError(null)
                                void accountActions
                                  .onRefresh?.()
                                  .then(() => flashSaved("余额已刷新"))
                                  .catch((err) =>
                                    setAccountError(err instanceof Error ? err.message : String(err))
                                  )
                                  .finally(() => setAccountBusy(false))
                              }}
                            >
                              刷新余额
                            </Button>
                          ) : null}
                          {accountActions?.onLogout ? (
                            <Button
                              type="button"
                              variant="destructive"
                              size="xs"
                              disabled={accountBusy}
                              onClick={() => {
                                setAccountBusy(true)
                                setAccountError(null)
                                void accountActions
                                  .onLogout?.()
                                  .then(() => flashSaved("已退出云账号"))
                                  .catch((err) =>
                                    setAccountError(err instanceof Error ? err.message : String(err))
                                  )
                                  .finally(() => setAccountBusy(false))
                              }}
                            >
                              退出云账号
                            </Button>
                          ) : null}
                        </div>
                      </SettingsRow>
                    </SettingsCard>
                    {accountError ? (
                      <p role="alert" className="text-xs text-destructive">
                        {accountError}
                      </p>
                    ) : null}
                    {accountFeedback ? (
                      <p role="status" className="text-xs text-success">
                        {accountFeedback}
                      </p>
                    ) : null}
                  </div>
                </>
              )}
            </div>
          ) : null}

          {builtInTab === "profile" ? (
            <ResearcherProfileSection
              profile={activeProfile}
              onSaveProfile={handleSaveProfile}
              metrics={dossierMetrics}
              topics={topics}
              onCopyDeclaration={(text) => void copyText(text, "AI 辅助声明已复制")}
            />
          ) : null}

          {builtInTab === "appearance" ? (
            <AppearanceSection
              skin={skin}
              colorMode={colorMode}
              resolvedColorMode={resolvedColorMode}
              density={density}
              preferences={prefs}
              onSkinChange={(next) => {
                onSkinChange(next)
                flashSaved()
              }}
              onColorModeChange={(next) => {
                onColorModeChange(next)
                flashSaved()
              }}
              onDensityChange={(next) => {
                onDensityChange(next)
                flashSaved()
              }}
              onPreferencesChange={updatePref}
            />
          ) : null}

          {builtInTab === "workflow" ? (
            <WorkflowSection
              preferences={prefs}
              onPreferencesChange={updatePref}
              agents={agents}
              onOpenCapabilities={onOpenCapabilities}
            />
          ) : null}

          {builtInTab === "models" ? (
            <ModelRoutingSettings
              data={modelSettings}
              preferences={prefs}
              onPreferencesChange={updatePref}
              onOpenCapabilities={onOpenCapabilities}
            />
          ) : null}

          {builtInTab === "engines" ? (
            <EngineSettings data={modelSettings} preferences={prefs} onPreferencesChange={updatePref} />
          ) : null}

          {builtInTab === "storage" ? (
            <>
              {diagnostics || checks.length > 0 ? null : (
                <Alert className="mb-3">
                  <AlertTriangleIcon aria-hidden />
                  <AlertTitle>尚未接通环境自检</AlertTitle>
                  <AlertDescription>
                    当前宿主未返回诊断结果，以下数据仓信息可能来自上次缓存。
                  </AlertDescription>
                </Alert>
              )}
              <StorageSection
                storageRoot={storageRoot}
                diagnostics={diagnostics}
                checks={checks}
                components={components}
                onRecheckDiagnostics={onRecheckDiagnostics}
                onDiagnosticAction={onDiagnosticAction}
                onExportTopic={onExportTopic}
                onCopyDiagnostics={() =>
                  void copyText(
                    JSON.stringify(
                      {
                        storageRoot: diagnostics?.storageRoot ?? storageRoot ?? null,
                        schemaVersion: diagnostics?.schemaVersion ?? null,
                        layoutVersion: diagnostics?.layoutVersion ?? null,
                        components: diagnostics?.components ?? [],
                        checks: (diagnostics?.checks ?? []).map((check) => ({
                          id: check.id,
                          status: check.status,
                          summary: check.summary,
                        })),
                      },
                      null,
                      2
                    ),
                    "诊断摘要已复制"
                  )
                }
                onFlash={flashSaved}
              />
            </>
          ) : null}
        </div>
      </div>

      {/*
        The live region is always mounted and always holds the text that was just flashed:
        it used to sit permanently on “已保存”, which both announces a fake save on mount and
        hides the real message from anyone not looking at the opacity animation.
      */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-slot="research-settings-flash"
        className={cn(
          "pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-card-foreground shadow-md transition-all motion-reduce:transition-none",
          savedLabel ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        )}
      >
        {savedLabel ? (
          <>
            <CheckIcon className="size-3.5 text-success" />
            {savedLabel}
          </>
        ) : null}
      </div>
    </div>
  )

  if (embedded) return modalBody

  return (
    <div
      data-slot="research-settings-backdrop"
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="关闭设置窗"
        onClick={() => onOpenChange?.(false)}
        className="absolute inset-0 bg-foreground/35 backdrop-blur-xs"
      />
      {/*
        模态作用域浮层。背板自成一个 `z-50` 层叠上下文，浮层挂在它里面（`z-20`）
        才压得住不透明的设置卡片（`z-10`），又不会跑到舞台侧浮层上去；
        指针事件由 werden-tokens.css 的 `[data-werden-portal] > *` 交还给浮层内容。
      */}
      <PortalContainerProvider container={modalPortalEl}>
        <div
          data-slot="research-settings-modal-layer"
          className="relative z-10 flex h-full w-full items-center justify-center"
        >
          {modalBody}
        </div>
        <div
          ref={setModalPortalEl}
          data-werden-portal
          className="pointer-events-none absolute inset-0 z-20"
        />
      </PortalContainerProvider>
    </div>
  )
}

export { RECHECK_MIN_BUSY_MS, ResearchSettings }
