"use client"

import * as React from "react"

import { ErrorRateCard } from "@/registry/blocks/request/error-rate-card"
import {
  McpToolUsage,
  type McpToolUsageItem,
} from "@/registry/blocks/request/mcp-tool-usage"
import {
  PurposeBreakdown,
  type PurposeBreakdownItem,
} from "@/registry/blocks/request/purpose-breakdown"
import {
  RequestLatencyChart,
  type LatencyBucket,
  type LatencyMetric,
} from "@/registry/blocks/request/request-latency-chart"
import {
  RequestTokenBreakdown,
  type RequestTokenSegment,
} from "@/registry/blocks/request/request-token-breakdown"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

/* 固定 fixtures：数值取自一次 30 天账本导出，保证每次渲染一致 */

const LATENCY_BUCKETS: LatencyBucket[] = [
  { label: "≤200ms", upperBoundMs: 200, ttft: 412, total: 36 },
  { label: "≤400ms", upperBoundMs: 400, ttft: 1_284, total: 214 },
  { label: "≤800ms", upperBoundMs: 800, ttft: 1_860, total: 968 },
  { label: "≤1.5s", upperBoundMs: 1_500, ttft: 940, total: 1_620 },
  { label: "≤3s", upperBoundMs: 3_000, ttft: 386, total: 1_284 },
  { label: "≤6s", upperBoundMs: 6_000, ttft: 124, total: 612 },
  { label: "≤12s", upperBoundMs: 12_000, ttft: 42, total: 248 },
  { label: ">12s", upperBoundMs: 30_000, ttft: 18, total: 84 },
]

const LATENCY_PERCENTILES = {
  ttft: { p50: 620, p95: 2_450 },
  total: { p50: 1_940, p95: 6_840 },
}

const TOKEN_SEGMENTS: RequestTokenSegment[] = [
  { kind: "input", tokens: 862_400 },
  { kind: "output", tokens: 128_600 },
  { kind: "cacheRead", tokens: 512_800 },
  { kind: "cacheWrite", tokens: 74_200 },
]

const ERROR_SERIES = [0.81, 0.64, 0.72, 0.53, 0.47, 0.39, 0.42]

const MCP_ITEMS: McpToolUsageItem[] = [
  {
    id: "filesystem.read_file",
    server: "filesystem",
    tool: "read_file",
    calls: 1_284,
    failures: 6,
    avgDurationMs: 182,
  },
  {
    id: "chrome-devtools.take_screenshot",
    server: "chrome-devtools",
    tool: "take_screenshot",
    calls: 642,
    failures: 18,
    avgDurationMs: 1_240,
  },
  {
    id: "chrome-devtools.click",
    server: "chrome-devtools",
    tool: "click",
    calls: 486,
    failures: 3,
    avgDurationMs: 96,
  },
  {
    id: "wecomcli-doc.doc_search",
    server: "wecomcli-doc",
    tool: "doc_search",
    calls: 214,
    failures: 12,
    avgDurationMs: 860,
  },
  {
    id: "github.create_pull_request",
    server: "github",
    tool: "create_pull_request",
    calls: 86,
    failures: 0,
    avgDurationMs: 2_100,
  },
  {
    id: "sqlite.query",
    server: "sqlite",
    tool: "query",
    calls: 64,
    failures: 4,
    avgDurationMs: 320,
  },
  {
    id: "fs-remote.write_file",
    server: "fs-remote",
    tool: "write_file",
    calls: 42,
    failures: null,
    avgDurationMs: null,
  },
]

const PURPOSE_ITEMS: PurposeBreakdownItem[] = [
  { id: "chat", label: "对话", calls: 3_486, hint: "主对话与工具循环" },
  { id: "compact", label: "压缩", calls: 812, hint: "上下文压缩摘要" },
  { id: "title", label: "标题", calls: 1_264, hint: "会话自动命名" },
  { id: "probe", label: "探测", calls: 428, hint: "连接与额度探活" },
  { id: "embed", label: "嵌入", calls: 236, hint: "知识库向量化" },
]

