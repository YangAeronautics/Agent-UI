"use client"

import * as React from "react"
import {
  ArrowUpRightIcon,
  BookCheckIcon,
  BotIcon,
  CheckCircle2Icon,
  CheckIcon,
  DatabaseIcon,
  FileCheck2Icon,
  FolderTreeIcon,
  PaletteIcon,
  PencilLineIcon,
  PlusIcon,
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

import type {
  Readiness,
  ResearchAgent,
  ResearchAgentTone,
  ResearchDensity,
  ResearchDossierMetrics,
  ResearcherProfileData,
  ResearchPreferences,
  ResearchSettingsProps,
  ResearchSettingsTab,
  ResearchTopic,
} from "./research-types"

const NAV_GROUPS: Array<{
  label: string
  items: Array<{ id: ResearchSettingsTab; label: string; icon: LucideIcon }>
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

const TONE_BAR_BG: Record<ResearchAgentTone, string> = {
  1: "bg-chart-1",
  2: "bg-chart-2",
  3: "bg-chart-3",
  4: "bg-chart-4",
  5: "bg-chart-5",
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
  const [hoverIdx, setHoverIdx] = React.useState<number | null>(null)

  React.useEffect(() => {
    setDraft(profile)
  }, [profile])

  const allNodes = topics.flatMap((topic) => topic.nodes)
  const stageCounts = [
    {
      key: "idea",
      label: "构想与选题",
      count: allNodes.filter((n) => n.kind === "idea").length,
      bar: "bg-chart-1",
    },
    {
      key: "survey",
      label: "文献与证据",
      count: allNodes.filter((n) => n.kind === "survey").length,
      bar: "bg-chart-2",
    },
    {
      key: "experiment",
      label: "实验与验证",
      count: allNodes.filter((n) => n.kind === "experiment").length,
      bar: "bg-chart-3",
    },
    {
      key: "manuscript",
      label: "成稿与汇报",
      count: allNodes.filter(
        (n) => n.kind === "manuscript" || n.kind === "patent" || n.kind === "deck"
      ).length,
      bar: "bg-chart-4",
    },
  ]
  const totalStageNodes = stageCounts.reduce((acc, item) => acc + item.count, 0)

  const addInterest = () => {
    const clean = tagInput.trim()
    if (!clean || draft.interests.includes(clean)) return
    setDraft((prev) => ({ ...prev, interests: [...prev.interests, clean] }))
    setTagInput("")
  }

  const activityDays = metrics?.activityDays ?? []
  const maxRuns = Math.max(1, ...activityDays.map((d) => d.runs))
  const hoveredDay = hoverIdx !== null ? activityDays[hoverIdx] : undefined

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

      {/* 2. 可信科研证据与人机协作账本（严格真实聚合，无伪造热力图） */}
      <section className="flex flex-col gap-3.5 rounded-2xl border border-border/70 bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-card-foreground">
              人机科研贡献与证据核验账本
            </h4>
            <p className="text-xs text-muted-foreground">
              统计自 &lt;UserScienceRoot&gt;/.werden 事实库与真实智能体运行账本，支撑论文 AI 辅助声明复盘
            </p>
          </div>
          {metrics?.isDemoSample ? (
            <Badge variant="outline">演示样本数据</Badge>
          ) : (
            <Badge variant="secondary">实时事实聚合</Badge>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 @xl/settings-body:grid-cols-4">
          <div className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/50 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <BookCheckIcon className="size-3.5 text-success" />
              已核实原文锚点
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

          <div className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/50 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <DatabaseIcon className="size-3.5 text-info" />
              入库与精排文献
            </span>
            <span className="text-lg font-semibold tabular-nums text-card-foreground">
              {metrics ? `${metrics.parsedPapersCount} / ${metrics.papersCount}` : "0 / 0"}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              跨课题去重共享 PDF 库
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/50 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <FileCheck2Icon className="size-3.5 text-chart-2" />
              定稿报告与卡片
            </span>
            <span className="text-lg font-semibold tabular-nums text-card-foreground">
              {metrics ? metrics.deliverablesCount : 0}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              通过出处审计的交付物
            </span>
          </div>

          <div className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/50 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <SparklesIcon className="size-3.5 text-chart-3" />
              累计科研 Token
            </span>
            <span className="text-lg font-semibold tabular-nums text-card-foreground">
              {formatCompactCount(metrics ? metrics.totalTokens : null)}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {metrics?.totalSessions != null
                ? `关联 ${metrics.totalSessions} 个真实会话`
                : "宿主未提供用量时如实留空"}
            </span>
          </div>
        </div>

        {/* 课题研究闭环节点分布 */}
        <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/35 p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-card-foreground">
              在研画布节点闭环分布（构想 → 证据 → 实验 → 成稿）
            </span>
            <span className="tabular-nums text-muted-foreground">
              共 {totalStageNodes} 个节点
            </span>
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
                <span className="ml-auto font-medium tabular-nums text-card-foreground">
                  {stage.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 真实近期活动轨迹与分身调用分布（无数据时展示诚实空态） */}
        {activityDays.length > 0 ? (
          <div className="grid gap-3 @xl/settings-body:grid-cols-2">
            <div className="flex flex-col justify-between gap-2 rounded-xl border border-border/60 bg-muted/35 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-card-foreground">
                  近期科研运行轨迹
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {hoveredDay
                    ? `${hoveredDay.date} · ${hoveredDay.runs} 次运行${
                        hoveredDay.verifiedCitations !== undefined
                          ? ` · 核实 ${hoveredDay.verifiedCitations} 处引文`
                          : ""
                      }`
                    : `最近 ${activityDays.length} 个活跃日`}
                </span>
              </div>
              <div
                className="flex h-20 items-end gap-1 pt-2"
                onMouseLeave={() => setHoverIdx(null)}
              >
                {activityDays.map((day, idx) => {
                  const pct = day.runs === 0 ? 8 : Math.max(16, Math.round((day.runs / maxRuns) * 100))
                  const active = hoverIdx === idx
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
                          "block w-full rounded-sm transition-colors",
                          day.runs === 0
                            ? "bg-muted"
                            : active
                              ? "bg-chart-2"
                              : "bg-chart-3/80"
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

            <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/35 p-3">
              <span className="text-xs font-medium text-card-foreground">
                专业分身协作明细
              </span>
              <div className="flex flex-col gap-2">
                {(metrics?.agentUsage ?? []).map((item, idx) => {
                  const tone = item.tone ?? (((idx % 5) + 1) as ResearchAgentTone)
                  const maxAgentRuns = Math.max(
                    1,
                    ...(metrics?.agentUsage ?? []).map((u) => u.runs)
                  )
                  return (
                    <div key={item.agentId} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-card-foreground">
                          {item.name}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {item.runs} 次 · {formatCompactCount(item.tokens)} Token
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <span
                          style={{
                            width: `${Math.max(8, Math.round((item.runs / maxAgentRuns) * 100))}%`,
                          }}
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
                发起首轮文献检索、PDF 解析或出处审计后，这里将按真实运行账本展示每日轨迹与各专业分身贡献占比，绝不展示伪造热力图。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </div>
  )
}

function ResearchSettings({
  modelSettings,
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
  const [tab, setTab] = React.useState<ResearchSettingsTab>(initialTab)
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
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <span className="px-2 pt-1 text-xs font-medium text-muted-foreground">
              {group.label}
            </span>
            {group.items.map((item) => {
              const Icon = item.icon
              const selected = tab === item.id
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
            {PAGE_TITLES[tab]}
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
          {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                "shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors",
                tab === item.id
                  ? "bg-card text-card-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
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
