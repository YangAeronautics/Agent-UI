"use client"

import * as React from "react"
import { BookOpenIcon, ChevronDownIcon, SearchIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"

export type LiteratureStepStatus = "running" | "done" | "error"

export interface LiteratureStep {
  id: string
  toolName: string
  title: string
  status: LiteratureStepStatus
  detail?: string
}

export function LiteratureToolGroup({
  steps,
  className,
}: {
  steps: LiteratureStep[]
  className?: string
}) {
  const [open, setOpen] = React.useState(false)
  const running = steps.some((step) => step.status === "running")
  const failed = steps.some((step) => step.status === "error")

  return (
    <div
      data-slot="literature-tool-group"
      className={cn("w-full min-w-0 rounded-xl border bg-card", className)}
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate">
          {running ? "正在检索与阅读" : `检索与阅读 ${steps.length} 步`}
        </span>
        <span
          className={cn(
            "shrink-0 rounded-sm px-1.5 py-0.5 text-xs tabular-nums",
            failed
              ? "bg-destructive/12 text-destructive"
              : running
                ? "bg-info/15 text-foreground"
                : "bg-success/15 text-success"
          )}
        >
          {failed ? "有失败" : running ? "进行中" : "已完成"}
        </span>
        <ChevronDownIcon className={cn("size-3.5 shrink-0 transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <ol className="flex flex-col gap-1 border-t px-3 py-2">
          {steps.map((step, index) => (
            <li key={step.id} className="flex min-w-0 items-start gap-2 text-xs">
              <span className="mt-0.5 w-4 shrink-0 text-muted-foreground tabular-nums">{index + 1}</span>
              <BookOpenIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">{step.title}</span>
                <span className="block truncate text-muted-foreground">
                  {step.toolName}
                  {step.detail ? ` · ${step.detail}` : ""}
                </span>
              </span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}
