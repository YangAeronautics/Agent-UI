"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/ui/popover"

/** 引文审计四态：已核验、未给出处、核验中、锚点缺失。 */
export type CitationState = "sourced" | "unsourced" | "pending" | "missing"

export interface CitationBadgeProps {
  anchorId: string
  label: string
  state: CitationState
  quote?: string
  page?: number
  sourceTitle?: string
  onOpen?: (anchorId: string) => void
  className?: string
}

const STATE_LABEL: Record<CitationState, string> = {
  sourced: "已核验",
  unsourced: "未给出处",
  pending: "核验中",
  missing: "锚点缺失",
}

const STATE_CLASS: Record<CitationState, string> = {
  sourced: "bg-success/15 text-success",
  unsourced: "bg-warning/15 text-foreground",
  pending: "bg-info/15 text-foreground",
  missing: "bg-destructive/12 text-destructive",
}

export function CitationBadge({
  anchorId,
  label,
  state,
  quote,
  page,
  sourceTitle,
  onOpen,
  className,
}: CitationBadgeProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="citation-badge"
          data-state={state}
          className={cn(
            "mx-0.5 inline-flex cursor-pointer items-center rounded-md px-1.5 py-0.5 align-baseline text-xs font-medium tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring",
            STATE_CLASS[state],
            className
          )}
          onPointerEnter={() => setOpen(true)}
          onPointerLeave={() => setOpen(false)}
          onClick={() => onOpen?.(anchorId)}
        >
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        className="w-64 p-3"
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={() => setOpen(false)}
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className={cn("rounded-sm px-1.5 py-0.5 text-xs", STATE_CLASS[state])}>
              {STATE_LABEL[state]}
            </span>
            {page !== undefined ? (
              <span className="text-xs text-muted-foreground tabular-nums">第 {page} 页</span>
            ) : null}
          </div>
          {sourceTitle ? <p className="text-sm font-medium">{sourceTitle}</p> : null}
          {quote ? (
            <p className="text-xs text-muted-foreground italic">“{quote}”</p>
          ) : (
            <p className="text-xs text-muted-foreground">没有可回看的引文。</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
