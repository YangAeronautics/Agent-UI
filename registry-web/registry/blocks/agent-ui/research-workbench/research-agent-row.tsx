"use client"

import { PanelRightOpenIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

import type {
  ResearchAgent,
  ResearchAgentRowProps,
  ResearchAgentTone,
  ResearchScreen,
} from "./research-types"

const VIEWS: { screen: ResearchScreen; label: string }[] = [
  { screen: "stream", label: "对话" },
  { screen: "canvas", label: "画布" },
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
 * 主舞台顶部双行头部：
 * Row 1：居中大圆角「对话 | 画布」切换药丸；仅当右侧详情栏折叠时，在最右侧显示展开图标。
 * Row 2：Preset 横向直选（后台运行亮脉冲点）+ 添加，右侧保留「新会话」。
 */
function ResearchAgentRow({
  agents,
  activeAgentId,
  runningAgentIds,
  detailOpen,
  detailAvailable,
  onActiveAgentChange,
  onAddAgent,
  onDetailOpenChange,
  screen,
  showViewPill,
  onScreenChange,
  onNewSession,
  className,
}: ResearchAgentRowProps) {
  const running = new Set(runningAgentIds)
  const activeView: ResearchScreen = screen === "canvas" ? "canvas" : "stream"

  return (
    <div
      data-slot="research-agent-row"
      className={cn(
        "@container/agents flex w-full min-w-0 shrink-0 flex-col gap-1.5 border-b border-border/60 bg-background px-4 py-2 text-foreground",
        className
      )}
    >
      <div
        data-slot="research-agent-header"
        className="grid min-h-8 min-w-0 grid-cols-[1fr_auto_1fr] items-center gap-2"
      >
        <div aria-hidden className="min-w-0" />

        <div className="flex justify-center">
          {showViewPill ? (
            <div
              role="radiogroup"
              aria-label="切换对话与研究画布"
              data-slot="research-view-pill"
              className="inline-flex items-center rounded-full bg-muted p-0.5"
            >
              {VIEWS.map((view) => {
                const selected = activeView === view.screen
                return (
                  <button
                    key={view.screen}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onScreenChange(view.screen)}
                    className={cn(
                      "inline-flex h-7 cursor-pointer items-center rounded-full px-4 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                      selected
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {view.label}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-1">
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

      <div className="flex min-w-0 items-center justify-between gap-2">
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
                    "relative inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    selected
                      ? "bg-secondary font-medium text-secondary-foreground"
                      : "text-muted-foreground hover:bg-accent/70 hover:text-foreground"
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
            <Button
              type="button"
              variant="ghost"
              size="sm"
              data-slot="research-agent-add"
              title="在智能体能力图里改装或添加智能体"
              onClick={onAddAgent}
            >
              添加
            </Button>
          </div>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-background to-transparent"
          />
        </div>

        {onNewSession ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-slot="research-agent-new-session"
            title="用当前选中的智能体新开一个会话"
            onClick={() => onNewSession(activeAgentId)}
          >
            新会话
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export { AgentMark, ResearchAgentRow }
