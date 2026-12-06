"use client"

import {
  BlocksIcon,
  BotIcon,
  ChevronRightIcon,
  CornerUpLeftIcon,
  LibraryIcon,
  MenuIcon,
  MessageSquareIcon,
  NetworkIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PanelRightOpenIcon,
  PlusIcon,
  SparklesIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

import type {
  ResearchAgent,
  ResearchAgentRowProps,
  ResearchAgentTone,
  ResearchHeaderViewOption,
  ResearchScreen,
} from "./research-types"

const DEFAULT_MAIN_VIEWS: ResearchHeaderViewOption[] = [
  { id: "stream", label: "对话" },
  { id: "canvas", label: "画布" },
]

const TONE_FILL: Record<ResearchAgentTone, string> = {
  1: "fill-chart-1",
  2: "fill-chart-2",
  3: "fill-chart-3",
  4: "fill-chart-4",
  5: "fill-chart-5",
}

function toneFor(agent: ResearchAgent, index: number): ResearchAgentTone {
  if (agent.tone !== undefined) return agent.tone
  return (((index % 5) + 1) as ResearchAgentTone)
}

function ScreenGlyph({ screen }: { screen: ResearchScreen }) {
  const cls = "size-4 shrink-0 text-muted-foreground"
  switch (screen) {
    case "canvas":
      return <NetworkIcon aria-hidden className={cls} />
    case "capabilities":
      return <BotIcon aria-hidden className={cls} />
    case "library":
      return <LibraryIcon aria-hidden className={cls} />
    case "skills":
      return <BlocksIcon aria-hidden className={cls} />
    case "onboarding":
      return <SparklesIcon aria-hidden className={cls} />
    default:
      return <MessageSquareIcon aria-hidden className={cls} />
  }
}

/** 复用 Agent 工作台模板的八瓣星芒标识，按智能体色阶区分板块 Preset。 */
function AgentMark({
  tone,
  className,
}: {
  tone: ResearchAgentTone
  className?: string
}) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-5 shrink-0", className)} aria-hidden>
      {Array.from({ length: 8 }, (_, index) => (
        <ellipse
          key={index}
          cx="16"
          cy="7.5"
          rx="2.1"
          ry="5.2"
          className={TONE_FILL[tone]}
          transform={`rotate(${index * 45} 16 16)`}
        />
      ))}
    </svg>
  )
}

/**
 * 统一主舞台头部（对齐 Accordee Agent 模板双行 h-11 头部规范）：
 * - Row 1（固定 h-11，所有顶级页面共用同一像素基线）：
 *   左：折叠展开键 + 屏幕图标与标题（或子会话「回总控」面包屑）
 *   中：统一居中模式切换药丸（对话|画布、团队配置|科研办公室、素材瀑布流|论文库、能力目录|外部收编）
 *   右：页面轻量操作 + 细竖线 + 演示标记 + 右侧详情栏展开键
 * - Row 2（固定 h-11，主工作屏）：Accordee 风格智能体 Preset 页签条 + 细竖线 + 添加 + 新会话
 */
