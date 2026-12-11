"use client"

import * as React from "react"
import {
  CircleAlertIcon,
  OctagonAlertIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Skeleton } from "@/registry/ui/skeleton"

export type QuotaAlertLevel = "warning" | "critical" | "exhausted"

export interface QuotaAlertBannerProps
  extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  /** 已用百分比（0–100，可超过 100 表示超额）；用于推导档位与读数 */
  percent: number | null
  /** 窗口名，如「5 小时窗口」 */
  windowName: string
  /** 显式指定档位；缺省按 percent 推导（≥100 耗尽、≥90 临界、其余提醒） */
  level?: QuotaAlertLevel
  /** 剩余时间文案，如「1 小时 12 分后重置」 */
  resetLabel?: string
  /** 账户或供应商名，显示在窗口名之前 */
  accountLabel?: string
  /** 覆盖默认标题 */
  title?: string
  /** 覆盖默认描述，用于补充后果说明 */
  description?: string
  /** 右侧操作槽，如「切换到备用 Key」 */
  actions?: React.ReactNode
  dismissible?: boolean
  onDismiss?: () => void
  compact?: boolean
  loading?: boolean
}

interface LevelMeta {
  title: string
  description: string
  Icon: typeof TriangleAlertIcon
  shell: string
  iconWrap: string
  bar: string
}

const LEVEL_META: Record<QuotaAlertLevel, LevelMeta> = {
  warning: {
    title: "额度进入提醒区间",
    description: "按当前速率本次窗口内可能触顶，建议提前规划或切换账户。",
    Icon: TriangleAlertIcon,
    shell: "border-warning/35 bg-warning/10",
    iconWrap: "bg-warning/15 text-warning",
    bar: "bg-warning",
  },
  critical: {
    title: "额度即将耗尽",
    description: "长上下文请求可能被拒绝，建议缩短上下文或改用备用账户。",
    Icon: CircleAlertIcon,
    shell: "border-destructive/40 bg-destructive/10",
    iconWrap: "bg-destructive/15 text-destructive",
    bar: "bg-destructive",
  },
  exhausted: {
    title: "本次窗口额度已耗尽",
    description: "请求将排队或失败，等待窗口重置后才能继续。",
    Icon: OctagonAlertIcon,
    shell: "border-destructive/60 bg-destructive/15",
    iconWrap: "bg-destructive/20 text-destructive",
    bar: "bg-destructive",
  },
}

function resolveLevel(percent: number | null, level?: QuotaAlertLevel): QuotaAlertLevel {
  if (level) return level
  if (percent === null || !Number.isFinite(percent)) return "warning"
  if (percent >= 100) return "exhausted"
  if (percent >= 90) return "critical"
  return "warning"
}

/**
 * 配额告警横幅：70% / 90% / 耗尽三档。
 * 档位由已用百分比推导，文案只说明「现在怎样、接下来会怎样」，
 * 操作交给调用方的 actions 槽，组件本身不猜业务动作。
 */
export function QuotaAlertBanner({
  percent,
  windowName,
  level,
  resetLabel,
  accountLabel,
  title,
  description,
  actions,
  dismissible = false,
  onDismiss,
  compact = false,
  loading = false,
  className,
  ...props
}: QuotaAlertBannerProps) {
  const resolved = resolveLevel(percent, level)
  const meta = LEVEL_META[resolved]

  /** 关掉的只是「这一条告警」，档位或读数变化后应重新出现 */
  const signature = `${resolved}|${percent ?? "na"}|${windowName}`
  const [dismissedFor, setDismissedFor] = React.useState<string | null>(null)

  if (!loading && dismissible && dismissedFor === signature) return null

  /**
   * 70% 以下没有可提醒的事实，读数缺失也没有可断言的内容：
   * 这两种情况都不该凭空弹一条告警，调用方显式给 level 时才照常渲染。
   */
  const hasPercent = percent !== null && Number.isFinite(percent)
  if (!loading && level === undefined && (!hasPercent || (percent as number) < 70)) {
    return null
  }

  const percentLabel =
    percent === null || !Number.isFinite(percent) ? "已用比例未知" : `已用 ${Math.round(percent)}%`
  const urgent = resolved !== "warning"

  return (
    <div
      {...props}
      data-slot="block-quota-alert-banner"
      data-level={resolved}
      data-compact={compact || undefined}
      role={urgent ? "alert" : "status"}
      aria-live={urgent ? "assertive" : "polite"}
      className={cn(
        "@container/quota-alert relative flex w-full min-w-0 items-start gap-3 overflow-hidden rounded-xl border text-foreground",
        meta.shell,
        compact ? "p-3" : "p-3.5 sm:p-4",
        className
      )}
    >
      {loading ? (
        <>
          <Skeleton className="mt-0.5 size-8 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3 w-full max-w-sm" />
          </div>
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", meta.iconWrap)}
          >
            <meta.Icon className="size-4" />
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
              <p
                className={cn(
                  "truncate text-sm font-semibold",
                  resolved === "exhausted" ? "text-destructive" : "text-foreground"
                )}
              >
                {title ?? meta.title}
              </p>
              <p className="truncate text-xs text-muted-foreground tabular-nums">
                {accountLabel ? `${accountLabel} · ` : ""}
                {windowName} · {percentLabel}
              </p>
            </div>

            {compact ? null : (
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {description ?? meta.description}
              </p>
            )}

            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {resetLabel ? <span className="truncate">{resetLabel}</span> : null}
              {resolved === "exhausted" ? (
                <span className="truncate text-destructive">
                  新请求会被拒绝，请切换账户或等待重置。
                </span>
              ) : null}
            </div>
          </div>

          {actions ? (
            <div className="@max-sm/quota-alert:w-full flex shrink-0 items-center gap-1.5 self-center">
              {actions}
            </div>
          ) : null}

          {dismissible ? (
            <button
              type="button"
              aria-label="关闭额度提醒"
              onClick={() => {
                setDismissedFor(signature)
                onDismiss?.()
              }}
              className="ml-0.5 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none"
            >
              <XIcon className="size-3.5" aria-hidden="true" />
            </button>
          ) : null}

          {percent !== null && Number.isFinite(percent) ? (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-0.5 bg-foreground/5"
            >
              <span
                className={cn(
                  "block h-full transition-[width] duration-500 ease-out motion-reduce:transition-none",
                  meta.bar
                )}
                style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
              />
            </span>
          ) : null}
        </>
      )}
    </div>
  )
}
