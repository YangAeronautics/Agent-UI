"use client"

import * as React from "react"

import { AccountCard, type AccountSummary } from "@/registry/blocks/agent/account-card"
import {
  AgentPermissionRow,
  type PermissionLevel,
} from "@/registry/blocks/agent/agent-permission-row"
import {
  AgentSwitchRow,
  type AgentSwitchAgent,
} from "@/registry/blocks/agent/agent-switch-row"
import {
  ModelPickerRow,
  type ModelOptionGroup,
} from "@/registry/blocks/agent/model-picker-row"
import {
  ProviderAllowanceRow,
  type AllowanceWindowItem,
} from "@/registry/blocks/agent/provider-allowance-row"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

const AGENTS: AgentSwitchAgent[] = [
  {
    id: "builder",
    name: "Builder",
    initials: "BD",
    model: "claude-4.5-sonnet",
    effort: "high · 32k",
    status: "active",
    context: "ShadcnUI · registry-web 工作区",
  },
  {
    id: "reviewer",
    name: "Reviewer",
    initials: "RV",
    model: "gpt-5.1-codex",
    effort: "medium",
    status: "standby",
    context: "ShadcnUI · 只读复核",
  },
]

const MODEL_GROUPS: ModelOptionGroup[] = [
  {
    id: "anthropic",
    label: "Anthropic",
    options: [
      {
        id: "claude-4.5-sonnet",
        label: "Claude 4.5 Sonnet",
        description: "anthropic · 直连 · 200k",
        recommended: true,
      },
      {
        id: "claude-4.5-haiku",
        label: "Claude 4.5 Haiku",
        description: "低延迟档 · 200k",
      },
      {
        id: "claude-4.1-opus",
        label: "Claude 4.1 Opus",
        description: "anthropic · 直连 · 200k",
        disabled: true,
        disabledReason: "本月配额已用尽，8 月 3 日恢复",
      },
    ],
  },
  {
    id: "openai",
    label: "OpenAI",
    options: [
      {
        id: "gpt-5.1-codex",
        label: "GPT-5.1 Codex",
        description: "openai · 组织路由 · 400k",
      },
      {
        id: "gpt-5.1-mini",
        label: "GPT-5.1 mini",
        description: "摘要与标题生成 · 128k",
      },
    ],
  },
]

const ACCOUNTS: AccountSummary[] = [
  {
    id: "acct-team",
    name: "Studio Team",
    plan: "Team · 20× 席位",
    email: "ops@studio.dev",
    initials: "ST",
    status: "active",
    balance: {
      amount: 1284.5,
      currency: "USD",
      label: "API 等价余额",
      updatedLabel: "12:04 更新",
    },
    quota: { windowLabel: "本周", usedPercent: 62.4, resetLabel: "周一 00:00" },
  },
  {
    id: "acct-solo",
    name: "Solo Lab",
    plan: "Pro · 月付",
    email: "me@lab.dev",
    initials: "SL",
    status: "past-due",
    balance: { amount: null, currency: "USD", label: "预付余额" },
    quota: { windowLabel: "5 小时", usedPercent: 91.8, resetLabel: "47 分钟后" },
  },
]

const ALLOWANCE_WINDOWS: AllowanceWindowItem[] = [
  {
    id: "w-5h",
    label: "5 小时",
    usedPercent: 74.2,
    amountLabel: "$4.20 / $18.00",
    resetLabel: "2 小时后重置",
  },
  {
    id: "w-week",
    label: "本周",
    usedPercent: 46.5,
    amountLabel: "$38.60 / $83.00",
    resetLabel: "周一 00:00 重置",
  },
  {
    id: "w-month",
    label: "本月",
    usedPercent: 88.9,
    amountLabel: "$310.40 / $349.00",
    resetLabel: "6 天后重置",
  },
]

