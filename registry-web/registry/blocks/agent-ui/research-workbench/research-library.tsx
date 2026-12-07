"use client"

import * as React from "react"
import {
  CopyPlusIcon,
  PanelRightOpenIcon,
  PinIcon,
  SearchIcon,
  UploadIcon,
} from "lucide-react"

import { libraryViews, type LibraryView } from "./library-contract"
import { DerivedLibrary } from "./derived-library"
import { IngestBanner } from "./ingest-queue"
import { Skeleton } from "@/registry/ui/skeleton"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Masonry } from "@/registry/ui/masonry"
import type {
  ResearchLibraryProps,
  ResearchMaterial,
  ResearchMaterialAspect,
  ResearchPaper,
  ResearchPaperStage,
  ResearchRetrieval,
} from "./research-types"

type MaterialFilter = "all" | ResearchMaterial["kind"]

const FILTERS: { key: MaterialFilter; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "figure", label: "图" },
  { key: "table", label: "表" },
  { key: "method", label: "方法" },
]

function materialKindLabel(kind: ResearchMaterial["kind"]): string {
  switch (kind) {
    case "figure":
      return "图"
    case "table":
      return "表"
    case "method":
      return "方法"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

function retrievalModeLabel(mode: ResearchRetrieval["mode"]): string {
  switch (mode) {
    case "keyword":
      return "关键词检索"
    case "semantic":
      return "语义检索"
    case "image":
      return "图像检索"
    default: {
      const unreachable: never = mode
      return unreachable
    }
  }
}

function stageLabel(stage: ResearchPaperStage): string {
  switch (stage) {
    case "ready":
      return "已就绪"
    case "needs-fulltext":
      return "待补全文"
    case "needs-parse":
      return "待转换"
    default: {
      const unreachable: never = stage
      return unreachable
    }
  }
}

function stageTone(stage: ResearchPaperStage): string {
  switch (stage) {
    case "ready":
      return "bg-success/15 text-foreground"
    case "needs-fulltext":
      return "bg-warning/15 text-foreground"
    case "needs-parse":
      return "bg-info/15 text-foreground"
    default: {
      const unreachable: never = stage
      return unreachable
    }
  }
}

/** 画幅循环顺序；显式兜底让下游严格类型检查也能收窄到四档。 */
const PREVIEW_ASPECTS = ["tall", "wide", "medium", "square"] as const

function previewHeightClass(aspect: ResearchMaterialAspect | undefined, index: number): string {
  const resolved: ResearchMaterialAspect =
    aspect ?? PREVIEW_ASPECTS[index % PREVIEW_ASPECTS.length] ?? "medium"
  switch (resolved) {
    case "tall":
      return "h-44"
    case "square":
      return "h-36"
    case "medium":
      return "h-28"
    case "wide":
      return "h-24"
    default: {
      const unreachable: never = resolved
      return unreachable
    }
  }
}

/** 科研素材瀑布流画幅：有真实图片时直接渲染，否则用令牌色绘制多形态科研图谱示意。 */
function MaterialPreview({
  material,
  index,
}: {
  material: ResearchMaterial
  index: number
}) {
  if (material.imageSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={material.imageSrc}
        alt={material.title}
        className="block w-full object-cover"
      />
    )
  }

  if (material.kind === "figure" && index % 2 === 0) {
    // 气动热流云图 / 等值线示意
    return (
      <svg
        viewBox="0 0 160 120"
        aria-hidden
        className="size-full"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id={`heat-${material.id}`} cx="28%" cy="52%" r="72%">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.65" />
            <stop offset="45%" stopColor="var(--chart-2)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--muted)" stopOpacity="0.08" />
          </radialGradient>
        </defs>
        <rect width="160" height="120" fill={`url(#heat-${material.id})`} />
        <path
          d="M 16 62 Q 62 20 148 16"
          fill="none"
          className="stroke-chart-1"
          strokeWidth="2"
        />
        <path
          d="M 22 66 Q 68 38 148 36"
          fill="none"
          className="stroke-chart-2"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <path
          d="M 16 62 Q 62 102 148 106"
          fill="none"
          className="stroke-chart-3"
          strokeWidth="1.5"
        />
        <circle cx="32" cy="62" r="5" className="fill-chart-1" />
      </svg>
    )
  }

  if (material.kind === "figure") {
    return (
      <svg
        viewBox="0 0 160 96"
        aria-hidden
        className="size-full text-primary"
        preserveAspectRatio="none"
      >
        <line x1="14" y1="82" x2="150" y2="82" className="stroke-border" strokeWidth="1" />
        <line x1="14" y1="12" x2="14" y2="82" className="stroke-border" strokeWidth="1" />
        <polyline
          points="18,72 44,58 70,62 96,34 122,40 146,18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polyline
          points="18,76 44,70 70,64 96,56 122,48 146,40"
          fill="none"
          className="stroke-chart-2"
          strokeWidth="1.6"
          strokeDasharray="4 3"
        />
      </svg>
    )
  }

  if (material.kind === "table") {
    return (
      <svg
        viewBox="0 0 160 96"
        aria-hidden
        className="size-full"
        preserveAspectRatio="none"
      >
        <line x1="10" y1="14" x2="150" y2="14" className="stroke-foreground/70" strokeWidth="1.5" />
        <line x1="10" y1="30" x2="150" y2="30" className="stroke-border" strokeWidth="1" />
        <line x1="10" y1="84" x2="150" y2="84" className="stroke-foreground/70" strokeWidth="1.5" />
        {[42, 56, 70].map((y) => (
          <g key={y}>
            <rect x="14" y={y - 3} width="28" height="5" rx="1.5" className="fill-muted-foreground/40" />
            <rect x="58" y={y - 3} width="36" height="5" rx="1.5" className="fill-chart-2/40" />
            <rect x="110" y={y - 3} width="28" height="5" rx="1.5" className="fill-muted-foreground/30" />
          </g>
        ))}
        <rect x="14" y="19" width="28" height="6" rx="1.5" className="fill-muted-foreground/60" />
        <rect x="58" y="19" width="36" height="6" rx="1.5" className="fill-muted-foreground/60" />
        <rect x="110" y="19" width="28" height="6" rx="1.5" className="fill-muted-foreground/60" />
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 160 112"
      aria-hidden
      className="size-full"
      preserveAspectRatio="xMidYMid meet"
    >
      {[22, 56, 90].map((y, step) => (
        <g key={y}>
          {step < 2 ? (
            <line x1="26" y1={y + 8} x2="26" y2={y + 26} className="stroke-border" strokeWidth="1.5" />
          ) : null}
          <circle cx="26" cy={y} r="7" className="fill-primary/15 stroke-primary" strokeWidth="1.4" />
          <circle cx="26" cy={y} r="2.5" className="fill-primary" />
          <rect
            x="44"
            y={y - 5}
            width={step === 1 ? 82 : 98}
            height="10"
            rx="4"
            className="fill-muted-foreground/25"
          />
        </g>
      ))}
    </svg>
  )
}

export function ResearchLibrary({
  materials,
  papers = [],
  libraryData = {}, onModels,
  retrieval,
  view: controlledView,
  onViewChange,
  hideViewSwitch = false,
  detailOpen = false,
  onOpenDetail,
  onOpenMaterial,
  onOpenPaper,
  onImitate,
  onPin,
  onImport,
  className,
}: ResearchLibraryProps) {
  const [internalView, setInternalView] = React.useState<LibraryView>("papers")
  const view = controlledView ?? internalView
  const setView = (next: LibraryView) => {
    if (controlledView === undefined) setInternalView(next)
    onViewChange?.(next)
  }
  const [queries, setQueries] = React.useState<Partial<Record<LibraryView, string>>>({})
  const query = queries[view] ?? ""
  const setQuery = (value: string) => {
    setQueries(previous => ({ ...previous, [view]: value }))
    libraryData.onSearch?.(view, value)
  }
  const [section, setSection] = React.useState("")
  const [intent, setIntent] = React.useState("")
  const [filter, setFilter] = React.useState<MaterialFilter>("all")
  const [paperFilter, setPaperFilter] = React.useState<"all" | ResearchPaperStage>("all")

  const needle = libraryData.onSearch ? "" : query.trim().toLowerCase()
  const shownMaterials = materials.filter(
    (material) =>
      (filter === "all" || material.kind === filter) &&
      (needle === "" ||
        material.title.toLowerCase().includes(needle) ||
        material.caption.toLowerCase().includes(needle))
  )
  const shownPapers = papers.filter(
    (paper) =>
      (paperFilter === "all" || paper.stage === paperFilter) &&
      (needle === "" ||
        paper.title.toLowerCase().includes(needle) ||
        paper.authors.toLowerCase().includes(needle))
  )

  const materialCount = (key: MaterialFilter) =>
    key === "all" ? materials.length : materials.filter((m) => m.kind === key).length
  const paperCount = (key: "all" | ResearchPaperStage) =>
    key === "all" ? papers.length : papers.filter((p) => p.stage === key).length

  return (
    <div
      data-slot="research-library"
      data-view={view}
      className={cn(
        "@container/library flex h-full min-h-0 min-w-0 flex-1 flex-col bg-background text-foreground",
        className
      )}
    >
      {!hideViewSwitch ? (
        <div className="grid h-11 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-border/60 px-3">
          <span className="truncate text-sm font-medium text-foreground">素材库</span>
          <div className="flex justify-center">
            <div
              role="radiogroup"
              aria-label="素材库视图"
              data-slot="research-library-switch"
              className="inline-flex h-8 items-center rounded-full border border-border/60 bg-muted/85 p-0.5"
            >
              {libraryViews.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={view === option.id}
                  onClick={() => setView(option.id)}
                  className={cn(
                    "inline-flex h-7 cursor-pointer items-center rounded-full px-3.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    view === option.id
                      ? "bg-card text-card-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <span className="shrink-0 text-xs text-muted-foreground">
              {retrievalModeLabel(retrieval.mode)}
            </span>
            {!detailOpen && onOpenDetail ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="展开右侧详情栏"
                title="展开右侧详情栏"
                data-slot="research-library-open-detail"
                onClick={onOpenDetail}
              >
                <PanelRightOpenIcon aria-hidden />
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* 对齐 Accordee h-11 二级工具条：左为带计数 ToolbarTabs，右为紧凑搜索框与动作 */}
      <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 py-1 border-b border-border/60 px-3">
        {view === "materials" ? (
          <div
            role="tablist"
            aria-label="素材类型"
            className="flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {FILTERS.map((option) => {
              const active = filter === option.key
              return (
                <button
                  key={option.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(option.key)}
                  className={cn(
                    "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    active
                      ? "border-border/80 bg-card font-medium text-card-foreground shadow-2xs"
                      : "border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  <span>{option.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {materialCount(option.key)}
                  </span>
                </button>
              )
            })}
          </div>
        ) : view === "papers" ? (
          <div
            role="tablist"
            aria-label="论文状态"
            className="flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {(
              [
                { key: "all", label: "全部" },
                { key: "ready", label: "已就绪" },
                { key: "needs-fulltext", label: "待补全文" },
                { key: "needs-parse", label: "待转换" },
              ] as const
            ).map((option) => {
              const active = paperFilter === option.key
              return (
                <button
                  key={option.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPaperFilter(option.key)}
                  className={cn(
                    "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
                    active
                      ? "border-border/80 bg-card font-medium text-card-foreground shadow-2xs"
                      : "border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  <span>{option.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {paperCount(option.key)}
                  </span>
                </button>
              )
            })}
          </div>
        ) : view === "sentences" ? <div className="flex min-w-0 flex-wrap gap-2">{([['section','章节',section,setSection],['intent','写作意图',intent,setIntent]] as const).map(([key,label,value,setValue]) => <select key={key} aria-label={label} className="max-w-full rounded-md border bg-background p-1 text-xs" value={value} onChange={e => setValue(e.target.value)}><option value="">全部{label}</option>{Array.from(new Set([value,...(libraryData.sentences ?? []).map(s => s[key])])).filter(Boolean).map(v => <option key={v} value={v}>{v}</option>)}</select>)}</div> : <span className="text-xs text-muted-foreground">实验指标</span>}

        <div className="flex shrink-0 items-center gap-2">
          <label
            data-slot="research-library-search"
            className="flex h-8 w-44 items-center gap-2 rounded-md border border-border/80 bg-card px-2.5 text-xs transition-colors focus-within:ring-2 focus-within:ring-ring/40 @lg/library:w-64"
          >
            <SearchIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="sr-only">搜索</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={
                view === "materials"
                  ? "检索图、表或方法…"
                  : view === "papers" ? "按标题或作者找论文…" : view === "sentences" ? "描述要找的原句…" : "检索实验指标…"
              }
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </label>
          {view === "papers" && onImport ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-slot="research-library-import"
              onClick={onImport}
            >
              <UploadIcon aria-hidden />
              导入文献
            </Button>
          ) : null}
        </div>
      </div>

      <IngestBanner data={libraryData} retrieval={retrieval} onModels={onModels}/>
      {libraryData.feedback && <p role="status" className="px-3 py-1.5 text-xs text-foreground">{libraryData.feedback}</p>}
      {retrieval.degraded ? (
        <div
          role="status"
          data-slot="research-library-degraded"
          className="border-b border-warning/35 bg-warning/10 px-4 py-2 text-xs/relaxed text-foreground"
        >
          {retrieval.reason ?? "检索已降级，当前结果可能不完整"}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {libraryData.renderView?.(view, query) ?? (libraryData.loading ? <div aria-label="正在加载素材" role="status"><Skeleton className="h-20 w-full"/></div> : view === "sentences" || view === "experiments" ? <DerivedLibrary data={libraryData} view={view} query={query} section={section} intent={intent}/> : view === "materials" ? (
          shownMaterials.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  {materials.length === 0 ? "还没有素材" : "没有匹配的素材"}
                </EmptyTitle>
                <EmptyDescription>
                  {materials.length === 0
                    ? "收藏的图、表和方法摘要会以瀑布流呈现在这里。"
                    : "换个说法，或者切回「全部」。"}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div data-slot="research-library-wall">
              <Masonry
                fresh
                columns={{ xs: 1, sm: 2, md: 3, xl: 4 }}
                gutter={12}
                items={shownMaterials.map((material, index) => ({
                  key: material.id,
                  data: { material, index },
                }))}
                itemRender={({ data }) => {
                  if (!data) return null
                  const { material, index } = data
                  return (
                    <div className="group/material relative">
                      <button
                        type="button"
                        data-slot="research-library-card"
                        data-kind={material.kind}
                        onClick={() => onOpenMaterial(material.id)}
                        className="flex w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border bg-card text-left text-card-foreground shadow-xs outline-none transition-colors hover:border-ring/50 hover:bg-accent/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                      >
                        <span
                          data-slot="research-library-preview"
                          className={cn(
                            "flex w-full items-center justify-center overflow-hidden bg-muted/50",
                            material.imageSrc ? "" : previewHeightClass(material.aspect, index),
                            material.imageSrc ? "" : "p-2.5"
                          )}
                        >
                          <MaterialPreview material={material} index={index} />
                        </span>
                        <span className="flex min-w-0 flex-col gap-1.5 p-3">
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              data-slot="research-library-kind"
                              className="inline-flex shrink-0 items-center rounded-sm bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground"
                            >
                              {materialKindLabel(material.kind)}
                            </span>
                            <span
                              title={material.title}
                              className="min-w-0 flex-1 truncate text-sm font-medium"
                            >
                              {material.title}
                            </span>
                          </span>
                          <span className="line-clamp-3 text-xs/relaxed break-words text-muted-foreground">
                            {material.caption}
                          </span>
                          {material.paperTitle ? (
                            <span
                              title={material.paperTitle}
                              className="line-clamp-1 text-xs text-muted-foreground/85"
                            >
                              {material.paperTitle}
                              {material.page !== undefined
                                ? ` · P.${material.page}`
                                : ""}
                            </span>
                          ) : null}
                        </span>
                      </button>
                      {onImitate || onPin ? (
                        <span className="absolute top-2 right-2 flex gap-1 opacity-0 transition-opacity group-focus-within/material:opacity-100 group-hover/material:opacity-100 motion-reduce:transition-none">
                          {onImitate ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="xs"
                              onClick={() => onImitate(material.id)}
                            >
                              <CopyPlusIcon aria-hidden />
                              参考模仿
                            </Button>
                          ) : null}
                          {onPin ? (
                            <Button
                              type="button"
                              variant="secondary"
                              size="xs"
                              onClick={() => onPin(material.id)}
                            >
                              <PinIcon aria-hidden />
                              挂入课题
                            </Button>
                          ) : null}
                        </span>
                      ) : null}
                    </div>
                  )
                }}
              />
            </div>
          )
        ) : (
          <div data-slot="research-library-papers" className="flex min-w-0 flex-col gap-3">
            {onImport ? (
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={onImport}>
                  <UploadIcon aria-hidden />
                  导入文献
                </Button>
              </div>
            ) : null}
            {shownPapers.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>
                    {papers.length === 0 ? "论文库是空的" : "没有匹配的论文"}
                  </EmptyTitle>
                  <EmptyDescription>
                    {papers.length === 0
                      ? "用 DOI、arXiv 号或本地 PDF 导入第一篇。"
                      : "换个关键词再试。"}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full min-w-[32rem] text-left text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">题名</th>
                      <th scope="col" className="px-3 py-2 font-medium">作者</th>
                      <th scope="col" className="px-3 py-2 font-medium">出处</th>
                      <th scope="col" className="px-3 py-2 font-medium">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownPapers.map((paper: ResearchPaper) => (
                      <tr key={paper.id} className="border-t">
                        <td className="max-w-64 px-3 py-2">
                          <button
                            type="button"
                            data-slot="research-library-paper"
                            title={paper.title}
                            onClick={() => onOpenPaper?.(paper.id)}
                            className="block w-full cursor-pointer truncate text-left font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                          >
                            {paper.title}
                          </button>
                        </td>
                        <td className="max-w-40 truncate px-3 py-2 text-muted-foreground">
                          {paper.authors}
                        </td>
                        <td className="px-3 py-2 text-muted-foreground">
                          <span className="truncate">{paper.venue}</span>
                          <span className="ml-1 tabular-nums">{paper.year}</span>
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-xs whitespace-nowrap",
                              stageTone(paper.stage)
                            )}
                          >
                            {stageLabel(paper.stage)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
