"use client"

import * as React from "react"
import {
  ArrowUpRightIcon,
  BookCheckIcon,
  BotIcon,
  CheckCircle2Icon,
  CheckIcon,
  ClockIcon,
  DatabaseIcon,
  FileCheck2Icon,
  FolderTreeIcon,
  PaletteIcon,
  PencilLineIcon,
  PlusIcon,
  PuzzleIcon,
  SettingsIcon,
  ShieldAlertIcon,
  SparklesIcon,
  UserRoundIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { ModelSettings } from "./model-settings"
import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Input } from "@/registry/ui/input"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"
import { Switch } from "@/registry/ui/switch"
import { Textarea } from "@/registry/ui/textarea"

import { researchContributionViews } from "./research-types"
import type {
  Readiness,
  ResearchAgent,
  ResearchDensity,
  ResearchDossierAgentUsage,
  ResearchDossierMetrics,
  ResearchDossierRun,
  ResearcherProfileData,
  ResearchPreferences,
  ResearchSettingsProps,
  ResearchSettingsTab,
  ResearchTopic,
} from "./research-types"

const NAV_GROUPS: Array<{
  label: string
  items: Array<{ id: string; label: string; icon: LucideIcon }>
}> = [
  {
    label: "研究者与贡献",
    items: [
      { id: "profile", label: "AI 贡献档案", icon: UserRoundIcon },
      { id: "general", label: "学术与证据纪律", icon: SettingsIcon },
      { id: "appearance", label: "外观与密度", icon: PaletteIcon },
    ],
  },
  {
    label: "单一数据仓",
    items: [
      { id: "models", label: "模型与解析配置", icon: SparklesIcon },
      { id: "storage", label: "数据目录与环境", icon: DatabaseIcon },
      { id: "agents", label: "智能体与预设", icon: BotIcon },
    ],
  },
]

const PAGE_TITLES: Record<ResearchSettingsTab, string> = {
  profile: "研究者画像与 AI 贡献档案",
  general: "学术严谨度与证据纪律",
  appearance: "工作台外观与排版密度",
  models: "模型与解析配置",
  storage: "单一数据仓与环境健康度",
  agents: "智能体预设清单",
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
  autoBindCanvasNode: true,
}

