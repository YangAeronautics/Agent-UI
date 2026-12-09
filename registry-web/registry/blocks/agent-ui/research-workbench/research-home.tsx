"use client"

import * as React from "react"
import { CompassIcon, FolderOpenIcon, SparklesIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/ui/empty"

import type {
  ResearchAgent,
  ResearchAgentTone,
  ResearchHomeProps,
  ResearchInspiration,
  ResearchTopic,
} from "@/registry/blocks/agent-ui/research-workbench/research-types"

function greetingFor(hour: number | null): string {
  if (hour === null) return "你好"
  if (hour < 5) return "夜深了"
  if (hour < 11) return "早上好"
  if (hour < 13) return "中午好"
  if (hour < 18) return "下午好"
  return "晚上好"
}

const TONE_FILL: Record<ResearchAgentTone, string> = {
  1: "fill-chart-1",
  2: "fill-chart-2",
  3: "fill-chart-3",
  4: "fill-chart-4",
  5: "fill-chart-5",
}

interface HomeSession {
  id: string
  topicId: string
  title: string
  updatedLabel: string
  running: boolean
  agentId?: string
}

function toneFor(agents: ResearchAgent[], agentId: string | undefined): ResearchAgentTone {
  const index = agents.findIndex((agent) => agent.id === agentId)
  if (index < 0) return 1
  const tone = agents[index]?.tone
  if (tone !== undefined) return tone
  const fallback = [1, 2, 3, 4, 5] as const
  return fallback[index % 5] ?? 1
}

function sessionsFor(topics: ResearchTopic[]): HomeSession[] {
  const rows = topics.flatMap((topic) =>
    (topic.sessions ?? []).map((session) => {
      const row: HomeSession = {
        id: session.id,
        topicId: topic.id,
        title: session.title,
        updatedLabel: session.updatedLabel,
        running: session.running === true,
      }
      if (session.agentId) row.agentId = session.agentId
      return row
    })
  )
  return [...rows.filter((row) => row.running), ...rows.filter((row) => !row.running)]
}

/** 分身标识：八瓣星芒，色阶与顶栏 Preset 一致。 */
function SessionMark({ tone }: { tone: ResearchAgentTone }) {
  return (
    <svg viewBox="0 0 32 32" className="size-4 shrink-0" aria-hidden>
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

function SessionCard({
  session,
  tone,
  onOpen,
}: {
  session: HomeSession
  tone: ResearchAgentTone
  onOpen: (session: HomeSession) => void
}) {
  return (
    <button
      type="button"
      data-slot="research-home-session"
      data-session-id={session.id}
      data-running={session.running ? "true" : "false"}
      onClick={() => onOpen(session)}
      className="flex h-full w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl border bg-card px-3 py-2.5 text-left text-card-foreground shadow-xs outline-none transition-colors hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
    >
      <SessionMark tone={tone} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{session.title}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <span className="truncate tabular-nums">{session.updatedLabel.trim() || "—"}</span>
          <span aria-hidden>·</span>
          <span className={cn("inline-flex shrink-0 items-center gap-1", session.running && "text-info")}>
            <span
              aria-hidden
              className={cn(
                "size-1.5 rounded-full",
                session.running ? "bg-info motion-safe:animate-pulse motion-reduce:animate-none" : "bg-muted-foreground/40"
              )}
            />
            {session.running ? "运行中" : "空闲"}
          </span>
        </span>
      </span>
    </button>
  )
}

/** 灵感卡封面：令牌色的几何示意，按序号换构图，不是真实图片。 */
function InspirationCover({ index, className }: { index: number; className?: string }) {
  const variant = index % 3
  return (
    <span
      aria-hidden
      data-slot="research-home-cover"
      className={cn(
        "relative block h-36 w-full overflow-hidden bg-linear-to-br from-primary/15 via-muted to-chart-2/20",
        className
      )}
    >
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        {variant === 0 ? (
          <>
            <line x1="16" y1="74" x2="148" y2="74" className="stroke-border" strokeWidth="1.5" />
            <line x1="16" y1="16" x2="16" y2="74" className="stroke-border" strokeWidth="1.5" />
            <path d="M20 66 C36 64 44 28 68 34 S104 58 144 18" fill="none" className="stroke-primary" strokeWidth="2" />
            <path d="M20 70 C48 62 78 68 112 48 S140 40 148 36" fill="none" className="stroke-chart-2" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx="68" cy="34" r="2.5" className="fill-primary" />
            <circle cx="112" cy="48" r="2.5" className="fill-chart-2" />
          </>
        ) : variant === 1 ? (
          <>
            <line x1="14" y1="74" x2="148" y2="74" className="stroke-border" strokeWidth="1.5" />
            {[22, 50, 78, 106, 134].map((x, bar) => (
              <rect
                key={x}
                x={x}
                y={70 - (bar + 2) * 8}
                width="16"
                height={(bar + 2) * 8}
                rx="2"
                className={bar % 2 === 0 ? "fill-primary/70" : "fill-chart-3/70"}
              />
            ))}
          </>
        ) : (
          <>
            <circle cx="36" cy="46" r="16" className="fill-primary/20 stroke-primary" strokeWidth="1.5" />
            <circle cx="88" cy="30" r="11" className="fill-chart-2/25 stroke-chart-2" strokeWidth="1.5" />
            <circle cx="124" cy="58" r="14" className="fill-chart-4/25 stroke-chart-4" strokeWidth="1.5" />
            <line x1="52" y1="42" x2="78" y2="32" className="stroke-border" strokeWidth="1.5" />
            <line x1="98" y1="36" x2="112" y2="50" className="stroke-border" strokeWidth="1.5" />
          </>
        )}
      </svg>
    </span>
  )
}

const caseCardClass =
  "flex h-full w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border bg-card text-left text-card-foreground shadow-xs outline-none transition-colors hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"

function InspirationCard({
  item,
  index,
  topicTitle,
  onOpen,
}: {
  item: ResearchInspiration
  index: number
  topicTitle: string | undefined
  onOpen: (topicId: string) => void
}) {
  return (
    <button
      type="button"
      data-slot="research-home-inspiration"
      onClick={() => onOpen(item.topicId)}
      className={caseCardClass}
    >
      <span className="relative block">
        <InspirationCover index={index} />
        <span className="absolute top-2 left-2 rounded-full bg-background/85 px-2 py-0.5 text-xs font-medium text-foreground tabular-nums">
          {String(index + 1).padStart(2, "0")}
        </span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 p-3">
        <span className="text-xs text-muted-foreground">灵感案例</span>
        <span className="truncate text-sm font-medium">{item.title}</span>
        <span className="line-clamp-3 text-xs text-muted-foreground">{item.summary}</span>
        <span className="mt-auto flex min-w-0 items-center justify-between gap-2 pt-1">
          <span className="min-w-0 truncate rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">
            {topicTitle ?? "未对应课题"}
          </span>
          <span className="shrink-0 text-xs font-medium text-primary">进入</span>
        </span>
      </span>
    </button>
  )
}

function ResearchHome({
  userName,
  agentName,
  composer,
  quickActions,
  topics,
  inspirations,
  agents = [],
  onQuickPrompt,
  onTopicChange,
  onOpenSession,
  className,
}: ResearchHomeProps) {
  const [hour, setHour] = React.useState<number | null>(null)
  const sessions = sessionsFor(topics)

  function openSession(session: HomeSession) {
    onTopicChange(session.topicId)
    onOpenSession?.(session.id)
  }

  React.useEffect(() => {
    setHour(new Date().getHours())
  }, [])

  return (
    <section
      data-slot="research-home"
      aria-label="科研工作台首页"
      className={cn(
        "@container/home relative flex h-full min-h-0 w-full min-w-0 flex-1 flex-col overflow-y-auto bg-background text-foreground",
        className
      )}
    >
      <div className="mx-auto flex min-h-[32rem] w-full max-w-3xl shrink-0 flex-col items-center justify-center gap-6 px-4 pt-12 pb-20">
        <div className="flex w-full min-w-0 flex-col items-center gap-2 text-center">
          <SparklesIcon aria-hidden className="size-5 text-primary" />
          <h1 className="max-w-full truncate text-2xl font-semibold tracking-tight @xl/home:text-3xl">
            {greetingFor(hour)}，{userName}
          </h1>
          <p className="flex max-w-full flex-wrap items-center justify-center gap-1.5 text-sm text-muted-foreground">
            <span>我是</span>
            <Badge variant="outline" data-slot="research-home-agent-tag">
              {agentName}
            </Badge>
            <span>今天想从哪里开始？</span>
          </p>
        </div>

        <div data-slot="research-home-composer" className="w-full min-w-0">
          {composer}
        </div>

        {quickActions.length > 0 ? (
          <ul
            aria-label="快捷能力"
            className="flex w-full min-w-0 flex-wrap justify-center gap-2"
          >
            {quickActions.map((action) => (
              <li key={action.id} className="list-none">
                <button
                  type="button"
                  title={action.prompt}
                  data-slot="research-home-quick-action"
                  onClick={() => onQuickPrompt(action.prompt)}
                  className="inline-flex max-w-full cursor-pointer items-center rounded-full border bg-background px-3 py-1.5 text-sm text-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                >
                  <span className="min-w-0 truncate">{action.label}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <div
          data-slot="research-home-recent"
          className="flex w-full min-w-0 flex-col gap-3 pt-4"
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-medium text-muted-foreground">
              会话历史
            </h2>
            {sessions.length > 0 ? (
              <span className="text-xs text-muted-foreground tabular-nums">{sessions.length}</span>
            ) : null}
          </div>
          {sessions.length === 0 ? (
            <Empty className="border p-4 md:p-6">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderOpenIcon />
                </EmptyMedia>
                <EmptyTitle className="text-base">还没有会话</EmptyTitle>
                <EmptyDescription>
                  在上面说一句话，就会留下第一条。课题仍在输入舱里切换。
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul aria-label="会话历史" className="grid grid-cols-1 gap-2 @xl/home:grid-cols-2">
              {sessions.map((session) => (
                <li key={session.id} className="list-none">
                  <SessionCard session={session} tone={toneFor(agents, session.agentId)} onOpen={openSession} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div
        data-slot="research-home-corridor"
        className="relative -mt-16 min-h-[24rem] w-full shrink-0"
      >
        <div
          aria-hidden
          data-slot="research-home-glass"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-linear-to-b from-background via-background/60 to-transparent backdrop-blur-sm [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pt-28 pb-12">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <CompassIcon aria-hidden className="size-3.5" />
              探索灵感
            </h2>
            <p className="text-xs text-muted-foreground">
              点开一张案例，进入它所属课题的对话。
            </p>
          </div>
          {inspirations.length === 0 ? (
            <div
              data-slot="research-home-inspiration-empty"
              className="grid overflow-hidden rounded-2xl border bg-card shadow-xs @3xl/home:grid-cols-5"
            >
              <InspirationCover index={0} className="h-44 @3xl/home:col-span-2 @3xl/home:h-full" />
              <div className="flex min-w-0 flex-col justify-center gap-4 p-4 @3xl/home:col-span-3">
                <Empty className="flex-none items-start gap-2 border-0 bg-transparent p-0 text-left md:p-0">
                  <EmptyHeader className="max-w-none items-start text-left">
                    <EmptyTitle className="text-base">暂无灵感案例</EmptyTitle>
                    <EmptyDescription className="text-left">
                      有了新的案例会出现在这里。每张案例有一幅封面、一段经过，以及它所属的课题。
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
                <ul aria-label="案例封面示意" className="grid grid-cols-3 gap-2">
                  {(["曲线", "柱形", "关系"] as const).map((label, index) => (
                    <li key={label} className="list-none">
                      <InspirationCover index={index} className="h-16 rounded-lg" />
                      <span className="mt-1 block text-xs text-muted-foreground">{label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-4 @xl/home:grid-cols-2 @4xl/home:grid-cols-3">
              {inspirations.map((item, index) => (
                <li key={item.id} className="list-none">
                  <InspirationCard
                    item={item}
                    index={index}
                    topicTitle={topics.find((candidate) => candidate.id === item.topicId)?.title}
                    onOpen={onTopicChange}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export { ResearchHome }
