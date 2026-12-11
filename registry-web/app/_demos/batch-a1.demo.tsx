"use client"

import * as React from "react"

import { AgentActivityFeed } from "@/registry/blocks/agent/agent-activity-feed"
import type { AgentActivityEvent } from "@/registry/blocks/agent/agent-activity-feed"
import { AgentSpeedRank } from "@/registry/blocks/agent/agent-speed-rank"
import type { SpeedRankItem } from "@/registry/blocks/agent/agent-speed-rank"
import { AgentStatusStrip } from "@/registry/blocks/agent/agent-status-strip"
import type { AgentStatusItem } from "@/registry/blocks/agent/agent-status-strip"
import { SubagentTimeline } from "@/registry/blocks/agent/subagent-timeline"
import type { SubagentLane } from "@/registry/blocks/agent/subagent-timeline"
import { WorkerShareCard } from "@/registry/blocks/agent/worker-share-card"
import type { WorkSharePart, WorkerShareRow } from "@/registry/blocks/agent/worker-share-card"
import { Button } from "@/registry/ui/button"

import type { ShowcaseEntry } from "./types"

/* ------------------------------- fixtures -------------------------------- */

const DURATION = 60_000

function buildLanes(live: boolean): SubagentLane[] {
  return [
    {
      id: "lead",
      label: "lead",
      spans: [
        {
          id: "lead-plan",
          label: "拆解任务",
          start: 0,
          end: 3_200,
          status: "done",
          summary: "读 spec，切出 5 个 slice 并写入 board",
        },
        {
          id: "lead-merge",
          label: "合并产出",
          start: 46_800,
          end: live ? null : 58_400,
          status: live ? "running" : "done",
          summary: live
            ? "12 份产出正在合入工作副本"
            : "12 份产出已合入，2 处冲突已解",
        },
      ],
    },
    {
      id: "explore",
      label: "explore-docs",
      spans: [
        {
          id: "explore-tree",
          label: "组件树扫描",
          start: 3_400,
          end: 9_800,
          status: "done",
          summary: "扫 v4 组件树，导出 128 条路径",
        },
        {
          id: "explore-tokens",
          label: "令牌核对",
          start: 10_200,
          end: 14_600,
          status: "done",
          summary: "确认 OKLCH 纯色与暗色对比度",
        },
        {
          id: "explore-charts",
          label: "图表样例",
          start: 15_000,
          end: 21_200,
          status: "failed",
          summary: "示例页 404，已回退到本地快照",
        },
      ],
      collapsed: 2,
    },
    {
      id: "builders",
      label: "builder-1…7",
      spans: [
        {
          id: "b-quota",
          label: "配额卡组",
          start: 6_200,
          end: 28_400,
          status: "done",
          summary: "5 个配额块，Token 纯净化通过",
        },
        {
          id: "b-usage",
          label: "用量图表",
          start: 7_800,
          end: 34_600,
          status: "done",
          summary: "堆叠柱与热力图，纯 SVG",
        },
        {
          id: "b-session",
          label: "会话详情",
          start: 9_400,
          end: 39_800,
          status: "done",
          summary: "上下文折线与单轮调用表",
        },
        {
          id: "b-motion",
          label: "动效原语",
          start: 12_000,
          end: live ? null : 44_200,
          status: live ? "running" : "done",
          summary: live ? "进度环重绘中" : "5 个 fx-* 原语落库",
        },
      ],
      collapsed: 5,
    },
    {
      id: "verifier",
      label: "verifier",
      spans: [
        {
          id: "v-first",
          label: "首轮校验",
          start: 22_000,
          end: 46_000,
          status: "done",
          summary: "oxlint 0 error，跨块引用 0 处",
        },
        {
          id: "v-second",
          label: "回归校验",
          start: 50_000,
          end: 57_600,
          status: "done",
          summary: "类型检查与容器断点复核",
        },
      ],
    },
  ]
}

