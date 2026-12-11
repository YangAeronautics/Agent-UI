import type * as React from "react"

import { cn } from "@/registry/lib/utils"

export interface DataEmptyStateProps
  extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  /** 一句话结论，说明“没有数据”而不是“出错了” */
  title: React.ReactNode
  /** 原因与下一步；建议写明如何让数据出现 */
  description?: React.ReactNode
  /** 图标槽：尺寸由容器约束，图标本身不要再写 size */
  icon?: React.ReactNode
  /** 操作槽，通常是 1–2 个 Button */
  actions?: React.ReactNode
  /** 脚注，例如数据源或口径说明 */
  hint?: React.ReactNode
  /** dashed 用于表格内嵌，solid 用于独立卡片 */
  variant?: "dashed" | "solid" | "plain"
  size?: "sm" | "md"
}

const VARIANT_CLASS: Record<
  NonNullable<DataEmptyStateProps["variant"]>,
  string
> = {
  dashed: "border border-dashed border-border",
  solid: "border border-border bg-card",
  plain: "border border-transparent",
}

const SIZE_CLASS: Record<NonNullable<DataEmptyStateProps["size"]>, string> = {
  sm: "gap-3 px-4 py-6",
  md: "gap-4 px-6 py-10 md:py-12",
}

/**
 * 数据空态：统计与会话面板里“查询成功但没有结果”的统一表述。
 *
 * 与 `Empty` 的区别：这里只做数据域的一屏提示，保持单卡高度稳定，
 * 并强制把图标与操作用槽位传入，方便各块注入自己的业务动作。
 */
export function DataEmptyState({
  title,
  description,
  icon,
  actions,
  hint,
  variant = "dashed",
  size = "md",
  className,
  ...props
}: DataEmptyStateProps) {
  return (
    <div
      {...props}
      data-slot="data-empty-state"
      data-variant={variant}
      data-size={size}
      className={cn(
        "@container/empty flex w-full min-w-0 flex-col items-center justify-center rounded-xl text-center",
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        className
      )}
    >
      {icon ? (
        <span
          data-slot="data-empty-state-icon"
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-5 [&_svg]:shrink-0"
        >
          {icon}
        </span>
      ) : null}

      <div className="flex min-w-0 flex-col items-center gap-1">
        <p
          data-slot="data-empty-state-title"
          className="max-w-sm text-sm font-semibold text-foreground text-balance"
        >
          {title}
        </p>
        {description ? (
          <p className="line-clamp-2 max-w-sm text-xs leading-relaxed text-muted-foreground text-balance">
            {description}
          </p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {actions}
        </div>
      ) : null}

      {hint ? (
        <p className="line-clamp-1 max-w-sm text-xs text-muted-foreground/80">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
