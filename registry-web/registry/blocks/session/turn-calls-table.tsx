"use client"

import * as React from "react"
import { ChevronRightIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type TurnCallStatus = "ok" | "failed" | "retrying"

export interface TurnCallRow {
  id: string
  /** 已格式化的调用时间（HH:MM:SS）；不在组件内解析，避免时区歧义 */
  at: string
  model: string
  input: number | null
  output: number | null
  /** 命中缓存的读 token；未上报时为 null */
  cacheRead?: number | null
  cost: number | null
  /** 默认取组件级 currency */
  currency?: string
  /** 本次调用用到的工具名，超出 2 个折叠为 +N */
  tools?: string[]
  status?: TurnCallStatus
  /** 归属子 Agent 的调用：缩进并淡化，与主链路区分 */
  subagent?: boolean
  durationMs?: number | null
}

export interface TurnCallsTableProps extends Omit<React.ComponentProps<"div">, "children"> {
  rows: TurnCallRow[]
  label?: string
  description?: string
  actions?: React.ReactNode
  currency?: string
  /** 是否显示合计行，默认显示 */
  showTotals?: boolean
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const TOKENS = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const STATUS_DOT: Record<TurnCallStatus, string> = {
  ok: "bg-success",
  retrying: "bg-warning",
  failed: "bg-destructive",
}
const STATUS_LABEL: Record<TurnCallStatus, string> = { ok: "成功", retrying: "重试中", failed: "失败" }

const tokensOf = (value: number | null | undefined) =>
  value === null || value === undefined || !Number.isFinite(value) ? "—" : TOKENS.format(value)

function costOf(value: number | null, currency: string): string {
  if (value === null || !Number.isFinite(value)) return "—"
  // 单次调用常不到一分钱，2 位小数会抹成 $0.00
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 4 }).format(value)
}

