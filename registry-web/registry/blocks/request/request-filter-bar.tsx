"use client"

import * as React from "react"
import { RotateCcwIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui/select"
import { Skeleton } from "@/registry/ui/skeleton"

export type RequestRangeKey = "1h" | "24h" | "7d" | "30d"

export type RequestFilterStatus =
  | "all"
  | "success"
  | "failed"
  | "retry"
  | "cancelled"
  | "loop"

export interface RequestFilterValue {
  range: RequestRangeKey
  status: RequestFilterStatus
  /** 模型 id，或 "all" */
  model: string
  /** 供应商 id，或 "all" */
  provider: string
}

/** 重置按钮回到这里；调用方也可直接拿它做初始 state，避免两处各写一份默认值 */
export const REQUEST_FILTER_DEFAULTS: RequestFilterValue = {
  range: "24h",
  status: "all",
  model: "all",
  provider: "all",
}

export const REQUEST_RANGE_OPTIONS: Array<{
  value: RequestRangeKey
  label: string
}> = [
  { value: "1h", label: "最近 1 小时" },
  { value: "24h", label: "最近 24 小时" },
  { value: "7d", label: "最近 7 天" },
  { value: "30d", label: "最近 30 天" },
]

export const REQUEST_STATUS_OPTIONS: Array<{
  value: RequestFilterStatus
  label: string
}> = [
  { value: "all", label: "全部状态" },
  { value: "success", label: "成功" },
  { value: "failed", label: "失败" },
  { value: "retry", label: "重试" },
  { value: "cancelled", label: "取消" },
  { value: "loop", label: "循环" },
]

export interface RequestFilterOption {
  value: string
  label: string
}

export interface RequestFilterBarProps
  extends Omit<React.ComponentProps<"div">, "onChange"> {
  value: RequestFilterValue
  /** 受控：每次改动只回传新对象，筛选逻辑仍留在调用方 */
  onChange: (next: RequestFilterValue) => void
  models?: RequestFilterOption[]
  providers?: RequestFilterOption[]
  /** 命中条数；与 totalCount 一起渲染计数行 */
  resultCount?: number
  totalCount?: number
  loading?: boolean
  disabled?: boolean
  resetLabel?: string
  /** 关掉后只剩筛选控件与重置按钮 */
  showSummary?: boolean
}

/**
 * 请求筛选条：时间范围、状态、模型、供应商四项受控筛选 + 重置。
 * 单项用 Select 而不是自绘下拉，键盘与读屏行为直接继承、无需另写。
 */
export function RequestFilterBar({
  value,
  onChange,
  models = [],
  providers = [],
  resultCount,
  totalCount,
  loading = false,
  disabled = false,
  resetLabel = "重置筛选",
  showSummary = true,
  className,
  ...props
}: RequestFilterBarProps) {
  const patch = (next: Partial<RequestFilterValue>) =>
    onChange({ ...value, ...next })

  const dirty =
    value.range !== REQUEST_FILTER_DEFAULTS.range ||
    value.status !== REQUEST_FILTER_DEFAULTS.status ||
    value.model !== REQUEST_FILTER_DEFAULTS.model ||
    value.provider !== REQUEST_FILTER_DEFAULTS.provider

  const empty = showSummary && resultCount === 0 && (totalCount ?? 0) > 0
  const summary = !showSummary
    ? null
    : empty
      ? "没有匹配的请求，放宽一项条件再看"
      : resultCount !== undefined
        ? `命中 ${resultCount}${totalCount !== undefined ? ` / ${totalCount}` : ""} 条`
        : "筛选条件在本地生效，不会触发新的上游调用"

  // 四个控件只有取值与选项不同，配置化后顺序、标签与无障碍名称都不会各写一遍
  const fields: Array<{
    key: string
    label: string
    value: string
    placeholder: string
    options: RequestFilterOption[]
    onValueChange: (next: string) => void
  }> = [
    {
      key: "range",
      label: "时间范围",
      value: value.range,
      placeholder: "选择时间范围",
      options: REQUEST_RANGE_OPTIONS,
      onValueChange: (next) => patch({ range: next as RequestRangeKey }),
    },
    {
      key: "status",
      label: "状态",
      value: value.status,
      placeholder: "全部状态",
      options: REQUEST_STATUS_OPTIONS,
      onValueChange: (next) => patch({ status: next as RequestFilterStatus }),
    },
    {
      key: "model",
      label: "模型",
      value: value.model,
      placeholder: "全部模型",
      options: [
        { value: "all", label: "全部模型" },
        ...models.filter((option) => option.value !== "all"),
      ],
      onValueChange: (next) => patch({ model: next }),
    },
    {
      key: "provider",
      label: "供应商",
      value: value.provider,
      placeholder: "全部供应商",
      options: [
        { value: "all", label: "全部供应商" },
        ...providers.filter((option) => option.value !== "all"),
      ],
      onValueChange: (next) => patch({ provider: next }),
    },
  ]

  return (
    <div
      {...props}
      data-slot="block-request-filter-bar"
      data-dirty={dirty || undefined}
      className={cn(
        "@container/filters flex w-full min-w-0 flex-col gap-2 rounded-xl border bg-card px-3 py-2.5",
        className
      )}
    >
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="grid grid-cols-1 gap-2 @md/filters:grid-cols-2 @3xl/filters:grid-cols-4"
        >
          <span className="sr-only">正在加载筛选项</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex min-w-0 flex-col gap-1">
              <Skeleton className="h-2.5 w-14" />
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 @md/filters:grid-cols-2 @3xl/filters:grid-cols-4">
          {fields.map((field) => (
            <div key={field.key} className="flex min-w-0 flex-col gap-1">
              <span className="truncate text-xs font-medium text-muted-foreground">
                {field.label}
              </span>
              <Select
                value={field.value}
                disabled={disabled}
                onValueChange={field.onValueChange}
              >
                <SelectTrigger size="sm" aria-label={field.label} className="w-full">
                  <SelectValue placeholder={field.placeholder} />
                </SelectTrigger>
                <SelectContent>
                  {field.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      )}

      <div className="flex min-w-0 items-center justify-between gap-2 border-t pt-2">
        <p
          aria-live="polite"
          className={cn(
            "min-w-0 truncate text-xs",
            empty ? "text-warning" : "text-muted-foreground"
          )}
        >
          {summary}
        </p>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          disabled={disabled || loading || !dirty}
          onClick={() => onChange(REQUEST_FILTER_DEFAULTS)}
          aria-label={resetLabel}
        >
          <RotateCcwIcon />
          {resetLabel}
        </Button>
      </div>
    </div>
  )
}
