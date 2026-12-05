"use client"

import * as React from "react"
import {
  ResearchAgentHub,
  type HubAgent,
  type HubAction,
  type HubCreation,
  type HubDraft,
  type HubPlugin,
  type HubRun,
  type HubRuntime,
  type HubSkill,
} from "@/registry/blocks/agent-ui/research-workbench/research-agent-hub"
import { Button } from "@/registry/ui/button"

const runtimes: HubRuntime[] = [
  { id: "dsh-native", label: "DSH 原生", available: true },
  {
    id: "claude-code",
    label: "Claude Code",
    available: false,
    reason: "演示环境未登录",
  },
  {
    id: "codex",
    label: "Codex",
    available: false,
    reason: "演示环境未安装 CLI",
  },
]
const skills: HubSkill[] = [
  {
    id: "research-lookup",
    label: "research-lookup",
    description: "按主题检索研究论文和公开资料。",
    category: "文献",
    tags: ["检索", "search"],
  },
  {
    id: "citation-audit",
    label: "citation-audit",
    description: "将论点与原文页码逐条核对。",
    category: "文献",
    tags: ["引用", "出处"],
  },
  {
    id: "unit-check",
    label: "unit-check",
    description: "核对物理公式中的单位与量纲。",
    category: "物理",
    dependencies: ["pint"],
    missingDependencies: ["pint"],
  },
]
const plugins: HubPlugin[] = [
  {
    id: "werden-literature",
    label: "werden-literature",
    description: "检索文献与来源审计",
    kind: "plugin",
    status: "ready",
  },
  {
    id: "local-rag",
    label: "local-rag",
    description: "本地索引检索",
    kind: "mcp",
    status: "missing-key",
  },
  {
    id: "experiment-index",
    label: "experiment-index",
    description: "实验归档",
    kind: "mcp",
    status: "offline",
  },
]
const literature: HubAgent = {
  id: "werden-literature",
  name: "文献情报",
  role: "文献检索与出处审计",
  kind: "builtin",
  runtime: "dsh-native",
  prompt:
    "你是严谨的文献情报专家。每条学术结论都要回溯到具体文献及原文页码，分别标注直接证据与推论。",
  skills: ["research-lookup"],
  plugins: ["werden-literature", "local-rag"],
  permissions: { "werden-literature": "allow", "local-rag": "ask" },
  revision: 4,
  tone: 2,
  stats: { tokens: 334000, tasks: 49, demo: true },
}
const blank: HubAgent = {
  id: "",
  name: "",
  role: "",
  kind: "custom",
  runtime: "dsh-native",
  prompt: "",
  skills: [],
  plugins: [],
  permissions: {},
  revision: 1,
}
const initial: HubAgent[] = [
  literature,
  {
    ...blank,
    id: "werden-design",
    name: "实验设计",
    role: "实验方案与量纲核验",
    kind: "builtin",
    prompt: "设计可重复的实验，列出变量和验证标准。",
    tone: 3,
    status: "running",
  },
  {
    ...blank,
    id: "codex-lab",
    name: "Codex 实验助手",
    role: "数值实验与脚本",
    kind: "external",
    runtime: "codex",
    tone: 4,
  },
  {
    ...blank,
    id: "aero-notes",
    name: "气动笔记",
    role: "整理课题笔记",
    tone: 5,
  },
]
const runs: HubRun[] = [
  {
    id: "review",
    date: "12/05",
    title: "乘波体前缘热流文献调研",
    action: "conversation",
  },
  { id: "audit", date: "12/04", title: "核对引用的页级锚点", action: "log" },
]