const SHARE_PARTS: WorkSharePart[] = [
  { kind: "self", value: 412_800 },
  { kind: "subagent", value: 268_400 },
  { kind: "review", value: 96_200 },
]

const SHARE_WORKERS: WorkerShareRow[] = [
  { id: "lead", label: "lead", self: 186_400, subagent: 42_800, review: 18_600 },
  { id: "builder-3", label: "builder-3 · 配额卡组", self: 96_200, subagent: 64_400, review: 12_800 },
  { id: "explore", label: "explore-docs", self: 72_600, subagent: 88_200, review: 8_400 },
  { id: "verifier", label: "verifier", self: 41_200, subagent: 12_600, review: 46_800 },
  { id: "builder-7", label: "builder-7 · 子 Agent 与活动", self: 16_400, subagent: 60_400, review: 9_600 },
]

const ACTIVITY: AgentActivityEvent[] = [
  {
    id: "ev-1",
    kind: "permission",
    title: "请求执行 pnpm registry:build",
    time: "14:38",
    session: "ses_8f21",
    detail: "需要写入 public/r 目录",
    status: "pending",
  },
  {
    id: "ev-2",
    kind: "question",
    title: "60 个组件是否统一走 block-* 前缀",
    time: "14:31",
    session: "ses_8f21",
    detail: "涉及 registry.json 命名约定",
    status: "pending",
  },
  {
    id: "ev-3",
    kind: "done",
    title: "Slice A1 五个块已写入工作副本",
    time: "14:24",
    session: "ses_8f1c",
    detail: "builder-7 · oxlint 0 error",
    status: "resolved",
  },
  {
    id: "ev-4",
    kind: "plan",
    title: "确认验收线：骨架、空态与令牌纯净化",
    time: "14:12",
    session: "ses_8f19",
    detail: "verifier 起草，lead 核准",
    status: "resolved",
  },
  {
    id: "ev-5",
    kind: "permission",
    title: "请求读取 _references 下的上游源码",
    time: "13:58",
    session: "ses_8f16",
    detail: "只读，仅用于模式参考",
    status: "failed",
  },
  {
    id: "ev-6",
    kind: "done",
    title: "配额卡组 5 个块完成自检",
    time: "13:44",
    session: "ses_8f12",
    detail: "Q1 · builder-2",
    status: "resolved",
  },
  {
    id: "ev-7",
    kind: "plan",
    title: "调整切片：把动效原语并入 M1 单件走廊",
    time: "13:20",
    session: "ses_8f0e",
    detail: "避免复合块依赖动效包",
    status: "resolved",
  },
]

const SPEED: SpeedRankItem[] = [
  {
    id: "sonnet",
    model: "claude-sonnet-4-5",
    provider: "anthropic",
    ttftMs: 412,
    tokensPerSecond: 92.4,
    samples: 1_284,
    emphasis: true,
  },
  {
    id: "gpt-5",
    model: "gpt-5-codex",
    provider: "openai",
    ttftMs: 638,
    tokensPerSecond: 78.6,
    samples: 942,
  },
  {
    id: "gemini",
    model: "gemini-2.5-pro",
    provider: "google",
    ttftMs: 356,
    tokensPerSecond: 64.2,
    samples: 618,
  },
  {
    id: "haiku",
    model: "claude-haiku-4",
    provider: "anthropic",
    ttftMs: 208,
    tokensPerSecond: 143.8,
    samples: 2_106,
  },
  {
    id: "local",
    model: "qwen3-coder-30b",
    provider: "local",
    ttftMs: 1_240,
    tokensPerSecond: 38.4,
    samples: 12,
  },
]