function durationOf(ms: number | null | undefined): string | null {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return null
  return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`
}

function ToolChips({ tools }: { tools?: string[] }) {
  if (!tools || tools.length === 0) return <span className="text-muted-foreground">—</span>
  const rest = tools.length - 2
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-1">
      {tools.slice(0, 2).map((tool) => (
        <span key={tool} className="max-w-24 truncate rounded border border-border bg-muted/50 px-1 py-px font-mono text-xs text-muted-foreground" title={tool}>{tool}</span>
      ))}
      {rest > 0 ? (
        <span className="rounded bg-muted px-1 py-px text-xs text-muted-foreground tabular-nums" title={tools.slice(2).join("、")}>
          +{rest}
        </span>
      ) : null}
    </span>
  )
}

function StatusDot({ status }: { status?: TurnCallStatus }) {
  if (!status) return null
  return (
    <span className={cn("size-1.5 shrink-0 rounded-full", STATUS_DOT[status])} title={STATUS_LABEL[status]}>
      <span className="sr-only">{STATUS_LABEL[status]}</span>
    </span>
  )
}

/**
 * 单轮调用表：一轮对话里每次模型请求的明细。
 * 宽容器走表格（便于扫列对齐），窄容器降级为堆叠卡片，避免横向滚动条淹没信息。
 */
export function TurnCallsTable({
  rows,
  label = "本轮调用",
  description,
  actions,
  currency = "USD",
  showTotals = true,
  loading = false,
  emptyTitle = "本轮没有调用",
  emptyDescription = "该轮可能只触发了本地工具，或账本缺少逐次请求记录。",
  className,
  ...props
}: TurnCallsTableProps) {
  /** 整列都缺读数时合计保持 null：合计写 0 会把「没采集到」说成「真的是 0」 */
  const totals = rows.reduce(
    (acc, row) => ({
      input:
        row.input === null || row.input === undefined
          ? acc.input
          : (acc.input ?? 0) + row.input,
      output:
        row.output === null || row.output === undefined
          ? acc.output
          : (acc.output ?? 0) + row.output,
      cacheRead:
        row.cacheRead === null || row.cacheRead === undefined
          ? acc.cacheRead
          : (acc.cacheRead ?? 0) + row.cacheRead,
      cost: row.cost === null ? acc.cost : (acc.cost ?? 0) + row.cost,
    }),
    {
      input: null as number | null,
      output: null as number | null,
      cacheRead: null as number | null,
      cost: null as number | null,
    }
  )
  /** 行内币种与卡片币种不一致时不做加总，避免把两种货币加成一个数字 */
  const mixedCurrency = rows.some(
    (row) => row.cost !== null && (row.currency ?? currency) !== currency
  )

  return (
    <div {...props} data-slot="block-turn-calls-table" className={cn("@container/calls flex w-full min-w-0 flex-col gap-3", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
          <p className="truncate text-xs text-muted-foreground">{description ?? `${rows.length} 次模型调用`}</p>
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-2">
          <span className="sr-only">正在加载调用明细</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2"><Skeleton className="h-3 w-12" /><Skeleton className="h-3 flex-1" /><Skeleton className="h-3 w-16" /><Skeleton className="h-3 w-10" /></div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Empty className="rounded-xl border border-dashed py-8">
          <EmptyHeader>
            <EmptyTitle>{emptyTitle}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {/* 宽容器：等宽数字的表格，列与列之间可比大小 */}
          <div className="hidden overflow-x-auto @2xl/calls:block">
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <caption className="sr-only">{label}明细</caption>
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th scope="col" className="py-1.5 pr-2 text-left font-medium">时间</th>
                  <th scope="col" className="py-1.5 pr-2 text-left font-medium">模型</th>
                  <th scope="col" className="py-1.5 pr-2 text-right font-medium">输入</th>
                  <th scope="col" className="py-1.5 pr-2 text-right font-medium">输出</th>
                  <th scope="col" className="py-1.5 pr-2 text-right font-medium">缓存</th>
                  <th scope="col" className="py-1.5 pr-2 text-right font-medium">成本</th>
                  <th scope="col" className="py-1.5 text-left font-medium">工具</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const duration = durationOf(row.durationMs)
                  return (
                    <tr key={row.id} data-slot="turn-calls-row" data-subagent={row.subagent ? "true" : undefined} className="border-b border-border/50 last:border-0 hover:bg-muted/40">
                      <td className="py-1.5 pr-2 whitespace-nowrap">
                        <span className="flex items-center gap-1.5"><StatusDot status={row.status} /><span className="text-muted-foreground tabular-nums">{row.at}</span>{duration ? <span className="text-xs text-muted-foreground/70 tabular-nums">{duration}</span> : null}</span>
                      </td>
                      <td className={cn("max-w-40 py-1.5 pr-2", row.subagent && "pl-3 text-muted-foreground")}>
                        <span className="flex min-w-0 items-center gap-1">
                          {row.subagent ? <ChevronRightIcon className="size-3 shrink-0 opacity-60" aria-hidden="true" /> : null}
                          <span className="truncate" title={row.model}>{row.model}</span>
                        </span>
                      </td>
                      <td className="py-1.5 pr-2 text-right text-foreground tabular-nums">{tokensOf(row.input)}</td>
                      <td className="py-1.5 pr-2 text-right text-foreground tabular-nums">{tokensOf(row.output)}</td>
                      <td className="py-1.5 pr-2 text-right text-muted-foreground tabular-nums">{tokensOf(row.cacheRead)}</td>
                      <td className="py-1.5 pr-2 text-right font-medium text-foreground tabular-nums">{costOf(row.cost, row.currency ?? currency)}</td>
                      <td className="py-1.5"><ToolChips tools={row.tools} /></td>
                    </tr>
                  )
                })}
              </tbody>
              {showTotals ? (
                <tfoot>
                  <tr className="border-t border-border text-xs font-medium text-foreground">
                    <th scope="row" colSpan={2} className="py-1.5 pr-2 text-left">合计 {rows.length} 次</th>
                    <td className="py-1.5 pr-2 text-right tabular-nums">{tokensOf(totals.input)}</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums">{tokensOf(totals.output)}</td>
                    <td className="py-1.5 pr-2 text-right text-muted-foreground tabular-nums">{tokensOf(totals.cacheRead)}</td>
                    <td
                      className="py-1.5 pr-2 text-right tabular-nums"
                      title={mixedCurrency ? "多币种，不做加总" : undefined}
                    >
                      {costOf(mixedCurrency ? null : totals.cost, currency)}
                    </td>
                    <td className="py-1.5" />
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>

          {/* 窄容器：每条调用一张紧凑卡片，字段竖排，不产生横向滚动 */}
          <ul className="flex flex-col gap-1.5 @2xl/calls:hidden">
            {rows.map((row) => {
              const duration = durationOf(row.durationMs)
              return (
                <li key={row.id} data-slot="turn-calls-row" data-subagent={row.subagent ? "true" : undefined} className={cn("flex min-w-0 flex-col gap-1 rounded-lg border bg-card px-2.5 py-2", row.subagent && "border-l-2 border-l-border pl-3")}>
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      <StatusDot status={row.status} />
                      <span className="truncate text-xs font-medium text-foreground">{row.model}</span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-foreground tabular-nums">{costOf(row.cost, row.currency ?? currency)}</span>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
                    <span>{row.at}</span>{duration ? <span>{duration}</span> : null}<span>入 <span className="text-foreground">{tokensOf(row.input)}</span></span><span>出 <span className="text-foreground">{tokensOf(row.output)}</span></span><span>缓存 <span className="text-foreground">{tokensOf(row.cacheRead)}</span></span>
                  </div>
                  {row.tools && row.tools.length > 0 ? <ToolChips tools={row.tools} /> : null}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
