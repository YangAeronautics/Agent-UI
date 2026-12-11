"use client"

import * as React from "react"

import { AgentBrandBoard } from "@/registry/blocks/agent/agent-brand-board"
import { AGENT_BRANDS, getAgentBrand } from "@/registry/lib/agent-brands"
import { AgentBrandAvatar } from "@/registry/ui/agent-brand-avatar"
import { AgentBrandChip } from "@/registry/ui/agent-brand-chip"
import { AgentBrandRow } from "@/registry/ui/agent-brand-row"
import { AgentLogoGrid } from "@/registry/ui/agent-logo-grid"
import { AgentLogoStack } from "@/registry/ui/agent-logo-stack"
import { AgentMark } from "@/registry/ui/agent-mark"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry, SingleComponentItem } from "./types"

const FEATURED = ["claude", "codex", "antigravity", "cursor", "qwen", "cline"].map((id) =>
  getAgentBrand(id)
)

function MarkDemo() {
  const sizes = ["xs", "sm", "md", "lg", "xl"] as const
  return (
    <div className="flex w-full max-w-64 flex-col gap-3">
      <div className="flex items-end gap-2">
        {sizes.map((size, index) => (
          <AgentMark key={size} brand={FEATURED[index] ?? FEATURED[0]} size={size} />
        ))}
      </div>
      <div className="flex items-center gap-3 text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <AgentMark brand="goose" size="md" tone="mono" />
          <span className="text-xs">单色变体</span>
        </span>
        <span className="flex items-center gap-1.5">
          <AgentMark brand="legacy-client" size="md" />
          <span className="text-xs">未知品牌回退（?）</span>
        </span>
      </div>
    </div>
  )
}

function AvatarDemo() {
  const statuses = ["running", "waiting", "idle", "error"] as const
  const labels = ["运行中", "等待中", "空闲", "出错"]
  return (
    <div className="flex w-full max-w-64 flex-col gap-2.5">
      {statuses.map((status, index) => (
        <AgentBrandAvatar
          key={status}
          brand={FEATURED[index] ?? FEATURED[0]}
          status={status}
          meta={`${labels[index] ?? "空闲"} · claude-4.5`}
        />
      ))}
    </div>
  )
}

function StackDemo() {
  return (
    <div className="flex w-full max-w-64 flex-col gap-3">
      {[2, 5, 8].map((count) => (
        <div key={count} className="flex items-center justify-between gap-2">
          <AgentLogoStack brands={AGENT_BRANDS.slice(0, count)} max={4} />
          <span className="text-xs text-muted-foreground tabular-nums">{count} 个</span>
        </div>
      ))}
    </div>
  )
}

function GridDemo() {
  const [selectedId, setSelectedId] = React.useState<string | null>("claude")
  return (
    <div className="flex w-full max-w-64 flex-col gap-2">
      <AgentLogoGrid
        brands={AGENT_BRANDS.slice(0, 12)}
        selectedId={selectedId}
        onSelect={(brand) => setSelectedId(brand.id)}
        columns={3}
        searchable
        markSize="md"
      />
      <p className="truncate text-xs text-muted-foreground">
        已选：{selectedId ?? "无"}
      </p>
    </div>
  )
}

function ChipDemo() {
  return (
    <div className="flex w-full max-w-64 flex-col items-start gap-2">
      <AgentBrandChip brand="claude" model="sonnet-4.5" />
      <AgentBrandChip brand="codex" variant="soft" size="md" model="gpt-5.1" />
      <AgentBrandChip brand="antigravity" variant="ghost" size="xs" />
      <AgentBrandChip brand="qwen" model="qwen3-coder" />
    </div>
  )
}

function RowDemo() {
  const [selectedId, setSelectedId] = React.useState("claude")
  return (
    <div className="flex w-full max-w-64 flex-col gap-2">
      {["claude", "codex"].map((id) => (
        <AgentBrandRow
          key={id}
          brand={id}
          model={id === "claude" ? "claude-4.5-sonnet" : "gpt-5.1-codex"}
          status={id === "claude" ? "running" : "waiting"}
          meta={id === "claude" ? "12 个会话 · 3 分钟前" : "4 个会话 · 1 小时前"}
          selected={selectedId === id}
          onSelect={(brand) => setSelectedId(brand.id)}
          actions={
            <Button
              type="button"
              size="xs"
              variant={selectedId === id ? "secondary" : "ghost"}
              onClick={() => setSelectedId(id)}
            >
              {selectedId === id ? "当前" : "切换"}
            </Button>
          }
        />
      ))}
    </div>
  )
}

function BoardDemo() {
  const [selectedId, setSelectedId] = React.useState<string | null>("claude")
  return (
    <div className="w-full max-w-3xl">
      <AgentBrandBoard
        selectedId={selectedId}
        onSelect={(brand) => setSelectedId(brand.id)}
        actions={
          <Button size="xs" variant="ghost" onClick={() => setSelectedId(null)}>
            清除选择
          </Button>
        }
      />
    </div>
  )
}

