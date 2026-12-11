"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { resolveTone } from "@/registry/ui/chart-card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface AgentUsageSlice {
  id: string
  /** 图例名，通常是 Agent 或项目名 */
  label: string
  /** null 表示未采集到数值：不计入占比，但仍在图例里说明 */
  value: number | null
  /** 第二行补充说明，如 “12 个会话” */
  hint?: string
  /** 缺省按顺序取 var(--chart-n) */
  color?: string
}

export interface AgentBreakdownDonutProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  slices: AgentUsageSlice[]
  /** 外径（px），含环厚 */
  size?: number
  thickness?: number
  selectedId?: string
  onSelectSlice?: (slice: AgentUsageSlice) => void
  formatValue?: (value: number) => string
  /** 圆心说明，默认“合计” */
  centerLabel?: string
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)

/**
 * Agent 占比环：纯 SVG 描边弧段，中心放合计，右侧图例带占比。
 * 悬停/选中只收敛透明度与环厚，不重排几何，切主题时不会闪。
 */
export function AgentBreakdownDonut({
  slices,
  size = 176,
  thickness = 18,
  selectedId,
  onSelectSlice,
  formatValue,
  centerLabel = "合计",
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无 Agent 占比",
  emptyDescription = "先跑几次会话，这里才会出现分账。",
  className,
  ...props
}: AgentBreakdownDonutProps) {
  const format = formatValue ?? compact
  const [hoveredId, setHoveredId] = React.useState<string | null>(null)

  const model = React.useMemo(() => {
    const rows = slices.map((slice, index) => ({
      slice,
      color: resolveTone(index, slice.color).color,
      /** 原始读数单独留着：null 与真实 0 在图例里必须显示成两种东西 */
      raw: slice.value,
      value: typeof slice.value === "number" && Number.isFinite(slice.value) && slice.value > 0 ? slice.value : 0,
    }))
    const total = rows.reduce((sum, row) => sum + row.value, 0)
    // 悬停时环厚 +4，半径要预留 2px，否则外沿会顶出 viewBox 被裁掉
    const radius = Math.max(1, (size - thickness - 4) / 2)
    const circumference = 2 * Math.PI * radius
    const gap = rows.filter((row) => row.value > 0).length > 1 ? 2.5 : 0
    let cursor = 0
    const arcs = rows.map((row) => {
      const length = total > 0 ? (row.value / total) * circumference : 0
      const arc = { ...row, dash: Math.max(0, length - gap), offset: -cursor, share: total > 0 ? row.value / total : 0 }
      cursor += length
      return arc
    })
    return { rows: arcs, total, radius, circumference }
  }, [slices, size, thickness])

  const focusId = hoveredId ?? selectedId ?? null
  const focusRow = model.rows.find((row) => row.slice.id === focusId)

  const legendBody = (row: (typeof model.rows)[number]) => (
    <>
      <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full transition-opacity duration-150 motion-reduce:transition-none"
        style={{ background: row.color, opacity: focusId && focusId !== row.slice.id ? 0.4 : 1 }} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="truncate text-xs font-medium text-foreground">{row.slice.label}</span>
        {row.slice.hint ? <span className="truncate text-xs text-muted-foreground">{row.slice.hint}</span> : null}
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-xs font-medium text-foreground tabular-nums">
          {typeof row.raw === "number" && Number.isFinite(row.raw) ? format(row.value) : "—"}
        </span>
        <span className="block text-xs text-muted-foreground tabular-nums">
          {typeof row.raw === "number" && Number.isFinite(row.raw) && model.total > 0
            ? `${(row.share * 100).toFixed(1)}%`
            : "—"}
        </span>
      </span>
    </>
  )

  return (
    <section {...props} data-slot="block-agent-breakdown-donut" aria-label={label}
      className={cn("@container/donut flex w-full min-w-0 flex-col gap-3", className)}>
      {label || description || actions ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3> : null}
            {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div role="status" aria-busy="true" aria-label="正在加载占比环" className="flex flex-col items-center gap-3 rounded-xl border bg-card p-4">
          <Skeleton className="aspect-square w-40" />
          <Skeleton className="h-3 w-32" />
        </div>
      ) : model.total <= 0 ? (
        <Empty className="rounded-xl border border-dashed py-10">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col items-center gap-4 @lg/donut:flex-row @lg/donut:items-center @lg/donut:gap-6">
          <div className="relative shrink-0" style={{ width: size, height: size }} onMouseLeave={() => setHoveredId(null)}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" focusable="false"
              aria-label={`${label ?? "Agent 占比"}：${model.rows
                .filter((row) => row.value > 0)
                .map((row) => `${row.slice.label} ${(row.share * 100).toFixed(1)}%`)
                .join("，")}`}>
              <circle cx={size / 2} cy={size / 2} r={model.radius} fill="none" stroke="var(--muted)" strokeWidth={thickness} />
              <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
                {model.rows.map((row) =>
                  row.value <= 0 ? null : (
                    <circle key={row.slice.id} cx={size / 2} cy={size / 2} r={model.radius} fill="none"
                      stroke={row.color} strokeWidth={focusId === row.slice.id ? thickness + 4 : thickness}
                      strokeDasharray={`${row.dash} ${model.circumference}`} strokeDashoffset={row.offset}
                      opacity={focusId === null || focusId === row.slice.id ? 1 : 0.35}
                      className="cursor-pointer transition-[stroke-width,opacity] duration-150 motion-reduce:transition-none"
                      onMouseEnter={() => setHoveredId(row.slice.id)} onClick={() => onSelectSlice?.(row.slice)} />
                  )
                )}
              </g>
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-6 text-center">
              <span className="text-xl leading-none font-semibold text-foreground tabular-nums">
                {focusRow ? format(focusRow.value) : <CountUp value={model.total} durationMs={420} format={format} />}
              </span>
              <span className="max-w-full truncate text-xs text-muted-foreground">
                {focusRow ? focusRow.slice.label : centerLabel}
              </span>
            </div>
          </div>

          <ul className="flex w-full min-w-0 flex-col gap-1.5">
            {model.rows.map((row) => (
              <li key={row.slice.id}>
                {onSelectSlice ? (
                  <button type="button" onClick={() => onSelectSlice(row.slice)} onMouseEnter={() => setHoveredId(row.slice.id)}
                    onFocus={() => setHoveredId(row.slice.id)} onBlur={() => setHoveredId(null)}
                    aria-pressed={selectedId === row.slice.id}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-lg px-2 py-1.5 transition-colors duration-150 outline-none motion-reduce:transition-none",
                      "hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring/60",
                      selectedId === row.slice.id && "bg-muted/70"
                    )}>
                    {legendBody(row)}
                  </button>
                ) : (
                  <div className="flex w-full items-start gap-2 px-2 py-1.5">{legendBody(row)}</div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
