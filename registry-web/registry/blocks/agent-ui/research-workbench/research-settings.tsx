"use client"

import * as React from "react"
import {
  ArrowUpRightIcon,
  BotIcon,
  CheckIcon,
  DatabaseIcon,
  FolderTreeIcon,
  PaletteIcon,
  SettingsIcon,
  UserRoundIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"
import { Switch } from "@/registry/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/registry/ui/tooltip"

import type {
  ResearchAgent,
  ResearchDensity,
  ResearchSettingsProps,
  ResearchSettingsTab,
  ResearchTopic,
} from "./research-types"

const NAV_GROUPS: Array<{
  label: string
  items: Array<{ id: ResearchSettingsTab; label: string; icon: LucideIcon }>
}> = [
  {
    label: "我的",
    items: [
      { id: "profile", label: "AI 贡献档案", icon: UserRoundIcon },
      { id: "general", label: "通用", icon: SettingsIcon },
      { id: "appearance", label: "外观", icon: PaletteIcon },
    ],
  },
  {
    label: "工作区",
    items: [
      { id: "storage", label: "存储与目录", icon: DatabaseIcon },
      { id: "agents", label: "智能体与预设", icon: BotIcon },
    ],
  },
]

const PAGE_TITLES: Record<ResearchSettingsTab, string> = {
  profile: "AI 贡献档案",
  general: "通用设置",
  appearance: "外观与主题",
  storage: "存储与数据目录",
  agents: "智能体与预设",
}

const PROFILE_STATS = [
  { value: "1.8M", label: "累计科研 Token" },
  { value: "142", label: "已核验出处" },
  { value: "4h 18m", label: "最长调研任务" },
  { value: "28 天", label: "连续科研记录" },
]

const HEATMAP_COLS = 26
const HEATMAP_ROWS = 7
const HEATMAP_MONTHS = ["7月", "8月", "9月", "10月", "11月", "12月"]

const AGENT_BARS_30D = [
  24, 38, 16, 46, 62, 18, 0, 52, 74, 42, 30, 68, 84, 28, 14,
  40, 58, 76, 36, 22, 64, 92, 54, 48, 32, 70, 80, 44, 60, 72,
]

function hashCell(row: number, col: number, salt: number) {
  let h = row * 374761393 + col * 668265263 + salt * 1442695041
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}

function tierFor(row: number, col: number, salt: number): number {
  const seed = hashCell(row, col, salt) % 20
  if (seed < 6) return 0
  if (seed < 11) return 1
  if (seed < 15) return 2
  if (seed < 18) return 3
  if (seed < 19) return 4
  return 5
}

const HEATMAP_COLORS = [
  "var(--muted)",
  "color-mix(in oklab, var(--chart-1) 26%, var(--muted))",
  "color-mix(in oklab, var(--chart-1) 48%, var(--muted))",
  "color-mix(in oklab, var(--chart-1) 70%, var(--muted))",
  "color-mix(in oklab, var(--chart-1) 88%, var(--muted))",
  "var(--chart-1)",
]

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="ps-4 text-xs font-medium text-muted-foreground">{children}</p>
  )
}

function SettingsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col rounded-2xl bg-muted/70 ps-4">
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
    <div className="flex min-h-12 items-center justify-between gap-4 border-b border-border/70 py-3 pe-4 last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm text-foreground">{label}</p>
        {description ? (
          <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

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
  const surfaceBg =
    variant === "dark"
      ? "color-mix(in oklab, var(--foreground) 88%, var(--background))"
      : "var(--background)"
  const sideBg =
    variant === "dark"
      ? "color-mix(in oklab, var(--foreground) 94%, var(--background))"
      : "var(--muted)"
  const lineStrong =
    variant === "dark" ? "var(--background)" : "var(--foreground)"

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex cursor-pointer flex-col gap-2 rounded-xl border p-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
        selected
          ? "border-primary bg-primary/5 ring-2 ring-primary/25"
          : "border-border hover:bg-accent/40"
      )}
    >
      <span
        className="flex h-16 overflow-hidden rounded-lg border border-border/70"
        style={{ background: surfaceBg }}
      >
        <span className="w-5 shrink-0" style={{ background: sideBg }} />
        <span className="flex flex-1 flex-col gap-1.5 p-1.5">
          <span
            className="h-1.5 w-8 rounded-full opacity-80"
            style={{ background: lineStrong }}
          />
          <span
            className="h-1.5 w-12 rounded-full opacity-35"
            style={{ background: lineStrong }}
          />
          <span
            className="mt-auto h-4 rounded-md opacity-20"
            style={{
              background: variant === "mono" ? lineStrong : "var(--chart-1)",
            }}
          />
        </span>
      </span>
      <span className="flex flex-col px-0.5">
        <span className="text-xs font-medium text-foreground">{title}</span>
        <span className="truncate text-xs text-muted-foreground">{hint}</span>
      </span>
    </button>
  )
}

