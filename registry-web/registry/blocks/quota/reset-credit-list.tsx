"use client"

import * as React from "react"
import { RotateCcw } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type ResetCreditStatus = "available" | "expiring" | "used" | "expired"

export interface ResetCreditItem {
  id: string
  /** 额度名，如「5 小时窗口重置」 */
  label: string
  /** 可重置次数；缺失显示破折号而不是 0 */
  count: number | null
  /** 到期时间，如「12 月 18 日 23:59」 */
  expiresAtLabel: string | null
  /** 相对时间，如「还剩 3 天」，用于快速判断紧迫度 */
  expiresInLabel?: string | null
  status: ResetCreditStatus
  /** 附加说明，如「仅限 Pro 窗口」 */
  note?: string
  /** 自定义行内操作；提供时优先于 onUse 生成的按钮 */
  action?: React.ReactNode
}

export interface ResetCreditListProps
  extends Omit<React.ComponentProps<"section">, "children"> {
  items: ResetCreditItem[]
  label?: string
  description?: string
  actions?: React.ReactNode
  loading?: boolean
  skeletonRows?: number
  /** 行内「使用」回调；提供时每行右侧出现按钮 */
  onUse?: (id: string) => void
  useLabel?: string
  emptyTitle?: string
  emptyDescription?: string
}

const STATUS_LABEL: Record<ResetCreditStatus, string> = {
  available: "可用",
  expiring: "即将到期",
  used: "已使用",
  expired: "已过期",
}

const STATUS_CHIP: Record<ResetCreditStatus, string> = {
  available: "border-success/30 bg-success/15 text-success",
  expiring: "border-warning/30 bg-warning/15 text-warning",
  used: "border-border bg-muted text-muted-foreground",
  expired: "border-border bg-muted text-muted-foreground",
}

const STATUS_ICON: Record<ResetCreditStatus, string> = {
  available: "text-foreground",
  expiring: "text-warning",
  used: "text-muted-foreground",
  expired: "text-muted-foreground",
}

/**
 * 重置额度列表：重置券是「会过期的一次性资源」，所以把到期时间放在
 * 与数量同等的位置，已用完/已过期的行整行降权，避免误点。
 */
export function ResetCreditList({
  items,
  label,
  description,
  actions,
  loading = false,
  skeletonRows = 3,
  onUse,
  useLabel = "使用",
  emptyTitle = "没有可用的重置额度",
  emptyDescription = "额度用完后会在下个周期重新发放。",
  className,
  ...props
}: ResetCreditListProps) {
  const availableCount = items.filter(
    (item) => item.status === "available" || item.status === "expiring"
  ).length
  const heading = label || description || actions

  return (
    <section
      {...props}
      data-slot="block-reset-credit-list"
      aria-label={label ?? "重置额度"}
      className={cn(
        "@container/reset-credits flex w-full min-w-0 flex-col gap-3",
        className
      )}
    >
      {heading ? (
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {label ? (
              <h3 className="flex min-w-0 items-baseline gap-2 text-sm font-semibold text-foreground">
                <span className="truncate">{label}</span>
                {!loading ? (
                  <span className="shrink-0 rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                    {availableCount}/{items.length}
                  </span>
                ) : null}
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
          className="flex flex-col gap-2"
        >
          <span className="sr-only">正在加载重置额度</span>
          {Array.from({ length: skeletonRows }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-3 rounded-xl border bg-card p-3"
            >
              <Skeleton className="size-8 shrink-0" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-40" />
              </div>
              <Skeleton className="h-5 w-12" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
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
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            const inactive =
              item.status === "used" || item.status === "expired"
            return (
              <li
                key={item.id}
                data-slot="reset-credit-item"
                data-status={item.status}
                className={cn(
                  "flex min-w-0 items-center gap-3 rounded-xl border bg-card p-3 @sm/reset-credits:gap-4",
                  inactive && "opacity-70"
                )}
              >
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted"
                >
                  <RotateCcw
                    className={cn("size-4", STATUS_ICON[item.status])}
                  />
                </span>

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium text-foreground">
                    {item.label}
                  </span>
                  <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="truncate tabular-nums">
                      {item.expiresAtLabel
                        ? `${item.expiresAtLabel} 到期`
                        : "到期时间未知"}
                    </span>
                    {item.expiresInLabel ? (
                      <span className="shrink-0 tabular-nums">
                        · {item.expiresInLabel}
                      </span>
                    ) : null}
                    {item.note ? (
                      <span className="truncate">· {item.note}</span>
                    ) : null}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-baseline gap-0.5 text-sm font-semibold tabular-nums",
                      inactive ? "text-muted-foreground" : "text-foreground"
                    )}
                  >
                    <span className="text-xs text-muted-foreground">×</span>
                    {item.count === null ? "—" : item.count}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                      STATUS_CHIP[item.status]
                    )}
                  >
                    {STATUS_LABEL[item.status]}
                  </span>
                  {item.action ??
                    (onUse && !inactive ? (
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => onUse(item.id)}
                        aria-label={`使用 ${item.label}`}
                      >
                        {useLabel}
                      </Button>
                    ) : null)}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
