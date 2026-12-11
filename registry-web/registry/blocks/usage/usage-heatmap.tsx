"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface UsageHeatmapDay {
  /** ISO 日期（yyyy-mm-dd），按 UTC 解析以避免时区把格子挪一天 */
  date: string
  /** 当日合计；null 视为未采集，读数显示 — */
  value?: number | null
}

export interface UsageHeatmapProps extends Omit<React.ComponentProps<"section">, "children"> {
  days: UsageHeatmapDay[]
  weeks?: number
  /** 右端日期（含）；缺省取数据中最晚的一天，保证 SSR 稳定 */
  endDate?: string
  /** 色阶上界；缺省取数据最大值 */
  max?: number
  selectedDate?: string
  onSelectDay?: (day: UsageHeatmapDay) => void
  formatValue?: (value: number) => string
  formatDate?: (iso: string) => string
  label?: string; description?: string; actions?: React.ReactNode
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const DAY_MS = 86_400_000
const CELL = 11
const GAP = 3
const WEEKDAYS = ["一", "二", "三", "四", "五", "六", "日"]

const compact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)

/** 6 级色阶全部由 chart token 与 muted 混合得出，亮暗主题自动跟随 */
const levelColor = (level: number) =>
  level <= 0 ? "var(--muted)" : `color-mix(in oklab, var(--chart-3) ${26 + (level - 1) * 15}%, var(--muted))`

function toUtc(iso: string): number {
  const [year, month, day] = iso.split("-").map(Number)
  return year && month && day ? Date.UTC(year, month - 1, day) : Number.NaN
}

const toIso = (time: number) => new Date(time).toISOString().slice(0, 10)
/** 周一作为一周的第一列 */
const mondayOf = (time: number) => time - ((new Date(time).getUTCDay() + 6) % 7) * DAY_MS

function defaultFormatDate(iso: string): string {
  const date = new Date(toUtc(iso))
  return Number.isNaN(date.getTime()) ? iso : `${date.getUTCMonth() + 1} 月 ${date.getUTCDate()} 日`
}

/**
 * 用量日历热力图：53 周 × 7 天，周一开头。格子铺成一维列表交给 grid 按列填充，
 * 月份标签只在换月那周出现；读数固定在网格上方一行，避免 371 个格子各自弹浮层。
 */
