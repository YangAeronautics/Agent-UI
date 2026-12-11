"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

/** 行级状态：只影响数字与填充色，不改变表格结构 */
export type QuotaRowTone = "normal" | "warning" | "critical"

export interface QuotaTableRow {
  id: string
  /** 账户或工作区名 */
  account: string
  plan?: string
  provider?: string
  /** 哪个窗口的读数，如「5 小时」「周」 */
  windowLabel: string
  /** 已用百分比（0–100），null 显示破折号 */
  usedPercent: number | null
  /** 剩余量文案，如 287k 或 61.4% */
  remainingLabel?: string | null
  /** 重置时间文案 */
  resetLabel?: string | null
  /** 允许数据源直接给定档位；缺省按 usedPercent 推导 */
  tone?: QuotaRowTone
}

export interface QuotaTableProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  rows: QuotaTableRow[]
  /** 低于该值视为正常，默认 70 */
  warningAt?: number
  /** 高于该值视为告急，默认 90 */
  criticalAt?: number
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  skeletonRows?: number
  emptyTitle?: string
  emptyDescription?: string
}

const TONE_BAR: Record<QuotaRowTone, string> = {
  normal: "bg-primary",
  warning: "bg-warning",
  critical: "bg-destructive",
}

const TONE_TEXT: Record<QuotaRowTone, string> = {
  normal: "text-foreground",
  warning: "text-warning",
  critical: "text-destructive",
}

const TONE_DOT: Record<QuotaRowTone, string> = {
  normal: "bg-success",
  warning: "bg-warning",
  critical: "bg-destructive",
}

const clampPercent = (value: number) => Math.max(0, Math.min(100, value))

function rowTone(
  row: QuotaTableRow,
  warningAt: number,
  criticalAt: number
): QuotaRowTone {
  if (row.tone) return row.tone
  if (row.usedPercent === null || !Number.isFinite(row.usedPercent)) {
    return "normal"
  }
  if (row.usedPercent >= criticalAt) return "critical"
  if (row.usedPercent >= warningAt) return "warning"
  return "normal"
}



/**
 * 多账户配额密集表：宽容器是六列表格，窄容器退化成「账户 / 窗口」两行式卡片，
 * 结构在 @2xl 处切换，避免手机上出现横向滚动的表格。
 */
export function QuotaTable({
  rows,
  warningAt = 70,
  criticalAt = 90,
  label,
  description,
  actions,
  loading = false,
  skeletonRows = 4,
  emptyTitle = "暂无配额数据",
  emptyDescription = "等账本读到账户配额后再看这张表。",
  className,
  ...props
}: QuotaTableProps) {
  const heading = label || description || actions

  return (
    <section
      {...props}
      data-slot="block-quota-table"
      aria-label={label}
      className={cn(
        "@container/quota-table flex w-full min-w-0 flex-col gap-3",
        className
      )}
    >
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? (
              <h3 className="truncate text-sm font-semibold text-foreground">
                {label}
              </h3>
            ) : null}
            {description ? (
              <p className="truncate text-xs text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-2 rounded-xl border bg-card p-3"
        >
          <span className="sr-only">正在加载配额表</span>
          {Array.from({ length: skeletonRows }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-[1fr_auto] items-center gap-3"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-32" />
                <Skeleton className="h-1 w-full" />
              </div>
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border">
          <Empty className="py-10">
            <EmptyHeader>
              <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
              <EmptyDescription className="text-xs">
                {emptyDescription}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      ) : (
        <>
          {/* 宽容器：真表格，列头对齐数字，便于逐行比对 */}
          <div className="hidden overflow-hidden rounded-xl border bg-card @2xl/quota-table:block">
            <table className="w-full table-fixed text-sm">
              <caption className="sr-only">
                {label ?? "多账户配额与重置时间"}
              </caption>
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                  <th scope="col" className="w-[26%] px-3 py-2 text-left font-medium">
                    账户
                  </th>
                  <th scope="col" className="w-[14%] px-3 py-2 text-left font-medium">
                    计划
                  </th>
                  <th scope="col" className="w-[14%] px-3 py-2 text-left font-medium">
                    窗口
                  </th>
                  <th scope="col" className="w-[16%] px-3 py-2 text-right font-medium">
                    已用
                  </th>
                  <th scope="col" className="w-[14%] px-3 py-2 text-right font-medium">
                    剩余
                  </th>
                  <th scope="col" className="w-[16%] px-3 py-2 text-right font-medium">
                    重置
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const tone = rowTone(row, warningAt, criticalAt)
                  return (
                    <tr
                      key={row.id}
                      data-slot="quota-table-row"
                      data-tone={tone}
                      className="border-b border-border last:border-b-0 hover:bg-accent/40"
                    >
                      <th scope="row" className="min-w-0 px-3 py-2 text-left font-normal">
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={cn(
                              "size-1.5 shrink-0 rounded-full",
                              TONE_DOT[tone]
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium text-foreground">
                              {row.account}
                            </span>
                            {row.provider ? (
                              <span className="block truncate text-xs text-muted-foreground">
                                {row.provider}
                              </span>
                            ) : null}
                          </span>
                        </span>
                      </th>
                      <td className="truncate px-3 py-2 text-xs text-muted-foreground">
                        {row.plan ?? "—"}
                      </td>
                      <td className="truncate px-3 py-2 text-xs text-foreground">
                        {row.windowLabel}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={cn(
                              "text-xs font-semibold tabular-nums",
                              TONE_TEXT[tone]
                            )}
                          >
                            {row.usedPercent === null
                              ? "—"
                              : `${row.usedPercent.toFixed(1)}%`}
                          </span>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn("h-full rounded-full", TONE_BAR[tone])}
                              style={{
                                width: `${row.usedPercent === null ? 0 : clampPercent(row.usedPercent)}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="truncate px-3 py-2 text-right text-xs text-muted-foreground tabular-nums">
                        {row.remainingLabel ?? "—"}
                      </td>
                      <td className="truncate px-3 py-2 text-right text-xs text-muted-foreground">
                        {row.resetLabel ?? "—"}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* 窄容器：每条账户两行，窗口与重置并列，保持「扫一眼」的密度 */}
          <ul className="flex flex-col gap-2 @2xl/quota-table:hidden">
            {rows.map((row) => {
              const tone = rowTone(row, warningAt, criticalAt)
              return (
                <li
                  key={row.id}
                  data-slot="quota-table-row"
                  data-tone={tone}
                  className="flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3"
                >
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium text-foreground">
                        {row.account}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {[row.plan, row.provider, row.windowLabel]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 text-xs font-semibold tabular-nums",
                        TONE_TEXT[tone]
                      )}
                    >
                      {row.usedPercent === null
                        ? "—"
                        : `${row.usedPercent.toFixed(1)}%`}
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", TONE_BAR[tone])}
                      style={{
                        width: `${row.usedPercent === null ? 0 : clampPercent(row.usedPercent)}%`,
                      }}
                    />
                  </div>
                  <div className="flex items-baseline justify-between gap-2 text-xs text-muted-foreground">
                    <span className="truncate tabular-nums">
                      剩余 {row.remainingLabel ?? "—"}
                    </span>
                    <span className="truncate">重置 {row.resetLabel ?? "—"}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
