"use client"

import { Button } from "@/registry/ui/button"
import { Empty, EmptyTitle } from "@/registry/ui/empty"
import type { LibraryData } from "./library-contract"
import { filterSentences } from "./library-filters"

export function DerivedLibrary({
  data,
  view,
  query,
  section,
  intent,
}: {
  data: LibraryData
  view: "sentences" | "experiments"
  query: string
  section: string
  intent: string
}) {
  if (view === "sentences") {
    const items = filterSentences(
      data.sentences ?? [],
      section,
      intent,
      data.onSearch ? "" : query,
    )
    if (!items.length)
      return (
        <Empty>
          <EmptyTitle>没有匹配的原句</EmptyTitle>
        </Empty>
      )
    return (
      <div
        data-slot="sentence-library"
        className="grid gap-3 @2xl/library:grid-cols-2"
      >
        {items.map((item) => (
          <article
            key={item.id}
            className="min-w-0 space-y-2 rounded-xl border bg-card p-4 text-card-foreground"
          >
            <p className="text-xs text-muted-foreground">
              {[item.section, item.intent].filter(Boolean).join(" · ")}
            </p>
            <blockquote
              className="line-clamp-5 break-words text-sm/relaxed"
              title={item.text}
            >
              {item.text}
            </blockquote>
            <p
              className="truncate text-xs text-muted-foreground"
              title={item.source}
            >
              {item.source}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="xs"
                variant="outline"
                disabled={!data.onOpenSentence}
                onClick={() => data.onOpenSentence?.(item.id)}
              >
                定位原文
              </Button>
              <Button
                size="xs"
                variant="ghost"
                disabled={!data.onUseSentence}
                onClick={() => data.onUseSentence?.(item.id)}
              >
                送入写作
              </Button>
            </div>
          </article>
        ))}
      </div>
    )
  }
  const needle = query.trim().toLowerCase()
  const metrics = (data.experiments ?? []).filter(
    (m) =>
      data.onSearch ||
      `${m.title} ${m.value} ${m.source}`.toLowerCase().includes(needle),
  )
  if (!metrics.length)
    return (
      <Empty>
        <EmptyTitle>没有匹配的实验指标</EmptyTitle>
      </Empty>
    )
  return (
    <div
      data-slot="experiment-library"
      className="grid gap-3 @2xl/library:grid-cols-2"
    >
      {metrics.map((m) => (
        <article
          key={m.id}
          className="min-w-0 space-y-1 rounded-xl border bg-card p-4"
        >
          <h3 className="truncate text-sm font-medium" title={m.title}>
            {m.title}
          </h3>
          <p className="break-words text-lg tabular-nums">{m.value}</p>
          <p
            className="truncate text-xs text-muted-foreground"
            title={m.source}
          >
            {m.source}
          </p>
          <Button
            size="xs"
            variant="ghost"
            disabled={!data.onOpenExperiment}
            onClick={() => data.onOpenExperiment?.(m.id)}
          >
            查看出处
          </Button>
        </article>
      ))}
    </div>
  )
}
