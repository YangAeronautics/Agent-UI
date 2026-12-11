"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface HourHeatmapProps extends Omit<React.ComponentProps<"section">, "children"> {
  /** 7 行 × 24 列：rows[星期][小时]，星期 0 为表格第一行 */
  rows: Array<Array<number | null>>
  /** 行标签，默认周一至周日 */
  weekLabels?: string[]
  /** 色阶上界；缺省取数据峰值 */
  max?: number
  formatValue?: (value: number) => string
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const HOURS = 24
const DEFAULT_WEEKS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
const TICK_HOURS = [0, 3, 6, 9, 12, 15, 18, 21]

const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)

const RAMP = [
  "var(--muted)",
  "color-mix(in oklab, var(--chart-3) 24%, var(--muted))",
  "color-mix(in oklab, var(--chart-3) 44%, var(--muted))",
  "color-mix(in oklab, var(--chart-3) 64%, var(--muted))",
  "color-mix(in oklab, var(--chart-3) 83%, var(--muted))",
  "var(--chart-3)",
]

const padHour = (hour: number) => String(hour).padStart(2, "0")

/**
 * 小时 × 星期热力图：看清“星期几的哪个小时最费 token”。
 * 格子按容器宽度均分，不写死像素，窄容器也不会横向溢出。
 */
