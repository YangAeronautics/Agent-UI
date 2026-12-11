"use client"

import * as React from "react"

import type { ShowcaseEntry } from "./types"
import { Button } from "@/registry/ui/button"
import { SessionDetailHeader, type SessionStatus } from "@/registry/blocks/session/session-detail-header"
import { SessionStatGrid, type SessionStatItem } from "@/registry/blocks/session/session-stat-grid"
import { TurnBarsChart, type TurnBar } from "@/registry/blocks/session/turn-bars-chart"
import { ContextWindowChart } from "@/registry/blocks/session/context-window-chart"
import { TurnCallsTable, type TurnCallRow } from "@/registry/blocks/session/turn-calls-table"
import { SessionTranscript, type SessionTranscriptMessage, type SessionTranscriptTurn } from "@/registry/blocks/session/session-transcript"

/* --- 固定 fixtures：会话「12 worker 批量构建」第 16 轮，数值全部写死或由索引推导 --- */

const SESSION = {
  title: "批量统计组件：12 worker 并行构建",
  model: "claude-sonnet-4-5",
  project: "ShadcnUI / registry-web",
  client: "Antigravity IDE",
  startedAt: "2026-12-11T02:41:00Z",
  durationMs: 5_760_000,
} as const

const TURN_INPUTS = [12_400, 9_800, 15_600, 21_300, 17_200, 24_800, 19_100, 26_500, 13_900, 11_200, 18_700, 23_400, 20_100, 27_800, 16_300, 14_600] as const

const TURNS: TurnBar[] = TURN_INPUTS.map((input, index) => {
  const withSubagent = index % 4 === 2
  return {
    id: `turn-${index + 1}`,
    label: `T${index + 1}`,
    tokens: { input, output: Math.round(input * 0.28), reasoning: Math.round(input * 0.12), cacheWrite: Math.round(input * 0.18) },
    subagentTokens: withSubagent
      ? { input: Math.round(input * 0.34), output: Math.round(input * 0.11), reasoning: Math.round(input * 0.06), cacheWrite: Math.round(input * 0.09) }
      : undefined,
    compaction: index === 7 || index === 14,
    detail: `第 ${index + 1} 轮 · ${withSubagent ? "含 2 个子 Agent" : "主链路"}`,
  }
})

const CONTEXT_SAMPLES: Array<number | null> = [42_000, 61_000, 88_000, 104_000, 121_000, 143_000, 162_000, 184_000, 38_000, 57_000, 76_000, 98_000, 118_000, 146_000, 169_000, 41_000]

const CALLS: TurnCallRow[] = [
  { id: "call-1", at: "03:12:04", model: "claude-sonnet-4-5", input: 26_500, output: 7_420, cacheRead: 18_200, cost: 0.1842, tools: ["Read", "Grep", "Bash"], status: "ok", durationMs: 8_240 },
  { id: "call-2", at: "03:12:41", model: "claude-haiku-4-5", input: 4_180, output: 960, cacheRead: 3_100, cost: 0.0071, tools: ["Grep"], status: "ok", durationMs: 1_120 },
  { id: "call-3", at: "03:13:07", model: "claude-haiku-4-5", input: 5_240, output: 1_280, cacheRead: 4_020, cost: 0.0093, tools: ["Read", "Write", "Bash", "Task"], status: "retrying", subagent: true, durationMs: 2_460 },
  { id: "call-4", at: "03:13:52", model: "claude-sonnet-4-5", input: 31_800, output: 9_640, cacheRead: 21_600, cost: 0.2316, tools: ["Edit", "Bash"], status: "ok", durationMs: 11_480 },
  { id: "call-5", at: "03:14:33", model: "claude-sonnet-4-5", input: 12_900, output: null, cacheRead: null, cost: null, tools: [], status: "failed", durationMs: 640 },
]