const AGENTS: AgentStatusItem[] = [
  { id: "lead", name: "lead", status: "working", project: "shadcn-registry", projectTone: 2, activity: "合并 12 份产出" },
  { id: "b1", name: "builder-1", status: "working", project: "shadcn-registry", projectTone: 2, activity: "配额卡组" },
  { id: "b7", name: "builder-7", status: "working", project: "shadcn-registry", projectTone: 2, activity: "子 Agent 与活动" },
  { id: "v", name: "verifier", status: "waiting", project: "shadcn-registry", projectTone: 2, activity: "等待新一批文件" },
  { id: "magpie", name: "magpie", status: "blocked", project: "hud-清点报告", projectTone: 4, activity: "凭据缺失，读取失败" },
  { id: "hud", name: "hud-widget", status: "done", project: "hud-清点报告", projectTone: 4, activity: "统计块已挂载" },
  { id: "docs", name: "docs-sweep", status: "done", project: "docs-site", projectTone: 1, activity: "索引重建完成" },
]

/* -------------------------------- demos ---------------------------------- */

function TimelineDemo() {
  const [live, setLive] = React.useState(true)

  return (
    <div className="flex w-full max-w-4xl flex-col gap-2">
      <SubagentTimeline
        lanes={buildLanes(live)}
        duration={DURATION}
        maxSpans={4}
        label="子 Agent 时间线"
        description="一次批处理里 4 条泳道的并行情况"
        actions={
          <Button size="xs" variant="outline" onClick={() => setLive((v) => !v)}>
            {live ? "全部完成" : "回到运行中"}
          </Button>
        }
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        悬停任一条带查看起止与摘要；explore-docs 折了 2 段，builder 泳道折了 5 段。
      </p>
    </div>
  )
}

function ShareDemo() {
  return (
    <div className="w-full max-w-4xl">
      <WorkerShareCard
        parts={SHARE_PARTS}
        workers={SHARE_WORKERS}
        unit="tokens"
        label="工作份额"
        description="本次批处理 77.7 万 tokens 的构成"
        maxRows={4}
      />
    </div>
  )
}

function FeedDemo() {
  const [loading, setLoading] = React.useState(false)

  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <AgentActivityFeed
        events={loading ? [] : ACTIVITY}
        loading={loading}
        maxItems={6}
        label="Agent 活动"
        description="权限、提问、计划与完成回执"
        actions={
          <Button size="xs" variant="outline" onClick={() => setLoading((v) => !v)}>
            {loading ? "填充数据" : "骨架态"}
          </Button>
        }
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        待处理的权限与提问会脉冲闪烁，失败事件标红；超过 6 条折叠为一行说明。
      </p>
    </div>
  )
}

function SpeedDemo() {
  const [sort, setSort] = React.useState<"speed" | "ttft">("speed")

  return (
    <div className="flex w-full max-w-3xl flex-col gap-2">
      <AgentSpeedRank
        items={SPEED}
        sort={sort}
        label="模型速度排行"
        description="近 7 天，按首字延迟与输出速度"
        actions={
          <Button
            size="xs"
            variant="outline"
            onClick={() => setSort((v) => (v === "speed" ? "ttft" : "speed"))}
          >
            {sort === "speed" ? "改按 TTFT" : "改按速度"}
          </Button>
        }
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        样本不足 20 条的读数单独提示，避免把冷启动延迟当成模型特性。
      </p>
    </div>
  )
}

function StripDemo() {
  const [compact, setCompact] = React.useState(false)

  return (
    <div className="flex w-full max-w-4xl flex-col gap-2">
      <AgentStatusStrip
        agents={AGENTS}
        max={compact ? 4 : 10}
        label="Agent 状态"
        description="跨 3 个项目的当前运行情况"
        actions={
          <Button size="xs" variant="outline" onClick={() => setCompact((v) => !v)}>
            {compact ? "展开" : "折叠"}
          </Button>
        }
      />
      <p className="px-0.5 text-xs text-muted-foreground">
        圆点是运行状态，方块是项目色；折叠时多出的 Agent 汇总成 +N。
      </p>
    </div>
  )
}

/* -------------------------------- entries -------------------------------- */

