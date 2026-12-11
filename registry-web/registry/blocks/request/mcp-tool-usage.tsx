import * as React from "react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface McpToolUsageItem {
  id: string
  /** MCP 服务器名，如 filesystem、chrome-devtools */
  server: string
  /** 服务器内暴露的工具名 */
  tool: string
  calls: number
  /** 失败 / 超时次数；null 为未采集 */
  failures?: number | null
  /** 单次调用平均耗时（毫秒） */
  avgDurationMs?: number | null
}

export interface McpToolUsageProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  items: McpToolUsageItem[]
  label?: string
  description?: string
  loading?: boolean
  /** 只保留前 N 行，其余折叠为一行「其他」；不传则全量 */
  limit?: number
  actions?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
}

const OTHERS_ID = "__others__"
const asCompact = (value: number) => formatKpiValue({ value, format: "compact", decimals: 1 })

function formatDuration(value: number | null | undefined): string {
  if (value === undefined || value === null || !Number.isFinite(value)) return "—"
  if (value < 1000) return `${Math.round(value)} ms`
  const seconds = value / 1000
  return `${seconds.toFixed(seconds >= 10 ? 0 : 2)} s`
}

/** 按调用量降序；不原地排序，入参可能直接来自 store */
function rankAndLimit(items: McpToolUsageItem[], limit?: number): McpToolUsageItem[] {
  const sorted = [...items].sort((a, b) => b.calls - a.calls)
  if (!limit || limit <= 1 || sorted.length <= limit) return sorted
  const rest = sorted.slice(limit - 1)
  const measured = rest.filter((item) => item.avgDurationMs != null)
  const measuredCalls = measured.reduce((sum, item) => sum + item.calls, 0)
  const weighted = measured.reduce((sum, item) => sum + (item.avgDurationMs ?? 0) * item.calls, 0)
  return [
    ...sorted.slice(0, limit - 1),
    {
      id: OTHERS_ID,
      server: "其他",
      tool: `${rest.length} 个工具`,
      calls: rest.reduce((sum, item) => sum + item.calls, 0),
      // 长尾工具全都没上报失败数时保持 null：合计里显示 — 而不是假的「失败 0」
      failures: rest.some((item) => item.failures !== null && item.failures !== undefined)
        ? rest.reduce((sum, item) => sum + (item.failures ?? 0), 0)
        : null,
      // 耗时按调用数加权，否则长尾工具会被少数调用拉偏
      avgDurationMs: measuredCalls > 0 ? weighted / measuredCalls : null,
    },
  ]
}

/**
 * MCP 工具调用排行：调用数决定条长，失败数与耗时并排给出。
 * 排名只按调用量，不做「服务质量」加权——异常工具应由失败数列暴露，而不是被排名掩盖。
 */
export function McpToolUsage({
  items,
  label = "MCP 工具调用",
  description,
  loading = false,
  limit = 6,
  actions,
  emptyTitle = "暂无 MCP 调用",
  emptyDescription = "该时间范围内没有触发任何 MCP 工具。",
  className,
  ...props
}: McpToolUsageProps) {
  const rows = React.useMemo(() => rankAndLimit(items, limit), [items, limit])
  const maxCalls = rows.reduce((max, row) => (row.id === OTHERS_ID ? max : Math.max(max, row.calls)), 0)
  const totalCalls = items.reduce((sum, item) => sum + item.calls, 0)
  /** 与折叠行同一口径：没有任何条目上报失败数时，合计也不能写 0 */
  const totalFailures = items.some(
    (item) => item.failures !== null && item.failures !== undefined
  )
    ? items.reduce((sum, item) => sum + (item.failures ?? 0), 0)
    : null
  const collapsed = items.length > rows.length ? items.length - rows.length + 1 : 0
  const empty = !loading && items.length === 0

  return (
    <section
      {...props}
      data-slot="block-mcp-tool-usage"
      aria-label={label}
      className={cn("@container/mcp flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs", className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
          {description ? <p className="line-clamp-2 text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载 MCP 工具调用</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-1 w-full" />
            </div>
          ))}
        </div>
      ) : empty ? (
        <Empty className="rounded-lg border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-2">
          <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_3.5rem_3rem_4rem] gap-2 border-b border-border pb-1.5 text-xs text-muted-foreground @xl/mcp:grid">
            <span>服务器 / 工具</span>
            <span className="text-right">调用</span>
            <span className="text-right">失败</span>
            <span className="text-right">平均耗时</span>
          </div>

          <ul className="flex flex-col">
            {rows.map((row, index) => {
              const isOthers = row.id === OTHERS_ID
              const failures = row.failures ?? null
              const share = maxCalls > 0 ? Math.min(1, row.calls / maxCalls) : 0
              const rate = failures !== null && row.calls > 0 ? (failures / row.calls) * 100 : null
              return (
                <li
                  key={row.id}
                  data-slot="mcp-tool-usage-row"
                  className="grid grid-cols-[minmax(0,1fr)_3.5rem_2.5rem] items-center gap-x-2 gap-y-1 border-b border-border/60 py-2 last:border-b-0 @xl/mcp:grid-cols-[minmax(0,1fr)_3.5rem_3rem_4rem]"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="flex min-w-0 items-baseline gap-1.5 text-xs">
                      <span className="w-4 shrink-0 text-xs text-muted-foreground tabular-nums">{isOthers ? "·" : index + 1}</span>
                      <span className={cn("truncate", isOthers ? "text-muted-foreground" : "text-foreground")} title={`${row.server} › ${row.tool}`}>
                        <span className="text-muted-foreground">{row.server}</span>
                        <span aria-hidden="true" className="px-1 text-muted-foreground/60">›</span>
                        <span className="font-medium">{row.tool}</span>
                      </span>
                    </p>
                    <div aria-hidden="true" className="pl-5">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                        <span
                          className={cn("block h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none", isOthers ? "bg-muted-foreground/40" : "bg-primary/70")}
                          style={{ width: `${share * 100}%` }}
                        />
                      </div>
                    </div>
                    {rate !== null && rate >= 1 ? <span className="sr-only">失败率 {formatKpiValue({ value: rate, format: "percent", decimals: 1 })}</span> : null}
                  </div>

                  <span className="text-right text-xs text-foreground tabular-nums">{asCompact(row.calls)}</span>
                  <span className={cn("text-right text-xs tabular-nums", failures !== null && failures > 0 ? "text-destructive" : "text-muted-foreground")}>
                    {failures === null ? "—" : failures}
                  </span>
                  <span className="hidden text-right text-xs text-muted-foreground tabular-nums @xl/mcp:block">{formatDuration(row.avgDurationMs)}</span>
                </li>
              )
            })}
          </ul>

          <p className="border-t border-border pt-2 text-xs text-muted-foreground">
            合计 <span className="font-medium text-foreground tabular-nums">{formatKpiValue({ value: totalCalls, format: "number" })}</span> 次调用 · 失败{" "}
            <span
              className={cn(
                "font-medium tabular-nums",
                totalFailures !== null && totalFailures > 0
                  ? "text-destructive"
                  : "text-foreground"
              )}
            >
              {totalFailures === null ? "—" : totalFailures}
            </span>
            {collapsed > 0 ? ` · 折叠 ${collapsed} 个长尾工具` : ""}
          </p>
        </div>
      )}
    </section>
  )
}
