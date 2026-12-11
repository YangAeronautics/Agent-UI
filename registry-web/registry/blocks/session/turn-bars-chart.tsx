"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

/** 一轮对话的 token 四拆；四类之和即该轮消耗 */
export interface TurnTokenParts {
  input: number
  output: number
  reasoning: number
  cacheWrite: number
}

export interface TurnBar {
  id: string
  /** x 轴标签，通常是轮次序号（T1、T2…） */
  label: string
  tokens: TurnTokenParts
  /** 子 Agent 的同类拆分；以淡化色叠在柱顶，一眼看出外包了多少 */
  subagentTokens?: TurnTokenParts
  /** 该轮结束时触发了上下文压缩 */
  compaction?: boolean
  /** 悬停提示里的附加说明，如时间或摘要 */
  detail?: string
}

export interface TurnBarsChartProps extends Omit<React.ComponentProps<"div">, "children"> {
  turns: TurnBar[]
  /** 柱区高度（像素），不含 x 轴标签 */
  height?: number
  legend?: boolean
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  /** 数值格式，默认紧凑计数（12.4K） */
  formatValue?: (value: number) => string
}

const CATEGORIES = [
  { key: "input", label: "输入", color: "var(--chart-1)" },
  { key: "output", label: "输出", color: "var(--chart-2)" },
  { key: "reasoning", label: "推理", color: "var(--chart-3)" },
  { key: "cacheWrite", label: "缓存写", color: "var(--chart-4)" },
] as const

const COMPACT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const defaultFormat = (value: number) => COMPACT.format(value)

function sumParts(parts: TurnTokenParts): number {
  return parts.input + parts.output + parts.reasoning + parts.cacheWrite
}

/** 主 Agent 的四段 + 子 Agent 的同色淡化四段，按 DOM 顺序自下而上堆叠 */
function segmentsOf(turn: TurnBar) {
  const out: Array<{ key: string; value: number; color: string; faded: boolean }> = []
  for (const category of CATEGORIES) {
    const value = Math.max(0, turn.tokens[category.key])
    if (value > 0) out.push({ key: category.key, value, color: category.color, faded: false })
  }
  for (const category of CATEGORIES) {
    const value = Math.max(0, turn.subagentTokens?.[category.key] ?? 0)
    if (value > 0) out.push({ key: `sub-${category.key}`, value, color: category.color, faded: true })
  }
  return out
}

/**
 * 每轮 token 堆叠柱：主 Agent 用实色，子 Agent 同色淡化叠在上方。
 * 柱高按全会话峰值归一，因此轮次之间的相对大小可直接比较。
 */
