"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import {
  RequestDetailCard,
  type RequestDetailItem,
} from "@/registry/blocks/request/request-detail-card"
import {
  REQUEST_FILTER_DEFAULTS,
  RequestFilterBar,
  type RequestFilterOption,
  type RequestFilterValue,
} from "@/registry/blocks/request/request-filter-bar"
import {
  RequestLedgerTable,
  type RequestLedgerItem,
} from "@/registry/blocks/request/request-ledger-table"
import { RequestRow } from "@/registry/blocks/request/request-row"
import {
  REQUEST_STATUS_ORDER,
  RequestStatusChip,
} from "@/registry/blocks/request/request-status-chip"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

/* 固定 fixtures：时间戳、token 与成本全部写死，刷新不变，便于视觉回归比对 */
const LEDGER: RequestLedgerItem[] = [
  {
    id: "req_01HZX4M2Q8",
    timestamp: "2026-03-12T09:41:07Z",
    agent: "builder-9",
    model: "claude-sonnet-4.5",
    tokens: { input: 18420, output: 3120, cacheRead: 9600, cacheWrite: 1240 },
    cost: 0.0864,
    status: "success",
    durationMs: 2840,
  },
  {
    id: "req_01HZX4M3A1",
    timestamp: "2026-03-12T09:42:33Z",
    agent: "researcher",
    model: "gpt-5.2",
    tokens: { input: 62400, output: 8120, cacheRead: 24800 },
    cost: 0.4128,
    status: "success",
    durationMs: 6120,
  },
  {
    id: "req_01HZX4M4B7",
    timestamp: "2026-03-12T09:43:12Z",
    agent: "builder-9",
    model: "claude-sonnet-4.5",
    tokens: { input: 9210, output: 640, cacheRead: 6800, cacheWrite: 2100 },
    cost: 0.0381,
    status: "retry",
    durationMs: 1240,
    retries: 2,
  },
  {
    id: "req_01HZX4M5C2",
    timestamp: "2026-03-12T09:44:58Z",
    agent: "integrator",
    model: "gemini-3-pro",
    tokens: { input: 134800, output: 15600, cacheRead: 96400 },
    cost: 0.7315,
    status: "failed",
    durationMs: 4310,
    retries: 1,
  },
  {
    id: "req_01HZX4M6D9",
    timestamp: "2026-03-12T09:45:41Z",
    agent: "verifier",
    model: "deepseek-v4",
    tokens: { input: 46200, output: 2380 },
    cost: 0.0294,
    status: "success",
    durationMs: 1870,
  },
  {
    id: "req_01HZX4M7E4",
    timestamp: "2026-03-12T09:46:20Z",
    agent: "builder-9",
    model: "claude-sonnet-4.5",
    tokens: null,
    cost: null,
    status: "cancelled",
    durationMs: 120,
  },
  {
    id: "req_01HZX4M8F6",
    timestamp: "2026-03-12T09:47:05Z",
    agent: "pipeline-runner",
    model: "gpt-5.2",
    tokens: { input: 28600, output: 1240, cacheWrite: 8200 },
    cost: 0.1642,
    status: "loop",
    durationMs: 15420,
  },
  {
    id: "req_01HZX4M9G0",
    timestamp: "2026-03-12T09:48:39Z",
    agent: "researcher",
    model: "gemini-3-pro",
    tokens: { input: 74200, output: 9840, cacheRead: 52100 },
    cost: 0.4866,
    status: "success",
    durationMs: 5240,
  },
]

const MODEL_PROVIDER: Record<string, string> = {
  "claude-sonnet-4.5": "anthropic",
  "gpt-5.2": "openai",
  "gemini-3-pro": "google",
  "deepseek-v4": "deepseek",
}

const MODEL_OPTIONS: RequestFilterOption[] = [
  { value: "claude-sonnet-4.5", label: "Claude Sonnet 4.5" },
  { value: "gpt-5.2", label: "GPT-5.2" },
  { value: "gemini-3-pro", label: "Gemini 3 Pro" },
  { value: "deepseek-v4", label: "DeepSeek V4" },
]

const PROVIDER_OPTIONS: RequestFilterOption[] = [
  { value: "anthropic", label: "Anthropic" },
  { value: "openai", label: "OpenAI" },
  { value: "google", label: "Google" },
  { value: "deepseek", label: "DeepSeek" },
]

const DETAIL: RequestDetailItem = {
  id: "req_01HZX4M5C2",
  timestamp: "2026-03-12T09:44:58Z",
  method: "POST",
  route: "/v1/messages?beta=true",
  provider: "google",
  model: "gemini-3-pro",
  status: "failed",
  ttftMs: 1420,
  durationMs: 4310,
  tokens: { input: 134800, output: 15600, cacheRead: 96400, cacheWrite: 3200 },
  cost: 0.7315,
  retries: 1,
  upstreamId: "gen-03-12-9f41c7",
  error:
    "429 RESOURCE_EXHAUSTED: quota exceeded for model gemini-3-pro in region asia-east1, retry after 42s",
  note: "已命中 96.4k 提示缓存，失败发生在输出第 3 段",
}