const STATS: SessionStatItem[] = [
  { id: "tokens", label: "会话 tokens", value: 1_486_400, format: "compact", decimals: 2, hint: "输入、输出、推理与缓存写合计，含子 Agent。", note: "较上期 +18.4%" },
  { id: "cost", label: "API 等价成本", value: 4.82, format: "currency", hint: "按厂商列表价估算，未做汇率换算。", note: "子 Agent 占 $1.06" },
  { id: "turns", label: "轮次", value: 16, format: "number", note: "平均 92.9K tokens/轮" },
  { id: "context", label: "上下文占用", value: 92, format: "percent", decimals: 0, fillPercent: 92, tone: "warning", note: "184.0K / 200K，已压缩 2 次" },
  { id: "cache", label: "缓存命中", value: 63.4, format: "percent", fillPercent: 63.4, note: "读 641.2K / 写 187.5K" },
  { id: "duration", label: "墙钟耗时", value: SESSION.durationMs, format: "duration", note: "并行 12 个 worker" },
]

/* --- 会话正文 fixtures：三段回合，含思考、工具卡与系统提示 --- */

const TRANSCRIPT_TURNS: SessionTranscriptTurn[] = [
  { id: "t1", label: "T1", excerpt: "为什么要拆 S2？", tokens: 18_400 },
  { id: "t2", label: "T2", excerpt: "上下文窗口怎么读", tokens: 26_900 },
  { id: "t3", label: "T3", excerpt: "压缩点该不该标出来", tokens: 21_300 },
]

const TRANSCRIPT_MESSAGES: SessionTranscriptMessage[] = [
  { id: "m1", role: "user", authorLabel: "你", at: "02:41", turnId: "t1", parts: [{ type: "text", markdown: "把会话详情拆成头部、指标和两张图，图表的 x 轴要一致。" }] },
  { id: "m2", role: "assistant", authorLabel: "Builder", at: "02:41", turnId: "t1", parts: [
    { type: "reasoning", text: "先定 x 轴语言：轮次抽样标签、统一轴字、峰值归一，再写三张图。", durationLabel: "3.2s" },
    { type: "text", markdown: "拆成 5 个块：**头部**、指标格、每轮柱、上下文折线、单轮调用表。\n\n- 柱高按全会话峰值归一\n- 缺测一律 `—`，不进分母" },
  ] },
  { id: "m3", role: "assistant", authorLabel: "Builder", at: "02:43", turnId: "t1", parts: [
    { type: "tool", tool: { toolName: "read", title: "读取 kpi-row.tsx", status: "completed", duration: "180ms", presentation: "read", filePath: "registry/blocks/dashboard/kpi-row.tsx", readEndLine: 237, readExcerpt: "KpiTile / GRID_CLASS / formatKpiValue …" } },
    { type: "notice", kind: "compaction", title: "上下文压缩", summary: "第 8 轮后 184K → 38K", detail: "保留最近 3 轮全文" },
  ] },
  { id: "m4", role: "user", authorLabel: "你", at: "03:02", turnId: "t2", parts: [{ type: "text", markdown: "窗口虚线和 80% 警戒线会不会重叠？" }] },
  { id: "m5", role: "assistant", authorLabel: "Builder", at: "03:03", turnId: "t2", streaming: true, parts: [{ type: "text", markdown: "不会：两条线分属不同刻度，警戒线用更短的 `strokeDasharray`，颜色换成 warning。" }] },
  { id: "m6", role: "system", authorLabel: "系统", at: "03:04", parts: [{ type: "notice", kind: "retry", title: "自动重试", summary: "上游 529，2s 后重试成功" }] },
  { id: "m7", role: "user", authorLabel: "你", at: "03:10", turnId: "t3", parts: [{ type: "text", markdown: "把压缩点标在柱底，别换第二种颜色。" }] },
  { id: "m8", role: "assistant", authorLabel: "Builder", at: "03:11", turnId: "t3", parts: [{ type: "text", markdown: "已改成竖虚线 + 柱底圆点，颜色沿用 warning。" }] },
]

