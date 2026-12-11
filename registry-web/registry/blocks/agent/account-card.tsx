"use client"

import * as React from "react"
import { WalletIcon } from "lucide-react"

import { formatKpiValue } from "@/registry/lib/kpi-format"
import { cn } from "@/registry/lib/utils"
import { CountUp } from "@/registry/motion/text/count-up"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export type AccountStatus = "active" | "trial" | "past-due" | "expired" | "unknown"

export interface AccountBalance {
  /** null 表示没读到余额，显示破折号而不是 0 */
  amount: number | null
  currency: string
  /** 余额口径：赠送额度 / 预付余额 / 信用额度 */
  label?: string
  updatedLabel?: string
}

export interface AccountQuota {
  /** 配额窗口名，例如「本周」「5 小时」 */
  windowLabel: string
  /** 0–100；null 表示该窗口无读数 */
  usedPercent: number | null
  resetLabel?: string | null
}

export interface AccountSummary {
  id: string
  name: string
  /** 套餐档位，例如 "Pro 20×" */
  plan?: string
  email?: string
  /** 头像位文字，缺省取名称前两个字符 */
  initials?: string
  status?: AccountStatus
  balance?: AccountBalance | null
  quota?: AccountQuota | null
}

export interface AccountCardProps extends Omit<React.ComponentProps<"article">, "children"> {
  account: AccountSummary | null
  /** 用品牌图标替换字母头像 */
  icon?: React.ReactNode
  /** 右上角操作槽（切换账户、管理订阅等） */
  actions?: React.ReactNode
  /** 当前选中的账户：描主色边并标「使用中」 */
  selected?: boolean
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

const STATUS_META: Record<AccountStatus, { label: string; className: string }> = {
  active: { label: "正常", className: "bg-success/10 text-success" },
  trial: { label: "试用中", className: "bg-info/10 text-info" },
  "past-due": { label: "待付款", className: "bg-warning/15 text-warning" },
  expired: { label: "已过期", className: "bg-destructive/10 text-destructive" },
  unknown: { label: "未同步", className: "bg-muted text-muted-foreground" },
}

/** 阈值换色与配额卡、额度行共用一套 70/90 口径 */
function barTone(percent: number): string {
  if (percent >= 90) return "bg-destructive"
  if (percent >= 70) return "bg-warning"
  return "bg-primary"
}

/**
 * 账户卡：头像位、套餐与状态是身份，余额与配额摘要是「还能不能继续跑」。
 * 余额缺失一律显示破折号；状态色只取语义令牌，暗色主题下同样可辨。
 */
export function AccountCard({
  account,
  icon,
  actions,
  selected = false,
  loading = false,
  emptyTitle = "还没有账户",
  emptyDescription = "登录或粘贴一个 API Key 后，账户会出现在这里。",
  className,
  ...props
}: AccountCardProps) {
  const status = account?.status ?? "unknown"
  const statusMeta = STATUS_META[status]
  const rawQuota = account?.quota?.usedPercent ?? null
  const quotaPercent = rawQuota === null ? null : Math.min(100, Math.max(0, rawQuota))
  const balance = account?.balance ?? null

  return (
    <article
      {...props}
      data-slot="block-account-card"
      data-selected={selected || undefined}
      aria-label={account ? `${account.name} 账户` : undefined}
      className={cn(
        "flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs @container/account-card",
        selected && "border-primary/40 ring-1 ring-primary/15",
        className
      )}
    >
      {loading ? (
        <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-3">
          <span className="sr-only">正在加载账户信息</span>
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-40" />
            </div>
            <Skeleton className="h-5 w-16 shrink-0" />
          </div>
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-8 w-32" />
        </div>
      ) : account === null ? (
        <Empty className="gap-2 rounded-lg border-dashed py-6">
          <EmptyHeader>
            <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
            <EmptyDescription className="text-xs">{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="flex min-w-0 items-start gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-full border bg-muted text-xs font-semibold tracking-tight text-foreground uppercase",
                selected && "border-primary/40"
              )}
            >
              {icon ?? ((account.initials ?? "").trim() || account.name.trim()).slice(0, 2)}
            </span>

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate text-sm font-semibold text-foreground">{account.name}</span>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-medium",
                    statusMeta.className
                  )}
                >
                  {statusMeta.label}
                </span>
                {selected ? (
                  <span className="shrink-0 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                    使用中
                  </span>
                ) : null}
              </div>
              <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                {account.plan ? <span className="truncate">{account.plan}</span> : null}
                {account.email ? <span className="truncate font-mono">{account.email}</span> : null}
              </p>
            </div>

            {actions ? <div className="shrink-0 self-center">{actions}</div> : null}
          </div>

          {account.quota ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex min-w-0 items-baseline justify-between gap-2 text-xs">
                <span className="truncate text-muted-foreground">{account.quota.windowLabel}配额</span>
                <span className="shrink-0 font-medium text-foreground tabular-nums">
                  {quotaPercent === null ? "—" : `${quotaPercent.toFixed(1)}%`}
                </span>
              </div>
              <div aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                    quotaPercent === null ? "bg-muted" : barTone(quotaPercent)
                  )}
                  style={{ width: `${quotaPercent ?? 0}%` }}
                />
              </div>
              <p className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate">
                  {account.quota.resetLabel ? `重置：${account.quota.resetLabel}` : "未提供重置时间"}
                </span>
                <span className="sr-only">
                  {account.quota.windowLabel}已用
                  {quotaPercent === null ? "未知" : `${quotaPercent}%`}
                </span>
              </p>
            </div>
          ) : null}

          {balance ? (
            <div className="flex min-w-0 items-end justify-between gap-2 border-t pt-2.5">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <WalletIcon className="size-3" aria-hidden="true" />
                  {balance.label ?? "账户余额"}
                </span>
                <span className="truncate text-lg leading-none font-semibold text-foreground tabular-nums">
                  {balance.amount === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <CountUp
                      value={balance.amount}
                      durationMs={420}
                      format={(next) =>
                        formatKpiValue(
                          { value: balance.amount, format: "currency", currency: balance.currency },
                          next
                        )
                      }
                    />
                  )}
                </span>
              </div>
              {balance.updatedLabel ? (
                <span className="shrink-0 truncate text-xs text-muted-foreground/80">
                  {balance.updatedLabel}
                </span>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </article>
  )
}