const PAGE_SIZE = 4

function LedgerDemo() {
  const [page, setPage] = React.useState(0)
  const [selectedId, setSelectedId] = React.useState<string | null>(
    "req_01HZX4M5C2"
  )
  const pageCount = Math.ceil(LEDGER.length / PAGE_SIZE)
  const rows = LEDGER.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
  const selectedRow = LEDGER.find((row) => row.id === selectedId) ?? null
  /** 详情卡需要路由/供应商/TTFT，账本行没有；失败行直接用 DETAIL 全量 fixture */
  const selected: RequestDetailItem | null = selectedRow
    ? selectedRow.id === DETAIL.id
      ? DETAIL
      : {
          id: selectedRow.id,
          timestamp: selectedRow.timestamp,
          route: "/v1/messages",
          provider: MODEL_PROVIDER[selectedRow.model] ?? "unknown",
          model: selectedRow.model,
          status: selectedRow.status,
          ttftMs: null,
          durationMs: selectedRow.durationMs,
          tokens: selectedRow.tokens,
          cost: selectedRow.cost,
          currency: selectedRow.currency,
          retries: selectedRow.retries,
        }
    : null

  return (
    <div className="flex w-full max-w-5xl flex-col gap-4">
      <RequestLedgerTable
        requests={rows}
        label="请求账本"
        description="本机代理记录的上游调用，含子 Agent"
        selectedId={selectedId}
        onRowClick={(row) => setSelectedId(row.id)}
        summary={`第 ${page * PAGE_SIZE + 1}–${page * PAGE_SIZE + rows.length} 条 / 共 ${LEDGER.length} 条`}
        pagination={
          <div className="flex items-center gap-1">
            <Button
              size="icon-xs"
              variant="outline"
              aria-label="上一页"
              disabled={page === 0}
              onClick={() => setPage((next) => Math.max(0, next - 1))}
            >
              <ChevronLeftIcon />
            </Button>
            <span className="min-w-14 text-center text-xs text-muted-foreground tabular-nums">
              第 {page + 1} / {pageCount} 页
            </span>
            <Button
              size="icon-xs"
              variant="outline"
              aria-label="下一页"
              disabled={page >= pageCount - 1}
              onClick={() => setPage((next) => Math.min(pageCount - 1, next + 1))}
            >
              <ChevronRightIcon />
            </Button>
          </div>
        }
      />
      <RequestDetailCard
        request={selected}
        className="max-w-2xl"
        actions={
          <Button size="xs" variant="outline">
            重放请求
          </Button>
        }
        footer={
          <Button size="xs" variant="ghost">
            复制 cURL
          </Button>
        }
      />
    </div>
  )
}

function FilterDemo() {
  const [value, setValue] = React.useState<RequestFilterValue>(
    REQUEST_FILTER_DEFAULTS
  )

  const resultCount = LEDGER.filter((row) => {
    if (value.status !== "all" && row.status !== value.status) return false
    if (value.model !== "all" && row.model !== value.model) return false
    if (value.provider !== "all" && MODEL_PROVIDER[row.model] !== value.provider) {
      return false
    }
    return true
  }).length

  return (
    <div className="flex w-full max-w-4xl flex-col gap-2">
      <RequestFilterBar
        value={value}
        onChange={setValue}
        models={MODEL_OPTIONS}
        providers={PROVIDER_OPTIONS}
        resultCount={resultCount}
        totalCount={LEDGER.length}
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        受控组件：切换任一项回传完整筛选对象；默认值时重置按钮自动禁用。
      </p>
    </div>
  )
}

function RowDemo() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <div className="overflow-hidden rounded-xl border bg-card">
        <RequestRow request={LEDGER[0]} />
        <RequestRow request={LEDGER[2]} />
        <RequestRow request={LEDGER[3]} />
        <RequestRow loading />
        <RequestRow request={null} />
      </div>
      <p className="px-0.5 text-xs text-muted-foreground">
        依次为成功、重试×2、失败×1、加载骨架与空占位；token 条按输入/输出/缓存读写四段占比填充。
      </p>
    </div>
  )
}