/** 融合 AI 贡献档案页（AI Profile Template）：封面 + 头像 + 年度贡献统计 + OKLCH 活跃热力图 + 30天智能体柱图 + 科研方向。 */
function AiProfileSection({
  userName,
  userRole,
  headline,
  interests,
  topics,
}: {
  userName: string
  userRole: string
  headline: string
  interests: string[]
  topics: ResearchTopic[]
}) {
  const [period, setPeriod] = React.useState<"weekly" | "monthly" | "yearly">("monthly")
  const [hoverDay, setHoverDay] = React.useState<number | null>(null)
  const salt = period === "weekly" ? 1 : period === "monthly" ? 2 : 3
  const activeBarValue =
    hoverDay !== null ? (AGENT_BARS_30D[hoverDay] ?? 0) : null

  return (
    <div
      data-slot="research-settings-profile"
      className="flex flex-col gap-4"
    >
      <section className="relative overflow-hidden rounded-2xl border bg-card">
        <div
          aria-hidden
          className="h-28 w-full"
          style={{
            background:
              "linear-gradient(135deg, color-mix(in oklab, var(--chart-2) 38%, var(--background)), color-mix(in oklab, var(--chart-1) 22%, var(--background)), color-mix(in oklab, var(--chart-4) 18%, var(--background)))",
          }}
        />
        <div className="relative -mt-10 flex flex-col gap-4 px-4 pb-4">
          <div className="flex items-end justify-between gap-3">
            <span
              aria-hidden
              className="flex size-16 items-center justify-center rounded-full border-2 border-card text-xl font-semibold text-primary-foreground shadow-xs"
              style={{
                background:
                  "linear-gradient(135deg, var(--chart-1), var(--chart-2), var(--chart-4))",
              }}
            >
              {userName.slice(0, 1)}
            </span>
            <Badge variant="secondary">{topics.length} 个在研课题</Badge>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold tracking-tight text-foreground">
                {userName}
              </h3>
              <span className="text-xs text-muted-foreground">{userRole}</span>
            </div>
            <p className="text-sm/relaxed text-muted-foreground">{headline}</p>
            {interests.length > 0 ? (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {interests.map((tag) => (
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

          <div className="flex flex-col gap-2.5 border-t border-border/60 pt-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-muted-foreground">年度科研协作次数</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="text-2xl font-semibold tabular-nums">958</span>
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                    +14.8%
                  </span>
                </div>
              </div>
              <SegmentedControl
                selectedKeys={[period]}
                onSelectionChange={(keys) => {
                  const next = [...keys][0]
                  if (next === "weekly" || next === "monthly" || next === "yearly") {
                    setPeriod(next)
                  }
                }}
                aria-label="贡献时间范围"
              >
                <SegmentedControlItem id="weekly">周</SegmentedControlItem>
                <SegmentedControlItem id="monthly">月</SegmentedControlItem>
                <SegmentedControlItem id="yearly">年</SegmentedControlItem>
              </SegmentedControl>
            </div>

            <div className="grid grid-cols-2 gap-2 @xl/settings-body:grid-cols-4">
              {PROFILE_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="flex min-w-0 flex-col rounded-xl bg-muted/70 px-3 py-2"
                >
                  <span className="truncate text-sm font-semibold tabular-nums text-foreground">
                    {stat.value}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            <TooltipProvider delayDuration={0}>
              <div className="flex flex-col gap-1.5 pt-1">
                <div
                  data-slot="research-profile-heatmap"
                  className="grid grid-cols-[repeat(26,minmax(0,1fr))] gap-1"
                >
                  {Array.from({ length: HEATMAP_ROWS }, (_, row) =>
                    Array.from({ length: HEATMAP_COLS }, (_, col) => {
                      const tier = tierFor(row, col, salt)
                      const count = tier === 0 ? 0 : tier * 3 + ((row + col) % 3)
                      const label =
                        count === 0
                          ? "当日无科研记录"
                          : `当日完成 ${count} 次文献/实验协作`
                      return (
                        <Tooltip key={`${row}-${col}`}>
                          <TooltipTrigger asChild>
                            <span
                              aria-label={label}
                              className="aspect-square w-full rounded-sm"
                              style={{ backgroundColor: HEATMAP_COLORS[tier] }}
                            />
                          </TooltipTrigger>
                          <TooltipContent side="top">{label}</TooltipContent>
                        </Tooltip>
                      )
                    })
                  )}
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  {HEATMAP_MONTHS.map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                </div>
              </div>
            </TooltipProvider>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-2.5 rounded-2xl border bg-card p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-xs text-muted-foreground">
              {hoverDay !== null ? `近 30 天 · 第 ${hoverDay + 1} 天` : "近 30 天智能体调用"}
            </p>
            <p className="text-lg font-semibold tabular-nums text-foreground">
              {activeBarValue !== null
                ? `${Math.max(1, Math.round(activeBarValue / 4))} 次会话`
                : "312 次会话"}
            </p>
          </div>
          <span className="text-xs text-muted-foreground">悬停柱条查看当日明细</span>
        </div>
        <div
          className="flex h-24 w-full items-end gap-1"
          onMouseLeave={() => setHoverDay(null)}
        >
          {AGENT_BARS_30D.map((value, index) => {
            const active = hoverDay === index
            const pct = value === 0 ? 6 : value
            return (
              <div
                key={index}
                onMouseEnter={() => setHoverDay(index)}
                className="flex h-full min-w-0 flex-1 items-end"
              >
                <span
                  className="block w-full rounded-sm transition-colors"
                  style={{
                    height: `${pct}%`,
                    backgroundColor:
                      value === 0
                        ? "var(--muted)"
                        : active
                          ? "var(--chart-2)"
                          : "var(--chart-1)",
                  }}
                />
              </div>
            )
          })}
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>30 天前</span>
          <span>今天</span>
        </div>
      </section>
    </div>
  )
}

function ResearchSettings({
  skin,
  colorMode,
  density,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
  open = true,
  onOpenChange,
  embedded = false,
  initialTab = "profile",
  userName = "陈予安",
  userRole = "一年级研究生",
  dossierHeadline = "在做临近空间飞行器的气动与热防护，想把每句判断都对回原文。",
  dossierInterests = ["乘波体前缘", "热流测量", "带出处的写作"],
  topics = [],
  agents = [],
  onOpenCapabilities,
  className,
}: ResearchSettingsProps) {
  const [tab, setTab] = React.useState<ResearchSettingsTab>(initialTab)
  const [saved, setSaved] = React.useState(false)
  const [autoCite, setAutoCite] = React.useState(true)
  const [strictAudit, setStrictAudit] = React.useState(true)
  const [taskNotice, setTaskNotice] = React.useState(true)
  const timerRef = React.useRef<number | null>(null)

  React.useEffect(() => {
    setTab(initialTab)
  }, [initialTab])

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

  function flashSaved() {
    setSaved(true)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setSaved(false), 1500)
  }

  if (!open && !embedded) return null

  const modalBody = (
    <div
      role={embedded ? undefined : "dialog"}
      aria-modal={embedded ? undefined : true}
      aria-label="科研工作台设置"
      data-slot="research-settings"
      className={cn(
        "@container/settings relative flex w-full overflow-hidden rounded-2xl border bg-background text-foreground shadow-xl outline-none",
        embedded ? "h-full min-h-0 rounded-none border-0 shadow-none" : "h-[min(40rem,calc(100%-2rem))] max-w-4xl",
        className
      )}
    >
      <nav
        aria-label="设置分区"
        className="hidden w-52 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border/70 bg-muted/50 p-3 @2xl/settings:flex"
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
                      ? "bg-background font-medium text-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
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

      <div className="@container/settings-body flex min-w-0 flex-1 flex-col">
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
                  ? "bg-secondary text-secondary-foreground"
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
              userName={userName}
              userRole={userRole}
              headline={dossierHeadline}
              interests={dossierInterests}
              topics={topics}
            />
          ) : null}

          {tab === "general" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <SectionLabel>证据与出处纪律</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="写入报告前自动出处审计"
                    description="确保每条学术结论可回溯到具体文献与原文锚点"
                  >
                    <Switch
                      checked={strictAudit}
                      onCheckedChange={(checked) => {
                        setStrictAudit(checked)
                        flashSaved()
                      }}
                      aria-label="写入报告前自动出处审计"
                    />
                  </SettingsRow>
                  <SettingsRow
                    label="回答中默认附带页级引用链接"
                    description="点击链接直接在右侧详情栏打开原页"
                  >
                    <Switch
                      checked={autoCite}
                      onCheckedChange={(checked) => {
                        setAutoCite(checked)
                        flashSaved()
                      }}
                      aria-label="回答中默认附带页级引用链接"
                    />
                  </SettingsRow>
                </SettingsCard>
              </div>
              <div className="flex flex-col gap-2">
                <SectionLabel>任务通知</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="后台长任务完成提醒"
                    description="文献解析、风洞工况整理等子会话完成后提示"
                  >
                    <Switch
                      checked={taskNotice}
                      onCheckedChange={(checked) => {
                        setTaskNotice(checked)
                        flashSaved()
                      }}
                      aria-label="后台长任务完成提醒"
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
                  hint="明亮高对比"
                  variant="light"
                  selected={colorMode === "light" && skin !== "mono"}
                  onClick={() => {
                    onColorModeChange("light")
                    if (skin === "mono") onSkinChange("studio")
                    flashSaved()
                  }}
                />
                <ThemeTile
                  title="深色模式"
                  hint="低亮度沉浸科研"
                  variant="dark"
                  selected={colorMode === "dark"}
                  onClick={() => {
                    onColorModeChange("dark")
                    flashSaved()
                  }}
                />
                <ThemeTile
                  title="Mono 终端"
                  hint="等宽扁平极客风"
                  variant="mono"
                  selected={skin === "mono"}
                  onClick={() => {
                    onSkinChange("mono")
                    flashSaved()
                  }}
                />
              </div>

              <div className="flex flex-col gap-2">
                <SectionLabel>工作台皮肤与排版密度</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="主题皮肤"
                    description="只作用在科研工作台内部，不污染 DSH 宿主"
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
                  <SettingsRow label="明暗外观" description="可跟随宿主或独立切换">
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
                  <SettingsRow label="界面密度" description="调节卡片内边距与列表呼吸度">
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

          {tab === "storage" ? (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <SectionLabel>单一全局数据仓（&lt;UserScienceRoot&gt;）</SectionLabel>
                <SettingsCard>
                  <SettingsRow
                    label="全局扁平化对象池"
                    description="objects/<object-id>/ 统一收纳各节点调研、实验与论文稿件"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 font-mono text-xs text-muted-foreground">
                      <FolderTreeIcon className="size-3.5" />
                      objects/
                    </span>
                  </SettingsRow>
                  <SettingsRow
                    label="跨课题共享论文与素材库"
                    description="library/{papers,materials}/ 自动去重，不因切换课题移动文件夹"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 font-mono text-xs text-muted-foreground">
                      library/
                    </span>
                  </SettingsRow>
                  <SettingsRow
                    label="系统控制面"
                    description=".werden/ 存放课题图谱、会话绑定与本地预设修订"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-background px-2 py-1 font-mono text-xs text-muted-foreground">
                      .werden/
                    </span>
                  </SettingsRow>
                </SettingsCard>
              </div>
            </div>
          ) : null}

          {tab === "agents" ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  每个专业分身对应独立 DSH Preset，可在「智能体」蓝图页改装。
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
                    打开智能体蓝图
                    <ArrowUpRightIcon aria-hidden />
                  </Button>
                ) : null}
              </div>
              <SettingsCard>
                {agents.length === 0 ? (
                  <SettingsRow label="暂无智能体预设" description="接入 DSH 后将自动列出。" />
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
          "pointer-events-none absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border bg-background px-3 py-1 text-xs font-medium shadow-md transition-all duration-200",
          saved ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        )}
      >
        <CheckIcon className="size-3.5 text-success" />
        已保存
      </div>
    </div>
  )

  if (embedded) return modalBody

  return (
    <div
      data-slot="research-settings-backdrop"
      className="absolute inset-0 z-50 flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-label="关闭设置窗"
        onClick={() => onOpenChange?.(false)}
        className="absolute inset-0 bg-foreground/30 backdrop-blur-xs"
      />
      <div className="relative z-10 flex h-full w-full items-center justify-center">
        {modalBody}
      </div>
    </div>
  )
}

export { ResearchSettings }