function LatencyDemo() {
  const [metric, setMetric] = React.useState<LatencyMetric>("ttft")
  const [loading, setLoading] = React.useState(false)

  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          切换指标观察两组分位线，或切到骨架态看加载占位
        </p>
        <Button size="xs" variant={loading ? "secondary" : "outline"} onClick={() => setLoading((value) => !value)}>
          骨架
        </Button>
      </div>
      <RequestLatencyChart
        buckets={LATENCY_BUCKETS}
        percentiles={LATENCY_PERCENTILES}
        metric={metric}
        label="请求延迟分布"
        description="按桶统计 5,066 个已完成请求，标注线为分位值折算后的位置"
        loading={loading}
        actions={
          <div className="flex items-center rounded-lg border bg-background p-0.5">
            <Button size="xs" variant={metric === "ttft" ? "secondary" : "ghost"} aria-pressed={metric === "ttft"} onClick={() => setMetric("ttft")}>
              首字
            </Button>
            <Button size="xs" variant={metric === "total" ? "secondary" : "ghost"} aria-pressed={metric === "total"} onClick={() => setMetric("total")}>
              总耗时
            </Button>
          </div>
        }
      />
    </div>
  )
}

function TokenDemo() {
  const [compact, setCompact] = React.useState(false)

  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          紧凑模式适合放进表格行或侧栏
        </p>
        <Button
          size="xs"
          variant={compact ? "secondary" : "outline"}
          onClick={() => setCompact((value) => !value)}
        >
          紧凑
        </Button>
      </div>
      <RequestTokenBreakdown
        segments={TOKEN_SEGMENTS}
        label="Token 构成"
        compact={compact}
      />
    </div>
  )
}

