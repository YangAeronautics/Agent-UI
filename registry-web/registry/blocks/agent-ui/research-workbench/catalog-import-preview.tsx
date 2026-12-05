"use client"

import { Button } from "@/registry/ui/button"
import { selectedImportIds, type CatalogImportPlan } from "@/registry/lib/catalog-import-plan"

export type CatalogImportPreviewProps = {
  source: string
  onSourceChange: (source: string) => void
  onPreview: (source: string) => void
  plan: CatalogImportPlan | null
  selectedIds: readonly string[]
  onSelectionChange: (ids: string[]) => void
  onConfirm: (planId: string, ids: string[]) => void
  pending?: boolean
  message?: string
  error?: string
}

const changes = { add: "新增", update: "更新", unchanged: "无变化", blocked: "拒收" } as const

export function CatalogImportPreview({ source, onSourceChange, onPreview, plan, selectedIds, onSelectionChange, onConfirm, pending, message, error }: CatalogImportPreviewProps) {
  const current = plan?.source === source.trim() ? plan : null
  const selected = current ? selectedImportIds(current, selectedIds) : []
  return (
    <section data-slot="catalog-import-preview" className="grid min-w-0 gap-4 rounded-xl border bg-card p-4 text-card-foreground" aria-busy={pending}>
      <form className="flex flex-wrap items-end gap-2" onSubmit={event => { event.preventDefault(); if (source.trim() && !pending) onPreview(source.trim()) }}>
        <label className="grid min-w-0 flex-1 gap-1 text-sm font-medium">导入来源
          <input className="rounded-md border bg-background px-3 py-2 text-sm" placeholder="本地目录或仓库地址" value={source} disabled={pending} onChange={event => onSourceChange(event.target.value)} />
        </label>
        <Button type="submit" variant="outline" disabled={!source.trim() || pending}>生成预览</Button>
      </form>
      {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {current && <>
        <header className="grid gap-1">
          <h3 className="font-medium">核对导入内容</h3>
          <p className="break-all text-xs text-muted-foreground">{current.source} · <code>{current.commit}</code> · {current.license}</p>
        </header>
        {current.items.length === 0 && <p className="text-sm text-muted-foreground">该来源没有可导入的项目。</p>}
        <ul className="grid gap-2">
          {current.items.map(item => <li key={item.id} className="grid gap-1 rounded-lg border p-3">
            <label className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={selected.includes(item.id)} disabled={pending || item.change === "blocked" || item.change === "unchanged"} onChange={e => onSelectionChange(e.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))} />
              <span className="truncate">{item.name}</span><span className="ml-auto shrink-0 text-xs text-muted-foreground">{item.kind === "skill" ? "技能" : "智能体"} · {changes[item.change]}</span>
            </label>
            <code className="break-all text-xs text-muted-foreground">{item.sourcePath}</code>
            {item.warnings.map((warning, index) => <p key={index} className="text-xs text-warning">{warning}</p>)}
            {(item.before !== undefined || item.after !== undefined) && <details className="text-sm">
              <summary>查看差异</summary>
              {([["当前", item.before], ["导入后", item.after]] as const).map(([label, text]) => text !== undefined && <div key={label} className="mt-2"><strong>{label}</strong><pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words bg-muted p-2 text-xs">{text}</pre></div>)}
            </details>}
          </li>)}
        </ul>
        <div><Button type="button" disabled={pending || !selected.length} onClick={() => onConfirm(current.id, selected)}>确认导入 <span className="tabular-nums">{selected.length}</span> 项</Button></div>
      </>}
    </section>
  )
}