function ChipDemo() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        {REQUEST_STATUS_ORDER.map((status) => (
          <RequestStatusChip key={status} status={status} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <RequestStatusChip status="retry" count={3} />
        <RequestStatusChip status="failed" variant="outline" />
        <RequestStatusChip status="loop" size="sm" dot={false} />
      </div>
      <p className="text-xs text-muted-foreground">
        软底为默认形态，密集表格改用 outline；重试态的点带脉冲，减少动效环境下自动静止。
      </p>
    </div>
  )
}

export const BATCH_R1_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-request-ledger-table",
    group: "L2 · 批量统计组件",
    navTitle: "请求账本表",
    title: "请求账本表 (Request Ledger Table)",
    sourceOrigin: "custom-block",
    registryName: "block-request-ledger-table",
    sourcePath: "registry-web/registry/blocks/request/request-ledger-table.tsx",
    description:
      "列可配置的账本表：时间、Agent、模型、Tokens、成本、状态、耗时；窄容器按优先级隐藏列，底部保留分页槽，点行联动详情卡。",
    keywords:
      "request ledger table pagination columns 请求 账本 表格 分页 列配置 tokens 成本 状态",
    usageSnippet: `import { RequestLedgerTable } from "@/components/blocks/request/request-ledger-table"

<RequestLedgerTable
  requests={rows}
  columns={["time", "model", "tokens", "cost", "status"]}
  selectedId={selectedId}
  onRowClick={(row) => setSelectedId(row.id)}
  summary="第 1–4 条 / 共 8 条"
  pagination={<Pagination />}
/>`,
    render: () => <LedgerDemo />,
  },
  {
    id: "block-request-row",
    group: "L2 · 批量统计组件",
    navTitle: "请求行",
    title: "请求行 (Request Row)",
    sourceOrigin: "custom-block",
    registryName: "block-request-row",
    sourcePath: "registry-web/registry/blocks/request/request-row.tsx",
    description:
      "单条请求：时间、模型、四段 token 拆分条、成本、状态与重试次数；窄容器纵向堆叠，含加载骨架与空占位。",
    keywords: "request row tokens split cost status retry 请求 行 拆分 重试 成本",
    usageSnippet: `import { RequestRow } from "@/components/blocks/request/request-row"

<RequestRow
  request={{ id, timestamp, model, tokens, cost, status, retries }}
  actions={<Button size="xs" variant="ghost">详情</Button>}
/>`,
    render: () => <RowDemo />,
  },
  {
    id: "block-request-status-chip",
    group: "L2 · 批量统计组件",
    navTitle: "请求状态 Chip",
    title: "请求状态 Chip (Request Status Chip)",
    sourceOrigin: "custom-block",
    registryName: "block-request-status-chip",
    sourcePath: "registry-web/registry/blocks/request/request-status-chip.tsx",
    description:
      "成功/失败/重试/取消/循环五态徽标，软底与描边两种形态，可带重试计数，语义令牌取色。",
    keywords:
      "request status chip badge success failed retry cancelled loop 状态 徽标 五态",
    usageSnippet: `import { RequestStatusChip } from "@/components/blocks/request/request-status-chip"

<RequestStatusChip status="retry" count={2} />
<RequestStatusChip status="failed" variant="outline" />`,
    render: () => <ChipDemo />,
  },
  {
    id: "block-request-detail-card",
    group: "L2 · 批量统计组件",
    navTitle: "请求详情卡",
    title: "请求详情卡 (Request Detail Card)",
    sourceOrigin: "custom-block",
    registryName: "block-request-detail-card",
    sourcePath: "registry-web/registry/blocks/request/request-detail-card.tsx",
    description:
      "单请求明细：方法+路由、供应商与模型、首字/总耗时占比条、token 拆分、成本与上游错误原文。",
    keywords:
      "request detail card route provider ttft duration error 详情 路由 供应商 首字 错误",
    usageSnippet: `import { RequestDetailCard } from "@/components/blocks/request/request-detail-card"

<RequestDetailCard
  request={detail}
  actions={<Button size="xs" variant="outline">重放</Button>}
/>`,
    render: () => (
      <div className="w-full max-w-2xl">
        <RequestDetailCard
          request={DETAIL}
          actions={
            <Button size="xs" variant="outline">
              重放请求
            </Button>
          }
          footer={
            <Button size="xs" variant="ghost">
              复制 cURL
            </Button>
          }
        />
      </div>
    ),
  },
  {
    id: "block-request-filter-bar",
    group: "L2 · 批量统计组件",
    navTitle: "请求筛选条",
    title: "请求筛选条 (Request Filter Bar)",
    sourceOrigin: "custom-block",
    registryName: "block-request-filter-bar",
    sourcePath: "registry-web/registry/blocks/request/request-filter-bar.tsx",
    description:
      "时间范围、状态、模型、供应商四项受控筛选，带命中计数与一键重置；窄容器自动折行，加载态给骨架。",
    keywords:
      "request filter controlled select reset 筛选 受控 重置 时间 状态 模型 供应商",
    usageSnippet: `import { RequestFilterBar, REQUEST_FILTER_DEFAULTS } from "@/components/blocks/request/request-filter-bar"

const [value, setValue] = React.useState(REQUEST_FILTER_DEFAULTS)

<RequestFilterBar
  value={value}
  onChange={setValue}
  models={models}
  providers={providers}
  resultCount={24}
  totalCount={128}
/>`,
    render: () => <FilterDemo />,
  },
]
