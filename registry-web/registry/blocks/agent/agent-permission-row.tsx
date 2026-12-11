"use client"

import * as React from "react"
import { ShieldAlertIcon, ShieldCheckIcon, ShieldQuestionIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"
import { Skeleton } from "@/registry/ui/skeleton"

export type PermissionLevel = "read-only" | "auto" | "full"

export type PermissionRiskLevel = "low" | "medium" | "high"

export interface PermissionOption {
  level: PermissionLevel
  /** 分段控件上的短标签 */
  label: string
  /** 一句话说明这档能做什么 */
  summary: string
  /** 风险解释：具体到「会改什么、会连哪里」，不是「有风险」 */
  risk: string
  riskLevel: PermissionRiskLevel
  /** 是否每次越权动作都要单独批准 */
  requiresApproval?: boolean
}

export interface AgentPermissionRowProps
  extends Omit<React.ComponentProps<"div">, "onChange"> {
  /** 受控值；不留内部 state，配置页需要能回滚 */
  value: PermissionLevel
  onValueChange: (level: PermissionLevel, option: PermissionOption) => void
  options?: PermissionOption[]
  label?: string
  description?: string
  disabled?: boolean
  loading?: boolean
  /** 右侧操作槽（如「应用到全部会话」） */
  actions?: React.ReactNode
}

export const DEFAULT_PERMISSION_OPTIONS: PermissionOption[] = [
  {
    level: "read-only",
    label: "只读",
    summary: "只能读文件与运行只读命令",
    risk: "不会写入磁盘、不会调用外部网络，仍然会消耗 token。",
    riskLevel: "low",
  },
  {
    level: "auto",
    label: "自动",
    summary: "在项目目录内自动改文件与跑测试",
    risk: "越出项目目录、访问网络或执行删除类命令时会停下来请求批准。",
    riskLevel: "medium",
    requiresApproval: true,
  },
  {
    level: "full",
    label: "完全",
    summary: "不询问即执行写文件、装依赖与推送",
    risk: "任何命令都会被直接执行，包括改系统配置与推送远端分支。",
    riskLevel: "high",
    requiresApproval: true,
  },
]

const RISK_META: Record<
  PermissionRiskLevel,
  { label: string; className: string; Icon: typeof ShieldCheckIcon }
> = {
  low: {
    label: "低风险",
    className: "bg-success/10 text-success",
    Icon: ShieldCheckIcon,
  },
  medium: {
    label: "中风险",
    className: "bg-warning/15 text-warning",
    Icon: ShieldQuestionIcon,
  },
  high: {
    label: "高风险",
    className: "bg-destructive/10 text-destructive",
    Icon: ShieldAlertIcon,
  },
}

function isLevel(candidate: string): candidate is PermissionLevel {
  return candidate === "read-only" || candidate === "auto" || candidate === "full"
}

/**
 * 权限档位行：分段控件选档，下面的风险说明跟着档位换。
 * 高风险档位始终把「会做什么」写清楚，而不是只给一个红色警告图标。
 */
export function AgentPermissionRow({
  value,
  onValueChange,
  options = DEFAULT_PERMISSION_OPTIONS,
  label = "权限档位",
  description,
  disabled = false,
  loading = false,
  actions,
  className,
  ...props
}: AgentPermissionRowProps) {
  const selected =
    options.find((option) => option.level === value) ?? options[0] ?? null
  const riskMeta = selected ? RISK_META[selected.riskLevel] : null

  return (
    <div
      {...props}
      data-slot="block-agent-permission-row"
      data-level={value}
      className={cn(
        "@container/permission flex w-full min-w-0 flex-col gap-2.5 rounded-xl border bg-card p-3 text-card-foreground shadow-xs",
        className
      )}
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-xs font-medium text-muted-foreground">
            {label}
          </p>
          {description ? (
            <p className="line-clamp-2 text-xs text-muted-foreground/80">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="flex flex-col gap-2"
        >
          <span className="sr-only">正在加载权限设置</span>
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ) : options.length === 0 || !selected ? (
        <p className="rounded-lg border border-dashed px-2.5 py-3 text-xs text-muted-foreground">
          没有可用的权限档位，检查 Agent 配置是否完整。
        </p>
      ) : (
        <>
          <div className={cn(disabled && "pointer-events-none opacity-60")}>
            <SegmentedControl
              aria-label={`${label}选择`}
              aria-disabled={disabled || undefined}
              selectedKeys={[value]}
              onSelectionChange={(keys) => {
                if (disabled) return
                const next = [...keys][0]
                if (!next || !isLevel(next)) return
                const option = options.find((item) => item.level === next)
                if (!option) return
                onValueChange(option.level, option)
              }}
            >
              {options.map((option) => (
                <SegmentedControlItem
                  key={option.level}
                  id={option.level}
                  disabled={disabled}
                  title={option.summary}
                >
                  {option.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>

          <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted/50 px-2.5 py-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="truncate text-xs font-medium text-foreground">
                {selected.summary}
              </span>
              {riskMeta ? (
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5 text-xs font-medium",
                    riskMeta.className
                  )}
                >
                  <riskMeta.Icon className="size-2.5" aria-hidden="true" />
                  {riskMeta.label}
                </span>
              ) : null}
            </div>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {selected.risk}
            </p>
            {selected.requiresApproval ? (
              <p className="text-xs text-muted-foreground/80">
                此档位下每次越权操作仍会先发起批准请求。
              </p>
            ) : null}
          </div>

          <p className="sr-only" aria-live="polite">
            当前权限为{selected.label}，{riskMeta?.label ?? ""}。{selected.risk}
          </p>
        </>
      )}
    </div>
  )
}