export function TurnBarsChart({
  turns,
  height = 140,
  legend = true,
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无轮次数据",
  emptyDescription = "该会话还没有完成任何一轮，或账本缺少逐轮拆分。",
  formatValue = defaultFormat,
  className,
  ...props
}: TurnBarsChartProps) {
  const totals = turns.map(
    (turn) => sumParts(turn.tokens) + (turn.subagentTokens ? sumParts(turn.subagentTokens) : 0)
  )
  const max = Math.max(1, ...totals)
  const grandTotal = totals.reduce((acc, value) => acc + value, 0)
  const subTotal = grandTotal - turns.reduce((acc, turn) => acc + sumParts(turn.tokens), 0)
  const labelEvery = Math.max(1, Math.ceil(turns.length / 12))
  const heading = label || description || actions

  return (
    <div
      {...props}
      data-slot="block-turn-bars-chart"
      className={cn("@container/turns flex w-full min-w-0 flex-col gap-3", className)}
    >
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3> : null}
            {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-2">
          <span className="sr-only">正在加载每轮柱状图</span>
          <div className="flex items-end gap-1.5" style={{ height }}>
            {Array.from({ length: 16 }).map((_, index) => (
              <Skeleton key={index} className="flex-1" style={{ height: `${30 + ((index * 37) % 60)}%` }} />
            ))}
          </div>
          <Skeleton className="h-2 w-full" />
        </div>
      ) : turns.length === 0 ? (
        <Empty className="rounded-xl border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div
            role="img"
            aria-label={`每轮 token 分布：共 ${turns.length} 轮，峰值 ${formatValue(max)}${
              subTotal > 0 ? `，子 Agent 占 ${Math.round((subTotal / Math.max(1, grandTotal)) * 100)}%` : ""
            }`}
            className="flex min-w-0 gap-2"
          >
            {/* 左侧只给峰值/中值/0 三档，避免刻度比柱更抢眼 */}
            <div
              aria-hidden="true"
              className="flex shrink-0 flex-col justify-between text-right text-xs leading-none text-muted-foreground tabular-nums"
              style={{ height }}
            >
              <span>{formatValue(max)}</span>
              <span>{formatValue(Math.round(max / 2))}</span>
              <span>0</span>
            </div>

            <div className="relative min-w-0 flex-1">
              <div aria-hidden="true" className="absolute inset-0 flex flex-col justify-between"><span className="border-t border-dashed border-border/60" /><span className="border-t border-dashed border-border/60" /><span className="border-t border-border/60" /></div>
              <div className="relative flex items-end gap-0.75" style={{ height }}>
                {turns.map((turn, index) => {
                  const segments = segmentsOf(turn)
                  const total = totals[index] ?? 0
                  const barHeight = total > 0 ? Math.max(2, (total / max) * height) : 0
                  const tip = [`${turn.label} · ${formatValue(total)} tokens`, ...CATEGORIES.map((c) => `${c.label} ${formatValue(turn.tokens[c.key])}`), turn.subagentTokens ? `子 Agent ${formatValue(sumParts(turn.subagentTokens))}` : null, turn.compaction ? "本轮后触发压缩" : null, turn.detail].filter(Boolean).join("\n")
                  return (
                    <div
                      key={turn.id}
                      aria-hidden="true"
                      data-slot="turn-bar"
                      data-compaction={turn.compaction ? "true" : undefined}
                      title={tip}
                      className="relative flex h-full min-w-0 flex-1 flex-col justify-end"
                    >
                      {turn.compaction ? (
                        <span className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 border-l border-dashed border-warning/60" />
                      ) : null}
                      <div className="flex w-full flex-col overflow-hidden rounded-t-xs" style={{ height: barHeight }}>
                        {segments.map((segment) => (
                          <span key={segment.key} className={cn("block w-full", segment.faded && "opacity-40")} style={{ height: `${(segment.value / Math.max(1, total)) * 100}%`, backgroundColor: segment.color }} />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* x 轴按可用宽度抽样，窄容器里不糊成一片 */}
          <div aria-hidden="true" className="flex min-w-0 gap-2">
            <span className="shrink-0 text-xs leading-none text-muted-foreground">轮次</span>
            <div className="flex min-w-0 flex-1 gap-0.75">
              {turns.map((turn, index) => (
                <span key={turn.id} className="min-w-0 flex-1 truncate text-center text-xs leading-none text-muted-foreground tabular-nums">
                  {index % labelEvery === 0 || index === turns.length - 1 ? turn.label : ""}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <ul className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {legend
                ? CATEGORIES.map((category) => (
                    <li key={category.key} className="flex items-center gap-1">
                      <span aria-hidden="true" className="size-2 rounded-xs" style={{ backgroundColor: category.color }} />
                      {category.label}
                    </li>
                  ))
                : null}
              <li className="flex items-center gap-1"><span aria-hidden="true" className="size-2 rounded-xs bg-primary opacity-40" />淡化 = 子 Agent</li>
              <li className="flex items-center gap-1"><span aria-hidden="true" className="h-2.5 border-l border-dashed border-warning" />压缩点</li>
            </ul>
            <p className="shrink-0 tabular-nums">合计 {formatValue(grandTotal)} tokens</p>
          </div>
        </>
      )}
    </div>
  )
}