function AgentSwitchDemo() {
  const [activeId, setActiveId] = React.useState("builder")
  const [loading, setLoading] = React.useState(false)
  const agent = AGENTS.find((item) => item.id === activeId) ?? AGENTS[0]

  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <AgentSwitchRow
        agent={agent ?? null}
        active
        loading={loading}
        onSwitch={(next) => setActiveId(next.id)}
        actions={
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setActiveId((current) => (current === "builder" ? "reviewer" : "builder"))
              setLoading(false)
            }}
          >
            换一个
          </Button>
        }
      />
      <div className="flex items-center gap-1">
        <Button size="xs" variant="ghost" onClick={() => setLoading((value) => !value)}>
          骨架
        </Button>
        <Button size="xs" variant="ghost" onClick={() => setActiveId("reviewer")}>
          Reviewer
        </Button>
      </div>
    </div>
  )
}

function ModelPickerDemo() {
  const [value, setValue] = React.useState<string | null>("claude-4.5-sonnet")
  const [loading, setLoading] = React.useState(false)

  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <ModelPickerRow
        groups={MODEL_GROUPS}
        value={value}
        loading={loading}
        defaultOpen
        onValueChange={(id) => setValue(id)}
        description="选择后立即作用于新会话，已开会话不受影响"
        actions={
          <Button size="xs" variant="ghost" onClick={() => setLoading((next) => !next)}>
            {loading ? "收起骨架" : "骨架"}
          </Button>
        }
      />
      <p className="px-1 text-xs text-muted-foreground">
        当前值：<span className="font-mono">{value ?? "未选择"}</span>
      </p>
    </div>
  )
}

function AccountCardDemo() {
  const [selectedId, setSelectedId] = React.useState("acct-team")
  const [loading, setLoading] = React.useState(false)

  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {ACCOUNTS.map((account) => (
          <AccountCard
            key={account.id}
            account={loading ? null : account}
            loading={loading}
            selected={account.id === selectedId}
            actions={
              <Button
                size="xs"
                variant={account.id === selectedId ? "ghost" : "outline"}
                onClick={() => setSelectedId(account.id)}
                disabled={account.id === selectedId}
              >
                {account.id === selectedId ? "使用中" : "使用"}
              </Button>
            }
          />
        ))}
      </div>
      <div className="flex items-center gap-1">
        <Button size="xs" variant="ghost" onClick={() => setLoading((next) => !next)}>
          骨架
        </Button>
        <span className="text-xs text-muted-foreground">Solo Lab 的余额为 unknown</span>
      </div>
    </div>
  )
}

function AllowanceDemo() {
  const [stale, setStale] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [readAt, setReadAt] = React.useState("12:04")

  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <ProviderAllowanceRow
        provider={{ name: "Anthropic", plan: "Team 套餐 · 直连", initials: "AN" }}
        windows={ALLOWANCE_WINDOWS}
        loading={loading}
        stale={stale}
        lastReadLabel={readAt}
        onRefresh={() => {
          setLoading(true)
          setStale(false)
          setReadAt("12:31")
          window.setTimeout(() => setLoading(false), 420)
        }}
      />
      <div className="flex items-center gap-1">
        <Button size="xs" variant="ghost" onClick={() => setStale((next) => !next)}>
          {stale ? "恢复正常读数" : "设为过期"}
        </Button>
        <Button size="xs" variant="ghost" onClick={() => setLoading((next) => !next)}>
          骨架
        </Button>
      </div>
    </div>
  )
}

function PermissionDemo() {
  const [level, setLevel] = React.useState<PermissionLevel>("auto")

  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <AgentPermissionRow
        value={level}
        onValueChange={(next) => setLevel(next)}
        description="作用于这个 Agent 的所有新会话；已批准的单次操作不受影响"
        actions={
          <Button size="xs" variant="outline">
            应用到全部
          </Button>
        }
      />
      <p className="px-1 text-xs text-muted-foreground">
        受控值：<span className="font-mono">{level}</span>
      </p>
    </div>
  )
}