function downloadAgent(a: HubAgent) {
  const { prompt, ...metadata } = a
  const content = `---\n${JSON.stringify(metadata, null, 2)}\n---\n\n${prompt}\n`
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/markdown;charset=utf-8" }),
  )
  const link = document.createElement("a")
  link.href = url
  link.download = `${a.id}.md`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function TeamHubDemo() {
  const [saved, setSaved] = React.useState(initial)
  const [drafts, setDrafts] = React.useState<Record<string, Partial<HubDraft>>>(
    {},
  )
  const [selectedId, select] = React.useState(literature.id)
  const [detail, setDetail] = React.useState<{
    title: string
    text: string
  } | null>(null)
  const agents = saved.map((a) => ({ ...a, ...drafts[a.id] }))
  const clearDraft = (id: string) =>
    setDrafts((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
  const selectAgent = (id: string) => {
    select(id)
    setDetail(null)
  }
  const create = (data: HubCreation) => {
    const base = agents.find((a) => a.id === data.templateId) ?? blank
    const agent: HubAgent = {
      ...base,
      id: `custom-${crypto.randomUUID()}`,
      name: data.name,
      role: data.role,
      runtime: data.runtime,
      kind: "custom",
      revision: 1,
      isModified: false,
      status: "idle",
      stats: undefined,
    }
    setSaved((prev) => [...prev, agent])
    selectAgent(agent.id)
  }
  const action = (act: HubAction, id: string) => {
    const a = agents.find((x) => x.id === id)
    if (!a) return
    switch (act) {
      case "clone":
        create({
          name: `${a.name} 副本`,
          role: a.role,
          runtime: a.runtime,
          templateId: id,
        })
        break
      case "export":
        downloadAgent(a)
        break
      case "delete":
        if (a.kind === "custom") {
          setSaved((prev) => prev.filter((x) => x.id !== id))
          clearDraft(id)
          selectAgent(literature.id)
        }
        break
      case "reset": {
        const base = initial.find((x) => x.kind === "builtin" && x.id === id)
        if (base) {
          setSaved((prev) =>
            prev.map((x) =>
              x.id === id ? { ...base, revision: x.revision + 1 } : x,
            ),
          )
          clearDraft(id)
        }
        break
      }
      case "chat":
        setDetail({
          title: `${a.name} · 对话预览`,
          text: `本次演示会话绑定已保存的 v${a.revision}。\n\n${saved.find((x) => x.id === id)?.prompt ?? ""}`,
        })
        break
    }
  }
  return (
    <div className="grid min-w-0 gap-2">
      <p className="px-4 pt-2 text-xs text-muted-foreground">
        交互演示 · 配置保存在当前页面，切换成员会保留草稿。
      </p>
      <ResearchAgentHub
        agents={agents}
        selectedId={selectedId}
        onSelect={selectAgent}
        skills={skills}
        plugins={plugins}
        runtimes={runtimes}
        history={selectedId === literature.id ? runs : []}
        packs={[
          {
            id: "literature",
            label: "文献与写作",
            skills: ["research-lookup", "citation-audit"],
          },
          { id: "physics", label: "物理仿真", skills: ["unit-check"] },
        ]}
        saveState={drafts[selectedId] ? "dirty" : "clean"}
        onChange={(id, patch) =>
          setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))
        }
        onSave={(id) => {
          const patch = drafts[id]
          if (!patch) return
          setSaved((prev) =>
            prev.map((x) =>
              x.id === id
                ? { ...x, ...patch, revision: x.revision + 1, isModified: true }
                : x,
            ),
          )
          clearDraft(id)
        }}
        onCreate={create}
        onAction={action}
        onRun={(run) =>
          setDetail({
            title: run.title,
            text:
              run.action === "log"
                ? "演示日志\n已定位引用，完成页码校验。"
                : "演示对话\n已按关键词检索热流研究，并整理候选文献。",
          })
        }
        onSkill={(id) => {
          const s = skills.find((x) => x.id === id)
          if (s)
            setDetail({
              title: `${s.label} / SKILL.md`,
              text: `# ${s.label}\n\n${s.description}\n\n分类：${s.category}\n依赖：${s.dependencies?.join("、") ?? "无"}`,
            })
        }}
        onConfigure={(id) =>
          setDetail({
            title: `${id} · 配置预览`,
            text: "此 MCP 需要在能力库中配置连接凭据。演示页面使用模拟连接状态。",
          })
        }
      />
      {detail && (
        <section
          aria-live="polite"
          className="mx-4 mb-4 grid gap-2 rounded-lg border bg-card p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{detail.title}</h3>
            <Button variant="ghost" size="xs" onClick={() => setDetail(null)}>
              关闭预览
            </Button>
          </div>
          <pre className="whitespace-pre-wrap break-words text-sm">
            {detail.text}
          </pre>
        </section>
      )}
    </div>
  )
}