function formatCompactCount(value: number | null): string {
  if (value === null) return "未统计"
  if (value < 1_000) return String(value)
  if (value < 1_000_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`
  return `${(value / 1_000_000).toFixed(2).replace(/\.00$/, "")}M`
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="ps-1 text-xs font-medium text-muted-foreground">{children}</p>
  )
}

function SettingsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col rounded-2xl border border-border/70 bg-card px-4">
      {children}
    </div>
  )
}

function SettingsRow({
  label,
  description,
  children,
}: {
  label: string
  description?: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border/60 py-3 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-card-foreground">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs/relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

/**
 * 固定语义色阶预览卡：使用静态 OKLCH 样本，绝不跟随外层深浅模式颠倒黑白。
 */
function ThemeTile({
  title,
  hint,
  selected,
  variant,
  onClick,
}: {
  title: string
  hint: string
  selected: boolean
  variant: "light" | "dark" | "mono"
  onClick: () => void
}) {
  const palette =
    variant === "light"
      ? {
          frame: "oklch(0.932 0.004 260)",
          stage: "oklch(0.976 0.002 260)",
          card: "oklch(1 0 0)",
          line: "oklch(0.20 0.006 260)",
          accent: "oklch(0.55 0.22 263)",
        }
      : variant === "dark"
        ? {
            frame: "oklch(0.165 0.004 260)",
            stage: "oklch(0.235 0.005 260)",
            card: "oklch(0.285 0.006 260)",
            line: "oklch(0.95 0.002 260)",
            accent: "oklch(0.62 0.21 260)",
          }
        : {
            frame: "oklch(0.15 0 0)",
            stage: "oklch(0.22 0 0)",
            card: "oklch(0.27 0 0)",
            line: "oklch(0.92 0 0)",
            accent: "oklch(0.75 0 0)",
          }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex cursor-pointer flex-col gap-2 rounded-xl border p-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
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
          <span
            className="h-1.5 w-8 rounded-full opacity-85"
            style={{ background: palette.line }}
          />
          <span
            className="h-1.5 w-12 rounded-full opacity-40"
            style={{ background: palette.line }}
          />
          <span
            className="mt-auto flex h-4 items-center rounded-sm px-1.5"
            style={{ background: palette.card }}
          >
            <span
              className="h-1.5 w-6 rounded-full opacity-75"
              style={{ background: palette.accent }}
            />
          </span>
        </span>
      </span>
      <span className="flex flex-col px-0.5">
        <span className="text-xs font-medium text-foreground">{title}</span>
        <span className="truncate text-xs text-muted-foreground">{hint}</span>
      </span>
    </button>
  )
}

function ReadinessBadge({ status }: { status: Readiness }) {
  if (status === "ready") {
    return <Badge variant="secondary">已就绪</Badge>
  }
  if (status === "missing") {
    return <Badge variant="outline">降级运行</Badge>
  }
  return <Badge variant="destructive">异常</Badge>
}

/** 智能体身份色：明暗各一套 OKLCH；内置预设按名册固定入槽，自定义预设哈希入槽，不随排序漂移。 */
const LEDGER_PALETTE: string[] = [
  "light-dark(oklch(0.55 0.22 263), oklch(0.70 0.16 261))",
  "light-dark(oklch(0.62 0.13 215), oklch(0.78 0.09 220))",
  "light-dark(oklch(0.58 0.13 160), oklch(0.77 0.13 160))",
  "light-dark(oklch(0.56 0.18 312), oklch(0.74 0.14 312))",
  "light-dark(oklch(0.72 0.14 85), oklch(0.85 0.12 92))",
  "light-dark(oklch(0.62 0.16 25), oklch(0.78 0.13 25))",
  "light-dark(oklch(0.62 0.13 125), oklch(0.80 0.12 128))",
  "light-dark(oklch(0.68 0.15 55), oklch(0.81 0.13 58))",
  "light-dark(oklch(0.60 0.18 330), oklch(0.74 0.14 330))",
  "light-dark(oklch(0.68 0.11 205), oklch(0.80 0.09 205))",
  "light-dark(oklch(0.52 0.09 60), oklch(0.68 0.08 62))",
]

const LEDGER_AGENT_SLOTS: Record<string, number> = {
  "werden-supervisor": 0,
  "werden-literature": 1,
  "werden-experiment": 2,
  "werden-ideation": 3,
  "werden-figures": 4,
  "werden-manuscript": 5,
  "werden-patent": 6,
  "werden-presentation": 7,
  "werden-math": 8,
  "werden-math-explorer": 9,
  "werden-math-referee": 10,
}

function ledgerAgentColor(agentId: string): string {
  const known = LEDGER_AGENT_SLOTS[agentId]
  const slot =
    known ??
    (Math.abs([...agentId].reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)) % LEDGER_PALETTE.length)
  return LEDGER_PALETTE[slot] ?? LEDGER_PALETTE[0]!
}

const LEDGER_RANGES = [
  { id: 7, label: "近 7 天" },
  { id: 30, label: "近 30 天" },
  { id: 0, label: "全部" },
] as const
type LedgerRangeId = (typeof LEDGER_RANGES)[number]["id"]

type LedgerMetric = "runs" | "tokens"
type LedgerSortId = "name" | "runs" | "tokens" | "cost" | "dur" | "ttft" | "tps"

const LEDGER_WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const

const LEDGER_RUN_STATUS: Record<ResearchDossierRun["status"], { label: string; className: string }> = {
  completed: { label: "完成", className: "bg-success/15 text-success" },
  failed: { label: "失败", className: "bg-destructive/15 text-destructive" },
  interrupted: { label: "中断", className: "bg-muted text-muted-foreground" },
  waiting_approval: { label: "待你审批", className: "bg-info/15 text-info" },
  pending: { label: "排队中", className: "bg-muted text-muted-foreground" },
  running: { label: "运行中", className: "bg-info/15 text-info" },
}

function ledgerDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return "—"
  const seconds = Math.round(ms / 1000)
  if (seconds < 60) return `${seconds} 秒`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return seconds % 60 === 0 ? `${minutes} 分` : `${minutes} 分 ${seconds % 60} 秒`
  const hours = Math.floor(minutes / 60)
  return minutes % 60 === 0 ? `${hours} 小时` : `${hours} 小时 ${minutes % 60} 分`
}

function ledgerIsoDay(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, "0")
  const day = String(date.getUTCDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/** 周一为一周起点。 */
function ledgerWeekStart(date: Date): Date {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  const weekday = copy.getUTCDay() === 0 ? 7 : copy.getUTCDay()
  copy.setUTCDate(copy.getUTCDate() - (weekday - 1))
  return copy
}

function ledgerNiceTicks(max: number, count: number): number[] {
  if (!(max > 0)) return Array.from({ length: count + 1 }, (_, i) => i)
  const raw = max / count
  const power = Math.pow(10, Math.floor(Math.log10(raw)))
  const unit = raw / power
  const step = (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 2.5 ? 2.5 : unit <= 5 ? 5 : 10) * power
  return Array.from({ length: count + 1 }, (_, i) => step * i)
}

function ledgerBucketTitle(key: string, weekly: boolean): string {
  const date = new Date(key + "T00:00:00Z")
  if (weekly) return `${date.getUTCMonth() + 1}/${date.getUTCDate()} 这一周`
  return `${date.getUTCFullYear()}/${date.getUTCMonth() + 1}/${date.getUTCDate()} ${LEDGER_WEEKDAYS[date.getUTCDay()]}`
}

function ledgerRunTime(startedAt: string): string {
  const date = new Date(startedAt)
  if (Number.isNaN(date.getTime())) return startedAt
  return `${date.getMonth() + 1}/${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`
}

function useLedgerWidth(ref: React.RefObject<HTMLDivElement | null>): number {
  const [width, setWidth] = React.useState(680)
  React.useEffect(() => {
    const node = ref.current
    if (!node || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width
      if (next && next > 40) setWidth(next)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref])
  return width
}

/**
 * 研究者画像（可编辑持久化至 `.werden/dossier/profile.json`）+ 真实可回溯科研贡献账本（零伪造统计）。
 */
function AiProfileSection({
  profile,
  onSaveProfile,
  metrics,
  topics,
}: {
  profile: ResearcherProfileData
  onSaveProfile: (next: ResearcherProfileData) => void
  metrics: ResearchDossierMetrics | null | undefined
  topics: ResearchTopic[]
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState<ResearcherProfileData>(profile)
  const [tagInput, setTagInput] = React.useState("")
  const [ledgerRange, setLedgerRange] = React.useState<LedgerRangeId>(30)
  const [ledgerMetric, setLedgerMetric] = React.useState<LedgerMetric>("runs")
  const [hoverBucket, setHoverBucket] = React.useState<number | null>(null)
  const [ledgerDay, setLedgerDay] = React.useState<string | null>(null)
  const [heatMetric, setHeatMetric] = React.useState<LedgerMetric>("runs")
  const [tableSort, setTableSort] = React.useState<{ id: LedgerSortId; dir: 1 | -1 }>({
    id: "runs",
    dir: -1,
  })
  const chartRef = React.useRef<HTMLDivElement | null>(null)
  const chartWidth = useLedgerWidth(chartRef)

  React.useEffect(() => {
    setDraft(profile)
  }, [profile])

  const addInterest = () => {
    const clean = tagInput.trim()
    if (!clean || draft.interests.includes(clean)) return
    setDraft((prev) => ({ ...prev, interests: [...prev.interests, clean] }))
    setTagInput("")
  }

  const usages = React.useMemo(
    () => [...(metrics?.agentUsage ?? [])].sort((a, b) => b.runs - a.runs),
    [metrics]
  )
  const activityDays = React.useMemo(
    () => [...(metrics?.activityDays ?? [])].sort((a, b) => a.date.localeCompare(b.date)),
    [metrics]
  )
  const hasRuns = (metrics?.totalSessions ?? 0) > 0 || activityDays.length > 0
  const tokensOn = metrics?.totalTokens != null
  const dayInfo = React.useMemo(
    () => new Map(activityDays.map((day) => [day.date, day])),
    [activityDays]
  )

  interface LedgerBucket {
    key: string
    label: string
    weekly: boolean
    runs: number
    tokens: number | null
    byAgent: Map<string, { runs: number; tokens: number | null }>
  }

  const buckets = React.useMemo<LedgerBucket[]>(() => {
    const today = new Date()
    const eat = (bucket: LedgerBucket, day: (typeof activityDays)[number]) => {
      bucket.runs += day.runs
      if (day.tokens != null) bucket.tokens = (bucket.tokens ?? 0) + day.tokens
      for (const slice of day.byAgent ?? []) {
        const slot = bucket.byAgent.get(slice.agentId)
        if (slot) {
          slot.runs += slice.runs
          if (slice.tokens != null) slot.tokens = (slot.tokens ?? 0) + slice.tokens
        } else {
          bucket.byAgent.set(slice.agentId, { runs: slice.runs, tokens: slice.tokens ?? null })
        }
      }
    }
    if (ledgerRange === 0) {
      const weeks: LedgerBucket[] = []
      const index = new Map<string, number>()
      for (let back = 52; back >= 0; back -= 1) {
        const start = ledgerWeekStart(today)
        start.setUTCDate(start.getUTCDate() - back * 7)
        const key = ledgerIsoDay(start)
        index.set(key, weeks.length)
        weeks.push({
          key,
          label: `${start.getUTCMonth() + 1}/${start.getUTCDate()}`,
          weekly: true,
          runs: 0,
          tokens: null,
          byAgent: new Map(),
        })
      }
      for (const day of activityDays) {
        const slot = index.get(ledgerIsoDay(ledgerWeekStart(new Date(day.date + "T00:00:00Z"))))
        const bucket = slot === undefined ? undefined : weeks[slot]
        if (bucket) eat(bucket, day)
      }
      return weeks
    }
    const list: LedgerBucket[] = []
    const index = new Map<string, number>()
    for (let back = ledgerRange - 1; back >= 0; back -= 1) {
      const day = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
      day.setUTCDate(day.getUTCDate() - back)
      const key = ledgerIsoDay(day)
      index.set(key, list.length)
      list.push({
        key,
        label: `${day.getUTCMonth() + 1}/${day.getUTCDate()}`,
        weekly: false,
        runs: 0,
        tokens: null,
        byAgent: new Map(),
      })
    }
    for (const day of activityDays) {
      const slot = index.get(day.date)
      const bucket = slot === undefined ? undefined : list[slot]
      if (bucket) eat(bucket, day)
    }
    return list
  }, [activityDays, ledgerRange])

  const series = React.useMemo(() => {
    const totals = new Map<string, { metric: number; runs: number }>()
    for (const bucket of buckets) {
      for (const [agentId, slice] of Array.from(bucket.byAgent.entries())) {
        const slot = totals.get(agentId) ?? { metric: 0, runs: 0 }
        slot.metric += ledgerMetric === "tokens" ? slice.tokens ?? 0 : slice.runs
        slot.runs += slice.runs
        totals.set(agentId, slot)
      }
    }
    const named = Array.from(totals.entries())
      .map(([agentId, slot]) => ({
        agentId,
        total: slot.metric,
        runs: slot.runs,
        name: usages.find((usage) => usage.agentId === agentId)?.name ?? agentId,
      }))
      .sort((a, b) => b.total - a.total)
    const top = named.slice(0, 5).map((row) => ({ ...row, color: ledgerAgentColor(row.agentId), other: false }))
    const rest = named.slice(5)
    const restMetric = rest.reduce((acc, row) => acc + row.total, 0)
    const restRuns = rest.reduce((acc, row) => acc + row.runs, 0)
    const other =
      restMetric > 0
        ? [
            {
              agentId: "__ledger_other__",
              total: restMetric,
              runs: restRuns,
              name: "其他",
              color: "var(--muted-foreground)",
              other: true,
            },
          ]
        : []
    return [...top, ...other]
  }, [buckets, ledgerMetric, usages])

  const seriesValueOf = (bucket: LedgerBucket, agentId: string, other: boolean): number => {
    if (!other) {
      const slice = bucket.byAgent.get(agentId)
      return ledgerMetric === "tokens" ? slice?.tokens ?? 0 : slice?.runs ?? 0
    }
    const topIds = new Set(series.filter((row) => !row.other).map((row) => row.agentId))
    let sum = 0
    for (const [id, slice] of Array.from(bucket.byAgent.entries())) {
      if (topIds.has(id)) continue
      sum += ledgerMetric === "tokens" ? slice.tokens ?? 0 : slice.runs
    }
    return sum
  }

  const metricLabel = ledgerMetric === "runs" ? "运行" : "Token"
  const metricValue = (value: number) =>
    ledgerMetric === "tokens" ? formatCompactCount(value) : String(Math.round(value))
  const rangeLabel = LEDGER_RANGES.find((option) => option.id === ledgerRange)?.label ?? "近 30 天"

  const agentRunTotals = usages.reduce(
    (acc, usage) => ({ runs: acc.runs + usage.runs, completed: acc.completed + usage.completed }),
    { runs: 0, completed: 0 }
  )
  const anomalyRuns = Math.max(0, agentRunTotals.runs - agentRunTotals.completed)

  const tableValueOf = (usage: ResearchDossierAgentUsage, id: LedgerSortId): number | string => {
    switch (id) {
      case "name":
        return usage.name
      case "runs":
        return usage.runs
      case "tokens":
        return usage.tokens ?? -1
      case "cost":
        return usage.cost ?? -1
      case "dur":
        return usage.avgDurationMs ?? -1
      case "ttft":
        return usage.avgTtftSeconds ?? -1
      default:
        return usage.tokensPerSecond ?? -1
    }
  }
  const tableRows = React.useMemo(
    () =>
      [...usages].sort((a, b) => {
        if (tableSort.id === "name") return a.name.localeCompare(b.name, "zh") * tableSort.dir
        return (
          ((tableValueOf(a, tableSort.id) as number) - (tableValueOf(b, tableSort.id) as number)) *
          tableSort.dir
        )
      }),
    [usages, tableSort]
  )
  const costTotal = usages.reduce((acc, usage) => acc + (usage.cost ?? 0), 0)
  const costKnown = usages.some((usage) => usage.cost != null)

  const flow = React.useMemo(() => {
    const byId = new Map(usages.map((usage) => [usage.agentId, usage]))
    const roots = [...usages]
      .filter((usage) => usage.dispatched > 0)
      .sort((a, b) => b.dispatched - a.dispatched)
    const root = roots[0]
    if (!root) return null
    const tier1 = [...root.children]
      .map((child) => ({ ...child, usage: byId.get(child.agentId) }))
      .sort((a, b) => b.runs - a.runs)
    const leaves: Array<{
      agentId: string
      name: string
      runs: number
      tokens: number | null
      parent: string
    }> = []
    for (const tier of tier1) {
      const childUsage = byId.get(tier.agentId)
      for (const sub of childUsage?.children ?? []) {
        leaves.push({
          agentId: sub.agentId,
          name: sub.name,
          runs: sub.runs,
          tokens: sub.tokens,
          parent: tier.agentId,
        })
      }
    }
    return { root, tier1, leaves }
  }, [usages])

  const heatCells = React.useMemo(() => {
    const today = new Date()
    const start = ledgerWeekStart(today)
    start.setUTCDate(start.getUTCDate() - 52 * 7)
    const cells: Array<{ date: string; value: number }> = []
    const index = new Map<string, number>()
    for (let i = 0; i < 53 * 7; i += 1) {
      const day = new Date(start)
      day.setUTCDate(day.getUTCDate() + i)
      index.set(ledgerIsoDay(day), cells.length)
      cells.push({ date: ledgerIsoDay(day), value: 0 })
    }
    for (const day of activityDays) {
      const at = index.get(day.date)
      const cell = at === undefined ? undefined : cells[at]
      if (cell) cell.value = heatMetric === "tokens" ? day.tokens ?? 0 : day.runs
    }
    return cells
  }, [activityDays, heatMetric])
  const heatLevels = React.useMemo(() => {
    const positive = heatCells
      .map((cell) => cell.value)
      .filter((value) => value > 0)
      .sort((a, b) => a - b)
    const pick = (ratio: number) =>
      positive[Math.min(positive.length - 1, Math.floor(positive.length * ratio))] ?? 1
    return { t1: pick(0.35), t2: pick(0.65), t3: pick(0.88) }
  }, [heatCells])
  const heatMonths = React.useMemo(() => {
    const marks: Array<{ col: number; label: string }> = []
    for (let week = 0; week < 53; week += 1) {
      const start = ledgerWeekStart(new Date())
      start.setUTCDate(start.getUTCDate() - (52 - week) * 7)
      const last = marks[marks.length - 1]
      if (week === 0 || (start.getUTCDate() <= 7 && (!last || week - last.col >= 3))) {
        marks.push({ col: week, label: `${start.getUTCMonth() + 1}月` })
      }
    }
    return marks
  }, [])
  const heatCellClass = (value: number) =>
    value <= 0
      ? "bg-muted"
      : value <= heatLevels.t1
        ? "bg-info/30"
        : value <= heatLevels.t2
          ? "bg-info/55"
          : value <= heatLevels.t3
            ? "bg-info/80"
            : "bg-info"

  const ledgerRows = React.useMemo(() => {
    const rows = metrics?.recentRuns ?? []
    return ledgerDay ? rows.filter((run) => run.startedAt.slice(0, 10) === ledgerDay) : rows
  }, [metrics, ledgerDay])

  const tileClass = (selected: boolean) =>
    cn(
      "flex min-w-0 flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left",
      selected ? "bg-card ring-2 ring-primary/35" : "bg-muted/50 ring-1 ring-border/60"
    )
  const totalDispatchRuns = flow ? flow.tier1.reduce((acc, tier) => acc + tier.runs, 0) : 0

  const tableColumns: Array<{ id: LedgerSortId; label: string }> = [
    { id: "name", label: "名称" },
    { id: "runs", label: "运行" },
    { id: "tokens", label: "Token" },
    { id: "cost", label: "费用" },
    { id: "dur", label: "平均耗时" },
    { id: "ttft", label: "首字" },
    { id: "tps", label: "速度" },
  ]

  const chartHeight = 240
  const chartMargin = { left: 44, right: 6, top: 10, bottom: 22 }
  const chartPlotW = Math.max(80, chartWidth - chartMargin.left - chartMargin.right)
  const chartPlotH = chartHeight - chartMargin.top - chartMargin.bottom
  const chartTotals = buckets.map((bucket) =>
    series.reduce((acc, row) => acc + seriesValueOf(bucket, row.agentId, row.other), 0)
  )
  const chartTicks = ledgerNiceTicks(Math.max(0, ...chartTotals), 3)
  const chartTop = chartTicks[chartTicks.length - 1] ?? 1
  const chartY = (value: number) =>
    chartMargin.top + chartPlotH - (value / (chartTop || 1)) * chartPlotH
  const slotWidth = chartTotals.length > 0 ? chartPlotW / chartTotals.length : chartPlotW
  const barWidth = Math.max(3, Math.min(slotWidth - 4, 26))
  const hoverInfo = hoverBucket === null ? undefined : buckets[hoverBucket]

  return (
    <div
      data-slot="research-settings-profile"
      className="flex flex-col gap-4"
    >
      {/* 1. 可编辑研究者跨课题画像 */}
      <section className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div
          aria-hidden
          className="h-20 w-full"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in oklab, var(--chart-2) 32%, var(--card)), color-mix(in oklab, var(--chart-1) 18%, var(--card)), color-mix(in oklab, var(--chart-4) 16%, var(--card)))",
          }}
        />
        <div className="relative -mt-8 flex flex-col gap-3.5 px-4 pb-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <span
              aria-hidden
              className="flex size-14 items-center justify-center rounded-2xl border-2 border-card text-lg font-semibold text-primary-foreground shadow-xs"
              style={{
                background:
                  "linear-gradient(135deg, var(--chart-2), var(--chart-3), var(--chart-4))",
              }}
            >
              {(editing ? draft.userName : profile.userName).slice(0, 1) || "研"}
            </span>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">
                {topics.length} 个在研课题
              </Badge>
              {profile.revision !== undefined ? (
                <Badge variant="outline">画像修订 v{profile.revision}</Badge>
              ) : null}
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
              className="grid gap-3 rounded-xl border border-border/70 bg-muted/40 p-3.5"
            >
              <div className="grid gap-3 @lg/settings-body:grid-cols-2">
                <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                  称呼 / 署名
                  <Input
                    value={draft.userName}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, userName: e.target.value }))
                    }
                    placeholder="如：陈予安"
                  />
                </label>
                <div className="grid gap-1 text-xs font-medium text-muted-foreground">
                  <span>学术阶段（决定小准解释颗粒度）</span>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {ACADEMIC_STAGES.map((stage) => {
                      const active = draft.academicStage === stage
                      return (
                        <button
                          key={stage}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setDraft((prev) => ({ ...prev, academicStage: stage }))
                          }
                          className={cn(
                            "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-card text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {stage}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <label className="grid gap-1 text-xs font-medium text-muted-foreground">
                当前研究主线与跨课题记忆提示（注入总控与分身上下文）
                <Textarea
                  rows={2}
                  value={draft.headline}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, headline: e.target.value }))
                  }
                  placeholder="描述你正在攻关的方向、方法偏好与严谨度要求…"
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
                          setDraft((prev) => ({
                            ...prev,
                            interests: prev.interests.filter((item) => item !== tag),
                          }))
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
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          addInterest()
                        }
                      }}
                      placeholder="新增关键词…"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label="添加关键词"
                      onClick={addInterest}
                    >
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
                      headline: draft.headline.trim(),
                    })
                    setEditing(false)
                  }}
                >
                  保存至研究者画像
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight text-card-foreground">
                  {profile.userName}
                </h3>
                <Badge variant="outline">{profile.academicStage}</Badge>
                {profile.institution ? (
                  <span className="text-xs text-muted-foreground">
                    {profile.institution}
                  </span>
                ) : null}
              </div>
              <p className="text-sm/relaxed text-muted-foreground">
                {profile.headline || "尚未填写研究方向简介，点击右上角「编辑画像」补充后可由小准跨课题自动引用。"}
              </p>
              {profile.interests.length > 0 ? (
                <div className="mt-0.5 flex flex-wrap gap-1.5">
                  {profile.interests.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>

      {/* 2. 人机科研贡献账本：指标透镜 × 多智能体 × 可下钻账目（严格真实聚合） */}
      <section className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-card-foreground">人机科研贡献账本</h4>
            <p className="mt-0.5 text-xs text-muted-foreground">
              统计自 &lt;UserScienceRoot&gt;/.werden 事实库与真实智能体运行账本，支撑论文 AI 辅助声明复盘
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {ledgerDay ? (
              <button
                type="button"
                onClick={() => setLedgerDay(null)}
                aria-label={`清除账目日期筛选 ${ledgerDay}`}
                data-slot="research-ledger-day-clear"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground"
              >
                {ledgerDay}
                <XIcon className="size-3" />
              </button>
            ) : null}
            {metrics?.isDemoSample ? (
              <Badge variant="outline">演示样本数据</Badge>
            ) : (
              <Badge variant="secondary">实时事实聚合</Badge>
            )}
          </div>
        </div>

        {hasRuns ? (
          <>
            <p className="text-xs text-muted-foreground">
              {metrics
                ? `${usages.length} 个智能体累计完成 ${metrics.totalSessions ?? 0} 次运行，核实 ${metrics.anchors.verified} 处原文锚点，交付 ${metrics.deliverablesCount} 份成果。`
                : "账本会随首轮智能体运行自动生成。"}
            </p>

            {/* 指标瓦片透镜：运行 / Token 驱动趋势图，其余为累计口径 */}
            <div className="flex flex-wrap items-stretch justify-between gap-2">
              <div className="grid flex-1 grid-cols-2 gap-2 @xl/settings-body:grid-cols-3 @4xl/settings-body:grid-cols-6">
                <button
                  type="button"
                  aria-pressed={ledgerMetric === "runs"}
                  onClick={() => setLedgerMetric("runs")}
                  data-slot="research-ledger-tile"
                  data-metric="runs"
                  className={cn(
                    tileClass(ledgerMetric === "runs"),
                    ledgerMetric !== "runs" && "cursor-pointer hover:bg-accent/40"
                  )}
                >
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <BotIcon className="size-3.5 text-info" />
                    运行
                  </span>
                  <span className="text-lg font-semibold tabular-nums text-card-foreground">
                    {metrics ? metrics.totalSessions ?? 0 : 0}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {`完成 ${agentRunTotals.completed}${anomalyRuns > 0 ? ` · 异常 ${anomalyRuns}` : ""}`}
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={ledgerMetric === "tokens"}
                  disabled={!tokensOn}
                  onClick={() => setLedgerMetric("tokens")}
                  data-slot="research-ledger-tile"
                  data-metric="tokens"
                  className={cn(
                    tileClass(tokensOn && ledgerMetric === "tokens"),
                    !tokensOn && "opacity-60",
                    tokensOn && ledgerMetric !== "tokens" && "cursor-pointer hover:bg-accent/40"
                  )}
                >
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <SparklesIcon className="size-3.5 text-chart-3" />
                    Token
                  </span>
                  <span
                    className={cn(
                      "text-lg font-semibold tabular-nums text-card-foreground",
                      !tokensOn && "text-sm font-medium text-muted-foreground"
                    )}
                  >
                    {tokensOn ? formatCompactCount(metrics?.totalTokens ?? null) : "未统计"}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {tokensOn ? "随会话账本回填用量" : "宿主未提供用量时如实留空"}
                  </span>
                </button>
                <div className={tileClass(false)}>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ClockIcon className="size-3.5 text-chart-2" />
                    累计耗时
                  </span>
                  <span className="text-lg font-semibold tabular-nums text-card-foreground">
                    {ledgerDuration(metrics?.totalDurationMs ?? null)}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {agentRunTotals.runs > 0
                      ? `每次平均 ${ledgerDuration((metrics?.totalDurationMs ?? 0) / agentRunTotals.runs)}`
                      : "还没有运行"}
                  </span>
                </div>
                <div className={tileClass(false)}>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <BookCheckIcon className="size-3.5 text-success" />
                    核实原文锚点
                  </span>
                  <span className="text-lg font-semibold tabular-nums text-card-foreground">
                    {metrics ? metrics.anchors.verified : 0}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {metrics
                      ? `摘要降级 ${metrics.anchors.abstractOnly} · 待对齐 ${metrics.anchors.stale}`
                      : "尚无解析锚点"}
                  </span>
                </div>
                <div className={tileClass(false)}>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <DatabaseIcon className="size-3.5 text-info" />
                    入库与精排文献
                  </span>
                  <span className="text-lg font-semibold tabular-nums text-card-foreground">
                    {metrics ? `${metrics.parsedPapersCount} / ${metrics.papersCount}` : "0 / 0"}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">跨课题去重共享 PDF 库</span>
                </div>
                <div className={tileClass(false)}>
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <FileCheck2Icon className="size-3.5 text-chart-2" />
                    定稿报告与卡片
                  </span>
                  <span className="text-lg font-semibold tabular-nums text-card-foreground">
                    {metrics ? metrics.deliverablesCount : 0}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">通过出处审计的交付物</span>
                </div>
              </div>
              <div className="flex items-center gap-1 self-start rounded-lg bg-muted/60 p-1">
                {LEDGER_RANGES.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={ledgerRange === option.id}
                    onClick={() => {
                      setLedgerRange(option.id)
                      setLedgerDay(null)
                    }}
                    className={cn(
                      "cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                      ledgerRange === option.id
                        ? "bg-card text-card-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 趋势图（按智能体堆叠）+ 榜单 */}
            <div className="grid gap-4 @3xl/settings-body:grid-cols-[minmax(0,1fr)_248px]">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-card-foreground">智能体用量趋势</p>
                  <p className="text-xs text-muted-foreground">
                    {ledgerRange === 0
                      ? `按周聚合 · 全部窗口 · 按${metricLabel}堆叠`
                      : `按天 · ${rangeLabel} · 按${metricLabel}堆叠 · 点一天可筛选账目`}
                  </p>
                </div>
                <div ref={chartRef} className="relative min-h-[240px] flex-1" data-slot="research-ledger-chart">
                  <svg
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    role="img"
                    aria-label={`${rangeLabel}${metricLabel}堆叠趋势，按智能体拆分`}
                    className="absolute inset-0 h-full w-full"
                  >
                    {chartTicks.map((tick) => (
                      <g key={tick}>
                        <line
                          x1={chartMargin.left}
                          x2={chartMargin.left + chartPlotW}
                          y1={chartY(tick)}
                          y2={chartY(tick)}
                          stroke="var(--border)"
                          strokeDasharray="2 4"
                        />
                        <text
                          x={chartMargin.left - 6}
                          y={chartY(tick) + 4}
                          textAnchor="end"
                          className="fill-muted-foreground text-xs tabular-nums"
                        >
                          {ledgerMetric === "tokens" ? formatCompactCount(tick) : String(Math.round(tick))}
                        </text>
                      </g>
                    ))}
                    {buckets.map((bucket, index) =>
                      index % Math.max(1, Math.ceil(buckets.length / 8)) === 0 ||
                      index === buckets.length - 1 ? (
                        <text
                          key={bucket.key}
                          x={chartMargin.left + slotWidth * index + slotWidth / 2}
                          y={chartHeight - 6}
                          textAnchor="middle"
                          className="fill-muted-foreground text-xs tabular-nums"
                        >
                          {bucket.label}
                        </text>
                      ) : null
                    )}
                    {hoverBucket !== null ? (
                      <rect
                        x={chartMargin.left + slotWidth * hoverBucket}
                        y={chartMargin.top}
                        width={slotWidth}
                        height={chartPlotH}
                        rx={4}
                        className="fill-foreground"
                        opacity={0.05}
                      />
                    ) : null}
                    {buckets.map((bucket, index) => {
                      const x = chartMargin.left + slotWidth * index + (slotWidth - barWidth) / 2
                      let acc = 0
                      return (
                        <g
                          key={bucket.key}
                          opacity={hoverBucket === null || hoverBucket === index ? 1 : 0.35}
                        >
                          {series.map((row) => {
                            const value = seriesValueOf(bucket, row.agentId, row.other)
                            if (value <= 0) return null
                            const y1 = chartY(acc)
                            acc += value
                            const y0 = chartY(acc)
                            return (
                              <rect
                                key={row.agentId}
                                x={x}
                                y={y0}
                                width={barWidth}
                                height={Math.max(0.5, y1 - y0)}
                                fill={row.color}
                                stroke="var(--card)"
                                strokeWidth={0.6}
                              />
                            )
                          })}
                        </g>
                      )
                    })}
                    <rect
                      x={chartMargin.left}
                      y={chartMargin.top}
                      width={chartPlotW}
                      height={chartPlotH}
                      fill="transparent"
                      onPointerMove={(event) => {
                        const rect = event.currentTarget.getBoundingClientRect()
                        const x = ((event.clientX - rect.left) / rect.width) * chartWidth
                        const slot = Math.floor((x - chartMargin.left) / slotWidth)
                        setHoverBucket(slot >= 0 && slot < buckets.length ? slot : null)
                      }}
                      onPointerLeave={() => setHoverBucket(null)}
                      onClick={() => {
                        const bucket = hoverBucket === null ? undefined : buckets[hoverBucket]
                        if (!bucket || bucket.weekly) return
                        setLedgerDay((current) => (current === bucket.key ? null : bucket.key))
                      }}
                    />
                  </svg>
                  {hoverInfo ? (
                    <div
                      className="pointer-events-none absolute z-10 w-52 rounded-xl border border-border/70 bg-popover p-2.5 text-xs shadow-md"
                      style={{
                        left: Math.min(
                          Math.max(0, (hoverBucket ?? 0) * slotWidth + chartMargin.left + slotWidth / 2 + 12),
                          Math.max(0, chartWidth - 216)
                        ),
                        top: chartMargin.top,
                      }}
                    >
                      <p className="font-medium text-card-foreground">
                        {ledgerBucketTitle(hoverInfo.key, hoverInfo.weekly)}
                      </p>
                      <div className="mt-1.5 flex flex-col gap-0.5">
                        {series
                          .map((row) => ({ row, value: seriesValueOf(hoverInfo, row.agentId, row.other) }))
                          .filter((entry) => entry.value > 0)
                          .sort((a, b) => b.value - a.value)
                          .map((entry) => (
                            <div key={entry.row.agentId} className="flex items-center gap-2">
                              <span
                                aria-hidden
                                className="size-2 shrink-0 rounded-full"
                                style={{ background: entry.row.color }}
                              />
                              <span className="min-w-0 flex-1 truncate text-muted-foreground">
                                {entry.row.name}
                              </span>
                              <span className="shrink-0 font-medium tabular-nums text-card-foreground">
                                {metricValue(entry.value)}
                              </span>
                            </div>
                          ))}
                      </div>
                      <p className="mt-1.5 border-t border-border/60 pt-1.5 font-medium tabular-nums text-card-foreground">
                        合计 {metricValue(series.reduce((acc, row) => acc + seriesValueOf(hoverInfo, row.agentId, row.other), 0))}
                        {ledgerMetric === "tokens" ? "" : ` · ${hoverInfo.runs} 次运行`}
                      </p>
                      {hoverInfo.weekly ? null : (
                        <p className="mt-1 text-muted-foreground">点击查看当日账目</p>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="flex min-w-0 flex-col gap-1" data-slot="research-ledger-rank">
                <p className="text-xs text-muted-foreground">按{metricLabel}排序 · {rangeLabel}</p>
                {series.map((row) => (
                  <div key={row.agentId} className="flex flex-col gap-0.5 px-0.5 py-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-card-foreground">
                        <span
                          aria-hidden
                          className="size-2 shrink-0 rounded-full"
                          style={{ background: row.color }}
                        />
                        <span className="truncate">{row.name}</span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold tabular-nums text-card-foreground">
                        {metricValue(row.total)}
                      </span>
                    </span>
                    <span className="block h-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${Math.max(2, Math.round((row.total / Math.max(1, Math.max(...series.map((s) => s.total)))) * 100))}%`,
                          background: row.color,
                        }}
                      />
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {row.other ? "其余智能体合计" : `${row.runs} 次运行`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 智能体明细表 */}
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-card-foreground">智能体明细</p>
              <p className="text-xs text-muted-foreground">
                本窗口内每个智能体的表现，点表头重新排序；费用与首字速度要等宿主提供模型级用量后才会点亮
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-xl border-collapse text-xs" data-slot="research-ledger-table">
                  <thead>
                    <tr>
                      {tableColumns.map((column) => (
                        <th
                          key={column.id}
                          scope="col"
                          aria-sort={
                            tableSort.id === column.id
                              ? tableSort.dir === -1
                                ? "descending"
                                : "ascending"
                              : undefined
                          }
                          className={cn(
                            "border-b border-border/60 px-2 py-2 text-right font-medium text-muted-foreground first:text-left last:text-right",
                            column.id === "name" && "text-left"
                          )}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setTableSort((current) =>
                                current.id === column.id
                                  ? { id: current.id, dir: current.dir === 1 ? -1 : 1 }
                                  : { id: column.id, dir: column.id === "name" ? 1 : -1 }
                              )
                            }
                            className={cn(
                              "inline-flex cursor-pointer items-center gap-1 font-medium hover:text-foreground",
                              tableSort.id === column.id && "text-card-foreground"
                            )}
                          >
                            {column.id === "cost" || column.id === "ttft" || column.id === "tps"
                              ? `${column.label}`
                              : column.label}
                            {tableSort.id === column.id ? (
                              <span aria-hidden>{tableSort.dir === -1 ? "↓" : "↑"}</span>
                            ) : null}
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((usage) => (
                      <tr key={usage.agentId} className="border-b border-border/40 last:border-b-0">
                        <td className="px-2 py-2 text-left">
                          <span className="inline-flex items-center gap-2 font-medium text-card-foreground">
                            <span
                              aria-hidden
                              className="size-2 shrink-0 rounded-full"
                              style={{ background: ledgerAgentColor(usage.agentId) }}
                            />
                            {usage.name}
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums text-card-foreground">{usage.runs}</td>
                        <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                          {usage.tokens == null ? "—" : formatCompactCount(usage.tokens)}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                          {usage.cost == null ? "—" : `¥${usage.cost.toFixed(2)}`}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                          {ledgerDuration(usage.avgDurationMs)}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                          {usage.avgTtftSeconds == null ? "—" : `${usage.avgTtftSeconds.toFixed(1)} 秒`}
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                          {usage.tokensPerSecond == null ? "—" : `${Math.round(usage.tokensPerSecond)} tok/s`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-border/60 font-semibold">
                      <td className="px-2 py-2 text-left text-card-foreground">合计</td>
                      <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                        {agentRunTotals.runs}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                        {tokensOn ? formatCompactCount(metrics?.totalTokens ?? null) : "—"}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                        {costKnown ? `¥${costTotal.toFixed(2)}` : "—"}
                      </td>
                      <td className="px-2 py-2 text-right tabular-nums text-card-foreground">
                        {ledgerDuration(metrics?.totalDurationMs ?? null)}
                      </td>
                      <td className="px-2 py-2 text-right text-muted-foreground">—</td>
                      <td className="px-2 py-2 text-right text-muted-foreground">—</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* 派活流向（分身还可以再派子分身） */}
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-card-foreground">派活流向</p>
              <p className="text-xs text-muted-foreground">
                分身下面还可以再派子分身，线宽对应派活次数
              </p>
              {flow ? (() => {
                const width = 760
                const height = 252
                const bw = 10
                const mt = 30
                const mb = 4
                const x0 = 8
                const x1 = 280
                const x2 = 588
                const tier1 = flow.tier1
                const gap =
                  tier1.length > 1
                    ? Math.min(30, Math.max(16, Math.round((height - mt - mb) / (tier1.length * 2.6))))
                    : 0
                const h1sum = tier1.reduce(
                  (acc, tier) => acc + Math.max(tier.runs, tier.usage?.dispatched ?? 0),
                  0
                )
                const unit = h1sum > 0 ? Math.max(2, (height - mt - mb - gap * (tier1.length - 1)) / h1sum) : 0
                const leaves = flow.leaves
                const g2 =
                  leaves.length > 1
                    ? Math.min(14, Math.max(6, Math.round((height - mt - mb) / (leaves.length * 3))))
                    : 0
                const h2sum = leaves.reduce((acc, leaf) => acc + leaf.runs, 0)
                const unit2 =
                  h2sum > 0 ? Math.min(unit, Math.max(2, (height - mt - mb - g2 * (leaves.length - 1)) / h2sum)) : unit
                let cursor = mt
                const tierPos = tier1.map((tier) => {
                  const h = Math.max(tier.runs, tier.usage?.dispatched ?? 0) * unit
                  const pos = { ...tier, h, y0: cursor }
                  cursor = pos.y0 + h + gap
                  return pos
                })
                let srcBottom = mt
                const srcSegs = tierPos.map((tier) => {
                  const seg = { tier, s0: srcBottom, s1: srcBottom + tier.runs * unit }
                  srcBottom = seg.s1
                  return seg
                })
                let leafCursor = mt
                const leafPos = leaves.map((leaf) => {
                  const h = leaf.runs * unit2
                  const pos = { ...leaf, h, y0: leafCursor }
                  leafCursor = pos.y0 + h + g2
                  return pos
                })
                const midLeft = (x0 + bw + x1) / 2
                const midRight = (x1 + bw + x2) / 2
                return (
                  <>
                    <svg
                      viewBox={`0 0 ${width} ${height}`}
                      role="img"
                      aria-label={`${flow.root.name}派出 ${totalDispatchRuns} 次：${tierPos
                        .map((tier) => `${tier.name} ${tier.runs} 次`)
                        .join("，")}`}
                      className="w-full"
                    >
                      {srcSegs.map((seg) => (
                        <path
                          key={seg.tier.agentId}
                          d={`M ${x0 + bw} ${seg.s0} C ${midLeft} ${seg.s0} ${midLeft} ${seg.tier.y0} ${x1} ${seg.tier.y0} L ${x1} ${seg.tier.y0 + seg.tier.runs * unit} C ${midLeft} ${seg.tier.y0 + seg.tier.runs * unit} ${midLeft} ${seg.s1} ${x0 + bw} ${seg.s1} Z`}
                          fill={ledgerAgentColor(seg.tier.agentId)}
                          fillOpacity={0.45}
                        />
                      ))}
                      {tierPos.map((tier) => {
                        const childUsage = tier.usage
                        if (!childUsage) return null
                        let cursor2 = tier.y0
                        return (
                          <React.Fragment key={tier.agentId}>
                            {childUsage.children.map((sub) => {
                              const leaf = leafPos.find((row) => row.agentId === sub.agentId && row.parent === tier.agentId)
                              if (!leaf) return null
                              const s0 = cursor2
                              const s1 = cursor2 + leaf.h
                              cursor2 = s1
                              return (
                                <path
                                  key={sub.agentId}
                                  d={`M ${x1 + bw} ${s0} C ${midRight} ${s0} ${midRight} ${leaf.y0} ${x2} ${leaf.y0} L ${x2} ${leaf.y0 + leaf.h} C ${midRight} ${leaf.y0 + leaf.h} ${midRight} ${s1} ${x1 + bw} ${s1} Z`}
                                  fill={ledgerAgentColor(sub.agentId)}
                                  fillOpacity={0.5}
                                />
                              )
                            })}
                          </React.Fragment>
                        )
                      })}
                      <rect x={x0} y={mt} width={bw} height={Math.max(4, srcBottom - mt)} rx={3} fill={ledgerAgentColor(flow.root.agentId)} />
                      <text x={x0} y={mt - 12} className="fill-card-foreground text-xs font-semibold">
                        {flow.root.name}
                      </text>
                      <text x={x0 + 110} y={mt - 12} className="fill-muted-foreground text-xs tabular-nums">
                        派出 {totalDispatchRuns} 次
                      </text>
                      {tierPos.map((tier) => (
                        <g key={tier.agentId}>
                          <rect x={x1} y={tier.y0} width={bw} height={Math.max(3, tier.h)} rx={3} fill={ledgerAgentColor(tier.agentId)} />
                          <text x={x1} y={tier.y0 - 5} className="fill-card-foreground text-xs">
                            {tier.name} · {tier.runs} 次{tier.usage && tier.usage.dispatched > 0 ? ` · 转派 ${tier.usage.dispatched}` : ""}
                          </text>
                        </g>
                      ))}
                      {leafPos.map((leaf) => (
                        <g key={`${leaf.parent}->${leaf.agentId}`}>
                          <rect x={x2} y={leaf.y0} width={bw} height={Math.max(3, leaf.h)} rx={3} fill={ledgerAgentColor(leaf.agentId)} />
                          <text x={x2 + bw + 8} y={leaf.y0 + leaf.h / 2 + 4} className="fill-card-foreground text-xs">
                            {leaf.name}
                          </text>
                          <text
                            x={width - 4}
                            y={leaf.y0 + leaf.h / 2 + 4}
                            textAnchor="end"
                            className="fill-card-foreground text-xs font-semibold tabular-nums"
                          >
                            {leaf.runs} 次
                          </text>
                        </g>
                      ))}
                    </svg>
                    <p className="text-xs text-muted-foreground">
                      派活 {totalDispatchRuns} 次 · 子分身 {leafPos.length} 路 · 最常交给{" "}
                      <span className="font-medium text-card-foreground">{tierPos[0]?.name ?? "—"}</span>
                    </p>
                  </>
                )
              })() : (
                <p className="rounded-xl bg-muted/40 px-3 py-4 text-center text-xs text-muted-foreground">
                  本窗口内没有派活记录，工作都是研究者直接指定分身完成的。
                </p>
              )}
            </div>
          </>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>尚无智能体运行记录</EmptyTitle>
              <EmptyDescription>
                发起首轮文献检索、PDF 解析或出处审计后，这里会按真实运行账本展示每日轨迹、各专业分身贡献与派活结构，绝不展示伪造统计。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>

      {/* 3. 科研节律：最近 53 周的每日运行热力图 */}
      {hasRuns ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4" data-slot="research-ledger-heat">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-card-foreground">科研节律</p>
              <p className="mt-0.5 text-xs text-muted-foreground">最近 53 周的每日智能体运行</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-muted/60 p-1">
              {([
                { id: "runs", label: "运行", on: true },
                { id: "tokens", label: "Token", on: tokensOn },
              ] as Array<{ id: LedgerMetric; label: string; on: boolean }>).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={heatMetric === option.id}
                  disabled={!option.on}
                  onClick={() => setHeatMetric(option.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    heatMetric === option.id && option.on
                      ? "bg-card text-card-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                    !option.on && "opacity-60"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto pb-1">
            <div className="min-w-2xl">
              <div className="grid gap-0.75" style={{ gridTemplateColumns: "repeat(53, minmax(0, 1fr))" }} aria-hidden>
                {heatMonths.map((mark) => (
                  <span
                    key={`${mark.col}-${mark.label}`}
                    style={{ gridColumn: `${mark.col + 1} / span 3` }}
                    className="whitespace-nowrap text-xs text-muted-foreground"
                  >
                    {mark.label}
                  </span>
                ))}
              </div>
              <div className="flex gap-2 pt-1">
                <div className="grid w-8 shrink-0 grid-rows-7 text-xs leading-3.5 text-muted-foreground" aria-hidden>
                  <span>周一</span>
                  <span />
                  <span>周三</span>
                  <span />
                  <span>周五</span>
                  <span />
                  <span>周日</span>
                </div>
                <div
                  className="grid min-w-0 flex-1 grid-flow-col grid-rows-7 gap-0.75"
                  style={{ gridTemplateColumns: "repeat(53, minmax(0, 1fr))" }}
                  role="img"
                  aria-label={`最近 53 周每日${heatMetric === "tokens" ? "Token" : "运行"}热力图`}
                >
                  {heatCells.map((cell) => {
                    const day = dayInfo.get(cell.date)
                    return (
                      <span
                        key={cell.date}
                        title={`${cell.date} · ${day ? `${day.runs} 次运行${day.tokens != null ? ` · ${formatCompactCount(day.tokens)} Token` : ""}` : "没有运行"}`}
                        className={cn(
                          "aspect-square min-w-0 rounded-xs",
                          heatCellClass(cell.value),
                          cell.date === ledgerIsoDay(new Date()) && "ring-1 ring-foreground"
                        )}
                      />
                    )
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
                <span>颜色越深，当日智能体用量越高</span>
                <span className="inline-flex items-center gap-1">
                  少
                  <i className="inline-block size-2.5 rounded-xs bg-muted" />
                  <i className="inline-block size-2.5 rounded-xs bg-info/30" />
                  <i className="inline-block size-2.5 rounded-xs bg-info/55" />
                  <i className="inline-block size-2.5 rounded-xs bg-info/80" />
                  <i className="inline-block size-2.5 rounded-xs bg-info" />
                  多
                </span>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* 4. 账目明细：每条对应一次真实运行 */}
      {hasRuns ? (
        <section className="flex flex-col gap-2 rounded-2xl border border-border/70 bg-card p-4" data-slot="research-ledger-runs">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-card-foreground">账目明细</p>
            <p className="text-xs text-muted-foreground">
              共 {ledgerRows.length} 条{ledgerDay ? `（已筛选 ${ledgerDay}）` : ""}
              {metrics?.isDemoSample ? " · 演示样本" : " · 每条对应一次真实智能体运行"}
            </p>
          </div>
          {ledgerRows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-2xl border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted-foreground">
                    <th scope="col" className="border-b border-border/60 px-2 py-2 font-medium">时间</th>
                    <th scope="col" className="border-b border-border/60 px-2 py-2 font-medium">智能体</th>
                    <th scope="col" className="border-b border-border/60 px-2 py-2 font-medium">课题 · 节点</th>
                    <th scope="col" className="border-b border-border/60 px-2 py-2 font-medium">本次做了什么</th>
                    <th scope="col" className="border-b border-border/60 px-2 py-2 font-medium">状态</th>
                    <th scope="col" className="border-b border-border/60 px-2 py-2 text-right font-medium">Token</th>
                    <th scope="col" className="border-b border-border/60 px-2 py-2 text-right font-medium">耗时</th>
                  </tr>
                </thead>
                <tbody>
                  {ledgerRows.map((run) => {
                    const status = LEDGER_RUN_STATUS[run.status]
                    return (
                      <tr key={run.runId} className="border-b border-border/40 last:border-b-0">
                        <td className="whitespace-nowrap px-2 py-2 tabular-nums text-muted-foreground">
                          {ledgerRunTime(run.startedAt)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2">
                          <span className="inline-flex items-center gap-2 font-medium text-card-foreground">
                            <span
                              aria-hidden
                              className="size-2 shrink-0 rounded-full"
                              style={{ background: ledgerAgentColor(run.agentId) }}
                            />
                            {run.agentName}
                          </span>
                        </td>
                        <td className="max-w-40 truncate px-2 py-2 text-muted-foreground">
                          {run.objectTitle ?? "—"}
                        </td>
                        <td className="max-w-72 truncate px-2 py-2 text-card-foreground">{run.summary}</td>
                        <td className="whitespace-nowrap px-2 py-2">
                          <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", status.className)}>
                            {status.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-card-foreground">
                          {run.tokens == null ? "—" : formatCompactCount(run.tokens)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-2 text-right tabular-nums text-card-foreground">
                          {ledgerDuration(run.durationMs)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl bg-muted/40 px-3 py-4 text-center text-xs text-muted-foreground">
              这个范围内没有账目；账目明细仅保留最近的运行记录。
            </p>
          )}
        </section>
      ) : null}
    </div>
  )
}

function ResearchSettings({
  modelSettings,
  settingsSections,
  skin,
  colorMode,
  density,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
  preferences: preferencesProp,
  onPreferencesChange,
  storageRoot = "~/WerdenScience",
  checks = [],
  profile: profileProp,
  onSaveProfile,
  dossierMetrics,
  open = true,
  onOpenChange,
  embedded = false,
  initialTab = "profile",
  userName = "陈予安",
  userRole = "硕士研究生",
  dossierHeadline = "正在开展临近空间乘波体前缘气动热与热防护权衡研究，要求每条学术结论可回溯至原论文页码与段落锚点。",
  dossierInterests = ["乘波体前缘", "热流测量", "证据可回溯写作"],
  topics = [],
  agents = [],
  onOpenCapabilities,
  className,
}: ResearchSettingsProps) {
  const [selectedTab, setTab] = React.useState<string>(initialTab)
  const sections = researchContributionViews(settingsSections)
  const activeSection = sections.get(selectedTab)
  const tab = activeSection
    ? undefined
    : Object.hasOwn(PAGE_TITLES, selectedTab)
      ? (selectedTab as ResearchSettingsTab)
      : initialTab
  const navGroups = sections.size ? [
    ...NAV_GROUPS,
    {
      label: "扩展设置",
      items: Array.from(sections, ([id, section]) => ({ id, label: section.label, icon: PuzzleIcon })),
    },
  ] : NAV_GROUPS
  const [savedLabel, setSavedLabel] = React.useState<string | null>(null)
  const [localPrefs, setLocalPrefs] = React.useState<ResearchPreferences>(
    preferencesProp ?? DEFAULT_PREFERENCES
  )
  const [localProfile, setLocalProfile] = React.useState<ResearcherProfileData>({
    userName,
    academicStage:
      userRole === "本科生" ||
      userRole === "硕士研究生" ||
      userRole === "博士研究生" ||
      userRole === "青年学者"
        ? userRole
        : "硕士研究生",
    headline: dossierHeadline,
    interests: dossierInterests,
    revision: 1,
  })
  const timerRef = React.useRef<number | null>(null)

  const prefs = preferencesProp ?? localPrefs
  const activeProfile = profileProp ?? localProfile

  React.useEffect(() => {
    setTab(initialTab)
  }, [initialTab, open])

  React.useEffect(() => {
    if (tab !== undefined && tab !== selectedTab) setTab(tab)
  }, [selectedTab, tab])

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

  function flashSaved(text = "偏好已同步至工作区") {
    setSavedLabel(text)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setSavedLabel(null), 1600)
  }

  function updatePref(patch: Partial<ResearchPreferences>) {
    const next = { ...prefs, ...patch }
    setLocalPrefs(next)
    onPreferencesChange?.(patch)
    flashSaved()
  }

  function handleSaveProfile(next: ResearcherProfileData) {
    const updated = { ...next, revision: (activeProfile.revision ?? 0) + 1 }
    setLocalProfile(updated)
    onSaveProfile?.(updated)
    flashSaved("研究者画像已保存")
  }

  if (!open && !embedded) return null

  const activeTabKey = activeSection ? selectedTab : tab
  const modalBody = (
    <div
      role={embedded ? undefined : "dialog"}
      aria-modal={embedded ? undefined : true}
      aria-label="科研工作台设置"
      data-slot="research-settings"
      className={cn(
        "@container/settings relative flex w-full overflow-hidden rounded-2xl border border-border/80 bg-background text-foreground shadow-2xl outline-none",
        embedded ? "h-full min-h-0 rounded-none border-0 shadow-none" : "h-[min(42rem,calc(100%-2rem))] max-w-4xl",
        className
      )}
    >
      <nav
        aria-label="设置分区"
        className="hidden w-52 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border/70 bg-sidebar p-3 text-sidebar-foreground @2xl/settings:flex"
      >
        {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <span className="px-2 pt-1 text-xs font-medium text-muted-foreground">
              {group.label}
            </span>
            {group.items.map((item) => {
              const Icon = item.icon
              const selected = activeTabKey === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={selected ? "page" : undefined}
                  data-slot="research-settings-tab"
                  data-tab={item.id}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                    selected
                      ? "bg-card font-medium text-card-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon aria-hidden className="size-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="@container/settings-body flex min-w-0 flex-1 flex-col bg-background">
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5">
          <h2 className="truncate text-base font-semibold tracking-tight">
            {tab === undefined ? activeSection?.label : PAGE_TITLES[tab]}
          </h2>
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
          {navGroups.flatMap((g) => g.items).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={activeTabKey === item.id ? "page" : undefined}
              data-slot="research-settings-tab"
              data-tab={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
                activeTabKey === item.id
                  ? "bg-card text-card-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {activeSection ? (
            <section key={selectedTab} aria-label={activeSection.label} data-slot="research-settings-section">
              {activeSection.content}
            </section>
          ) : null}
          {tab === "profile" ? (
            <AiProfileSection
              profile={activeProfile}
              onSaveProfile={handleSaveProfile}
              metrics={dossierMetrics}
              topics={topics}
            />
          ) : null}

          {tab === "general" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <SectionLabel>证据可回溯与审计策略（持久化至 .werden/preferences.json）</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="定稿写入前强制出处审计"
                    description="调用 werden_survey_report_write 落盘报告前，强制校验每条核心论断均绑定 verified 原文锚点"
                  >
                    <Switch
                      checked={prefs.auditBeforeReportWrite}
                      onCheckedChange={(checked) =>
                        updatePref({ auditBeforeReportWrite: checked })
                      }
                      aria-label="定稿写入前强制出处审计"
                    />
                  </SettingsRow>
                  <SettingsRow
                    label="回复正文默认渲染页级引用角标"
                    description="将模型输出的 [[cite:anchorId]] 渲染为可悬停核对原文、点击跳右栏的 [n · P.x] 角标"
                  >
                    <Switch
                      checked={prefs.defaultPageCitations}
                      onCheckedChange={(checked) =>
                        updatePref({ defaultPageCitations: checked })
                      }
                      aria-label="回复正文默认渲染页级引用角标"
                    />
                  </SettingsRow>
                </SettingsCard>
              </div>
              <div className="flex flex-col gap-2">
                <SectionLabel>会话与研究画布联动</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="专业分身直聊自动挂载画布节点"
                    description="从顶栏直接切换到文献/实验等分身对话并产生调研卡或报告时，自动在当前课题画布补建对应节点"
                  >
                    <Switch
                      checked={prefs.autoBindCanvasNode}
                      onCheckedChange={(checked) =>
                        updatePref({ autoBindCanvasNode: checked })
                      }
                      aria-label="专业分身直聊自动挂载画布节点"
                    />
                  </SettingsRow>
                </SettingsCard>
              </div>
            </div>
          ) : null}

          {tab === "appearance" ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 @md/settings-body:grid-cols-3">
                <ThemeTile
                  title="浅色 Studio"
                  hint="深框 + 浅灰主舞台 + 纯白卡片"
                  variant="light"
                  selected={colorMode === "light" && skin !== "mono"}
                  onClick={() => {
                    onColorModeChange("light")
                    if (skin === "mono") onSkinChange("studio")
                    flashSaved("已切换至浅色外观")
                  }}
                />
                <ThemeTile
                  title="深色模式"
                  hint="炭灰外框 + 岩灰舞台清晰分层"
                  variant="dark"
                  selected={colorMode === "dark" && skin !== "mono"}
                  onClick={() => {
                    onColorModeChange("dark")
                    if (skin === "mono") onSkinChange("studio")
                    flashSaved("已切换至深色外观")
                  }}
                />
                <ThemeTile
                  title="Mono 终端"
                  hint="等宽无阴影极客线框风"
                  variant="mono"
                  selected={skin === "mono"}
                  onClick={() => {
                    onSkinChange("mono")
                    flashSaved("已切换至 Mono 终端皮肤")
                  }}
                />
              </div>

              <div className="flex flex-col gap-2">
                <SectionLabel>工作台皮肤与排版密度（严格隔离于 [data-werden-ui]，不污染 DSH 宿主）</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="主题皮肤"
                    description="独立切换 Studio 科技蓝、Caffeine 暖纸护眼与 Mono 终端风"
                  >
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: "studio", label: "Studio" },
                          { id: "caffeine", label: "Caffeine" },
                          { id: "mono", label: "Mono" },
                        ] as const
                      ).map((item) => (
                        <Button
                          key={item.id}
                          type="button"
                          variant={skin === item.id ? "default" : "outline"}
                          size="xs"
                          onClick={() => {
                            onSkinChange(item.id)
                            flashSaved()
                          }}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </div>
                  </SettingsRow>
                  <SettingsRow label="明暗外观" description="默认跟随宿主主题，也可手动覆盖并持久化">
                    <div className="flex gap-1">
                      {(
                        [
                          { id: "light", label: "浅色" },
                          { id: "dark", label: "深色" },
                        ] as const
                      ).map((item) => (
                        <Button
                          key={item.id}
                          type="button"
                          variant={colorMode === item.id ? "default" : "outline"}
                          size="xs"
                          onClick={() => {
                            onColorModeChange(item.id)
                            flashSaved()
                          }}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </div>
                  </SettingsRow>
                  <SettingsRow label="界面密度" description="等比调节卡片留白与列表呼吸度">
                    <SegmentedControl
                      selectedKeys={[density]}
                      onSelectionChange={(keys) => {
                        const next = [...keys][0]
                        if (
                          next === "compact" ||
                          next === "default" ||
                          next === "comfortable"
                        ) {
                          onDensityChange(next as ResearchDensity)
                          flashSaved()
                        }
                      }}
                      aria-label="界面密度"
                    >
                      <SegmentedControlItem id="compact">紧</SegmentedControlItem>
                      <SegmentedControlItem id="default">标准</SegmentedControlItem>
                      <SegmentedControlItem id="comfortable">松</SegmentedControlItem>
                    </SegmentedControl>
                  </SettingsRow>
                </SettingsCard>
              </div>
            </div>
          ) : null}

          {tab === "models" && <ModelSettings data={modelSettings}/>}
          {tab === "storage" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <SectionLabel>全局唯一数据根目录（&lt;UserScienceRoot&gt;）</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="当前数据仓根路径"
                    description="所有课题会话共用同一数据根，切换课题绝不切换操作系统工作目录"
                  >
                    <code className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted px-2.5 py-1 font-mono text-xs text-foreground">
                      <FolderTreeIcon className="size-3.5 shrink-0 text-muted-foreground" />
                      {storageRoot}
                    </code>
                  </SettingsRow>
                  <SettingsRow
                    label="人类可读课题交付目录"
                    description="按课题 slug 归档调研综述、实验方案与定稿文档"
                  >
                    <code className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                      topics/&lt;topic-slug&gt;/
                    </code>
                  </SettingsRow>
                  <SettingsRow
                    label="跨课题共享论文与素材库"
                    description="PDF 原文、不可变解析产物与提取图表自动按哈希去重共享"
                  >
                    <code className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                      {"library/{papers,materials}/"}
                    </code>
                  </SettingsRow>
                  <SettingsRow
                    label="系统控制面与事实账本"
                    description="SQLite 图谱、不可变证据锚点、会话绑定与团队预设修订"
                  >
                    <code className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
                      .werden/
                    </code>
                  </SettingsRow>
                </SettingsCard>
              </div>

              {checks.length > 0 ? (
                <div className="flex flex-col gap-2">
                  <SectionLabel>外部依赖与解析引擎健康度（缺失显式降级，绝不静默失败）</SectionLabel>
                  <SettingsCard>
                    {checks.map((check) => (
                      <SettingsRow
                        key={check.id}
                        label={check.label}
                        description={check.detail}
                      >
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
                </div>
              ) : null}
            </div>
          ) : null}

          {tab === "agents" ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  每个专业分身均为真实 DSH Preset（会话首轮后锁定），可在「智能体」工作台深度定制提示词、技能与权限。
                </p>
                {onOpenCapabilities ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      onOpenChange?.(false)
                      onOpenCapabilities()
                    }}
                  >
                    前往智能体工作台
                    <ArrowUpRightIcon aria-hidden />
                  </Button>
                ) : null}
              </div>
              <SettingsCard>
                {agents.length === 0 ? (
                  <SettingsRow label="暂无智能体预设" description="接入 DSH 宿主后将自动枚举已注册预设。" />
                ) : (
                  agents.map((agent: ResearchAgent) => (
                    <SettingsRow
                      key={agent.id}
                      label={agent.name}
                      description={agent.description}
                    >
                      <Badge variant="secondary">{agent.role}</Badge>
                    </SettingsRow>
                  ))
                )}
              </SettingsCard>
            </div>
          ) : null}
        </div>
      </div>

      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-border/80 bg-card px-3 py-1 text-xs font-medium text-card-foreground shadow-md transition-all duration-200",
          savedLabel ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        )}
      >
        <CheckIcon className="size-3.5 text-success" />
        {savedLabel ?? "已保存"}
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
      <div className="relative z-10 flex h-full w-full items-center justify-center">
        {modalBody}
      </div>
    </div>
  )
}

export { ResearchSettings }