const TRANSCRIPT_HISTORY: SessionTranscriptMessage[] = [
  { id: "h1", role: "system", authorLabel: "系统", at: "02:38", parts: [{ type: "notice", kind: "inherited", title: "继承上下文", summary: "来自上一个会话的 6 轮摘要" }] },
  { id: "h2", role: "user", authorLabel: "你", at: "02:39", turnId: "t0", parts: [{ type: "text", markdown: "继续昨天的批量组件任务。" }] },
]

/* --- 交互包装：只切换演示用状态，不改变组件行为 --- */

function HeaderDemo() {
  const [status, setStatus] = React.useState<SessionStatus>("running")
  const next: Record<SessionStatus, SessionStatus> = { running: "waiting", waiting: "verifying", verifying: "idle", idle: "running" }
  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <SessionDetailHeader
        title={SESSION.title} status={status} model={SESSION.model} project={SESSION.project} client={SESSION.client}
        startedAt={SESSION.startedAt} durationMs={SESSION.durationMs} updatedLabel="最后活动 3 分钟前 · 第 16 轮"
        meta={[{ label: "会话", value: "ses_8f21c0" }, { label: "分支", value: "batch/components-s2" }]}
        actions={<><Button size="xs" variant="outline" onClick={() => setStatus(next[status])}>切换状态</Button><Button size="xs">继续会话</Button></>}
      />
      <p className="text-xs text-muted-foreground">状态点随 running / waiting / verifying 呼吸，idle 静默；时间按 UTC 渲染避免水合差异。</p>
    </div>
  )
}
function StatGridDemo() {
  const [empty, setEmpty] = React.useState(false)
  return (
    <div className="w-full max-w-3xl">
      <SessionStatGrid
        items={empty ? [] : STATS} columns={3} label="会话指标" description="tokens / 成本 / 轮次 / 上下文 / 缓存"
        actions={<Button size="xs" variant="outline" onClick={() => setEmpty((v) => !v)}>{empty ? "填入数据" : "空态"}</Button>}
      />
    </div>
  )
}
function TurnBarsDemo() {
  const [loading, setLoading] = React.useState(false)
  return (
    <div className="w-full max-w-3xl">
      <TurnBarsChart
        turns={TURNS} label="每轮 token 分布" description="实色为主 Agent，淡化部分为子 Agent" loading={loading}
        actions={<Button size="xs" variant="outline" onClick={() => setLoading((v) => !v)}>骨架</Button>}
      />
    </div>
  )
}
function ContextChartDemo() {
  const [tail, setTail] = React.useState(false)
  return (
    <div className="w-full max-w-3xl">
      <ContextWindowChart
        samples={tail ? CONTEXT_SAMPLES.slice(-8) : CONTEXT_SAMPLES} windowTokens={200_000} compactions={tail ? [6] : [7, 14]}
        label="上下文窗口填充" description="虚线为 200K 窗口与 80% 警戒线"
        actions={<Button size="xs" variant="outline" onClick={() => setTail((v) => !v)}>{tail ? "全部 16 轮" : "最近 8 轮"}</Button>}
      />
    </div>
  )
}
function CallsTableDemo() {
  const [loading, setLoading] = React.useState(false)
  return (
    <div className="w-full max-w-3xl">
      <TurnCallsTable
        rows={CALLS} label="第 16 轮调用" description="3 次主链路 + 1 次子 Agent + 1 次失败" loading={loading}
        actions={<Button size="xs" variant="outline" onClick={() => setLoading((v) => !v)}>骨架</Button>}
      />
    </div>
  )
}

