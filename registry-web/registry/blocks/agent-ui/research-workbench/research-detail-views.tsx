"use client"

import * as React from "react"
import { CheckIcon, CopyIcon, MinusIcon, PlusIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { MarkdownView } from "@/registry/ui/markdown-view"
import type {
  ResearchConclusionRow,
  ResearchDetailTab,
  ResearchNodeKind,
  ResearchNodeState,
  ResearchSourceAnchor,
} from "./research-types"

function precisionLabel(precision: ResearchSourceAnchor["precision"]): string {
  switch (precision) {
    case "block":
      return "块级"
    case "page":
      return "页级"
    case "quote-only":
      return "仅引文"
    case "text-only":
      return "仅文本"
    default: {
      const unreachable: never = precision
      return unreachable
    }
  }
}

function precisionClass(precision: ResearchSourceAnchor["precision"]): string {
  switch (precision) {
    case "block":
      return "bg-success/15 text-success"
    case "page":
      return "bg-info/15 text-foreground"
    case "quote-only":
      return "bg-warning/15 text-foreground"
    case "text-only":
      return "bg-muted text-muted-foreground"
    default: {
      const unreachable: never = precision
      return unreachable
    }
  }
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <Button
      type="button"
      variant="outline"
      size="xs"
      onClick={() => {
        const clipboard = typeof navigator === "undefined" ? undefined : navigator.clipboard
        if (clipboard === undefined) return
        void clipboard.writeText(text).then(
          () => setCopied(true),
          () => setCopied(false)
        )
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? "已复制" : label}
    </Button>
  )
}

function VersionSelect({
  label,
  versions,
  onChange,
}: {
  label: string
  versions: Array<{ id: string; label: string }>
  onChange: (id: string) => void
}) {
  const [value, setValue] = React.useState(versions[0]?.id ?? "")
  if (versions.length === 0) return null
  return (
    <label className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          setValue(event.target.value)
          onChange(event.target.value)
        }}
        className="min-w-0 flex-1 rounded-md border bg-background px-2 py-1 text-sm text-foreground"
      >
        {versions.map((version) => (
          <option key={version.id} value={version.id}>
            {version.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function ConclusionTable({
  rows,
  onOpenAddress,
}: {
  rows: ResearchConclusionRow[]
  onOpenAddress?: (address: string) => void
}) {
  return (
    <div className="@container/compare grid gap-2">
      <div className="hidden text-xs text-muted-foreground @sm/compare:grid @sm/compare:grid-cols-2 @sm/compare:gap-2">
        <span>结论</span>
        <span>原文</span>
      </div>
      {rows.map((row) => (
        <button
          key={row.id}
          type="button"
          onClick={() => onOpenAddress?.(`werden:anchor/${row.anchorId}`)}
          className="grid cursor-pointer gap-2 rounded-lg border bg-card p-3 text-left @sm/compare:grid-cols-2"
        >
          <span className="text-sm">{row.claim}</span>
          <span className="flex min-w-0 flex-col gap-1">
            <span className="text-xs text-muted-foreground italic">“{row.quote}”</span>
            <span className="flex flex-wrap items-center gap-1.5">
              {row.page !== undefined ? (
                <span className="text-xs text-muted-foreground tabular-nums">第 {row.page} 页</span>
              ) : null}
              <span className={cn("rounded-sm px-1.5 py-0.5 text-xs", precisionClass(row.precision))}>
                {precisionLabel(row.precision)}
              </span>
            </span>
          </span>
        </button>
      ))}
    </div>
  )
}

export function PaperDetailView({
  tab,
  onOpenAddress,
}: {
  tab: ResearchDetailTab
  onOpenAddress?: (address: string) => void
}) {
  const bibtex = tab.bibtex ?? tab.citation ?? ""
  if (tab.fullTextAvailable === false) {
    return (
      <div className="flex flex-col gap-4 p-4">
        <PaperHeader tab={tab} bibtex={bibtex} />
        <Empty className="min-h-40 border">
          <EmptyHeader>
            <EmptyTitle>还没有全文</EmptyTitle>
            <EmptyDescription>
              只有题录。结论对照要等全文解析完成后再看。
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }
  return (
    <article data-slot="research-paper-detail" className="flex flex-col gap-4 p-4">
      <PaperHeader tab={tab} bibtex={bibtex} />
      <h3 className="text-sm font-medium">结论与原文对照</h3>
      <ConclusionTable
        rows={tab.conclusions ?? []}
        {...(onOpenAddress ? { onOpenAddress } : {})}
      />
    </article>
  )
}

function PaperHeader({ tab, bibtex }: { tab: ResearchDetailTab; bibtex: string }) {
  return (
    <header className="flex flex-col gap-2">
      <h2 className="text-lg/snug font-semibold tracking-tight">{tab.title}</h2>
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {tab.doi ? <span className="tabular-nums">DOI {tab.doi}</span> : null}
        {tab.arxiv ? <span className="tabular-nums">arXiv {tab.arxiv}</span> : null}
      </div>
      {tab.parseVersions && tab.parseVersions.length > 0 ? (
        <VersionSelect label="解析版本" versions={tab.parseVersions} onChange={() => undefined} />
      ) : null}
      {bibtex.length > 0 ? <CopyButton text={bibtex} label="复制 BibTeX" /> : null}
    </header>
  )
}

export function AnchorDetailView({
  tab,
  onOpenAddress,
}: {
  tab: ResearchDetailTab
  onOpenAddress?: (address: string) => void
}) {
  const rows = tab.conclusions ?? []
  return (
    <article data-slot="research-anchor-detail" className="flex flex-col gap-4 p-4">
      <header className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">出处锚点</span>
        <h2 className="text-lg font-semibold">{tab.title}</h2>
        {tab.sourceLabel ? <p className="text-xs text-muted-foreground">{tab.sourceLabel}</p> : null}
      </header>
      {rows.length === 0 ? (
        <Empty className="min-h-32 border">
          <EmptyHeader>
            <EmptyTitle>这个锚点没有引文</EmptyTitle>
            <EmptyDescription>解析结果里没有对应的原文片段。</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ConclusionTable rows={rows} {...(onOpenAddress ? { onOpenAddress } : {})} />
      )}
    </article>
  )
}

export function SurveyDetailView({
  tab,
  onOpenAddress,
}: {
  tab: ResearchDetailTab
  onOpenAddress?: (address: string) => void
}) {
  const audit = tab.auditStatus ?? "pass"
  return (
    <article data-slot="research-survey-detail" className="flex flex-col gap-4 p-4">
      <div
        data-slot="survey-audit"
        className={cn(
          "rounded-lg px-3 py-2 text-sm",
          audit === "pass" ? "bg-success/15 text-success" : "bg-warning/15 text-foreground"
        )}
      >
        {audit === "pass" ? "出处审计通过" : "UNSOURCED：文中仍有未绑定锚点的判断"}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{tab.title}</h2>
        {tab.reportVersions && tab.reportVersions.length > 0 ? (
          <VersionSelect label="版本" versions={tab.reportVersions} onChange={() => undefined} />
        ) : null}
      </div>
      <MarkdownView source={tab.markdown ?? ""} headingOffset={3} />
      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">参考文献</h3>
        <ul className="flex flex-col gap-1">
          {(tab.references ?? []).map((item, index) => (
            <li key={item.id} className="list-none">
              <button
                type="button"
                onClick={() => onOpenAddress?.(item.address)}
                className="flex w-full cursor-pointer gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-muted"
              >
                <span className="text-muted-foreground tabular-nums">{index + 1}</span>
                <span className="min-w-0 flex-1">{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}

const NODE_KINDS: ResearchNodeKind[] = [
  "survey",
  "idea",
  "experiment",
  "manuscript",
  "patent",
  "deck",
]
const NODE_STATES: ResearchNodeState[] = ["idle", "running", "attention", "done", "failed"]

const KIND_LABEL: Record<ResearchNodeKind, string> = {
  survey: "调研",
  idea: "想法",
  experiment: "实验",
  manuscript: "文稿",
  patent: "专利",
  deck: "幻灯",
}
const STATE_LABEL: Record<ResearchNodeState, string> = {
  idle: "待开始",
  running: "进行中",
  attention: "需处理",
  done: "完成",
  failed: "失败",
}

export function NodeDetailView({
  tab,
  onOpenAddress,
  onContinueSession,
  onStartNodeSession,
}: {
  tab: ResearchDetailTab
  onOpenAddress?: (address: string) => void
  onContinueSession?: (sessionId: string) => void
  onStartNodeSession?: (tabId: string) => void
}) {
  const [kind, setKind] = React.useState<ResearchNodeKind>(tab.nodeKind ?? "survey")
  const [state, setState] = React.useState<ResearchNodeState>(tab.nodeState ?? "idle")
  return (
    <article data-slot="research-node-detail" className="flex flex-col gap-4 p-4">
      <header className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{tab.title}</h2>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              const index = NODE_KINDS.indexOf(kind)
              const next = NODE_KINDS[(index + 1) % NODE_KINDS.length] ?? "survey"
              setKind(next)
            }}
          >
            类型 {KIND_LABEL[kind]}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => {
              const index = NODE_STATES.indexOf(state)
              const next = NODE_STATES[(index + 1) % NODE_STATES.length] ?? "idle"
              setState(next)
            }}
          >
            状态 {STATE_LABEL[state]}
          </Button>
        </div>
      </header>
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium">绑定会话</h3>
          <Button type="button" size="xs" variant="secondary" onClick={() => onStartNodeSession?.(tab.id)}>
            新开
          </Button>
        </div>
        <ul className="flex flex-col gap-1.5">
          {(tab.boundSessions ?? []).map((session) => (
            <li key={session.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2">
              <span className="min-w-0">
                <span className="block truncate text-sm">{session.title}</span>
                <span className="text-xs text-muted-foreground">{session.updatedLabel}</span>
              </span>
              <Button type="button" size="xs" variant="outline" onClick={() => onContinueSession?.(session.id)}>
                续接
              </Button>
            </li>
          ))}
        </ul>
      </section>
      <EdgeList
        title="关联产物"
        items={(tab.linkedArtifacts ?? []).map((item) => ({
          id: item.id,
          title: item.title,
          address: item.address ?? `werden:survey/${item.id}`,
        }))}
        {...(onOpenAddress ? { onOpenAddress } : {})}
      />
      <EdgeList title="上游" items={tab.upstream ?? []} {...(onOpenAddress ? { onOpenAddress } : {})} />
      <EdgeList title="下游" items={tab.downstream ?? []} {...(onOpenAddress ? { onOpenAddress } : {})} />
    </article>
  )
}

function EdgeList({
  title,
  items,
  onOpenAddress,
}: {
  title: string
  items: Array<{ id: string; title: string; address: string }>
  onOpenAddress?: (address: string) => void
}) {
  if (items.length === 0) return null
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onOpenAddress?.(item.address)}
              className="w-full cursor-pointer rounded-md px-2 py-1 text-left text-sm hover:bg-muted"
            >
              {item.title}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function MaterialDetailView({
  tab,
  onOpenAddress,
  onImitateMaterial,
  onPinMaterial,
}: {
  tab: ResearchDetailTab
  onOpenAddress?: (address: string) => void
  onImitateMaterial?: (tabId: string) => void
  onPinMaterial?: (tabId: string) => void
}) {
  const [zoom, setZoom] = React.useState(1)
  return (
    <article data-slot="research-material-detail" className="flex flex-col gap-4 p-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{tab.title}</h2>
          {tab.materialPage !== undefined ? (
            <button
              type="button"
              className="text-xs text-primary tabular-nums"
              onClick={() => {
                if (tab.paperAddress) onOpenAddress?.(tab.paperAddress)
              }}
            >
              来源第 {tab.materialPage} 页
            </button>
          ) : null}
        </div>
        <div className="flex items-center gap-1">
          <Button type="button" size="icon-xs" variant="outline" aria-label="缩小" onClick={() => setZoom((value) => Math.max(1, value - 0.25))}>
            <MinusIcon />
          </Button>
          <span className="w-10 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button type="button" size="icon-xs" variant="outline" aria-label="放大" onClick={() => setZoom((value) => Math.min(2, value + 0.25))}>
            <PlusIcon />
          </Button>
        </div>
      </header>
      <div className="overflow-auto rounded-xl border bg-muted p-4 dark:bg-card">
        <div className="origin-top-left" style={{ transform: `scale(${zoom})` }}>
          {tab.imageSrc ? (
            <img src={tab.imageSrc} alt={tab.title} className="max-w-full rounded-md bg-card" />
          ) : (
            <div className="flex h-40 w-full items-end gap-2 rounded-md bg-card p-4 text-foreground">
              <span className="h-10 w-4 rounded-sm bg-muted" />
              <span className="h-16 w-4 rounded-sm bg-muted" />
              <span className="h-24 w-4 rounded-sm bg-primary/40" />
              <span className="h-14 w-4 rounded-sm bg-muted" />
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(tab.materialTags ?? []).map((tag) => (
          <span key={tag} className="rounded-full bg-muted px-2 py-0.5 text-xs">
            {tag}
          </span>
        ))}
      </div>
      <section className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">已引用课题</h3>
        <ul>
          {(tab.citedTopics ?? []).map((topic) => (
            <li key={topic.id} className="text-sm text-muted-foreground">
              {topic.title}
            </li>
          ))}
        </ul>
      </section>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => onImitateMaterial?.(tab.id)}>
          仿作进入对话
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => onPinMaterial?.(tab.id)}>
          钉入当前课题
        </Button>
      </div>
    </article>
  )
}
