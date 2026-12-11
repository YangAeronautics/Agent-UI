"use client"

import * as React from "react"
import { RotateCcwIcon, Trash2Icon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"

export interface SessionTrashItem {
  id: string
  title: string
  agent?: string
  folderPath?: string
  /** 已格式化的删除时间；不在组件内解析 */
  deletedAt?: string
  tokens?: number
  /** 覆盖 tokens 的展示文案，如「12.4 MB」 */
  sizeLabel?: string
}

export interface SessionTrashProps extends Omit<React.ComponentProps<"div">, "children"> {
  items: SessionTrashItem[]
  onRestore?: (id: string) => void
  onDeleteForever?: (id: string) => void
  onEmpty?: () => void
  loading?: boolean
  label?: string
  emptyLabel?: string
  emptyDescription?: string
}

const TOKENS = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })

type ConfirmTarget = "all" | string | null

/**
 * 回收站：删除是两步的，且第二步必须能被 Esc / 失焦撤销。
 * 不用 window.confirm —— 它会阻塞整页、也无法复用主题令牌与无障碍语义。
 */
export function SessionTrash({
  items,
  onRestore,
  onDeleteForever,
  onEmpty,
  loading = false,
  label = "回收站",
  emptyLabel = "回收站是空的",
  emptyDescription = "被删除的会话会在这里保留 30 天，期间随时可以还原。",
  className,
  onKeyDown,
  ...props
}: SessionTrashProps) {
  const [confirming, setConfirming] = React.useState<ConfirmTarget>(null)

  const cancel = React.useCallback(() => setConfirming(null), [])

  const announcement =
    confirming === "all"
      ? `等待确认：将清空全部 ${items.length} 个会话`
      : confirming
        ? `等待确认：永久删除 ${items.find((item) => item.id === confirming)?.title ?? "该会话"}`
        : ""

  return (
    <div
      {...props}
      data-slot="block-session-trash"
      data-confirming={confirming ? "true" : "false"}
      className={cn("@container/trash flex w-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground shadow-xs", className)}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        if (event.key === "Escape" && confirming) {
          event.stopPropagation()
          cancel()
        }
      }}
    >
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <h3 className="truncate text-sm font-semibold text-foreground">{label}</h3>
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{items.length} 个会话</span>
        </div>

        {items.length > 0 && onEmpty ? (
          confirming === "all" ? (
            <div
              role="group"
              aria-label="确认清空回收站"
              className="flex min-w-0 items-center gap-1.5"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) cancel()
              }}
            >
              <span className="truncate text-xs text-destructive">将清空 {items.length} 个会话，不可恢复</span>
              <Button size="xs" variant="destructive" onClick={() => { onEmpty(); cancel() }}>
                确认清空
              </Button>
              <Button size="xs" variant="ghost" onClick={cancel}>
                取消
              </Button>
            </div>
          ) : (
            <Button size="xs" variant="outline" onClick={() => setConfirming("all")}>
              <Trash2Icon aria-hidden="true" />
              清空回收站
            </Button>
          )
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">{announcement}</p>

      {loading ? (
        <div role="status" aria-busy="true" aria-live="polite" className="flex flex-col gap-1.5">
          <span className="sr-only">正在加载回收站</span>
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 flex-1" />
              <Skeleton className="h-6 w-16" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <Empty className="rounded-lg border border-dashed py-10">
          <EmptyHeader>
            <EmptyTitle>{emptyLabel}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {items.map((item) => {
            const open = confirming === item.id
            const figure = item.sizeLabel ?? (item.tokens !== undefined ? `${TOKENS.format(item.tokens)} tokens` : null)
            return (
              <li
                key={item.id}
                data-slot="session-trash-row"
                data-confirming={open ? "true" : undefined}
                className={cn(
                  "flex min-w-0 flex-col gap-2 rounded-lg border bg-card px-3 py-2 transition-colors motion-reduce:transition-none @2xl/trash:flex-row @2xl/trash:items-center @2xl/trash:gap-3",
                  open && "border-destructive/40 bg-destructive/5"
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-xs font-medium text-foreground">{item.title}</span>
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    {item.agent ? <span className="truncate">{item.agent}</span> : null}
                    {item.folderPath ? <span className="truncate">{item.folderPath}</span> : null}
                    {item.deletedAt ? <span className="shrink-0 tabular-nums">删除于 {item.deletedAt}</span> : null}
                    {figure ? <span className="shrink-0 tabular-nums @2xl/trash:hidden">{figure}</span> : null}
                  </span>
                </div>

                {figure ? (
                  <span className="hidden shrink-0 text-xs text-muted-foreground tabular-nums @2xl/trash:inline">{figure}</span>
                ) : null}

                {open ? (
                  <div
                    role="group"
                    aria-label={`确认永久删除 ${item.title}`}
                    className="flex shrink-0 items-center gap-1.5"
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) cancel()
                    }}
                  >
                    <span className="text-xs font-medium text-destructive">永久删除，不可恢复</span>
                    <Button size="xs" variant="destructive" onClick={() => { onDeleteForever?.(item.id); cancel() }}>
                      确认删除
                    </Button>
                    <Button size="xs" variant="ghost" onClick={cancel}>
                      取消
                    </Button>
                  </div>
                ) : (
                  <div className="flex shrink-0 items-center gap-1.5">
                    {onRestore ? (
                      <Button size="xs" variant="outline" onClick={() => onRestore(item.id)}>
                        <RotateCcwIcon aria-hidden="true" />
                        还原
                      </Button>
                    ) : null}
                    {onDeleteForever ? (
                      <Button size="xs" variant="ghost" onClick={() => setConfirming(item.id)}>
                        <span className="text-destructive">永久删除</span>
                      </Button>
                    ) : null}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
