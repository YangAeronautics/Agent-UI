"use client"

import * as React from "react"
import { CompassIcon, FolderOpenIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/ui/empty"

import type { ResearchHomeProps } from "./research-types"

function greetingFor(hour: number | null): string {
  if (hour === null) return "你好"
  if (hour < 5) return "夜深了"
  if (hour < 11) return "早上好"
  if (hour < 13) return "中午好"
  if (hour < 18) return "下午好"
  return "晚上好"
}

/** 灵感卡封面：令牌色的几何示意，按序号换构图，不是真实图片。 */
function InspirationCover({ index }: { index: number }) {
  const variant = index % 3
  return (
    <span
      aria-hidden
      data-slot="research-home-cover"
      className="relative block h-28 w-full overflow-hidden rounded-lg bg-linear-to-br from-primary/15 via-muted to-chart-2/15"
    >
      <svg viewBox="0 0 160 70" preserveAspectRatio="none" className="absolute inset-0 size-full">
        {variant === 0 ? (
          <>
            <path d="M10 52 C40 20 70 60 100 30 S150 18 156 26" fill="none" className="stroke-primary" strokeWidth="2" />
            <path d="M10 60 C46 44 84 54 120 40 S150 36 156 38" fill="none" className="stroke-chart-2" strokeWidth="1.5" strokeDasharray="4 3" />
          </>
        ) : variant === 1 ? (
          <>
            {[18, 46, 74, 102, 130].map((x, i) => (
              <rect key={x} x={x} y={58 - (i + 2) * 7} width="14" height={(i + 2) * 7} rx="2" className={i % 2 === 0 ? "fill-primary/60" : "fill-chart-3/60"} />
            ))}
          </>
        ) : (
          <>
            <circle cx="40" cy="35" r="16" className="fill-primary/20 stroke-primary" strokeWidth="1.5" />
            <circle cx="92" cy="28" r="10" className="fill-chart-2/20 stroke-chart-2" strokeWidth="1.5" />
            <circle cx="126" cy="46" r="13" className="fill-chart-4/20 stroke-chart-4" strokeWidth="1.5" />
            <line x1="56" y1="33" x2="82" y2="29" className="stroke-border" strokeWidth="1.5" />
            <line x1="101" y1="33" x2="114" y2="40" className="stroke-border" strokeWidth="1.5" />
          </>
        )}
      </svg>
    </span>
  )
}

function ResearchHome({
  userName,
  agentName,
  composer,
  quickActions,
  topics,
  inspirations,
  onQuickPrompt,
  onTopicChange,
  className,
}: ResearchHomeProps) {
  const [hour, setHour] = React.useState<number | null>(null)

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
          <h1 className="max-w-full truncate text-2xl font-semibold tracking-tight @xl/home:text-3xl">
            {greetingFor(hour)}，{userName}
          </h1>
          <p className="max-w-full truncate text-sm text-muted-foreground">
            我是 {agentName}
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
          <h2 className="text-sm font-medium text-muted-foreground">
            最近课题
          </h2>
          {topics.length === 0 ? (
            <Empty className="border p-4 md:p-6">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <FolderOpenIcon />
                </EmptyMedia>
                <EmptyTitle className="text-base">还没有课题</EmptyTitle>
                <EmptyDescription>
                  在上面的输入框里说出你的想法，就会开始第一个课题。
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="grid grid-cols-1 gap-3 @xl/home:grid-cols-2">
              {topics.map((topic) => (
                <li key={topic.id} className="list-none">
                  <button
                    type="button"
                    data-slot="research-home-topic"
                    onClick={() => onTopicChange(topic.id)}
                    className="flex h-full w-full min-w-0 cursor-pointer flex-col gap-1 rounded-xl border bg-card p-4 text-left text-card-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                  >
                    <span className="truncate text-sm font-medium">
                      {topic.title}
                    </span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">
                      {topic.summary}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {topic.nodes.length} 个节点
                    </span>
                  </button>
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
          <h2 className="text-sm font-medium text-muted-foreground">
            探索灵感
          </h2>
          {inspirations.length === 0 ? (
            <Empty className="border p-4 md:p-6">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CompassIcon />
                </EmptyMedia>
                <EmptyTitle className="text-base">暂无灵感案例</EmptyTitle>
                <EmptyDescription>
                  有了新的案例会出现在这里。
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="grid grid-cols-1 gap-4 @xl/home:grid-cols-2 @4xl/home:grid-cols-3">
              {inspirations.map((item, index) => {
                const topic = topics.find(
                  (candidate) => candidate.id === item.topicId
                )
                return (
                  <li key={item.id} className="list-none">
                    <button
                      type="button"
                      data-slot="research-home-inspiration"
                      onClick={() => onTopicChange(item.topicId)}
                      className="flex h-full w-full min-w-0 cursor-pointer flex-col gap-2 rounded-2xl border bg-card p-3 text-left text-card-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                    >
                      <InspirationCover index={index} />
                      <span className="truncate text-sm font-medium">
                        {item.title}
                      </span>
                      <span className="line-clamp-3 text-xs text-muted-foreground">
                        {item.summary}
                      </span>
                      {topic ? (
                        <span className="mt-auto max-w-full truncate rounded-full bg-primary/15 px-2 py-0.5 text-xs text-primary">
                          {topic.title}
                        </span>
                      ) : null}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

export { ResearchHome }
