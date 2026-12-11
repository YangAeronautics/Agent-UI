"use client"

import * as React from "react"
import { SlidersHorizontalIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Skeleton } from "@/registry/ui/skeleton"

export interface UsageFilterOption {
  id: string
  label: string
  /** 该选项在当前范围内的命中条数；null 或缺省表示未知，不渲染角标 */
  count?: number | null
  /** 悬停说明，例如「含子 Agent 的合并计数」 */
  hint?: string
  disabled?: boolean
}

export interface UsageFilterValue {
  /** 必须命中 ranges 中的某一项 */
  range: string
  agents: string[]
  models: string[]
  tokenKinds: string[]
}

export interface UsageFilterBarProps
  extends Omit<React.ComponentProps<"section">, "children" | "onChange"> {
  value: UsageFilterValue
  /** 完全受控：任何点击只上报新值，组件自身不保存筛选状态 */
  onChange: (next: UsageFilterValue) => void
  ranges: UsageFilterOption[]
  agents?: UsageFilterOption[]
  models?: UsageFilterOption[]
  tokenKinds?: UsageFilterOption[]
  /** 提供时「重置」交给调用方（可同时清时间范围）；缺省只清空三个多选组 */
  onReset?: () => void
  loading?: boolean
}

const TEXT = {
  range: "时间范围",
  agents: "Agent",
  models: "模型",
  tokenKinds: "Token 种类",
  filters: "筛选",
  reset: "重置",
  empty: "暂无可用的筛选维度",
} as const

const CHIP_ON = "border-primary/35 bg-primary/10 font-medium text-foreground"
const CHIP_OFF =
  "border-border bg-background text-muted-foreground hover:bg-accent hover:text-accent-foreground"
const CHIP_SHARED =
  "inline-flex shrink-0 items-center gap-1 whitespace-nowrap border text-xs transition-colors duration-150 outline-none motion-reduce:transition-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"

function toggleId(list: string[], id: string, on: boolean): string[] {
  if (on) return list.includes(id) ? list : [...list, id]
  return list.filter((entry) => entry !== id)
}

function ChipButton({
  active,
  compact = false,
  ...props
}: React.ComponentProps<"button"> & { active: boolean; compact?: boolean }) {
  return (
    <button
      {...props}
      type="button"
      aria-pressed={active}
      className={cn(
        CHIP_SHARED,
        compact ? "h-6 rounded-md px-2" : "h-7 rounded-full px-2.5",
        active ? CHIP_ON : CHIP_OFF
      )}
    />
  )
}

/**
 * 用量筛选栏：时间范围 + Agent / 模型 / Token 种类。
 * 完全受控；窄容器把二次筛选收进「筛选」开关，避免首屏挤压图表。
 */
export function UsageFilterBar({
  value,
  onChange,
  ranges,
  agents = [],
  models = [],
  tokenKinds = [],
  onReset,
  loading = false,
  className,
  ...props
}: UsageFilterBarProps) {
  const [expanded, setExpanded] = React.useState(false)
  const activeCount = value.agents.length + value.models.length + value.tokenKinds.length
  const groups = [
    { key: "agents", label: TEXT.agents, options: agents },
    { key: "models", label: TEXT.models, options: models },
    { key: "tokenKinds", label: TEXT.tokenKinds, options: tokenKinds },
  ] as const
  const hasSecondary = agents.length + models.length + tokenKinds.length > 0
  const patch = (next: Partial<UsageFilterValue>) => onChange({ ...value, ...next })

  const toggleIn = (key: (typeof groups)[number]["key"], id: string, on: boolean) => {
    if (key === "agents") patch({ agents: toggleId(value.agents, id, on) })
    else if (key === "models") patch({ models: toggleId(value.models, id, on) })
    else patch({ tokenKinds: toggleId(value.tokenKinds, id, on) })
  }

  const reset = () => {
    if (onReset) return onReset()
    onChange({ range: value.range, agents: [], models: [], tokenKinds: [] })
  }

  return (
    <section
      {...props}
      data-slot="block-usage-filter-bar"
      data-expanded={expanded} data-empty={ranges.length === 0 ? true : undefined}
      aria-label={TEXT.filters}
      aria-busy={loading || undefined}
      className={cn("@container/filters flex w-full min-w-0 flex-col gap-3", className)}
    >
      {loading ? (
        <div role="status" aria-live="polite" className="flex flex-wrap gap-2">
          <span className="sr-only">正在加载筛选条件</span>
          {Array.from({ length: 7 }, (_, index) => <Skeleton key={index} className="h-7 w-20" />)}
        </div>
      ) : ranges.length === 0 && !hasSecondary ? (
        <p className="rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">{TEXT.empty}</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label={TEXT.range}
              className="inline-flex items-center gap-0.5 rounded-lg border bg-muted/50 p-0.5"
            >
              {ranges.map((option) => (
                <ChipButton key={option.id} compact
                  active={option.id === value.range} disabled={option.disabled}
                  title={option.hint} onClick={() => patch({ range: option.id })}>
                  {option.label}
                  {option.count !== undefined && option.count !== null ? (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {option.count}
                    </span>
                  ) : null}
                </ChipButton>
              ))}
            </div>

            <div className="flex min-w-0 items-center gap-1.5">
              {activeCount > 0 ? (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {activeCount} 项筛选
                </span>
              ) : null}
              {hasSecondary ? (
                <Button
                  size="xs" variant="ghost" aria-expanded={expanded}
                  onClick={() => setExpanded((current) => !current)}
                  className="@2xl/filters:hidden"
                >
                  <SlidersHorizontalIcon aria-hidden="true" />
                  {TEXT.filters}
                </Button>
              ) : null}
              {activeCount > 0 ? (
                <Button size="xs" variant="outline" onClick={reset}>
                  {TEXT.reset}
                </Button>
              ) : null}
            </div>
          </div>

          {hasSecondary ? (
            // 窄容器收起，@2xl 起常驻；展开后两档都可见
            <div className={cn("flex-col gap-3 @2xl/filters:flex", expanded ? "flex" : "hidden")}>
              {groups.map((group) =>
                group.options.length === 0 ? null : (
                  <div key={group.key} className="flex min-w-0 flex-col gap-1.5">
                    <span className="text-xs font-medium tracking-wide text-muted-foreground">
                      {group.label}
                    </span>
                    <div
                      role="group"
                      aria-label={group.label}
                      className="flex flex-wrap items-center gap-1"
                    >
                      {group.options.map((option) => {
                        const active = value[group.key].includes(option.id)
                        return (
                          <ChipButton key={option.id} active={active}
                            disabled={option.disabled} title={option.hint}
                            onClick={() => toggleIn(group.key, option.id, !active)}>
                            <span className="max-w-[12rem] truncate">{option.label}</span>
                            {option.count !== undefined && option.count !== null ? (
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {option.count}
                              </span>
                            ) : null}
                          </ChipButton>
                        )
                      })}
                    </div>
                  </div>
                )
              )}
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}
