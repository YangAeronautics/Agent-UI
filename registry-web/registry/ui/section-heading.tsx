import type * as React from "react"

import { cn } from "@/registry/lib/utils"

export interface SectionHeadingProps
  extends Omit<React.ComponentProps<"div">, "children" | "title"> {
  title: React.ReactNode
  /** 一行说明：口径、时间范围或数据来源 */
  description?: React.ReactNode
  /** 右侧操作槽：筛选器、时间范围、导出按钮 */
  actions?: React.ReactNode
  /** 计数徽标；null / undefined 不渲染，0 会正常显示 */
  count?: number | null
  /** 徽标的读屏前缀，默认「共」 */
  countLabel?: string
  /** 标题层级，跟随页面大纲；默认 3 */
  level?: 2 | 3 | 4
  /** 标题下是否画一条分隔线 */
  divider?: boolean
}

const HEADING_CLASS: Record<2 | 3 | 4, string> = {
  2: "text-base font-semibold",
  3: "text-sm font-semibold",
  4: "text-xs font-semibold uppercase tracking-wide",
}

/**
 * 区块标题：统计页每一块数据的小标题，带说明、计数与操作槽。
 *
 * 计数走 `tabular-nums`，操作槽在窄容器里换到下一行而不被压缩，
 * 这样嵌在侧栏或分栏卡片里都不会把标题挤成省略号。
 */
export function SectionHeading({
  title,
  description,
  actions,
  count,
  countLabel = "共",
  level = 3,
  divider = false,
  className,
  ...props
}: SectionHeadingProps) {
  const Heading = `h${level}` as "h2" | "h3" | "h4"
  const formattedCount =
    typeof count === "number" && Number.isFinite(count)
      ? new Intl.NumberFormat("en-US").format(count)
      : null

  return (
    <div
      {...props}
      data-slot="section-heading"
      data-level={level}
      className={cn(
        "@container/sh flex w-full min-w-0 flex-col",
        divider && "border-b border-border pb-2",
        className
      )}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-2 @md/sh:items-end">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <Heading
              className={cn(
                "truncate tracking-tight text-foreground",
                HEADING_CLASS[level]
              )}
            >
              {title}
            </Heading>
            {formattedCount !== null ? (
              <span
                data-slot="section-heading-count"
                className="inline-flex shrink-0 items-center rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums"
              >
                <span className="sr-only">{countLabel} </span>
                {formattedCount}
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>

        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  )
}