function ResearchAgentRow({
  agents,
  activeAgentId,
  runningAgentIds,
  topicTitle,
  pageTitle,
  pageCount,
  lineage,
  onReturnToParent,
  sidebarCollapsed = false,
  showSidebarToggle = false,
  onToggleSidebar,
  onOpenNavigation,
  onExit,
  demo = false,
  showPresets = true,
  presetsOnly = false,
  detailOpen,
  detailAvailable,
  onActiveAgentChange,
  onAddAgent,
  onDetailOpenChange,
  screen,
  showViewPill,
  viewOptions,
  activeViewId,
  onViewChange,
  viewPillLabel,
  headerActions,
  onScreenChange,
  onNewSession,
  className,
}: ResearchAgentRowProps) {
  const running = new Set(runningAgentIds)
  const SidebarToggleIcon = sidebarCollapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon
  const sidebarToggleLabel = sidebarCollapsed ? "展开左栏" : "收起左栏"

  const resolvedOptions: ResearchHeaderViewOption[] | null =
    viewOptions && viewOptions.length > 0
      ? viewOptions
      : showViewPill
        ? DEFAULT_MAIN_VIEWS
        : null

  const resolvedActiveId =
    viewOptions && viewOptions.length > 0
      ? (activeViewId ?? viewOptions[0]?.id ?? "")
      : screen === "canvas"
        ? "canvas"
        : "stream"

  const handleSelectView = (id: string) => {
    if (viewOptions && viewOptions.length > 0) {
      onViewChange?.(id)
      return
    }
    onScreenChange(id as ResearchScreen)
  }

  const displayTitle = pageTitle ?? topicTitle ?? "对话"
  const hasRightChrome = Boolean(demo || (detailAvailable && !detailOpen))

  if (presetsOnly && !showPresets) {
    return null
  }

  return (
    <div
      data-slot="research-agent-row"
      className={cn(
        "@container/agents flex w-full min-w-0 shrink-0 flex-col text-foreground",
        className
      )}
    >
      {/* 主界面内嵌上下文与视图切换行（归属主舞台画布本身，不画横贯分割线充当重型页头） */}
      {!presetsOnly ? (
      <div
        data-slot="research-agent-header"
        className="grid h-12 w-full min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 pt-1"
      >
        <div className="flex min-w-0 items-center gap-2">
          {onOpenNavigation ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="打开导航"
              title="打开导航"
              data-slot="research-header-navigation"
              onClick={onOpenNavigation}
            >
              <MenuIcon aria-hidden />
            </Button>
          ) : showSidebarToggle && onToggleSidebar ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={sidebarToggleLabel}
              title={sidebarToggleLabel}
              data-slot="research-header-sidebar-toggle"
              onClick={onToggleSidebar}
            >
              <SidebarToggleIcon aria-hidden />
            </Button>
          ) : null}

          {sidebarCollapsed && onExit ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="返回 DSH 对话"
              title="返回 DSH 对话"
              data-slot="research-header-exit-compact"
              onClick={onExit}
            >
              <CornerUpLeftIcon aria-hidden />
            </Button>
          ) : null}

          {lineage ? (
            <nav
              aria-label="会话层级"
              data-slot="research-session-lineage"
              className="flex min-w-0 items-center gap-1.5 text-xs"
            >
              <button
                type="button"
                data-slot="research-lineage-back"
                onClick={() => onReturnToParent?.(lineage.parentSessionId)}
                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-border/80 bg-card px-2 text-xs font-medium text-foreground shadow-2xs outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <CornerUpLeftIcon aria-hidden className="size-3.5 text-primary" />
                <span>回总控</span>
              </button>
              <span className="hidden truncate text-muted-foreground @xl/agents:inline">
                {lineage.parentLabel}
              </span>
              <ChevronRightIcon
                aria-hidden
                className="hidden size-3.5 shrink-0 text-muted-foreground @xl/agents:inline"
              />
              <span className="truncate font-medium text-foreground">
                {lineage.currentLabel}
              </span>
            </nav>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <ScreenGlyph screen={screen} />
              <span
                data-slot="research-header-topic"
                title={displayTitle}
                className="truncate text-sm font-medium tracking-tight text-foreground"
              >
                {displayTitle}
              </span>
              {pageCount !== undefined ? (
                <span className="hidden shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground tabular-nums @md/agents:inline">
                  {pageCount}
                </span>
              ) : null}
            </div>
          )}
        </div>

        <div className="flex justify-center">
          {resolvedOptions ? (
            <div
              role="radiogroup"
              aria-label={viewPillLabel ?? "切换视图模式"}
              data-slot="research-view-pill"
              className="inline-flex h-8 items-center rounded-full border border-border/60 bg-muted/85 p-0.5"
            >
              {resolvedOptions.map((option) => {
                const selected = resolvedActiveId === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    disabled={option.disabled}
                    aria-checked={selected}
                    onClick={() => handleSelectView(option.id)}
                    className={cn(
                      "inline-flex h-7 items-center rounded-full px-3.5 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                      option.disabled
                        ? "cursor-not-allowed text-muted-foreground/50"
                        : selected
                          ? "cursor-pointer bg-card text-card-foreground shadow-2xs"
                          : "cursor-pointer text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center justify-end gap-1.5">
          {headerActions ? (
            <div className="flex min-w-0 items-center gap-1.5">{headerActions}</div>
          ) : null}
          {headerActions && hasRightChrome ? (
            <span
              aria-hidden
              className="mx-0.5 hidden h-4 w-px shrink-0 bg-border/80 @lg/agents:block"
            />
          ) : null}
          {demo ? (
            <span
              role="status"
              data-slot="research-topbar-demo"
              title="演示数据 · 对话尚未接通 DSH 会话"
              className="max-w-60 truncate rounded-md border border-border/60 bg-muted/70 px-2 py-0.5 text-xs text-muted-foreground"
            >
              <span className="hidden @xl/agents:inline">演示数据 · 对话尚未接通 DSH 会话</span>
              <span className="@xl/agents:hidden">演示</span>
            </span>
          ) : null}
          {detailAvailable && !detailOpen ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="展开右侧详情栏"
              title="展开右侧详情栏"
              aria-pressed={false}
              data-slot="research-agent-detail"
              onClick={() => onDetailOpenChange(true)}
            >
              <PanelRightOpenIcon aria-hidden />
            </Button>
          ) : null}
        </div>
      </div>
      ) : null}

      {/* 主界面内嵌智能体直选行（无底边分割线，自然融入舞台内容区） */}
      {showPresets ? (
        <div
          data-slot="research-agent-toolbar"
          className="flex h-10 w-full min-w-0 items-center justify-between gap-2 px-4 pb-1"
        >
          <div className="relative min-w-0 flex-1">
            <div
              role="radiogroup"
              aria-label="选择智能体"
              data-slot="research-agent-presets"
              data-hide-scrollbar=""
              className="flex min-w-0 items-center gap-1 overflow-x-auto pr-6"
            >
              {agents.map((agent, index) => {
                const selected = agent.id === activeAgentId
                const isRunning = running.has(agent.id)
                const tone = toneFor(agent, index)
                return (
                  <button
                    key={agent.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    title={`${agent.name} · ${agent.description}`}
                    data-slot="research-agent-preset"
                    data-kind={agent.kind}
                    data-running={isRunning ? "" : undefined}
                    onClick={() => onActiveAgentChange(agent)}
                    className={cn(
                      "relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                      selected
                        ? "border-border/80 bg-card font-medium text-card-foreground shadow-2xs"
                        : "border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                    )}
                  >
                    <AgentMark tone={tone} className="size-4" />
                    <span className="max-w-32 truncate">{agent.name}</span>
                    {isRunning ? (
                      <span
                        role="img"
                        aria-label="有会话在运行"
                        className="size-1.5 shrink-0 animate-pulse rounded-full bg-info motion-reduce:animate-none"
                      />
                    ) : null}
                  </button>
                )
              })}
              <span
                aria-hidden
                className="mx-1 hidden h-4 w-px shrink-0 bg-border/80 @md/agents:block"
              />
              <button
                type="button"
                data-slot="research-agent-add"
                title="在智能体工作台改装或添加智能体"
                onClick={onAddAgent}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-md px-2.5 text-xs text-muted-foreground whitespace-nowrap outline-none transition-colors hover:bg-accent/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <PlusIcon aria-hidden className="size-3.5" />
                <span>添加</span>
              </button>
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-background to-transparent"
            />
          </div>

          {onNewSession ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <span aria-hidden className="h-4 w-px bg-border/80" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                data-slot="research-agent-new-session"
                title="用当前选中的智能体新开一个会话"
                onClick={() => onNewSession(activeAgentId)}
              >
                <PlusIcon aria-hidden />
                新会话
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export { AgentMark, ResearchAgentRow }