export const BATCH_A1_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-subagent-timeline",
    group: "L2 · 批量统计组件",
    navTitle: "子 Agent 时间线",
    title: "子 Agent 时间线 (Subagent Timeline)",
    sourceOrigin: "custom-block",
    registryName: "block-subagent-timeline",
    sourcePath: "registry-web/registry/blocks/agent/subagent-timeline.tsx",
    description:
      "多泳道时间线：条带按起止时间绝对定位，运行中的一段画到末端并保留开放右端，悬停给出耗时与摘要。",
    keywords: "subagent,timeline,泳道,gantt,并发,并行",
    usageSnippet: `<SubagentTimeline
  lanes={lanes}
  duration={60_000}
  maxSpans={4}
  label="子 Agent 时间线"
  description="一次批处理里的并行情况"
/>`,
    render: () => <TimelineDemo />,
  },
  {
    id: "block-worker-share-card",
    group: "L2 · 批量统计组件",
    navTitle: "工作份额卡",
    title: "工作份额卡 (Worker Share Card)",
    sourceOrigin: "custom-block",
    registryName: "block-worker-share-card",
    sourcePath: "registry-web/registry/blocks/agent/worker-share-card.tsx",
    description:
      "一条 100% 堆叠条拆开自身、子 Agent 与 review 三份额，下方按 worker 排行复现同样的构成。",
    keywords: "份额,占比,worker,子agent,review,排行",
    usageSnippet: `<WorkerShareCard
  parts={[
    { kind: "self", value: 412_800 },
    { kind: "subagent", value: 268_400 },
    { kind: "review", value: 96_200 },
  ]}
  workers={workers}
  unit="tokens"
  maxRows={4}
/>`,
    render: () => <ShareDemo />,
  },
  {
    id: "block-agent-activity-feed",
    group: "L2 · 批量统计组件",
    navTitle: "Agent 活动流",
    title: "Agent 活动流 (Agent Activity Feed)",
    sourceOrigin: "custom-block",
    registryName: "block-agent-activity-feed",
    sourcePath: "registry-web/registry/blocks/agent/agent-activity-feed.tsx",
    description:
      "权限申请、提问、计划与完成回执按时间堆叠的审计视图，带会话标识、状态点与待处理计数。",
    keywords: "活动,事件流,权限,提问,审计,feed",
    usageSnippet: `<AgentActivityFeed
  events={events}
  maxItems={6}
  label="Agent 活动"
  description="权限、提问、计划与完成回执"
  loading={loading}
/>`,
    render: () => <FeedDemo />,
  },
  {
    id: "block-agent-speed-rank",
    group: "L2 · 批量统计组件",
    navTitle: "模型速度排行",
    title: "模型速度排行 (Agent Speed Rank)",
    sourceOrigin: "custom-block",
    registryName: "block-agent-speed-rank",
    sourcePath: "registry-web/registry/blocks/agent/agent-speed-rank.tsx",
    description:
      "按输出速度或首字延迟排列模型，条长编码 tokens/s，副行给出 TTFT 与样本数并提示样本偏少。",
    keywords: "速度,ttft,tokens/s,模型,排行,延迟",
    usageSnippet: `<AgentSpeedRank
  items={items}
  sort="speed"
  lowSampleThreshold={20}
  label="模型速度排行"
/>`,
    render: () => <SpeedDemo />,
  },
  {
    id: "block-agent-status-strip",
    group: "L2 · 批量统计组件",
    navTitle: "Agent 状态条",
    title: "Agent 状态条 (Agent Status Strip)",
    sourceOrigin: "custom-block",
    registryName: "block-agent-status-strip",
    sourcePath: "registry-web/registry/blocks/agent/agent-status-strip.tsx",
    description:
      "一排状态灯回答「谁在干活、谁卡住」：圆点表示 working/waiting/done/blocked，方块是稳定的项目色。",
    keywords: "状态灯,agent,项目色,条纹,概览",
    usageSnippet: `<AgentStatusStrip
  agents={agents}
  max={10}
  label="Agent 状态"
  showCounts
/>`,
    render: () => <StripDemo />,
  },
]