export function UsageHeatmap({
  days,
  weeks = 53,
  endDate,
  max,
  selectedDate,
  onSelectDay,
  formatValue,
  formatDate,
  label,
  description,
  actions,
  loading = false,
  emptyTitle = "暂无日历数据",
  emptyDescription = "完成一次用量同步后，这里会按天铺满格子。",
  className,
  ...props
}: UsageHeatmapProps) {
  const format = formatValue ?? compact
  const formatDay = formatDate ?? defaultFormatDate
  const [hovered, setHovered] = React.useState<string | null>(null)

  const model = React.useMemo(() => {
    const map = new Map<string, number | null>()
    for (const day of days) {
      if (!day.date) continue
      map.set(day.date, typeof day.value === "number" && Number.isFinite(day.value) ? day.value : null)
    }
    const last = endDate ?? [...map.keys()].sort().at(-1)
    const endTime = last ? toUtc(last) : Number.NaN
    if (Number.isNaN(endTime)) return null

    const startTime = mondayOf(endTime) - (Math.max(1, weeks) - 1) * 7 * DAY_MS
    const peak = Math.max(0, ...[...map.values()].map((value) => value ?? 0))
    const ceiling = max && max > 0 ? max : peak

    const cells = Array.from({ length: Math.max(1, weeks) * 7 }, (_, index) => {
      const time = startTime + index * DAY_MS
      const iso = toIso(time)
      const value = map.get(iso) ?? null
      const future = time > endTime
      const level =
        future || !value || value <= 0 || ceiling <= 0
          ? 0
          : Math.min(5, Math.max(1, Math.ceil((value / ceiling) * 5)))
      // 只有每列的周一可能触发月份标签，且必须与上一周不同月
      const fresh =
        index % 7 === 0 &&
        (index === 0 ||
          new Date(time).getUTCMonth() !== new Date(time - 7 * DAY_MS).getUTCMonth())
      return { iso, value, level, future, column: Math.floor(index / 7), month: fresh ? new Date(time).getUTCMonth() + 1 : 0 }
    })

    const monthLabels = cells.filter((cell) => cell.month > 0)
    // 合计只统计真正画进窗口的格子：窗口外的历史数据不上图，就不能算进「看得见的总量」
    const drawn = cells.filter((cell) => !cell.future && typeof cell.value === "number")
    const total = drawn.reduce((sum, cell) => sum + (cell.value ?? 0), 0)
    const activeDays = drawn.filter((cell) => (cell.value ?? 0) > 0).length
    return { cells, monthLabels, total, activeDays }
  }, [days, weeks, endDate, max])

  const focusIso = hovered ?? selectedDate ?? null
  const focusCell = focusIso ? model?.cells.find((cell) => cell.iso === focusIso) : undefined
  const heading = label || description || actions

  /**
   * 371 个格子如果都可 Tab，会把键盘用户困成一条隧道：
   * 只留一个停靠点，其余用方向键（±1 天 / ±7 天）移动。
   */
  const [rovingIso, setRovingIso] = React.useState<string | null>(null)
  const cellRefs = React.useRef(new Map<string, HTMLButtonElement>())
  /** 停靠点必须真的是画出来的格子：否则 371 个格子都没有 tabIndex=0，整张图掉出 Tab 顺序 */
  const drawnIso = (candidate?: string | null): string | null => {
    if (!candidate) return null
    const cell = model?.cells.find((item) => item.iso === candidate)
    return cell && !cell.future ? candidate : null
  }
  const tabStopIso =
    drawnIso(rovingIso) ??
    drawnIso(selectedDate) ??
    model?.cells.find((cell) => !cell.future)?.iso ??
    null

  function moveFocus(event: React.KeyboardEvent<HTMLDivElement>) {
    if (!model) return
    const step =
      event.key === "ArrowRight"
        ? 7
        : event.key === "ArrowLeft"
          ? -7
          : event.key === "ArrowDown"
            ? 1
            : event.key === "ArrowUp"
              ? -1
              : 0
    if (step === 0) return
    const from = model.cells.findIndex((cell) => cell.iso === tabStopIso)
    if (from < 0) return
    const nextIndex = Math.min(model.cells.length - 1, Math.max(0, from + step))
    const nextCell = model.cells[nextIndex]
    if (!nextCell || nextCell.future) return
    event.preventDefault()
    setRovingIso(nextCell.iso)
    setHovered(nextCell.iso)
    cellRefs.current.get(nextCell.iso)?.focus()
  }

  return (
    <section {...props} data-slot="block-usage-heatmap" aria-label={label}
      className={cn("@container/usage-heatmap flex w-full min-w-0 flex-col gap-3", className)}>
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
        <div role="status" aria-busy="true" aria-label="正在加载日历热力图" className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-[92px] w-full" />
          <Skeleton className="h-3 w-36" />
        </div>
      ) : !model ? (
        <Empty className="rounded-xl border border-dashed py-10">
          <EmptyHeader><EmptyTitle>{emptyTitle}</EmptyTitle><EmptyDescription>{emptyDescription}</EmptyDescription></EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex min-h-8 items-baseline gap-2 rounded-lg bg-muted/40 px-3 py-1.5 text-xs">
            <span className="truncate text-muted-foreground">{focusIso ? formatDay(focusIso) : "近 53 周"}</span>
            <span className="shrink-0 font-medium text-foreground tabular-nums">
              {focusCell ? (focusCell.value === null ? "—" : format(focusCell.value)) : format(model.total)}
            </span>
            <span className="ml-auto shrink-0 truncate text-muted-foreground">
              {focusIso ? "当日合计" : `${model.activeDays} 天有记录`}
            </span>
          </div>

          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <div className="inline-flex flex-col gap-1.5">
              <div className="flex gap-1.5">
                <span aria-hidden="true" className="w-4 shrink-0" />
                <div className="relative h-3.5" style={{ width: Math.max(1, weeks) * (CELL + GAP) - GAP }}>
                  {model.monthLabels.map((cell) => (
                    <span key={cell.iso} className="absolute top-0 text-xs whitespace-nowrap text-muted-foreground" style={{ left: cell.column * (CELL + GAP) }}>{cell.month} 月</span>
                  ))}
                </div>
              </div>

              <div className="flex gap-1.5">
                <div aria-hidden="true" className="grid shrink-0 gap-0.75 text-xs leading-2.75 text-muted-foreground"
                  style={{ gridTemplateRows: `repeat(7, ${CELL}px)`, width: 16 }}>
                  {WEEKDAYS.map((name, index) => <span key={name}>{index % 2 === 0 ? name : ""}</span>)}
                </div>

                <div role="group" aria-label={`${label ?? "用量日历"}：${model.activeDays} 天有记录`} className="grid"
                  onKeyDown={moveFocus}
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(1, weeks)}, ${CELL}px)`,
                    gridTemplateRows: `repeat(7, ${CELL}px)`,
                    gridAutoFlow: "column",
                    gap: GAP,
                  }}
                  onMouseLeave={() => setHovered(null)}>
                  {model.cells.map((cell, index) =>
                    cell.future ? (
                      <span key={index} aria-hidden="true" className="rounded-xs" />
                    ) : (
                      <button key={index} type="button" data-level={cell.level}
                        ref={(node) => {
                          if (node) cellRefs.current.set(cell.iso, node)
                          else cellRefs.current.delete(cell.iso)
                        }}
                        tabIndex={cell.iso === tabStopIso ? 0 : -1}
                        aria-label={`${formatDay(cell.iso)}：${cell.value === null ? "无数据" : format(cell.value)}`}
                        aria-pressed={selectedDate === cell.iso}
                        title={`${formatDay(cell.iso)} · ${cell.value === null ? "无数据" : format(cell.value)}`}
                        onMouseEnter={() => setHovered(cell.iso)}
                        onFocus={() => {
                          setHovered(cell.iso)
                          setRovingIso(cell.iso)
                        }}
                        onClick={() => onSelectDay?.({ date: cell.iso, value: cell.value })}
                        className={cn(
                          "size-2.75 rounded-xs border border-transparent transition-[box-shadow,transform] duration-150 outline-none motion-reduce:transition-none",
                          "hover:scale-110 hover:border-foreground/25 focus-visible:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring/60",
                          focusIso === cell.iso && "border-foreground/45"
                        )}
                        style={{ background: levelColor(cell.level) }} />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <span>少</span>
              {[0, 1, 2, 3, 4, 5].map((level) => <span key={level} aria-hidden="true" className="size-2.75 rounded-xs" style={{ background: levelColor(level) }} />)}
              <span>多</span>
            </div>
            <span className="tabular-nums">合计 <span className="text-foreground">{format(model.total)}</span> tokens</span>
          </div>
        </>
      )}
    </section>
  )
}