export const BATCH_R2_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-request-latency-chart",
    group: "L2 · 批量统计组件",
    navTitle: "请求延迟分布",
    title: "请求延迟分布图 (Latency Histogram)",
    badge: "请求分析",
    sourceOrigin: "custom-block",
    registryName: "block-request-latency-chart",
    sourcePath:
      "registry-web/registry/blocks/request/request-latency-chart.tsx",
    description:
      "分桶柱图同时承载首字延迟与总耗时两组分布，P50/P95 按桶内插值画虚线标注；含骨架、空态与 actions 指标切换槽，组件本身无状态。",
    keywords:
      "latency ttft p50 p95 histogram 延迟 分位 首字 总耗时 请求 分布",
    usageSnippet: `import { RequestLatencyChart } from "@/components/blocks/request/request-latency-chart"

<RequestLatencyChart
  label="请求延迟分布"
  metric="ttft"
  buckets={[
    { label: "≤200ms", upperBoundMs: 200, ttft: 412, total: 36 },
    { label: "≤800ms", upperBoundMs: 800, ttft: 1860, total: 968 },
  ]}
  percentiles={{
    ttft: { p50: 620, p95: 2450 },
    total: { p50: 1940, p95: 6840 },
  }}
/>`,
    render: () => <LatencyDemo />,
  },
  {
    id: "block-request-token-breakdown",
    group: "L2 · 批量统计组件",
    navTitle: "Token 构成条",
    title: "请求 Token 构成 (Token Breakdown)",
    badge: "请求分析",
    sourceOrigin: "custom-block",
    registryName: "block-request-token-breakdown",
    sourcePath:
      "registry-web/registry/blocks/request/request-token-breakdown.tsx",
    description:
      "输入/输出/缓存读/缓存写四段比例条与明细数字；缺测通道不计入分母，compact 模式压成一行比例条。",
    keywords:
      "token input output cache read write breakdown 输入 输出 缓存 读写 构成",
    usageSnippet: `import { RequestTokenBreakdown } from "@/components/blocks/request/request-token-breakdown"

<RequestTokenBreakdown
  segments={[
    { kind: "input", tokens: 862400 },
    { kind: "output", tokens: 128600 },
    { kind: "cacheRead", tokens: 512800 },
    { kind: "cacheWrite", tokens: 74200 },
  ]}
  compact={false}
/>`,
    render: () => <TokenDemo />,
  },
  {
    id: "block-error-rate-card",
    group: "L2 · 批量统计组件",
    navTitle: "错误率卡",
    title: "错误率卡 (Error Rate Card)",
    badge: "请求分析",
    sourceOrigin: "custom-block",
    registryName: "block-error-rate-card",
    sourcePath: "registry-web/registry/blocks/request/error-rate-card.tsx",
    description:
      "错误率大数字配健康度徽标与可选趋势折线，下方给出重试率、循环次数与失败请求数。",
    keywords:
      "error rate retry loop failure 错误率 重试 循环 失败 健康度 趋势",
    usageSnippet: `import { ErrorRateCard } from "@/components/blocks/request/error-rate-card"

<ErrorRateCard
  errorRate={0.42}
  retryRate={1.6}
  loopCount={3}
  failedRequests={38}
  totalRequests={9042}
  series={[0.81, 0.64, 0.72, 0.53, 0.47, 0.39, 0.42]}
  hint="错误率 = 失败请求 ÷ 已完成请求"
/>`,
    render: () => (
      <div className="w-full max-w-xl">
        <ErrorRateCard
          errorRate={0.42}
          retryRate={1.6}
          loopCount={3}
          failedRequests={38}
          totalRequests={9_042}
          series={ERROR_SERIES}
          label="错误率"
          hint="错误率 = 失败请求 ÷ 已完成请求，阈值 1% / 5%"
        />
      </div>
    ),
  },
  {
    id: "block-mcp-tool-usage",
    group: "L2 · 批量统计组件",
    navTitle: "MCP 工具排行",
    title: "MCP 工具调用排行 (MCP Tool Usage)",
    badge: "请求分析",
    sourceOrigin: "custom-block",
    registryName: "block-mcp-tool-usage",
    sourcePath: "registry-web/registry/blocks/request/mcp-tool-usage.tsx",
    description:
      "按调用量降序的服务器/工具列表，条长表示相对调用占比，并列出失败数与平均耗时；超出行数折叠为「其他」。",
    keywords:
      "mcp tool server calls failures duration 工具 调用 排行 服务器 耗时 失败",
    usageSnippet: `import { McpToolUsage } from "@/components/blocks/request/mcp-tool-usage"

<McpToolUsage
  label="MCP 工具调用"
  limit={5}
  items={[
    { id: "filesystem.read_file", server: "filesystem", tool: "read_file", calls: 1284, failures: 6, avgDurationMs: 182 },
    { id: "chrome.take_screenshot", server: "chrome-devtools", tool: "take_screenshot", calls: 642, failures: 18, avgDurationMs: 1240 },
  ]}
/>`,
    render: () => (
      <div className="w-full max-w-2xl">
        <McpToolUsage
          items={MCP_ITEMS}
          label="MCP 工具调用"
          description="近 7 天，按调用量排序；失败数与平均耗时同列展示"
          limit={5}
        />
      </div>
    ),
  },
  {
    id: "block-purpose-breakdown",
    group: "L2 · 批量统计组件",
    navTitle: "用途占比",
    title: "调用用途占比 (Purpose Breakdown)",
    badge: "请求分析",
    sourceOrigin: "custom-block",
    registryName: "block-purpose-breakdown",
    sourcePath: "registry-web/registry/blocks/request/purpose-breakdown.tsx",
    description:
      "对话/压缩/标题/探测/嵌入五类用途的横向条占比，条长按最大值归一并给出占比百分数与调用次数。",
    keywords:
      "purpose breakdown chat compact title probe embed 用途 占比 对话 压缩 标题 嵌入",
    usageSnippet: `import { PurposeBreakdown } from "@/components/blocks/request/purpose-breakdown"

<PurposeBreakdown
  label="调用用途"
  items={[
    { id: "chat", label: "对话", calls: 3486 },
    { id: "compact", label: "压缩", calls: 812 },
    { id: "title", label: "标题", calls: 1264 },
    { id: "probe", label: "探测", calls: 428 },
    { id: "embed", label: "嵌入", calls: 236 },
  ]}
/>`,
    render: () => (
      <div className="w-full max-w-xl">
        <PurposeBreakdown
          items={PURPOSE_ITEMS}
          label="调用用途"
          description="5 类用途共 6,226 次调用"
        />
      </div>
    ),
  },
]
