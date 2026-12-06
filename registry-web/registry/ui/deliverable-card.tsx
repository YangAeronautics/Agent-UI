"use client"

import { FileTextIcon, RotateCcwIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface TurnDeliverable {
  id: string
  kind: string
  title: string
  address?: string
}

export function TurnDeliverableList({
  items,
  onOpen,
  className,
}: {
  items: TurnDeliverable[]
  onOpen?: (item: TurnDeliverable) => void
  className?: string
}) {
  if (items.length === 0) return null
  return (
    <ul data-slot="turn-deliverable-list" className={cn("flex flex-col gap-1.5", className)}>
      {items.map((item) => (
        <li key={item.id} className="list-none">
          <button
            type="button"
            onClick={() => onOpen?.(item)}
            className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg border bg-card px-3 py-2 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileTextIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="shrink-0 text-xs text-muted-foreground">{item.kind}</span>
            <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export function StatsPills({
  model,
  durationLabel,
  tokenLabel,
  className,
}: {
  model: string
  durationLabel: string
  tokenLabel: string
  className?: string
}) {
  const pills = [model, durationLabel, tokenLabel]
  return (
    <div data-slot="turn-stats" className={cn("flex flex-wrap gap-1.5", className)}>
      {pills.map((pill) => (
        <span
          key={pill}
          className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums"
        >
          {pill}
        </span>
      ))}
    </div>
  )
}

export function TurnErrorBanner({
  code,
  message,
  onRetry,
  className,
}: {
  code: string
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      data-slot="turn-error-banner"
      role="alert"
      className={cn(
        "@container flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 @md:flex-row @md:items-center @md:justify-between",
        className
      )}
    >
      <p className="min-w-0 text-sm text-foreground">
        <span className="mr-2 font-mono text-xs text-destructive tabular-nums">{code}</span>
        {message}
      </p>
      {onRetry ? (
        <Button type="button" variant="outline" size="xs" onClick={onRetry}>
          <RotateCcwIcon />
          重试
        </Button>
      ) : null}
    </div>
  )
}
