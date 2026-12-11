"use client"

import * as React from "react"
import { CheckIcon, ChevronDownIcon, SparkleIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface ModelOption {
  id: string
  label: string
  /** 供应商或路由说明，例如 "anthropic · 直连" */
  description?: string
  /** 推荐标记：列表里加星 */
  recommended?: boolean
  disabled?: boolean
  /** 禁用原因；缺省时禁用项只降透明度 */
  disabledReason?: string
}

export interface ModelOptionGroup {
  id: string
  label: string
  options: ModelOption[]
}

export interface ModelPickerRowProps
  extends Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> {
  groups: ModelOptionGroup[]
  /** 受控值；null 表示还没选 */
  value: string | null
  onValueChange: (id: string, option: ModelOption) => void
  label?: string
  description?: string
  /** 右侧操作槽（如「设为默认」） */
  actions?: React.ReactNode
  /** 首屏是否直接展开分组；默认收起，避免长列表抢视线 */
  defaultOpen?: boolean
  disabled?: boolean
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
}

function findOption(groups: ModelOptionGroup[], value: string | null): ModelOption | null {
  if (!value) return null
  for (const group of groups) {
    const hit = group.options.find((option) => option.id === value)
    if (hit) return hit
  }
  return null
}

/**
 * 模型选择行：值受控、按供应商分组、禁用项带原因。
 * radiogroup + 原生 button，键盘走 Tab/Enter/Space，Esc 收起并交还焦点给触发器。
 */
export function ModelPickerRow({
  groups,
  value,
  onValueChange,
  label = "模型",
  description,
  actions,
  defaultOpen = false,
  disabled = false,
  loading = false,
  emptyTitle = "没有可用模型",
  emptyDescription = "先接入一个供应商，或让管理员授权模型。",
  onKeyDown,
  className,
  ...props
}: ModelPickerRowProps) {
  const [open, setOpen] = React.useState(defaultOpen)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const listId = React.useId()

  const selected = findOption(groups, value)
  const hasOptions = groups.some((group) => group.options.length > 0)

  return (
    <div
      {...props}
      data-slot="block-model-picker-row"
      data-open={open || undefined}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.key !== "Escape" || !open) return
        event.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus()
      }}
      className={cn(
        "@container/model-picker flex w-full min-w-0 flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground shadow-xs",
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-2 @lg/model-picker:flex-row @lg/model-picker:items-center @lg/model-picker:justify-between">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
          {description ? (
            <p className="line-clamp-1 text-xs text-muted-foreground/80">{description}</p>
          ) : null}
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <button
            ref={triggerRef}
            type="button"
            disabled={disabled || loading}
            aria-expanded={open}
            aria-controls={listId}
            onClick={() => setOpen((next) => !next)}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-left transition-colors outline-none",
              "hover:bg-accent focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50",
              "disabled:pointer-events-none disabled:opacity-50 @lg/model-picker:w-64"
            )}
          >
            <span className="min-w-0 truncate text-sm font-medium text-foreground">
              {selected ? selected.label : hasOptions ? "选择模型" : emptyTitle}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none",
                open && "rotate-180"
              )}
            />
          </button>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      </div>

      {open ? (
        loading ? (
          <div role="status" aria-live="polite" aria-busy="true" className="flex flex-col gap-2 rounded-lg border border-dashed p-2">
            <span className="sr-only">正在加载模型列表</span>
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-8 w-full" />
            ))}
          </div>
        ) : !hasOptions ? (
          <Empty className="gap-2 rounded-lg border-dashed py-6">
            <EmptyHeader>
              <EmptyTitle className="text-sm">{emptyTitle}</EmptyTitle>
              <EmptyDescription className="text-xs">{emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div
            id={listId}
            role="radiogroup"
            aria-label={`${label}选项`}
            className="max-h-72 overflow-y-auto rounded-lg border bg-popover/40 p-1"
          >
            {groups.map((group) =>
              group.options.length === 0 ? null : (
                <div key={group.id} data-slot="model-option-group" className="py-1">
                  <p className="truncate px-2 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {group.label}
                  </p>
                  {group.options.map((option) => {
                    const isSelected = option.id === value
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={option.disabled || disabled}
                        title={option.disabled ? option.disabledReason : undefined}
                        onClick={() => {
                          onValueChange(option.id, option)
                          setOpen(false)
                          triggerRef.current?.focus()
                        }}
                        className={cn(
                          "flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors outline-none",
                          "hover:bg-accent focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40",
                          "disabled:pointer-events-none disabled:opacity-45",
                          isSelected && "bg-primary/10"
                        )}
                      >
                        <span className="grid size-3.5 shrink-0 place-items-center text-primary">
                          {isSelected ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate text-sm text-foreground">{option.label}</span>
                            {option.recommended ? (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs font-medium text-primary">
                                <SparkleIcon className="size-2.5" aria-hidden="true" />
                                推荐
                              </span>
                            ) : null}
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            {option.disabled && option.disabledReason
                              ? option.disabledReason
                              : (option.description ?? option.id)}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              )
            )}
          </div>
        )
      ) : null}
    </div>
  )
}
