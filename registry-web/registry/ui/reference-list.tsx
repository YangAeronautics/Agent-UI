"use client"

import * as React from "react"

import {
  formatReference,
  referenceStatusLabel,
  splitFormattedReference,
  type CitationDetail,
  type CitationKind,
  type ReferenceState,
} from "@/registry/lib/citation-marks"
import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { citationIndexClass } from "@/registry/ui/reference-hover-card"

export type ReferenceImportState =
  | { status: "importing" }
  | { status: "imported" }
  | { status: "failed"; error: string }

export interface ReferenceListItem {
  key: string
  index: number
  kind: CitationKind
  value: string
  year?: string
  state: ReferenceState
  detail?: CitationDetail | null
  importState?: ReferenceImportState
}

export interface ReferenceListProps {
  items: readonly ReferenceListItem[]
  onJump?: (key: string) => void
  onOpen?: (item: ReferenceListItem) => void
  onImport?: (item: ReferenceListItem) => void
  className?: string
}

/** 题录正文和 DOI 分开，避免窄栏把「DOI:」留在上一行行尾。 */
function referenceCopy(item: ReferenceListItem): { body: string; doi: string } {
  if (item.state === "doi") return { body: "", doi: item.value }
  if (item.state !== "ready") return { body: item.value, doi: "" }
  return splitFormattedReference(formatReference(item, item.detail))
}

function rowTone(state: ReferenceState): "ready" | "warning" | "muted" {
  switch (state) {
    case "ready":
    case "doi":
      return "ready"
    case "invalid-source":
    case "unresolvable":
      return "warning"
    case "pending":
      return "muted"
    default: {
      const exhaustive: never = state
      return exhaustive
    }
  }
}

function rowBadge(state: ReferenceState, kind: CitationKind): string {
  switch (state) {
    case "ready":
      return kind === "doi" ? "DOI" : "论文"
    case "doi":
      return "DOI"
    case "invalid-source":
      return "失效"
    case "unresolvable":
      return "查无"
    case "pending":
      return "解析中"
    default: {
      const exhaustive: never = state
      return exhaustive
    }
  }
}

function ImportAction({
  item,
  onOpen,
  onImport,
}: {
  item: ReferenceListItem
  onOpen?: (item: ReferenceListItem) => void
  onImport?: (item: ReferenceListItem) => void
}) {
  const importing = item.importState
  if (importing?.status === "imported") {
    if (onOpen) {
      return (
        <Button type="button" variant="ghost" size="xs" onClick={() => onOpen(item)}>
          打开
        </Button>
      )
    }
    return <span className="text-xs text-muted-foreground">已导入</span>
  }
  if (!onImport) return null
  if (importing?.status === "importing") {
    return (
      <Button type="button" variant="outline" size="xs" disabled>
        导入中…
      </Button>
    )
  }
  const failed = importing?.status === "failed"
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      data-import-state={importing?.status ?? "idle"}
      className={cn(failed && "border-warning/55 text-warning")}
      title={failed ? importing.error : "导入到文献库"}
      aria-label={failed ? `导入失败：${importing.error}。重试` : `导入 DOI ${item.value} 到文献库`}
      onClick={() => onImport(item)}
    >
      {failed ? "重试" : "导入"}
    </Button>
  )
}

function ReferenceList({ items, onJump, onOpen, onImport, className }: ReferenceListProps) {
  if (items.length === 0) return null
  const rows = [...items].sort((a, b) => a.index - b.index)
  return (
    <section data-slot="reference-list" aria-label="参考文献" className={cn("flex flex-col gap-1.5", className)}>
      <h4 className="text-xs font-semibold text-muted-foreground">参考文献</h4>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {rows.map((item) => {
          const label = referenceStatusLabel(item.state)
          const copy = referenceCopy(item)
          const failed = item.importState?.status === "failed" ? item.importState : null
          const showAction = item.kind === "doi"
            ? item.importState?.status === "imported" || onImport !== undefined
            : item.state === "ready" && onOpen !== undefined
          const action = !showAction ? null : item.kind === "doi" ? (
            <ImportAction item={item} onOpen={onOpen} onImport={onImport} />
          ) : (
            <Button type="button" variant="ghost" size="xs" onClick={() => onOpen?.(item)}>
              打开
            </Button>
          )
          return (
            <li
              key={item.key}
              data-slot="reference-list-item"
              data-ref-kind={item.kind}
              data-ref-state={item.state}
              className={cn(
                "grid items-start gap-x-2 text-xs leading-relaxed",
                action ? "grid-cols-[auto_minmax(0,1fr)_auto]" : "grid-cols-[auto_minmax(0,1fr)]",
              )}
            >
              <button
                type="button"
                className={cn(citationIndexClass(rowTone(item.state)), "cursor-pointer")}
                title="回到正文引用"
                aria-label={`回到正文引用 ${item.index}`}
                onClick={() => onJump?.(item.key)}
              >
                [{item.index}]
              </button>
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <Badge variant="outline" className="shrink-0">
                    {rowBadge(item.state, item.kind)}
                  </Badge>
                  {label !== "" ? <span className="truncate text-muted-foreground">{label}</span> : null}
                </div>
                {copy.body !== "" ? (
                  <p className="mt-1 text-sm leading-snug font-medium text-pretty break-words">{copy.body}</p>
                ) : null}
                {copy.doi !== "" ? (
                  <p className="mt-0.5 break-words text-muted-foreground">
                    DOI:&nbsp;
                    <span className="break-all">{copy.doi}</span>
                  </p>
                ) : null}
                {failed ? (
                  <p className="mt-0.5 text-warning" role="status" data-import-error="1">
                    {failed.error}
                  </p>
                ) : null}
              </div>
              {action}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export { ReferenceList }