function TranscriptDemo() {
  const [history, setHistory] = React.useState(false)
  const [loadingBefore, setLoadingBefore] = React.useState(false)
  const [resumed, setResumed] = React.useState(false)
  React.useEffect(() => {
    if (!loadingBefore) return
    const timer = window.setTimeout(() => { setHistory(true); setLoadingBefore(false) }, 600)
    return () => window.clearTimeout(timer)
  }, [loadingBefore])
  const turns = history ? [{ id: "t0", label: "T0", excerpt: "继续昨日任务" }, ...TRANSCRIPT_TURNS] : TRANSCRIPT_TURNS
  return (
    <div className="w-full max-w-3xl">
      <SessionTranscript
        title="批量统计组件：12 worker 并行构建"
        subtitle={`ShadcnUI / registry-web · Antigravity IDE${resumed ? " · 已恢复运行" : ""}`}
        status={resumed ? "running" : "idle"}
        model="claude-sonnet-4-5"
        startedAt="2026-12-11T02:41:00Z" updatedAt="2026-12-11T03:14:00Z"
        messages={history ? [...TRANSCRIPT_HISTORY, ...TRANSCRIPT_MESSAGES] : TRANSCRIPT_MESSAGES}
        turns={turns}
        hasMoreBefore={!history} loadingBefore={loadingBefore} onLoadBefore={() => setLoadingBefore(true)}
        onResume={() => setResumed(true)}
        className="h-[520px]"
      />
    </div>
  )
}