export const BATCH_A2_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-agent-switch-row",
    group: "L2 · 批量统计组件",
    navTitle: "Agent 切换行",
    title: "Agent 切换行 (Agent Switch Row)",
    badge: "配置",
    sourceOrigin: "custom-block",
    registryName: "block-agent-switch-row",
    sourcePath: "registry-web/registry/blocks/agent/agent-switch-row.tsx",
    description:
      "一行交代 Agent 的头像、当前模型、effort 与运行状态；右侧是纯操作槽，没有操作槽时退化为一个默认切换按钮。含骨架与未选择空态。",
    keywords: "agent switch row 模型 effort 切换 配置 状态",
    usageSnippet: `import { AgentSwitchRow } from "@/components/blocks/agent/agent-switch-row"

<AgentSwitchRow
  agent={{ id, name: "Builder", model: "claude-4.5-sonnet", effort: "high · 32k" }}
  active
  onSwitch={(next) => switchAgent(next.id)}
/>`,
    render: () => <AgentSwitchDemo />,
  },
  {
    id: "block-model-picker-row",
    group: "L2 · 批量统计组件",
    navTitle: "模型选择行",
    title: "模型选择行 (Model Picker Row)",
    badge: "配置",
    sourceOrigin: "custom-block",
    registryName: "block-model-picker-row",
    sourcePath: "registry-web/registry/blocks/agent/model-picker-row.tsx",
    description:
      "受控模型选择：按供应商分组、推荐项带星、禁用项写明原因；触发按钮显示当前模型，Esc 收起列表，选中即回调。",
    keywords: "model picker 模型选择 分组 推荐 禁用 配置",
    usageSnippet: `import { ModelPickerRow } from "@/components/blocks/agent/model-picker-row"

<ModelPickerRow
  groups={[{ id: "anthropic", label: "Anthropic", options: models }]}
  value={model}
  onValueChange={(id) => setModel(id)}
/>`,
    render: () => <ModelPickerDemo />,
  },
  {
    id: "block-account-card",
    group: "L2 · 批量统计组件",
    navTitle: "账户卡",
    title: "账户卡 (Account Card)",
    badge: "配置",
    sourceOrigin: "custom-block",
    registryName: "block-account-card",
    sourcePath: "registry-web/registry/blocks/agent/account-card.tsx",
    description:
      "账户身份卡：头像位、名称、套餐、状态徽标，下面是配额窗口与余额摘要。余额缺失显示破折号而不是 0，选中态用主色描边。",
    keywords: "account card 账户 余额 配额 套餐 状态",
    usageSnippet: `import { AccountCard } from "@/components/blocks/agent/account-card"

<AccountCard
  account={account}
  selected={account.id === activeId}
  actions={<Button size="xs" onClick={use}>使用</Button>}
/>`,
    render: () => <AccountCardDemo />,
  },
  {
    id: "block-provider-allowance-row",
    group: "L2 · 批量统计组件",
    navTitle: "供应商额度行",
    title: "供应商额度行 (Provider Allowance Row)",
    badge: "配置",
    sourceOrigin: "custom-block",
    registryName: "block-provider-allowance-row",
    sourcePath: "registry-web/registry/blocks/agent/provider-allowance-row.tsx",
    description:
      "一个供应商的多条额度窗口并排成行，70%/90% 阈值换色，附已用/上限、重置说明与读取时间；读数过期时描边转警示色。",
    keywords: "provider allowance 供应商 额度 窗口 重置 读取时间",
    usageSnippet: `import { ProviderAllowanceRow } from "@/components/blocks/agent/provider-allowance-row"

<ProviderAllowanceRow
  provider={{ name: "Anthropic", plan: "Team" }}
  windows={windows}
  lastReadLabel="12:04"
  onRefresh={reload}
/>`,
    render: () => <AllowanceDemo />,
  },
  {
    id: "block-agent-permission-row",
    group: "L2 · 批量统计组件",
    navTitle: "权限档位行",
    title: "权限档位行 (Agent Permission Row)",
    badge: "配置",
    sourceOrigin: "custom-block",
    registryName: "block-agent-permission-row",
    sourcePath: "registry-web/registry/blocks/agent/agent-permission-row.tsx",
    description:
      "只读 / 自动 / 完全三档受控切换，风险说明随档位更换，并明确写出会改什么、是否仍需逐次批准；高风险档位不会被弱化成一个小红点。",
    keywords: "permission 权限 只读 自动 完全 风险 批准",
    usageSnippet: `import { AgentPermissionRow } from "@/components/blocks/agent/agent-permission-row"

<AgentPermissionRow
  value={level}
  onValueChange={(next) => setLevel(next)}
  description="作用于这个 Agent 的所有新会话"
/>`,
    render: () => <PermissionDemo />,
  },
]
