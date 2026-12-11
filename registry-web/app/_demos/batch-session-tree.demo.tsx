"use client"

import * as React from "react"

import type { ShowcaseEntry } from "./types"
import { Button } from "@/registry/ui/button"
import { SessionFamilyTree, type SessionFamilyNode } from "@/registry/blocks/session/session-family-tree"
import { SessionTrash, type SessionTrashItem } from "@/registry/blocks/session/session-trash"

/* --- 固定 fixtures：一次批量构建的会话家族 + 回收站 --- */

const FAMILY: SessionFamilyNode[] = [
  {
    id: "root",
    title: "批量统计组件：12 worker 并行构建",
    kind: "root",
    status: "running",
    model: "claude-sonnet-4-5",
    currency: "USD",
    updatedAt: "03:14",
    children: [
      {
        id: "s1",
        title: "会话详情：头部与两张图",
        kind: "session",
        status: "running",
        model: "claude-sonnet-4-5",
        tokens: 386_400,
        cost: 1.24,
        updatedAt: "03:12",
        children: [
          { id: "s1-a", title: "每轮柱状图校验", kind: "subagent", status: "idle", model: "claude-haiku-4-5", tokens: 62_000, cost: 0.19, updatedAt: "02:58" },
          { id: "s1-b", title: "上下文窗口图校验", kind: "subagent", status: "waiting", model: "claude-haiku-4-5", tokens: 41_800, cost: 0.12, updatedAt: "03:06" },
        ],
      },
      {
        id: "s2",
        title: "请求账本：七列与分页",
        kind: "session",
        status: "verifying",
        model: "gpt-5.1-codex",
        tokens: 214_800,
        cost: 0.72,
        updatedAt: "03:09",
        children: [
          { id: "s2-a", title: "类型审计", kind: "subagent", status: "idle", model: "gpt-5.1-codex", tokens: 33_200, cost: 0.11, updatedAt: "03:01" },
        ],
      },
      { id: "review", title: "复核：无障碍与窄容器", kind: "review", status: "idle", model: "claude-sonnet-4-5", tokens: 88_400, cost: 0.31, updatedAt: "03:13" },
    ],
  },
]

const TRASH_SEED: SessionTrashItem[] = [
  { id: "d1", title: "实验：三栏对话布局", agent: "Claude Code", folderPath: "ShadcnUI/playground", deletedAt: "12-10 21:40", tokens: 184_000 },
  { id: "d2", title: "旧的配额卡草稿", agent: "Codex", folderPath: "ShadcnUI/registry-web", deletedAt: "12-09 18:02", tokens: 96_500 },
  { id: "d3", title: "调研：agent 品牌色板", agent: "Antigravity", folderPath: "docs", deletedAt: "12-08 11:27", tokens: 42_300 },
  { id: "d4", title: "一次性抓取脚本调试", agent: "Claude Code", folderPath: "analysis/scripts", deletedAt: "12-05 09:15", sizeLabel: "18.4 K tokens" },
]

function FamilyTreeDemo() {
  const [selected, setSelected] = React.useState("s1")
  const [resumed, setResumed] = React.useState<string | null>(null)
  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <SessionFamilyTree
        nodes={FAMILY}
        selectedId={selected}
        onSelect={setSelected}
        onResume={(id) => setResumed(id)}
        label="会话家族"
      />
      <p className="text-xs text-muted-foreground">
        选中 {selected}，展开箭头或 +N 看子 Agent；方向键 ↑↓ 逐行、←→ 折叠展开，Enter 选中。
        {resumed ? ` 已请求恢复 ${resumed}。` : ""}
      </p>
    </div>
  )
}

function TrashDemo() {
  const [items, setItems] = React.useState<SessionTrashItem[]>(TRASH_SEED)
  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <SessionTrash
        items={items}
        onRestore={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
        onDeleteForever={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
        onEmpty={() => setItems([])}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">永久删除与清空都需要二次确认，Esc 或点开别处即撤销。</p>
        <Button size="xs" variant="outline" onClick={() => setItems(TRASH_SEED)}>
          重置
        </Button>
      </div>
    </div>
  )
}

export const BATCH_SESSION_TREE_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-session-family-tree",
    group: "L2 · 批量统计组件",
    navTitle: "会话家族树",
    title: "会话家族树 (Session Family Tree)",
    sourceOrigin: "custom-block",
    registryName: "block-session-family-tree",
    sourcePath: "registry-web/registry/blocks/session/session-family-tree.tsx",
    description: "父会话 / 子会话 / 子 Agent / 复核的缩进树：默认展开两层、+N 折叠、根节点显示子树合计，选中受控且支持键盘。",
    keywords: "session,family,tree,subagent,review,aggregate,keyboard",
    usageSnippet: `<SessionFamilyTree
  label="会话家族"
  nodes={family}
  selectedId={selected}
  onSelect={setSelected}
  onResume={(id) => resumeSession(id)}
/>`,
    render: () => <FamilyTreeDemo />,
  },
  {
    id: "block-session-trash",
    group: "L2 · 批量统计组件",
    navTitle: "会话回收站",
    title: "会话回收站 (Session Trash)",
    sourceOrigin: "custom-block",
    registryName: "block-session-trash",
    sourcePath: "registry-web/registry/blocks/session/session-trash.tsx",
    description: "已删除会话列表：还原、逐行永久删除与清空回收站，二者均为两步内联确认，Esc/失焦撤销，含空态与骨架。",
    keywords: "session,trash,delete,restore,confirm,recycle",
    usageSnippet: `<SessionTrash
  items={items}
  onRestore={(id) => restore(id)}
  onDeleteForever={(id) => purge(id)}
  onEmpty={() => purgeAll()}
/>`,
    render: () => <TrashDemo />,
  },
]
