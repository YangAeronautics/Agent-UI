import type * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Skeleton } from "@/registry/ui/skeleton"

export interface MetricSkeletonProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  /** 骨架格数，跟随统计页实际的指标个数 */
  count?: number
  /** 每格底部是否留出迷你图占位 */
  withSparkline?: boolean
  /** 是否保留环比一行；关掉后骨架更矮，适合紧凑面板 */
  withDelta?: boolean
  /** 宽容器下的分栏数，窄容器始终 1 列 */
  columns?: 2 | 3 | 4
  /** 读屏播报文案 */
  label?: string
}

const GRID_CLASS: Record<2 | 3 | 4, string> = {
  2: "@lg/msk:grid-cols-2",
  3: "@lg/msk:grid-cols-2 @3xl/msk:grid-cols-3",
  4: "@lg/msk:grid-cols-2 @4xl/msk:grid-cols-4",
}

/*
 * 宽度用固定轮转表而不是随机值：骨架的节奏感来自有意的长短交替，
 * 随机宽度会在每次重渲染时跳动，反而像加载出错。
 */
const VALUE_WIDTH = ["w-24", "w-28", "w-20", "w-32"]
const DELTA_WIDTH = ["w-24", "w-20", "w-28", "w-16"]

/**
 * 指标骨架组：统计页首屏的占位。
 *
 * 结构与 KpiRow 的卡片一致（标签 / 大数字 / 环比 / 迷你图），
 * 数据到达时不会发生高度跳变，避免整页内容向下弹一下。
 */
export function MetricSkeleton({
  count = 4,
  withSparkline = true,
  withDelta = true,
  columns = 4,
  label = "正在加载指标",
  className,
  ...props
}: MetricSkeletonProps) {
  const total = Math.max(1, Math.trunc(count))

  return (
    <div
      {...props}
      data-slot="metric-skeleton"
      data-columns={columns}
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn("@container/msk w-full min-w-0", className)}
    >
      <span className="sr-only">{label}</span>
      <div className={cn("grid grid-cols-1 gap-3", GRID_CLASS[columns])}>
        {Array.from({ length: total }).map((_, index) => (
          <div
            key={index}
            data-slot="metric-skeleton-tile"
            className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4"
          >
            <Skeleton className="h-3 w-20 motion-reduce:animate-none" />
            <Skeleton
              className={cn(
                "h-7 motion-reduce:animate-none",
                VALUE_WIDTH[index % VALUE_WIDTH.length]
              )}
            />
            {withDelta ? (
              <Skeleton
                className={cn(
                  "h-3 motion-reduce:animate-none",
                  DELTA_WIDTH[index % DELTA_WIDTH.length]
                )}
              />
            ) : null}
            {withSparkline ? (
              <Skeleton className="mt-1 h-[30px] w-full rounded-md motion-reduce:animate-none" />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}
