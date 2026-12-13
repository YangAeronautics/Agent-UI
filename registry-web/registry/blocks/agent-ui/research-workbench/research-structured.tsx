"use client"

import * as React from "react"
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"

/* -------------------------------------------------------------------------- */
/* 1. MeceMatrix — 2D classification grid with interactive empty-cell targets  */
/* -------------------------------------------------------------------------- */

export interface MeceMatrixCell {
  readonly row: string
  readonly col: string
  readonly count: number
  readonly emptyId?: string
  readonly note?: string
  readonly label?: string
}

export interface MeceMatrixProps {
  readonly rowAxisLabel: string
  readonly colAxisLabel?: string
  readonly rows: readonly string[]
  readonly cols: readonly string[]
  readonly cells: readonly MeceMatrixCell[]
  readonly onSelectEmpty?: (cell: MeceMatrixCell) => void
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function MeceMatrix({
  rowAxisLabel,
  colAxisLabel,
  rows,
  cols,
  cells,
  onSelectEmpty,
  className,
  ref,
}: MeceMatrixProps) {
  const lookup = React.useMemo(() => {
    const map = new Map<string, MeceMatrixCell>()
    for (const cell of cells) map.set(`${cell.row}\u0000${cell.col}`, cell)
    return map
  }, [cells])

  const maxCount = Math.max(1, ...cells.map((cell) => cell.count))

  return (
    <div
      ref={ref}
      data-slot="mece-matrix"
      className={cn("min-w-0 overflow-x-auto rounded-lg border bg-card", className)}
    >
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b bg-muted/40 text-muted-foreground">
            <th scope="col" className="px-3 py-2 text-left font-medium whitespace-nowrap">
              {colAxisLabel ? `${rowAxisLabel} / ${colAxisLabel}` : rowAxisLabel}
            </th>
            {cols.map((col) => (
              <th key={col} scope="col" className="px-3 py-2 text-center font-medium whitespace-nowrap">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row} className="border-b last:border-b-0">
              <th scope="row" className="px-3 py-2 text-left font-medium whitespace-nowrap text-foreground">
                {row}
              </th>
              {cols.map((col) => {
                const cell = lookup.get(`${row}\u0000${col}`)
                const count = cell?.count ?? 0
                const isEmpty = Boolean(cell?.emptyId)
                if (isEmpty && cell) {
                  return (
                    <td key={col} className="p-1.5 text-center">
                      {onSelectEmpty ? (
                        <button
                          type="button"
                          title={cell.note}
                          onClick={() => onSelectEmpty(cell)}
                          className="inline-flex w-full min-w-14 cursor-pointer items-center justify-center rounded-md border border-dashed border-primary/50 bg-primary/5 px-2 py-1.5 font-mono text-xs font-medium text-primary transition-colors duration-150 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                        >
                          {cell.label ?? cell.emptyId}
                        </button>
                      ) : (
                        <span
                          title={cell.note}
                          className="inline-flex w-full min-w-14 items-center justify-center rounded-md border border-dashed border-border px-2 py-1.5 font-mono text-xs text-muted-foreground"
                        >
                          {cell.label ?? cell.emptyId}
                        </span>
                      )}
                    </td>
                  )
                }
                const ratio = count / maxCount
                const heatClass =
                  count === 0
                    ? "bg-muted/30 text-muted-foreground"
                    : ratio >= 0.65
                      ? "bg-primary/20 text-foreground font-semibold"
                      : ratio >= 0.3
                        ? "bg-primary/10 text-foreground font-medium"
                        : "bg-muted/70 text-foreground"
                return (
                  <td key={col} className="p-1.5 text-center">
                    <span
                      title={cell?.note}
                      className={cn(
                        "inline-flex w-full min-w-14 items-center justify-center rounded-md px-2 py-1.5 font-mono text-xs tabular-nums",
                        heatClass,
                      )}
                    >
                      {count}
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. ComparisonMatrix — structured comparison table with optional add-column */
/* -------------------------------------------------------------------------- */

export type ComparisonCellStatus = "reported" | "not_reported" | "uncertain" | "pending"

export interface ComparisonColumn {
  readonly key: string
  readonly label: string
  readonly description?: string
}

export interface ComparisonCellValue {
  readonly text: string
  readonly status: ComparisonCellStatus
  readonly onActivate?: () => void
}

export interface ComparisonRow {
  readonly id: string
  readonly label: string
  readonly values: Readonly<Record<string, ComparisonCellValue | undefined>>
}

export interface ComparisonMatrixProps {
  readonly rowHeaderLabel?: string
  readonly columns: readonly ComparisonColumn[]
  readonly rows: readonly ComparisonRow[]
  /** Optional trailing header control (e.g. a Popover button to append a column). */
  readonly headerAction?: React.ReactNode
  readonly emptyText?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function ComparisonMatrix({
  rowHeaderLabel = "对象",
  columns,
  rows,
  headerAction,
  emptyText = "暂无对比数据",
  className,
  ref,
}: ComparisonMatrixProps) {
  if (!columns.length || !rows.length) {
    return (
      <div
        ref={ref}
        data-slot="comparison-matrix"
        className={cn("rounded-lg border border-dashed px-4 py-6 text-center text-xs text-muted-foreground", className)}
      >
        {emptyText}
      </div>
    )
  }

  return (
    <div
      ref={ref}
      data-slot="comparison-matrix"
      className={cn("min-w-0 overflow-x-auto rounded-lg border bg-card", className)}
    >
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="border-b bg-muted/40 text-muted-foreground">
            <th scope="col" className="px-3 py-2 text-left font-medium whitespace-nowrap">
              {rowHeaderLabel}
            </th>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                title={column.description}
                className="px-3 py-2 text-left font-medium whitespace-nowrap"
              >
                {column.label}
              </th>
            ))}
            {headerAction ? (
              <th scope="col" className="px-2 py-1.5 text-right font-medium whitespace-nowrap">
                {headerAction}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b align-top last:border-b-0 hover:bg-muted/30">
              <th scope="row" className="px-3 py-2 text-left font-medium whitespace-nowrap text-foreground">
                {row.label}
              </th>
              {columns.map((column) => {
                const cell = row.values[column.key]
                const status: ComparisonCellStatus = cell?.status ?? "not_reported"
                const display =
                  cell?.text?.trim() ||
                  (status === "pending"
                    ? "待补齐"
                    : status === "not_reported"
                      ? "未报告"
                      : "—")
                const cellClass = cn(
                  "break-words tabular-nums",
                  status === "not_reported" && "text-muted-foreground",
                  status === "uncertain" && "italic text-muted-foreground",
                  status === "pending" && "italic text-primary",
                )
                return (
                  <td key={column.key} data-status={status} className="px-3 py-2">
                    {cell?.onActivate ? (
                      <button
                        type="button"
                        onClick={cell.onActivate}
                        className={cn(
                          cellClass,
                          "cursor-pointer text-left underline decoration-border underline-offset-2 hover:decoration-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        )}
                      >
                        {display}
                      </button>
                    ) : (
                      <span className={cellClass}>{display}</span>
                    )}
                  </td>
                )
              })}
              {headerAction ? <td className="px-2 py-2" aria-hidden /> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. EvidenceComparison — dual/multi-side claim & condition contrast card    */
/* -------------------------------------------------------------------------- */

export interface EvidenceComparisonSide {
  readonly id: string
  readonly label: string
  readonly badge?: string
  readonly claim: string
  readonly detail?: string
  readonly meta?: string
  readonly emphasized?: boolean
}

export interface EvidenceComparisonProps {
  readonly title?: string
  readonly badge?: React.ReactNode
  readonly sides: readonly EvidenceComparisonSide[]
  readonly summary?: React.ReactNode
  readonly footer?: React.ReactNode
  readonly className?: string
  readonly ref?: React.Ref<HTMLElement>
}

export function EvidenceComparison({
  title,
  badge,
  sides,
  summary,
  footer,
  className,
  ref,
}: EvidenceComparisonProps) {
  return (
    <section
      ref={ref}
      data-slot="evidence-comparison"
      className={cn("@container/compare flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-3", className)}
    >
      {title || badge ? (
        <header className="flex flex-wrap items-center justify-between gap-2">
          {title ? <h4 className="min-w-0 text-sm font-medium break-words text-foreground">{title}</h4> : null}
          {badge ? <div className="flex shrink-0 items-center gap-1.5">{badge}</div> : null}
        </header>
      ) : null}
      <div className="grid grid-cols-1 gap-2 @md/compare:grid-cols-2">
        {sides.map((side) => (
          <div
            key={side.id}
            data-emphasized={side.emphasized ? "true" : undefined}
            className={cn(
              "flex min-w-0 flex-col gap-1.5 rounded-md border p-2.5",
              side.emphasized ? "border-primary/40 bg-primary/5" : "bg-muted/30",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">{side.label}</span>
              {side.badge ? <Badge variant={side.emphasized ? "default" : "outline"}>{side.badge}</Badge> : null}
            </div>
            <p className="text-sm leading-snug break-words text-foreground">{side.claim}</p>
            {side.detail ? (
              <p className="text-xs leading-relaxed break-words text-muted-foreground">{side.detail}</p>
            ) : null}
            {side.meta ? (
              <p className="font-mono text-xs text-muted-foreground tabular-nums">{side.meta}</p>
            ) : null}
          </div>
        ))}
      </div>
      {summary ? <div className="text-xs leading-relaxed text-muted-foreground">{summary}</div> : null}
      {footer ? <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">{footer}</div> : null}
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. ProportionBar — segmented horizontal micro-bar with tabular legend      */
/* -------------------------------------------------------------------------- */

export type ProportionTone = "primary" | "secondary" | "muted" | "destructive"

export interface ProportionSegment {
  readonly id: string
  readonly label: string
  readonly count: number
  readonly tone?: ProportionTone
}

export interface ProportionBarProps {
  readonly label: string
  readonly segments: readonly ProportionSegment[]
  readonly activeId?: string
  readonly onSelectSegment?: (id: string) => void
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

const SEGMENT_TONE: Record<ProportionTone, string> = {
  primary: "bg-primary",
  secondary: "bg-chart-2",
  muted: "bg-muted-foreground/35",
  destructive: "bg-destructive",
}

export function ProportionBar({
  label,
  segments,
  activeId,
  onSelectSegment,
  className,
  ref,
}: ProportionBarProps) {
  const total = segments.reduce((sum, item) => sum + Math.max(0, item.count), 0)
  return (
    <div ref={ref} data-slot="proportion-bar" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div
        role="img"
        aria-label={label}
        className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        {total > 0
          ? segments.map((segment) => {
              if (segment.count <= 0) return null
              const tone = segment.tone ?? "primary"
              const dimmed = activeId !== undefined && activeId !== "all" && activeId !== segment.id
              return (
                <span
                  key={segment.id}
                  style={{ width: `${(segment.count / total) * 100}%` }}
                  className={cn(
                    "h-full transition-opacity duration-150 motion-reduce:transition-none",
                    SEGMENT_TONE[tone],
                    dimmed && "opacity-25",
                  )}
                />
              )
            })
          : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {segments.map((segment) => {
          const tone = segment.tone ?? "primary"
          const selected = activeId === segment.id
          const inner = (
            <>
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", SEGMENT_TONE[tone])} />
              <span>{segment.label}</span>
              <span className="font-mono font-medium text-foreground tabular-nums">{segment.count}</span>
            </>
          )
          return onSelectSegment ? (
            <button
              key={segment.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelectSegment(segment.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-sm px-1 py-0.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                selected && "bg-accent text-foreground",
              )}
            >
              {inner}
            </button>
          ) : (
            <span key={segment.id} className="inline-flex items-center gap-1.5">
              {inner}
            </span>
          )
        })}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 5. EvidenceLadder — 1..N discrete evidence strength indicator              */
/* -------------------------------------------------------------------------- */

export interface EvidenceLadderProps {
  readonly level: number
  readonly maxLevel?: number
  readonly label?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function EvidenceLadder({
  level,
  maxLevel = 8,
  label,
  className,
  ref,
}: EvidenceLadderProps) {
  const safeMax = Math.max(1, Math.trunc(maxLevel))
  const safeLevel = Math.max(0, Math.min(safeMax, Math.trunc(level)))
  const items = Array.from({ length: safeMax }, (_, index) => index + 1)

  return (
    <div
      ref={ref}
      data-slot="evidence-ladder"
      className={cn("inline-flex items-center gap-2", className)}
    >
      <div
        role="img"
        aria-label={label ?? `证据强度 Lv.${safeLevel} / ${safeMax}`}
        className="inline-flex items-center gap-0.5"
      >
        {items.map((step) => {
          const isCurrent = step === safeLevel
          const isReached = step < safeLevel
          return (
            <span
              key={step}
              data-state={isCurrent ? "current" : isReached ? "reached" : "idle"}
              className={cn(
                "flex size-5 items-center justify-center rounded-sm font-mono text-xs tabular-nums",
                isCurrent && "bg-primary font-semibold text-primary-foreground",
                isReached && "bg-primary/20 text-foreground",
                !isCurrent && !isReached && "bg-muted text-muted-foreground",
              )}
            >
              {step}
            </span>
          )
        })}
      </div>
      <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
        Lv.{safeLevel}
      </span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 6. EvidenceChainBar — L1 -> L2 -> L3 verification chain indicator          */
/* -------------------------------------------------------------------------- */

export type ChainNodeState = "ok" | "warn" | "bad" | "pending"

export interface EvidenceChainNode {
  readonly label: string
  readonly state: ChainNodeState
}

export interface EvidenceChainBarProps {
  readonly nodes: readonly EvidenceChainNode[]
  readonly statusLabel?: string
  readonly statusVariant?: "default" | "secondary" | "outline" | "destructive"
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

const CHAIN_NODE_CLASS: Record<ChainNodeState, string> = {
  ok: "bg-primary text-primary-foreground",
  warn: "bg-secondary text-secondary-foreground ring-1 ring-ring",
  bad: "bg-destructive text-destructive-foreground",
  pending: "bg-muted text-muted-foreground",
}

export function EvidenceChainBar({
  nodes,
  statusLabel,
  statusVariant = "secondary",
  className,
  ref,
}: EvidenceChainBarProps) {
  return (
    <div
      ref={ref}
      data-slot="evidence-chain-bar"
      className={cn("inline-flex flex-wrap items-center gap-2", className)}
    >
      <ol className="inline-flex items-center gap-1" aria-label="证据链状态">
        {nodes.map((node, index) => (
          <li key={node.label} className="inline-flex items-center gap-1">
            <span
              data-state={node.state}
              className={cn(
                "inline-flex h-5 items-center rounded-sm px-1.5 font-mono text-xs font-medium",
                CHAIN_NODE_CLASS[node.state],
              )}
            >
              {node.label}
            </span>
            {index < nodes.length - 1 ? (
              <span
                aria-hidden
                className={cn(
                  "h-px w-3",
                  node.state === "ok" ? "bg-primary/60" : "bg-border",
                )}
              />
            ) : null}
          </li>
        ))}
      </ol>
      {statusLabel ? <Badge variant={statusVariant}>{statusLabel}</Badge> : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 7. FindingGroupCard — journal-style finding unit with collapsible evidence */
/* -------------------------------------------------------------------------- */

export interface FindingGroupCardProps {
  readonly heading: string
  readonly badge?: React.ReactNode
  readonly notice?: React.ReactNode
  readonly children?: React.ReactNode
  readonly interpretation?: string
  readonly evidence?: React.ReactNode
  readonly evidenceLabel?: string
  readonly defaultEvidenceOpen?: boolean
  readonly actions?: React.ReactNode
  readonly reordering?: boolean
  readonly canMoveUp?: boolean
  readonly canMoveDown?: boolean
  readonly onMoveUp?: () => void
  readonly onMoveDown?: () => void
  readonly className?: string
  readonly ref?: React.Ref<HTMLElement>
}

export function FindingGroupCard({
  heading,
  badge,
  notice,
  children,
  interpretation,
  evidence,
  evidenceLabel = "查看证据",
  defaultEvidenceOpen = false,
  actions,
  reordering = false,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  className,
  ref,
}: FindingGroupCardProps) {
  const [open, setOpen] = React.useState(defaultEvidenceOpen)

  return (
    <article
      ref={ref}
      data-slot="finding-group-card"
      className={cn("flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-3.5", className)}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          {badge ? <span className="shrink-0">{badge}</span> : null}
          <h4 className="min-w-0 text-sm font-semibold leading-snug break-words text-foreground">
            {heading}
          </h4>
        </div>
        {reordering ? (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={!canMoveUp}
              aria-label={`上移 ${heading}`}
              onClick={onMoveUp}
            >
              <ArrowUpIcon aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={!canMoveDown}
              aria-label={`下移 ${heading}`}
              onClick={onMoveDown}
            >
              <ArrowDownIcon aria-hidden />
            </Button>
          </div>
        ) : null}
      </header>
      {notice}
      {children}
      {interpretation ? (
        <p className="text-sm leading-relaxed break-words text-muted-foreground">{interpretation}</p>
      ) : null}
      {evidence || actions ? (
        <Collapsible open={open} onOpenChange={setOpen} className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {evidence ? (
              <CollapsibleTrigger asChild>
                <Button type="button" variant="ghost" size="xs">
                  {evidenceLabel}
                  <ChevronDownIcon
                    aria-hidden
                    className={cn(
                      "transition-transform duration-150 motion-reduce:transition-none",
                      open && "rotate-180",
                    )}
                  />
                </Button>
              </CollapsibleTrigger>
            ) : (
              <span />
            )}
            {actions ? <div className="flex flex-wrap items-center gap-1.5">{actions}</div> : null}
          </div>
          {evidence ? (
            <CollapsibleContent className="rounded-md bg-muted/40 p-2.5 text-xs">
              {evidence}
            </CollapsibleContent>
          ) : null}
        </Collapsible>
      ) : null}
    </article>
  )
}

/* -------------------------------------------------------------------------- */
/* 8. FunnelStrip — honest stage count strip (only renders supplied counts)   */
/* -------------------------------------------------------------------------- */

export interface FunnelStage {
  readonly id: string
  readonly label: string
  readonly count: number
}

export interface FunnelStripProps {
  readonly stages: readonly FunnelStage[]
  readonly ariaLabel?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLOListElement>
}

export function FunnelStrip({
  stages,
  ariaLabel = "阶段筛选分布",
  className,
  ref,
}: FunnelStripProps) {
  if (!stages.length) return null
  const max = Math.max(1, ...stages.map((stage) => stage.count))

  return (
    <ol
      ref={ref}
      data-slot="funnel-strip"
      aria-label={ariaLabel}
      className={cn("grid gap-2 rounded-lg border bg-card p-3", className)}
      style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}
    >
      {stages.map((stage) => (
        <li key={stage.id} className="flex min-w-0 flex-col gap-1">
          <div className="flex items-baseline justify-between gap-1">
            <span className="truncate text-xs text-muted-foreground">{stage.label}</span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {stage.count}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <span
              style={{ width: `${Math.max(4, Math.round((stage.count / max) * 100))}%` }}
              className="block h-full rounded-full bg-primary/80"
            />
          </div>
        </li>
      ))}
    </ol>
  )
}

/* -------------------------------------------------------------------------- */
/* 9. DimensionScoreBars — generic multi-dimension score & rationale bars     */
/* -------------------------------------------------------------------------- */

export interface DimensionScoreItem {
  readonly key: string
  readonly shortLabel: string
  readonly label: string
  readonly score: number | null
  readonly max?: number
  readonly note?: string
}

export interface DimensionScoreBarsProps {
  readonly items: readonly DimensionScoreItem[]
  readonly compact?: boolean
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function DimensionScoreBars({
  items,
  compact = false,
  className,
  ref,
}: DimensionScoreBarsProps) {
  if (compact) {
    return (
      <div
        ref={ref}
        data-slot="dimension-score-bars"
        className={cn("inline-flex flex-wrap items-center gap-2", className)}
      >
        {items.map((item) => {
          const max = item.max ?? 5
          const pct = item.score === null ? 0 : Math.max(0, Math.min(100, (item.score / max) * 100))
          return (
            <span
              key={item.key}
              title={`${item.label}: ${item.score === null ? "未评分" : `${item.score}/${max}`}${item.note ? ` · ${item.note}` : ""}`}
              className="inline-flex items-center gap-1 text-xs"
            >
              <span className="font-mono font-medium text-muted-foreground">{item.shortLabel}</span>
              <span className="h-1.5 w-7 overflow-hidden rounded-full bg-muted">
                <span style={{ width: `${pct}%` }} className="block h-full rounded-full bg-primary" />
              </span>
            </span>
          )
        })}
      </div>
    )
  }

  return (
    <div ref={ref} data-slot="dimension-score-bars" className={cn("flex min-w-0 flex-col gap-2.5", className)}>
      {items.map((item) => {
        const max = item.max ?? 5
        const pct = item.score === null ? 0 : Math.max(0, Math.min(100, (item.score / max) * 100))
        return (
          <div key={item.key} className="flex min-w-0 flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-foreground">{item.label}</span>
              <span className="font-mono text-muted-foreground tabular-nums">
                {item.score === null ? "未评分" : `${item.score} / ${max}`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <span style={{ width: `${pct}%` }} className="block h-full rounded-full bg-primary" />
            </div>
            {item.note ? (
              <p className="text-xs leading-relaxed break-words text-muted-foreground">{item.note}</p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 10. RoundSeverityStrip — selectable iteration rounds with severity bars    */
/* -------------------------------------------------------------------------- */

export interface RoundSeverityItem {
  readonly id: string
  readonly label: string
  readonly summary: string
  readonly counts: {
    readonly critical?: number
    readonly major?: number
    readonly minor?: number
  }
}

export interface RoundSeverityStripProps {
  readonly rounds: readonly RoundSeverityItem[]
  readonly value: string
  readonly onChange: (id: string) => void
  readonly trailingAction?: React.ReactNode
  readonly ariaLabel?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function RoundSeverityStrip({
  rounds,
  value,
  onChange,
  trailingAction,
  ariaLabel = "审查轮次",
  className,
  ref,
}: RoundSeverityStripProps) {
  const maxTotal = Math.max(
    1,
    ...rounds.map((r) => (r.counts.critical ?? 0) + (r.counts.major ?? 0) + (r.counts.minor ?? 0)),
  )

  return (
    <div
      ref={ref}
      data-slot="round-severity-strip"
      className={cn("flex min-w-0 items-stretch gap-2 overflow-x-auto pb-1", className)}
    >
      <div role="tablist" aria-label={ariaLabel} className="flex items-stretch gap-2">
        {rounds.map((round) => {
          const selected = round.id === value
          const critical = round.counts.critical ?? 0
          const major = round.counts.major ?? 0
          const minor = round.counts.minor ?? 0
          return (
            <button
              key={round.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(round.id)}
              className={cn(
                "flex min-w-24 shrink-0 cursor-pointer flex-col gap-1.5 rounded-lg border px-3 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                selected ? "border-primary bg-primary/5" : "bg-card hover:bg-muted/50",
              )}
            >
              <div className="flex h-6 items-end gap-1" aria-hidden>
                {critical > 0 ? (
                  <span
                    style={{ height: `${Math.max(20, Math.round((critical / maxTotal) * 100))}%` }}
                    className="w-2 rounded-xs bg-destructive"
                  />
                ) : null}
                {major > 0 ? (
                  <span
                    style={{ height: `${Math.max(20, Math.round((major / maxTotal) * 100))}%` }}
                    className="w-2 rounded-xs bg-chart-4"
                  />
                ) : null}
                {minor > 0 ? (
                  <span
                    style={{ height: `${Math.max(20, Math.round((minor / maxTotal) * 100))}%` }}
                    className="w-2 rounded-xs bg-muted-foreground/40"
                  />
                ) : null}
              </div>
              <span className="font-mono text-xs font-semibold text-foreground">{round.label}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{round.summary}</span>
            </button>
          )
        })}
      </div>
      {trailingAction ? <div className="flex shrink-0 items-center">{trailingAction}</div> : null}
    </div>
  )
}
