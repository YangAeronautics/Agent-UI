"use client"

import * as React from "react"
import { ArrowUpRightIcon, SearchIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Switch } from "@/registry/ui/switch"

import type {
  Readiness,
  ResearchAgentTone,
  ResearchSkillEntry,
  ResearchSkillHubProps,
} from "./research-types"

const CATEGORIES = ["全部", "文献检索", "证据审计", "实验与代码", "写作与排版"] as const

const TONE_SOFT: Record<ResearchAgentTone, string> = {
  1: "bg-chart-1/15 text-chart-1",
  2: "bg-chart-2/15 text-chart-2",
  3: "bg-chart-3/15 text-chart-3",
  4: "bg-chart-4/15 text-chart-4",
  5: "bg-chart-5/15 text-chart-5",
}

function kindBadge(kind: ResearchSkillEntry["kind"]): string {
  switch (kind) {
    case "skill":
      return "Skill"
    case "mcp":
      return "MCP"
    case "connector":
      return "连接器"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function statusMeta(status: Readiness): { label: string; dot: string } {
  switch (status) {
    case "ready":
      return { label: "就绪", dot: "bg-success" }
    case "missing":
      return { label: "待配置", dot: "bg-warning" }
    case "failed":
      return { label: "异常", dot: "bg-destructive" }
    default: {
      const unreachable: never = status
      return unreachable
    }
  }
}

/** 科研能力库：Skill、MCP 与科研连接器目录，支持按领域筛选与启停装配。 */
function ResearchSkillHub({
  skills,
  catalogImport,
  onToggleSkill,
  onOpenCapabilities,
  className,
}: ResearchSkillHubProps) {
  const [category, setCategory] = React.useState<(typeof CATEGORIES)[number]>("全部")
  const [query, setQuery] = React.useState("")
  const [localEnabled, setLocalEnabled] = React.useState<Record<string, boolean>>({})

  const needle = query.trim().toLowerCase()
  const visible = skills.filter((item) => {
    const matchCategory = category === "全部" || item.category === category
    const matchQuery =
      needle === "" ||
      item.name.toLowerCase().includes(needle) ||
      item.summary.toLowerCase().includes(needle)
    return matchCategory && matchQuery
  })

  function isEnabled(item: ResearchSkillEntry) {
    return localEnabled[item.id] ?? item.enabled
  }

  function toggle(item: ResearchSkillEntry, next: boolean) {
    setLocalEnabled((prev) => ({ ...prev, [item.id]: next }))
    onToggleSkill?.(item.id, next)
  }

  return (
    <div
      data-slot="research-skill-hub"
      className={cn(
        "@container/skills flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background text-foreground",
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-3 border-b border-border/60 px-5 pt-4 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold tracking-tight">
              科研能力库
            </h2>
            <p className="text-xs text-muted-foreground">
              管理可供各专业智能体挂载的 Skill、MCP 服务与外部学术连接器。
            </p>
          </div>
          {onOpenCapabilities ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCapabilities}
            >
              前往智能体装配
              <ArrowUpRightIcon aria-hidden />
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-9 min-w-52 flex-1 items-center gap-2 rounded-full border bg-card px-3.5 text-sm focus-within:ring-2 focus-within:ring-ring/40">
            <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <span className="sr-only">搜索科研能力</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索 Skill、MCP 或学术工具..."
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div
            role="radiogroup"
            aria-label="能力分类"
            className="flex flex-wrap items-center gap-1"
          >
            {CATEGORIES.map((item) => {
              const selected = category === item
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCategory(item)}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center rounded-full border px-3 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    selected
                      ? "border-primary/40 bg-primary/15 font-medium text-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  )}
                >
                  {item}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {catalogImport && <div className="mb-4">{catalogImport}</div>}
        {visible.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>没有匹配的科研能力</EmptyTitle>
              <EmptyDescription>换个关键词，或者切回「全部」分类查看。</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-3 @xl/skills:grid-cols-2 @4xl/skills:grid-cols-3">
            {visible.map((item) => {
              const enabled = isEnabled(item)
              const meta = statusMeta(item.status)
              return (
                <li
                  key={item.id}
                  data-slot="research-skill-card"
                  className="flex min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-semibold",
                          TONE_SOFT[item.tone]
                        )}
                      >
                        {item.name.slice(0, 1)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="rounded-sm bg-secondary px-1.5 py-0.5 text-secondary-foreground">
                            {kindBadge(item.kind)}
                          </span>
                          <span className="truncate">{item.category}</span>
                        </div>
                      </div>
                    </div>
                    <Switch
                      checked={enabled}
                      onCheckedChange={(checked) => toggle(item, checked)}
                      aria-label={`启用或停用 ${item.name}`}
                    />
                  </div>
                  <p className="line-clamp-2 text-xs/relaxed text-muted-foreground">
                    {item.summary}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-border/50 pt-2.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn("size-1.5 rounded-full", meta.dot)} />
                      {meta.label}
                    </span>
                    <span>{enabled ? "已装配" : "未启用"}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

export { ResearchSkillHub }