export const BATCH_BRAND_ITEMS: SingleComponentItem[] = [
  {
    id: "agent-mark",
    title: "客户端标记",
    registryName: "agent-mark",
    category: "agent",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/ui/agent-mark.tsx",
    description:
      "几何轮廓 + 单字标记，内置 36 个客户端的官方图形（LobeHub MIT / 各所有者，见归属说明），未知 id 退回自绘单字；logoSrc 可随时覆盖。",
    keywords: "agent mark monogram logo 标记 单字 品牌 客户端",
    usageSnippet: `import { AgentMark } from "@/components/ui/agent-mark"

<AgentMark brand="claude" size="md" />`,
    render: () => <MarkDemo />,
  },
  {
    id: "agent-brand-avatar",
    title: "客户端头像",
    registryName: "agent-brand-avatar",
    category: "agent",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/ui/agent-brand-avatar.tsx",
    description:
      "标记 + 在场状态点（运行中/等待/空闲/离线/出错），只有运行中会呼吸且尊重减少动效。",
    keywords: "agent avatar presence status 头像 在场 状态",
    usageSnippet: `import { AgentBrandAvatar } from "@/components/ui/agent-brand-avatar"

<AgentBrandAvatar brand="claude" status="running" meta="claude-4.5" />`,
    render: () => <AvatarDemo />,
  },
  {
    id: "agent-logo-stack",
    title: "重叠标记组",
    registryName: "agent-logo-stack",
    category: "agent",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/ui/agent-logo-stack.tsx",
    description:
      "多客户端重叠成一行，超出 max 折成 +N；整体一个 role=img，无障碍名列出被折叠的名字。",
    keywords: "logo stack overlap 重叠 折叠 客户端",
    usageSnippet: `import { AgentLogoStack } from "@/components/ui/agent-logo-stack"

<AgentLogoStack brands={brands} max={4} />`,
    render: () => <StackDemo />,
  },
  {
    id: "agent-logo-grid",
    title: "客户端选择网格",
    registryName: "agent-logo-grid",
    category: "agent",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/ui/agent-logo-grid.tsx",
    description:
      "可选中的标记网格：容器查询列数、可选搜索（名称/厂牌/别名）、aria-pressed 选中态与空态。",
    keywords: "logo grid select 网格 选择 搜索 客户端",
    usageSnippet: `import { AgentLogoGrid } from "@/components/ui/agent-logo-grid"

<AgentLogoGrid brands={brands} selectedId={id} onSelect={setBrand} columns={4} searchable />`,
    render: () => <GridDemo />,
  },
  {
    id: "agent-brand-chip",
    title: "客户端胶囊",
    registryName: "agent-brand-chip",
    category: "agent",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/ui/agent-brand-chip.tsx",
    description:
      "标记 + 短名 + 可选模型的紧凑胶囊，outline/soft/ghost 三形态、三档尺寸，长名一律截断。",
    keywords: "brand chip tag 胶囊 标签 客户端 模型",
    usageSnippet: `import { AgentBrandChip } from "@/components/ui/agent-brand-chip"

<AgentBrandChip brand="claude" model="sonnet-4.5" />`,
    render: () => <ChipDemo />,
  },
  {
    id: "agent-brand-row",
    title: "客户端行",
    registryName: "agent-brand-row",
    category: "agent",
    sourceOrigin: "custom-fx",
    sourcePath: "registry-web/registry/ui/agent-brand-row.tsx",
    description:
      "完整一行：标记、名字、厂牌与模型、状态与补充说明，受控选中，右侧操作槽不会和选中按钮嵌套。",
    keywords: "brand row 客户端 行 选中 状态 操作槽",
    usageSnippet: `import { AgentBrandRow } from "@/components/ui/agent-brand-row"

<AgentBrandRow brand="claude" status="running" selected onSelect={setBrand} />`,
    render: () => <RowDemo />,
  },
]

export const BATCH_BRAND_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-agent-brand-board",
    group: "L2 · 批量统计组件",
    navTitle: "客户端品牌板",
    title: "客户端品牌板 (Agent Brand Board)",
    badge: "品牌",
    sourceOrigin: "custom-block",
    registryName: "block-agent-brand-board",
    sourcePath: "registry-web/registry/blocks/agent/agent-brand-board.tsx",
    description:
      "36 个客户端的检索面板：搜索名称/厂牌/别名、分类胶囊、网格与列表切换、结果计数与清空；内置官方标记并带归属说明，未收录 id 退回自绘单字，含骨架与空态。",
    keywords: "agent brand board 客户端 品牌 标记 搜索 分类 网格 列表",
    usageSnippet: `import { AgentBrandBoard } from "@/components/blocks/agent/agent-brand-board"

<AgentBrandBoard
  selectedId={brandId}
  onSelect={(brand) => setBrandId(brand.id)}
/>`,
    render: () => <BoardDemo />,
  },
]