export const BATCH_S2_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-session-detail-header",
    group: "L2 · 批量统计组件",
    navTitle: "会话详情头部",
    title: "会话详情头部 (Session Detail Header)",
    sourceOrigin: "custom-block",
    registryName: "block-session-detail-header",
    sourcePath: "registry-web/registry/blocks/session/session-detail-header.tsx",
    description: "标题 + 状态 + 模型/项目/客户端/时间四格 + 操作槽；时间固定 UTC 渲染，含骨架与「会话不存在」空态。",
    keywords: "session,header,status,model,project,client,duration",
    usageSnippet: `<SessionDetailHeader
  title="批量统计组件：12 worker 并行构建" status="running" model="claude-sonnet-4-5"
  project="ShadcnUI / registry-web" client="Antigravity IDE"
  startedAt="2026-12-11T02:41:00Z" durationMs={5760000}
  meta={[{ label: "分支", value: "batch/components-s2" }]}
  actions={<Button size="xs">继续会话</Button>}
/>`,
    render: () => <HeaderDemo />,
  },
  {
    id: "block-session-stat-grid",
    group: "L2 · 批量统计组件",
    navTitle: "会话指标格",
    title: "会话指标格 (Session Stat Grid)",
    sourceOrigin: "custom-block",
    registryName: "block-session-stat-grid",
    sourcePath: "registry-web/registry/blocks/session/session-stat-grid.tsx",
    description: "会话级 4–6 格紧凑指标：tokens、成本、轮次、上下文、缓存命中，支持比例条、时长格式与空态。",
    keywords: "session,stats,tokens,cost,cache,context,kpi",
    usageSnippet: `<SessionStatGrid
  columns={3} label="会话指标"
  items={[
    { id: "tokens", label: "会话 tokens", value: 1_486_400, format: "compact", decimals: 2 },
    { id: "cost", label: "API 等价成本", value: 4.82, format: "currency" },
    { id: "context", label: "上下文占用", value: 92, format: "percent", fillPercent: 92, tone: "warning" },
  ]}
/>`,
    render: () => <StatGridDemo />,
  },
  {
    id: "block-turn-bars-chart",
    group: "L2 · 批量统计组件",
    navTitle: "每轮堆叠柱",
    title: "每轮堆叠柱 (Turn Bars Chart)",
    sourceOrigin: "custom-block",
    registryName: "block-turn-bars-chart",
    sourcePath: "registry-web/registry/blocks/session/turn-bars-chart.tsx",
    description: "按轮次堆叠 input/output/推理/缓存写，子 Agent 同色淡化叠加，压缩点以竖虚线标出。",
    keywords: "session,turn,tokens,stacked bars,compaction,subagent",
    usageSnippet: `<TurnBarsChart
  label="每轮 token 分布" height={140}
  turns={[
    { id: "t1", label: "T1", tokens: { input: 12400, output: 3472, reasoning: 1488, cacheWrite: 2232 } },
    { id: "t2", label: "T2", tokens: { input: 9800, output: 2744, reasoning: 1176, cacheWrite: 1764 },
      subagentTokens: { input: 3332, output: 1078, reasoning: 588, cacheWrite: 882 }, compaction: true },
  ]}
/>`,
    render: () => <TurnBarsDemo />,
  },
  {
    id: "block-context-window-chart",
    group: "L2 · 批量统计组件",
    navTitle: "上下文窗口图",
    title: "上下文窗口图 (Context Window Chart)",
    sourceOrigin: "custom-block",
    registryName: "block-context-window-chart",
    sourcePath: "registry-web/registry/blocks/session/context-window-chart.tsx",
    description: "纯 SVG 上下文填充折线 + 模型窗口虚线 + 80% 警戒线 + 压缩断点，按容器宽度实时重算。",
    keywords: "session,context window,compaction,svg,chart",
    usageSnippet: `<ContextWindowChart
  samples={[42000, 61000, 88000, 104000, 121000, null, 162000, 184000, 38000]}
  windowTokens={200_000} compactions={[7]} warningRatio={0.8} label="上下文窗口填充"
/>`,
    render: () => <ContextChartDemo />,
  },
  {
    id: "block-turn-calls-table",
    group: "L2 · 批量统计组件",
    navTitle: "单轮调用表",
    title: "单轮调用表 (Turn Calls Table)",
    sourceOrigin: "custom-block",
    registryName: "block-turn-calls-table",
    sourcePath: "registry-web/registry/blocks/session/turn-calls-table.tsx",
    description: "时间/模型/输入/输出/缓存/成本/工具七列，带合计行；窄容器自动降级为卡片行，子 Agent 调用缩进淡化。",
    keywords: "session,turn,calls,table,tokens,cost,tools",
    usageSnippet: `<TurnCallsTable
  label="第 16 轮调用" currency="USD" showTotals
  rows={[
    { id: "c1", at: "03:12:04", model: "claude-sonnet-4-5", input: 26500, output: 7420,
      cacheRead: 18200, cost: 0.1842, tools: ["Read", "Grep"], status: "ok", durationMs: 8240 },
    { id: "c2", at: "03:13:07", model: "claude-haiku-4-5", input: 5240, output: 1280,
      cacheRead: 4020, cost: 0.0093, tools: ["Read", "Write", "Bash", "Task"], subagent: true },
  ]}
/>`,
    render: () => <CallsTableDemo />,
  },
  {
    id: "block-session-transcript",
    group: "L2 · 批量统计组件",
    navTitle: "会话历史正文",
    title: "会话历史正文 (Session Transcript)",
    sourceOrigin: "custom-block",
    registryName: "block-session-transcript",
    sourcePath: "registry-web/registry/blocks/session/session-transcript.tsx",
    description: "粘性会话头 + 回合导航（宽容器右侧刻度轨 / 窄容器徽标条）+ 完整历史对话，文本、思考、工具卡与系统提示按 part 渲染，支持加载更早与恢复会话。",
    keywords: "session,transcript,history,turns,tools,markdown,resume",
    usageSnippet: `<SessionTranscript
  title="批量统计组件：12 worker 并行构建"
  subtitle="ShadcnUI / registry-web · Antigravity IDE"
  status="idle"
  model="claude-sonnet-4-5"
  messages={messages} turns={turns}
  hasMoreBefore onLoadBefore={loadEarlier}
  onResume={resume}
/>`,
    render: () => <TranscriptDemo />,
  },
]
