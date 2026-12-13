"use client"

import * as React from "react"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"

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
      className={cn("min-w-0 overflow-x-auto", className)}
    >
      <table className="w-full border-separate border-spacing-1.5 text-xs">
        <thead>
          <tr className="text-muted-foreground">
            <th scope="col" className="pr-2 pb-1 text-left font-normal whitespace-nowrap">
              <span className="sr-only">{colAxisLabel ? `${rowAxisLabel} / ${colAxisLabel}` : rowAxisLabel}</span>
            </th>
            {cols.map((col) => (
              <th key={col} scope="col" className="px-2 pb-1 text-center font-medium whitespace-nowrap">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row}>
              <th scope="row" className="pr-2 text-left font-medium whitespace-nowrap text-foreground">
                {row}
              </th>
              {cols.map((col) => {
                const cell = lookup.get(`${row}\u0000${col}`)
                const count = cell?.count ?? 0
                const isEmpty = Boolean(cell?.emptyId)
                if (isEmpty && cell) {
                  return (
                    <td key={col} className="p-0 text-center">
                      {onSelectEmpty ? (
                        <button
                          type="button"
                          title={cell.note}
                          onClick={() => onSelectEmpty(cell)}
                          className="inline-flex h-10 w-full min-w-16 cursor-pointer items-center justify-center rounded-lg border border-dashed border-border bg-transparent px-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:border-primary/60 hover:bg-primary/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                        >
                          {cell.label ?? "空白"}
                        </button>
                      ) : (
                        <span
                          title={cell.note}
                          className="inline-flex h-10 w-full min-w-16 items-center justify-center rounded-lg border border-dashed border-border px-2 text-xs text-muted-foreground"
                        >
                          {cell.label ?? "空白"}
                        </span>
                      )}
                    </td>
                  )
                }
                const ratio = count / maxCount
                const heatClass =
                  count === 0
                    ? "bg-muted/35 text-muted-foreground"
                    : ratio >= 0.75
                      ? "bg-foreground/30 text-foreground font-semibold"
                      : ratio >= 0.45
                        ? "bg-foreground/20 text-foreground font-medium"
                        : "bg-muted/80 text-foreground"
                return (
                  <td key={col} className="p-0 text-center">
                    <span
                      title={cell?.note}
                      className={cn(
                        "inline-flex h-10 w-full min-w-16 items-center justify-center rounded-lg px-2 font-mono text-xs tabular-nums",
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
  /** Optional custom inline renderer (e.g. RiskDotStrip or Badge). */
  readonly node?: React.ReactNode
  /** Prevent wrapping for short status badges or numeric columns. */
  readonly nowrap?: boolean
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
  /** Optional selected row id for master-detail tables. */
  readonly selectedRowId?: string
  /** Optional row selection handler; makes rows interactive. */
  readonly onSelectRow?: (rowId: string) => void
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
  selectedRowId,
  onSelectRow,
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
          {rows.map((row) => {
            const isSelected = Boolean(onSelectRow && selectedRowId === row.id)
            return (
              <tr
                key={row.id}
                data-selected={isSelected ? "true" : undefined}
                aria-selected={onSelectRow ? isSelected : undefined}
                onClick={onSelectRow ? () => onSelectRow(row.id) : undefined}
                className={cn(
                  "border-b align-top last:border-b-0 transition-colors duration-150 motion-reduce:transition-none",
                  onSelectRow && "cursor-pointer",
                  isSelected ? "bg-accent/60" : "hover:bg-muted/30",
                )}
              >
                <th scope="row" className="px-3 py-2 text-left font-medium whitespace-nowrap text-foreground">
                  {onSelectRow ? (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation()
                        onSelectRow(row.id)
                      }}
                      className="cursor-pointer text-left font-medium text-foreground focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {row.label}
                    </button>
                  ) : (
                    row.label
                  )}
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
                    cell?.nowrap ? "whitespace-nowrap tabular-nums" : "break-words tabular-nums",
                    status === "not_reported" && "text-muted-foreground",
                    status === "uncertain" && "italic text-muted-foreground",
                    status === "pending" && "italic text-primary",
                  )
                  return (
                    <td
                      key={column.key}
                      data-status={status}
                      className={cn("px-3 py-2", cell?.nowrap && "whitespace-nowrap")}
                    >
                      {cell?.node ? (
                        cell.node
                      ) : cell?.onActivate ? (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            cell.onActivate?.()
                          }}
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
            )
          })}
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
      className={cn("@container/compare flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card/50", className)}
    >
      {title || badge ? (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5">
          {title ? <h4 className="min-w-0 text-sm font-medium break-words text-foreground">{title}</h4> : null}
          {badge ? <div className="flex shrink-0 items-center gap-1.5">{badge}</div> : null}
        </header>
      ) : null}
      <div className="grid grid-cols-1 divide-y @md/compare:grid-cols-2 @md/compare:divide-x @md/compare:divide-y-0">
        {sides.map((side) => (
          <div
            key={side.id}
            data-emphasized={side.emphasized ? "true" : undefined}
            className={cn(
              "flex min-w-0 flex-col gap-1.5 px-3.5 py-3",
              side.emphasized && "bg-primary/5",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">{side.label}</span>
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
      {summary ? <div className="border-t bg-muted/20 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">{summary}</div> : null}
      {footer ? <div className="flex flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2">{footer}</div> : null}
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
  readonly index?: number
  readonly variant?: "card" | "flat"
  readonly statusTag?: React.ReactNode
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
  index,
  variant = "card",
  statusTag,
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
  const isFlat = variant === "flat"
  const ordinal = index !== undefined ? String(index).padStart(2, "0") : null

  return (
    <article
      ref={ref}
      data-slot="finding-group-card"
      data-variant={variant}
      className={cn(
        isFlat
          ? reordering
            ? "grid grid-cols-[1.625rem_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 rounded-lg border border-dashed border-primary/50 bg-card p-3"
            : "grid grid-cols-[1.625rem_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 border-b py-3 first:pt-1 last:border-b-0 last:pb-1"
          : "flex min-w-0 flex-col gap-3 rounded-lg border bg-card p-3.5",
        className,
      )}
    >
      {isFlat && ordinal ? (
        <span
          aria-hidden
          className="col-start-1 row-span-4 mt-0.5 inline-flex size-6 items-center justify-center rounded-md bg-primary/10 font-mono text-xs font-semibold text-primary tabular-nums"
        >
          {ordinal}
        </span>
      ) : null}
      <header
        className={cn(
          "flex min-w-0 items-start justify-between gap-2",
          isFlat && ordinal && "col-start-2",
        )}
      >
        <div className="flex min-w-0 flex-1 items-baseline gap-2">
          {badge ? <span className="shrink-0">{badge}</span> : null}
          <h4 className="min-w-0 text-sm font-semibold leading-snug break-words text-foreground">
            {heading}
          </h4>
        </div>
        {statusTag || reordering ? (
          <div className="flex shrink-0 items-center gap-1.5">
            {statusTag}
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
          </div>
        ) : null}
      </header>
      {notice ? <div className={cn("min-w-0", isFlat && ordinal && "col-start-2")}>{notice}</div> : null}
      {children ? <div className={cn("min-w-0", isFlat && ordinal && "col-start-2")}>{children}</div> : null}
      {interpretation ? (
        <p
          className={cn(
            "min-w-0 text-xs leading-relaxed break-words text-muted-foreground",
            !isFlat && "text-sm",
            isFlat && ordinal && "col-start-2",
          )}
        >
          {interpretation}
        </p>
      ) : null}
      {evidence || actions ? (
        <Collapsible
          open={open}
          onOpenChange={setOpen}
          className={cn("flex min-w-0 flex-col gap-2", isFlat && ordinal && "col-start-2")}
        >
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

export interface RewriteDiffProps {
  readonly original: React.ReactNode
  readonly suggested: React.ReactNode
  readonly originalLabel?: string
  readonly suggestedLabel?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

/** 紧凑两行措辞改写建议块（用于实验/审稿越级表述对比）。 */
export function RewriteDiff({
  original,
  suggested,
  originalLabel = "原句：",
  suggestedLabel = "建议：",
  className,
  ref,
}: RewriteDiffProps) {
  return (
    <div
      ref={ref}
      data-slot="rewrite-diff"
      className={cn("flex min-w-0 flex-col gap-1 rounded-md bg-muted/60 px-2.5 py-2 text-xs leading-relaxed", className)}
    >
      <p className="min-w-0 break-words">
        <span className="text-muted-foreground">{originalLabel}</span>
        {original}
      </p>
      <p className="min-w-0 break-words">
        <span className="text-muted-foreground">{suggestedLabel}</span>
        {suggested}
      </p>
    </div>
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
      <div role="group" aria-label={ariaLabel} className="flex items-stretch gap-2">
        {rounds.map((round) => {
          const selected = round.id === value
          const critical = round.counts.critical ?? 0
          const major = round.counts.major ?? 0
          const minor = round.counts.minor ?? 0
          return (
            <button
              key={round.id}
              type="button"
              aria-pressed={selected}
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

/* -------------------------------------------------------------------------- */
/* 11. RiskDotStrip — compact multi-dimension OKLCH feasibility dot indicator */
/* -------------------------------------------------------------------------- */

export type RiskDotLevel = "low" | "medium" | "high" | "unknown"

export interface RiskDotItem {
  readonly id: string
  readonly label: string
  readonly level: RiskDotLevel
  readonly note?: string
}

export interface RiskDotStripProps {
  readonly items: readonly RiskDotItem[]
  readonly ariaLabel?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLSpanElement>
}

const RISK_DOT_CLASS: Record<RiskDotLevel, string> = {
  low: "bg-primary",
  medium: "bg-chart-4",
  high: "bg-destructive",
  unknown: "bg-muted-foreground/30",
}

const RISK_LEVEL_LABEL: Record<RiskDotLevel, string> = {
  low: "低风险",
  medium: "中风险",
  high: "高风险",
  unknown: "待评估",
}

export function RiskDotStrip({
  items,
  ariaLabel,
  className,
  ref,
}: RiskDotStripProps) {
  const summary = items
    .map((item) => `${item.label}:${RISK_LEVEL_LABEL[item.level]}${item.note ? `(${item.note})` : ""}`)
    .join(" · ")

  return (
    <span
      ref={ref}
      role="img"
      data-slot="risk-dot-strip"
      aria-label={ariaLabel ?? summary}
      title={summary}
      className={cn("inline-flex items-center gap-1 whitespace-nowrap", className)}
    >
      {items.map((item) => (
        <span
          key={item.id}
          data-level={item.level}
          className={cn("size-2 shrink-0 rounded-full", RISK_DOT_CLASS[item.level])}
        />
      ))}
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/* 12. EvalSummaryStrip — compact 3-column independent assessment strip       */
/* -------------------------------------------------------------------------- */

export interface EvalSummaryCell {
  readonly id: string
  readonly label: string
  readonly value: React.ReactNode
  readonly note?: string
}

export interface EvalSummaryStripProps {
  readonly cells: readonly EvalSummaryCell[]
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function EvalSummaryStrip({ cells, className, ref }: EvalSummaryStripProps) {
  if (!cells.length) return null
  return (
    <div
      ref={ref}
      data-slot="eval-summary-strip"
      className={cn(
        "@container/eval grid grid-cols-1 divide-y rounded-lg border bg-card @sm/eval:grid-cols-3 @sm/eval:divide-x @sm/eval:divide-y-0",
        className,
      )}
    >
      {cells.map((cell) => (
        <div key={cell.id} className="flex min-w-0 flex-col gap-1 px-3 py-2.5">
          <span className="text-xs text-muted-foreground">{cell.label}</span>
          <div className="min-w-0 text-sm font-semibold text-foreground">{cell.value}</div>
          {cell.note ? (
            <span className="text-xs leading-snug break-words text-muted-foreground">{cell.note}</span>
          ) : null}
        </div>
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 13. ObjectFinderPopover — Finder sliding-column hierarchical switcher      */
/* -------------------------------------------------------------------------- */

export interface ObjectFinderNode {
  readonly id: string
  readonly label: string
  readonly meta?: string
  readonly isOpen?: boolean
  readonly isActive?: boolean
  readonly children?: readonly ObjectFinderNode[]
}

export interface ObjectFinderPopoverProps {
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly roots: readonly ObjectFinderNode[]
  readonly activeLeafId?: string
  readonly initialDepth?: number
  readonly rootLabel?: string
  readonly emptyText?: string
  readonly footerHint?: string
  readonly onSelectLeaf: (leaf: ObjectFinderNode, options: { newTab: boolean }) => void
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

function findNodePath(
  nodes: readonly ObjectFinderNode[],
  targetId: string | undefined,
): ObjectFinderNode[] {
  if (!targetId) return []
  for (const node of nodes) {
    if (node.id === targetId) return [node]
    if (node.children?.length) {
      const childPath = findNodePath(node.children, targetId)
      if (childPath.length) return [node, ...childPath]
    }
  }
  return []
}

function defaultOpenPath(
  roots: readonly ObjectFinderNode[],
  activeLeafId: string | undefined,
  initialDepth: number,
): ObjectFinderNode[] {
  const found = findNodePath(roots, activeLeafId)
  if (found.length) {
    return initialDepth <= 0 ? found.slice(0, 1) : found.slice(0, Math.min(found.length, initialDepth + 1))
  }
  const first = roots[0]
  return first ? [first] : []
}

export function ObjectFinderPopover({
  open,
  onOpenChange,
  roots,
  activeLeafId,
  initialDepth = 2,
  rootLabel = "全部对象",
  emptyText = "当前课题暂无可切换对象",
  footerHint = "已开对象直切原页签 · ⌘/Ctrl 新开",
  onSelectLeaf,
  className,
  ref,
}: ObjectFinderPopoverProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const colsRef = React.useRef<HTMLDivElement | null>(null)
  const [path, setPath] = React.useState<readonly ObjectFinderNode[]>(() =>
    defaultOpenPath(roots, activeLeafId, initialDepth),
  )
  const [pendingFocus, setPendingFocus] = React.useState<{ col: number; row: number } | null>(null)

  React.useEffect(() => {
    if (!open) return
    const nextPath = defaultOpenPath(roots, activeLeafId, initialDepth)
    setPath(nextPath)
    const nextCols: readonly (readonly ObjectFinderNode[])[] = [
      roots,
      ...nextPath.filter((n) => Boolean(n.children?.length)).map((n) => n.children!),
    ]
    const focusCol = Math.min(Math.max(0, initialDepth), Math.max(0, nextCols.length - 1))
    const colNodes = nextCols[focusCol] ?? []
    const focusRow = Math.max(0, colNodes.findIndex((n) => n.id === nextPath[focusCol]?.id))
    setPendingFocus({ col: focusCol, row: focusRow })
  }, [open, roots, activeLeafId, initialDepth])

  React.useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null
      if (!target) return
      if (containerRef.current?.contains(target)) return
      if ((target as Element).closest?.('[data-slot="breadcrumb"]')) return
      onOpenChange(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onOpenChange(false)
      }
    }
    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open, onOpenChange])

  const columns = React.useMemo<readonly (readonly ObjectFinderNode[])[]>(() => {
    const out: (readonly ObjectFinderNode[])[] = [roots]
    for (const node of path) {
      if (node.children?.length) out.push(node.children)
    }
    return out
  }, [roots, path])

  React.useEffect(() => {
    if (!open || !pendingFocus || !colsRef.current) return
    const colsEl = colsRef.current
    const colEl = colsEl.children[pendingFocus.col] as HTMLElement | undefined
    if (colEl) {
      const left = colEl.offsetLeft
      const right = left + colEl.offsetWidth
      const viewL = colsEl.scrollLeft
      const viewR = viewL + colsEl.clientWidth
      const peek = pendingFocus.col > 0 ? 28 : 0
      if (right > viewR) {
        colsEl.scrollTo?.({ left: right - colsEl.clientWidth, behavior: "smooth" })
      } else if (left < viewL + peek) {
        colsEl.scrollTo?.({ left: Math.max(0, left - peek), behavior: "smooth" })
      }
    }
    const target = colsEl.querySelector<HTMLButtonElement>(
      `[data-finder-col="${pendingFocus.col}"][data-finder-row="${pendingFocus.row}"]`,
    )
    if (target) {
      target.focus({ preventScroll: true })
    }
    setPendingFocus(null)
  }, [open, pendingFocus, columns])

  if (!open) return null

  const setMergedRef = (el: HTMLDivElement | null) => {
    containerRef.current = el
    if (typeof ref === "function") ref(el)
    else if (ref) ref.current = el
  }

  return (
    <div
      ref={setMergedRef}
      role="dialog"
      aria-label="对象分层切换器"
      data-slot="object-finder-popover"
      className={cn(
        "absolute inset-x-3 top-10 z-40 flex min-w-0 flex-col overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-1.5 border-b bg-muted/40 px-2 py-1.5">
        <button
          type="button"
          disabled={!path.length}
          aria-label="返回上一级"
          onClick={() => {
            const next = path.slice(0, -1)
            setPath(next)
            setPendingFocus({ col: Math.max(0, next.length - 1), row: 0 })
          }}
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeftIcon className="size-3.5" aria-hidden />
        </button>
        <nav aria-label="当前目录" className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-xs">
          <button
            type="button"
            onClick={() => {
              setPath([])
              setPendingFocus({ col: 0, row: 0 })
            }}
            className={cn(
              "shrink-0 cursor-pointer rounded-sm px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground",
              path.length === 0 ? "font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            {rootLabel}
          </button>
          {path.map((node, index) => (
            <React.Fragment key={node.id}>
              <span aria-hidden className="text-muted-foreground/60">/</span>
              <button
                type="button"
                onClick={() => {
                  setPath(path.slice(0, index + 1))
                  setPendingFocus({ col: index, row: 0 })
                }}
                className={cn(
                  "max-w-36 shrink-0 cursor-pointer truncate rounded-sm px-1 py-0.5 transition-colors hover:bg-accent hover:text-foreground",
                  index === path.length - 1 ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                {node.label}
              </button>
            </React.Fragment>
          ))}
        </nav>
      </div>

      {!roots.length ? (
        <div className="px-4 py-6 text-center text-xs text-muted-foreground">{emptyText}</div>
      ) : (
        <div
          ref={colsRef}
          className="flex min-w-0 divide-x overflow-x-auto bg-popover"
        >
          {columns.map((nodes, colIdx) => {
            const selectedId = path[colIdx]?.id
            return (
              <ul
                key={colIdx === 0 ? "root" : path[colIdx - 1]?.id ?? colIdx}
                role="listbox"
                aria-label={`第 ${colIdx + 1} 级对象列表`}
                className="flex max-h-64 w-40 shrink-0 flex-col gap-0.5 overflow-y-auto p-1"
              >
                {nodes.map((node, rowIdx) => {
                  const hasChildren = Boolean(node.children?.length)
                  const isSelected = node.id === selectedId || (!hasChildren && node.id === activeLeafId)
                  return (
                    <li key={node.id} role="presentation">
                      <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-finder-col={colIdx}
                        data-finder-row={rowIdx}
                        tabIndex={isSelected || (!selectedId && rowIdx === 0) ? 0 : -1}
                        onClick={(event) => {
                          if (hasChildren) {
                            const nextPath = [...path.slice(0, colIdx), node]
                            setPath(nextPath)
                            setPendingFocus({ col: colIdx + 1, row: 0 })
                          } else {
                            onSelectLeaf(node, { newTab: event.metaKey || event.ctrlKey })
                            onOpenChange(false)
                          }
                        }}
                        onKeyDown={(event) => {
                          if (event.key === "ArrowDown" && rowIdx < nodes.length - 1) {
                            event.preventDefault()
                            const nextNode = nodes[rowIdx + 1]!
                            setPath([...path.slice(0, colIdx), nextNode])
                            setPendingFocus({ col: colIdx, row: rowIdx + 1 })
                          } else if (event.key === "ArrowUp" && rowIdx > 0) {
                            event.preventDefault()
                            const prevNode = nodes[rowIdx - 1]!
                            setPath([...path.slice(0, colIdx), prevNode])
                            setPendingFocus({ col: colIdx, row: rowIdx - 1 })
                          } else if (event.key === "ArrowRight" && hasChildren && node.children?.length) {
                            event.preventDefault()
                            setPath([...path.slice(0, colIdx), node, node.children[0]!])
                            setPendingFocus({ col: colIdx + 1, row: 0 })
                          } else if (event.key === "ArrowLeft" && colIdx > 0) {
                            event.preventDefault()
                            const parentNode = path[colIdx - 1]
                            const parentCol = columns[colIdx - 1] ?? []
                            const parentRow = Math.max(0, parentCol.findIndex((item) => item.id === parentNode?.id))
                            setPath(path.slice(0, colIdx))
                            setPendingFocus({ col: colIdx - 1, row: parentRow })
                          } else if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            if (hasChildren && node.children?.length) {
                              setPath([...path.slice(0, colIdx), node, node.children[0]!])
                              setPendingFocus({ col: colIdx + 1, row: 0 })
                            } else {
                              onSelectLeaf(node, { newTab: event.metaKey || event.ctrlKey })
                              onOpenChange(false)
                            }
                          }
                        }}
                        className={cn(
                          "flex w-full cursor-pointer items-center justify-between gap-1.5 rounded-md px-2 py-1.5 text-left text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                          isSelected
                            ? "bg-accent font-medium text-accent-foreground"
                            : "text-foreground hover:bg-muted/60",
                        )}
                      >
                        <span className="flex min-w-0 flex-1 items-center gap-1.5">
                          {!hasChildren && node.isOpen ? (
                            <span
                              aria-label="已打开"
                              title="已打开"
                              className="size-1.5 shrink-0 rounded-full bg-primary"
                            />
                          ) : null}
                          <span className="min-w-0 truncate" title={node.label}>
                            {node.label}
                          </span>
                        </span>
                        {hasChildren ? (
                          <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                            {node.meta ? <span className="font-mono text-xs tabular-nums">{node.meta}</span> : null}
                            <ChevronRightIcon className="size-3" aria-hidden />
                          </span>
                        ) : node.meta ? (
                          <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                            {node.meta}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )
          })}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t bg-muted/30 px-2.5 py-1.5 text-xs text-muted-foreground">
        <span className="truncate">{footerHint}</span>
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs">
          <kbd className="rounded border bg-background px-1">↑↓←→</kbd>
          <kbd className="rounded border bg-background px-1">↵</kbd>
        </span>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 14. ResultCarousel — thumbnail-strip linked Figure/Table carousel          */
/* -------------------------------------------------------------------------- */

export interface ResultCarouselItem {
  readonly id: string
  readonly kind: "figure" | "table"
  readonly title: string
  readonly shortTitle?: string
  readonly objectId?: string
  readonly versionLabel?: string
  readonly caption?: string
  readonly stale?: boolean
  readonly preview: React.ReactNode
  readonly thumbnail?: React.ReactNode
}

export interface ResultCarouselProps {
  readonly label?: string
  readonly items: readonly ResultCarouselItem[]
  readonly activeId?: string
  readonly onActiveChange?: (id: string) => void
  readonly onOpenObject?: (item: ResultCarouselItem) => void
  readonly headerActions?: React.ReactNode
  readonly emptyText?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function ResultCarousel({
  label = "关联结果图与表",
  items,
  activeId,
  onActiveChange,
  onOpenObject,
  headerActions,
  emptyText = "尚未关联结果图或表格对象。",
  className,
  ref,
}: ResultCarouselProps) {
  const [internalIndex, setInternalIndex] = React.useState(0)
  const trackRef = React.useRef<HTMLDivElement>(null)

  const controlledIndex =
    activeId !== undefined ? items.findIndex((item) => item.id === activeId) : -1
  const activeIndex =
    controlledIndex >= 0
      ? controlledIndex
      : Math.min(internalIndex, Math.max(0, items.length - 1))

  const goTo = React.useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(next, items.length - 1))
      const item = items[clamped]
      if (!item) return
      if (activeId === undefined) setInternalIndex(clamped)
      onActiveChange?.(item.id)
      const track = trackRef.current
      const slide = track?.children[clamped] as HTMLElement | undefined
      if (track && slide) {
        const reduce =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        track.scrollTo({ left: slide.offsetLeft, behavior: reduce ? "auto" : "smooth" })
      }
    },
    [items, activeId, onActiveChange],
  )

  if (!items.length) {
    return (
      <div
        ref={ref}
        data-slot="result-carousel"
        className={cn("rounded-lg border border-dashed px-4 py-6 text-center text-xs text-muted-foreground", className)}
      >
        {emptyText}
      </div>
    )
  }

  return (
    <section ref={ref} data-slot="result-carousel" aria-label={label} className={cn("flex min-w-0 flex-col gap-2.5", className)}>
      <div className="flex items-center justify-between gap-2 border-b pb-1.5">
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <span>{label}</span>
          <span className="font-mono tabular-nums">{items.length}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {items.length > 1 ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={activeIndex <= 0}
                aria-label="上一张结果"
                onClick={() => goTo(activeIndex - 1)}
              >
                <ChevronLeftIcon aria-hidden />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-xs"
                disabled={activeIndex >= items.length - 1}
                aria-label="下一张结果"
                onClick={() => goTo(activeIndex + 1)}
              >
                <ChevronRightIcon aria-hidden />
              </Button>
            </>
          ) : null}
          {headerActions}
        </div>
      </div>

      <div
        ref={trackRef}
        data-slot="result-carousel-track"
        tabIndex={0}
        aria-roledescription="carousel"
        className="flex w-full snap-x snap-mandatory overflow-x-auto rounded-lg border bg-card [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role="group"
            aria-roledescription="slide"
            className="flex w-full shrink-0 snap-start flex-col gap-2 p-3"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <Badge variant={item.stale ? "destructive" : "secondary"}>
                {item.kind === "figure" ? (item.stale ? "图表 · 待刷新" : "图表") : item.stale ? "表格 · 待刷新" : "表格"}
              </Badge>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground" title={item.title}>
                {item.title}
              </span>
              {onOpenObject ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onOpenObject(item)}
                >
                  {item.kind === "figure" ? "打开图表" : "打开表格"}
                  <ArrowUpRightIcon aria-hidden />
                </Button>
              ) : null}
            </div>
            <div className="min-w-0 overflow-hidden rounded-md border bg-background p-2">
              {item.preview}
            </div>
            {item.caption ? (
              <p className="text-xs leading-relaxed text-muted-foreground">{item.caption}</p>
            ) : null}
          </div>
        ))}
      </div>

      {items.length > 1 ? (
        <div
          role="group"
          aria-label="点击缩略图直接跳转到对应图表或表格对象"
          className="grid grid-cols-3 gap-1.5"
        >
          {items.map((item, idx) => {
            const current = idx === activeIndex
            return (
              <button
                key={item.id}
                type="button"
                aria-current={current ? "true" : undefined}
                title={onOpenObject ? `点击直跳「${item.title}」` : item.title}
                onMouseEnter={() => goTo(idx)}
                onFocus={() => goTo(idx)}
                onClick={() => {
                  goTo(idx)
                  onOpenObject?.(item)
                }}
                className={cn(
                  "flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg border bg-card p-1.5 text-left transition-colors hover:border-foreground/40 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  current && "border-foreground ring-1 ring-foreground",
                )}
              >
                <div className="flex h-9 w-full items-center justify-center overflow-hidden rounded border bg-background p-1">
                  {item.thumbnail ?? item.preview}
                </div>
                <span className="truncate text-xs font-medium text-foreground">
                  {item.shortTitle ?? item.title}
                </span>
                <span className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                  <span>{item.kind === "figure" ? "图表" : "表格"}</span>
                  {onOpenObject ? <span aria-hidden>直跳 ↗</span> : null}
                </span>
              </button>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* 15. ExperimentTerminalPanel — object-bound live experiment stdout stream   */
/* -------------------------------------------------------------------------- */

export interface ExperimentLiveRunLog {
  readonly runId: string
  readonly label: string
  readonly logPath: string
  readonly meta?: string
  readonly lines: readonly string[]
  readonly status?: "running" | "completed" | "failed"
  readonly abortable?: boolean
}

export interface ExperimentTerminalPanelProps {
  readonly runs: readonly ExperimentLiveRunLog[]
  readonly activeRunId?: string
  readonly onActiveRunChange?: (runId: string) => void
  readonly onAbortRun?: (run: ExperimentLiveRunLog) => void
  readonly onDiagnoseRun?: (run: ExperimentLiveRunLog) => void
  readonly heading?: string
  readonly bindingHint?: string
  readonly footerNote?: string
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function ExperimentTerminalPanel({
  runs,
  activeRunId,
  onActiveRunChange,
  onAbortRun,
  onDiagnoseRun,
  heading = "运行中实验终端",
  bindingHint = "仅显式绑定本实验的 run",
  footerNote = "stdout/stderr 经受管进程直写对象目录，重启不丢",
  className,
  ref,
}: ExperimentTerminalPanelProps) {
  const [internalId, setInternalId] = React.useState(runs[0]?.runId ?? "")
  const [paused, setPaused] = React.useState(false)
  const preRef = React.useRef<HTMLPreElement>(null)

  const current =
    runs.find((run) => run.runId === (activeRunId ?? internalId)) ?? runs[0]

  React.useEffect(() => {
    if (paused || !preRef.current) return
    preRef.current.scrollTop = preRef.current.scrollHeight
  }, [current?.lines, paused])

  if (!current) return null

  return (
    <section ref={ref} data-slot="experiment-terminal-panel" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2 border-b pb-1.5">
        <span className="text-xs font-medium text-muted-foreground">{heading}</span>
        <span className="text-xs text-muted-foreground">{bindingHint}</span>
      </div>
      <div className="flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card">
        <div className="flex flex-wrap items-center gap-1.5 border-b bg-muted/50 px-2.5 py-1.5">
          <div role="tablist" aria-label="切换运行中实验终端" className="flex min-w-0 flex-wrap items-center gap-1">
            {runs.map((run) => {
              const selected = run.runId === current.runId
              return (
                <button
                  key={run.runId}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    if (activeRunId === undefined) setInternalId(run.runId)
                    onActiveRunChange?.(run.runId)
                  }}
                  className={cn(
                    "inline-flex h-6 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {run.status !== "completed" && run.status !== "failed" ? (
                    <span
                      aria-hidden
                      className="size-1.5 shrink-0 rounded-full bg-primary animate-pulse motion-reduce:animate-none"
                    />
                  ) : null}
                  <span>{run.label}</span>
                </button>
              )
            })}
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              aria-pressed={paused}
              onClick={() => setPaused((prev) => !prev)}
            >
              {paused ? "恢复滚底" : "暂停滚底"}
            </Button>
            {onAbortRun && current.abortable !== false ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => onAbortRun(current)}
              >
                请求中止
              </Button>
            ) : null}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-b bg-foreground/95 px-2.5 py-1 font-mono text-xs text-background/75 dark:bg-muted dark:text-muted-foreground">
          <span className="min-w-0 truncate">{current.logPath}</span>
          {current.meta ? <span className="shrink-0 tabular-nums">{current.meta}</span> : null}
        </div>
        <pre
          ref={preRef}
          className="max-h-40 overflow-auto bg-foreground px-2.5 py-2 font-mono text-xs leading-relaxed whitespace-pre text-background/90 dark:bg-background dark:text-foreground"
        >
          {current.lines.join("\n")}
        </pre>
        <div className="flex items-center justify-between gap-2 border-t bg-card px-2.5 py-1.5 text-xs text-muted-foreground">
          <span className="min-w-0 truncate">{footerNote}</span>
          {onDiagnoseRun ? (
            <Button type="button" variant="ghost" size="xs" onClick={() => onDiagnoseRun(current)}>
              问小准诊断
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* 16. ProtocolMetaBar — single-row ~28px lock & lineage header above MD      */
/* -------------------------------------------------------------------------- */

export interface ProtocolMetaBarProps {
  readonly locked: boolean
  readonly lockedLabel?: string
  readonly unlockedLabel?: string
  readonly sourceLink?: React.ReactNode
  readonly action?: React.ReactNode
  readonly className?: string
  readonly ref?: React.Ref<HTMLDivElement>
}

export function ProtocolMetaBar({
  locked,
  lockedLabel = "已锁板",
  unlockedLabel = "未锁板",
  sourceLink,
  action,
  className,
  ref,
}: ProtocolMetaBarProps) {
  return (
    <div
      ref={ref}
      data-slot="protocol-meta-bar"
      className={cn(
        "flex min-h-7 min-w-0 items-center gap-2 border-b pb-2 text-xs text-muted-foreground",
        className,
      )}
    >
      <span className="inline-flex shrink-0 items-center gap-1.5 font-medium text-foreground">
        <span
          aria-hidden
          className={cn(
            "size-1.5 shrink-0 rounded-full",
            locked ? "bg-primary" : "bg-destructive",
          )}
        />
        <span>{locked ? lockedLabel : unlockedLabel}</span>
      </span>
      {sourceLink ? <span className="min-w-0 truncate">{sourceLink}</span> : null}
      {action ? <div className="ms-auto flex shrink-0 items-center">{action}</div> : null}
    </div>
  )
}