export function HourHeatmap({
  rows,
  weekLabels = DEFAULT_WEEKS,
  max,
  formatValue,
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无小时分布",
  emptyDescription = "采集满 24 小时后，才能铺出这张 7×24 网格。",
  className,
  ...props
}: HourHeatmapProps) {
  const format = formatValue ?? compact
  const [hovered, setHovered] = React.useState<{ row: number; hour: number } | null>(null)
  const rowLabel = (row: number) => weekLabels[row] ?? DEFAULT_WEEKS[row] ?? ""

  const model = React.useMemo(() => {
    const grid = Array.from({ length: 7 }, (_, row) =>
      Array.from({ length: HOURS }, (_, hour) => {
        const value = rows[row]?.[hour]
        return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0
      })
    )
    const flat = grid.flat()
    const peak = Math.max(0, ...flat)
    const ceiling = max && max > 0 ? max : peak
    const busiest = peak > 0 ? flat.indexOf(peak) : -1
    return {
      grid,
      levels: grid.map((row) =>
        row.map((value) =>
          value <= 0 || ceiling <= 0
            ? 0
            : Math.min(5, Math.max(1, Math.ceil((value / ceiling) * 5)))
        )
      ),
      total: flat.reduce((sum, value) => sum + value, 0),
      hasData: peak > 0,
      busiestRow: busiest >= 0 ? Math.floor(busiest / HOURS) : -1,
      busiestHour: busiest >= 0 ? busiest % HOURS : -1,
    }
  }, [rows, max])

  const focus = hovered
    ? { value: model.grid[hovered.row]?.[hovered.hour] ?? 0, hour: hovered.hour }
    : null
  const heading = label || description || actions

  /** 168 个格子只留一个 Tab 停靠点，其余靠方向键走，避免变成键盘隧道 */
  const [cursor, setCursor] = React.useState(0)
  const cellRefs = React.useRef(new Map<number, HTMLButtonElement>())

  function moveFocus(event: React.KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === "ArrowRight"
        ? 1
        : event.key === "ArrowLeft"
          ? -1
          : event.key === "ArrowDown"
            ? HOURS
            : event.key === "ArrowUp"
              ? -HOURS
              : 0
    if (step === 0) return
    event.preventDefault()
    const next = Math.min(7 * HOURS - 1, Math.max(0, cursor + step))
    setCursor(next)
    setHovered({ row: Math.floor(next / HOURS), hour: next % HOURS })
    cellRefs.current.get(next)?.focus()
  }

  return (
    <section
      {...props}
      data-slot="block-hour-heatmap"
      aria-label={label}
      className={cn("@container/hour-heatmap flex w-full min-w-0 flex-col gap-3", className)}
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
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <span className="sr-only">正在加载小时热力图</span>
          <Skeleton className="h-3 w-32" />
          {Array.from({ length: 7 }).map((_, row) => (
            <Skeleton key={row} className="h-4 w-full" />
          ))}
        </div>
      ) : !model.hasData ? (
        <Empty className="rounded-xl border border-dashed py-10">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex min-h-8 items-baseline gap-2 rounded-lg bg-muted/40 px-3 py-1.5 text-xs">
            <span className="truncate text-muted-foreground">
              {focus && hovered ? `${rowLabel(hovered.row)} ${padHour(focus.hour)}:00` : "按星期 × 小时"}
            </span>
            <span className="shrink-0 font-medium text-foreground tabular-nums">
              {format(focus ? focus.value : model.total)}
            </span>
            <span className="ml-auto shrink-0 truncate text-muted-foreground">
              {focus
                ? "该时段合计"
                : `峰值 ${rowLabel(model.busiestRow)} ${padHour(model.busiestHour)}:00`}
            </span>
          </div>

          <div
            role="group"
            aria-label={`${label ?? "小时热力图"}：合计 ${format(model.total)} tokens，峰值出现在 ${rowLabel(
              model.busiestRow
            )} ${padHour(model.busiestHour)} 点`}
            className="flex flex-col gap-1"
            onMouseLeave={() => setHovered(null)}
            onKeyDown={moveFocus}
          >
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="w-8 shrink-0" />
              <div
                aria-hidden="true"
                className="grid flex-1 gap-0.5 text-xs leading-none text-muted-foreground tabular-nums"
                style={{ gridTemplateColumns: `repeat(${HOURS}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: HOURS }, (_, hour) => (
                  <span key={hour} className="truncate text-center">
                    {TICK_HOURS.includes(hour) ? padHour(hour) : ""}
                  </span>
                ))}
              </div>
            </div>

            {Array.from({ length: 7 }, (_, row) => (
              <div key={row} className="flex items-center gap-2">
                <span aria-hidden="true" className="w-8 shrink-0 truncate text-xs text-muted-foreground">
                  {rowLabel(row)}
                </span>
                <div
                  className="grid flex-1 gap-0.5"
                  style={{ gridTemplateColumns: `repeat(${HOURS}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: HOURS }, (_, hour) => {
                    const value = model.grid[row]?.[hour] ?? 0
                    const active = hovered?.row === row && hovered.hour === hour
                    const flat = row * HOURS + hour
                    const cellLabel = `${rowLabel(row)} ${padHour(hour)}:00 · ${
                      value > 0 ? format(value) : "无记录"
                    }`
                    return (
                      <button
                        key={hour}
                        type="button"
                        ref={(node) => {
                          if (node) cellRefs.current.set(flat, node)
                          else cellRefs.current.delete(flat)
                        }}
                        tabIndex={flat === cursor ? 0 : -1}
                        aria-label={cellLabel}
                        data-level={model.levels[row]?.[hour] ?? 0}
                        title={cellLabel}
                        onMouseEnter={() => setHovered({ row, hour })}
                        onFocus={() => {
                          setCursor(flat)
                          setHovered({ row, hour })
                        }}
                        className={cn(
                          "h-4 rounded-xs border border-transparent transition-[box-shadow,border-color] duration-150 outline-none motion-reduce:transition-none",
                          "focus-visible:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring/60",
                          active && "border-foreground/40 shadow-sm"
                        )}
                        style={{ background: RAMP[model.levels[row]?.[hour] ?? 0] }}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span>低</span>
              {RAMP.map((color, index) => (
                <span key={index} aria-hidden="true" className="size-2.5 rounded-xs" style={{ background: color }} />
              ))}
              <span>高</span>
            </div>
            <span className="tabular-nums">
              合计 <span className="text-foreground">{format(model.total)}</span> tokens
            </span>
          </div>
        </>
      )}
    </section>
  )
}
