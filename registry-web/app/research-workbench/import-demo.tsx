"use client"

import * as React from "react"
import { CatalogImportPreview } from "@/registry/blocks/agent-ui/research-workbench/catalog-import-preview"
import type { CatalogImportPlan } from "@/registry/lib/catalog-import-plan"

export function ImportDemo() {
  const [source, setSource] = React.useState("示例目录")
  const [plan, setPlan] = React.useState<CatalogImportPlan | null>(null)
  const [selection, setSelection] = React.useState<string[]>([])
  const [message, setMessage] = React.useState("演示模式，仅在页面内预览。")
  return <CatalogImportPreview source={source} plan={plan} selectedIds={selection} message={message}
    onSourceChange={value => { setSource(value); setPlan(null); setSelection([]) }}
    onSelectionChange={setSelection}
    onPreview={value => {
      setSelection([])
      setMessage("请核对版本、来源和差异，再选择导入项。")
      setPlan({ id: "sample", source: value, commit: "本地快照 · 示例", license: "MIT", items: [
        { id: "evidence-check", kind: "skill", name: "文献出处复核", sourcePath: "skills/evidence-check/SKILL.md", change: "update", before: "记录 DOI。", after: "记录 DOI 与原文页码。", warnings: [] },
        { id: "reader", kind: "agent", name: "阅读助手", sourcePath: "agents/reader.md", change: "blocked", warnings: ["存在未映射的权限，需先人工复核。"] },
      ] })
    }}
    onConfirm={(_, ids) => { setMessage(`演示已确认 ${ids.length} 项。`); setPlan(null); setSelection([]) }} />
}
