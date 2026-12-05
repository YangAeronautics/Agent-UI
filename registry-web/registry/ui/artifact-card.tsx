"use client"

import type { ComponentProps } from "react"
import { cn } from "@/registry/lib/utils"

export interface ArtifactCardArtifact {
  id: string
  kind: string
  title: string
  summary: string
  tabId: string
  /** 资源地址，如 `werden:survey/<id>`。 */
  address?: string
}

export interface ArtifactCardProps
  extends Omit<ComponentProps<"button">, "onClick" | "children" | "title"> {
  artifact: ArtifactCardArtifact
  onOpen?: (artifact: ArtifactCardArtifact) => void
}

export function ArtifactCard({
  artifact,
  onOpen,
  className,
  type = "button",
  ...props
}: ArtifactCardProps) {
  return (
    <button
      type={type}
      data-slot="artifact-card"
      data-kind={artifact.kind}
      title={artifact.title}
      onClick={() => onOpen?.(artifact)}
      className={cn(
        "flex w-full min-w-0 flex-col gap-1 rounded-lg border bg-card p-3 text-left text-card-foreground shadow-xs transition-colors outline-none",
        "hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none",
        className
      )}
      {...props}
    >
      <span
        data-slot="artifact-card-kind"
        className="truncate text-xs font-medium text-muted-foreground"
      >
        {artifact.kind}
      </span>
      <span
        data-slot="artifact-card-title"
        className="truncate text-sm font-medium"
      >
        {artifact.title}
      </span>
      <span
        data-slot="artifact-card-summary"
        className="truncate text-xs text-muted-foreground"
      >
        {artifact.summary}
      </span>
    </button>
  )
}
