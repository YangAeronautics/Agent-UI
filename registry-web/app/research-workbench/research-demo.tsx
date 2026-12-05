"use client"

import * as React from "react"
import { TeamHubDemo } from "./team-hub-demo"
import { ImportDemo } from "./import-demo"

import {
  AgentChatThread,
  type AgentThreadMessage,
} from "@/registry/blocks/agent-ui/agent-chat-thread"
import { ComposerPanel } from "@/registry/blocks/agent-ui/composer-panel"
import type { ToolCallDecision } from "@/registry/ui/tool-call-card"
import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"

import {
  DEMO_AGENTS,
  DEMO_DETAIL_TABS,
  DEMO_GRAPH_NODES,
  DEMO_LINK_PAPER,
  DEMO_RUNNING_AGENT_IDS,
  DEMO_TOPICS,
} from "@/registry/blocks/agent-ui/research-workbench/research-data"
import { ResearchWorkbench } from "@/registry/blocks/agent-ui/research-workbench/research-workbench"
import type {
  ResearchDetailGuide,
  ResearchDetailTab,
  ResearchGraphNode,
  ResearchScreen,
  ResearchTopic,
} from "@/registry/blocks/agent-ui/research-workbench/research-types"

/** 演示：插件经贡献点注册的「开始」入口（文献子插件的三枚胶囊）。 */
const DEMO_PLUGIN_GUIDES: ResearchDetailGuide[] = [
  { id: "lit:survey", kind: "survey", label: "文献调研", description: "打开最近的调研报告", iconName: "survey", order: 20 },
  { id: "lit:paper", kind: "paper", label: "论文精读", description: "原页定位与出处高亮", iconName: "paper", order: 25 },
  { id: "lit:search", kind: "paper-search", label: "检索与导入文献", description: "DOI、arXiv 或本地 PDF", iconName: "search", order: 30 },
]

function resolveDemoGuide(guide: ResearchDetailGuide): ResearchDetailTab | undefined {
  if (guide.kind === "survey") return DEMO_DETAIL_TABS.find((tab) => tab.kind === "survey")
  if (guide.kind === "paper") return DEMO_DETAIL_TABS.find((tab) => tab.kind === "paper")
  return { id: `plugin-${guide.id}`, kind: guide.kind, title: guide.label, address: `werden:${guide.kind}/` }
}

function renderDemoPluginBody(tab: ResearchDetailTab): React.ReactNode | undefined {
  if (tab.kind !== "paper-search") return undefined
  return (
    <div className="flex flex-col gap-2 p-4 text-sm text-muted-foreground">
      <p>这是插件页签的演示占位。真实页面由文献子插件挂载。</p>
    </div>
  )
}

const DEMO_MESSAGES: AgentThreadMessage[] = [
  {
    id: "marker-1",
    role: "marker",
    markerLabel: "演示记录",
    parts: [],
  },
  {
    id: "user-1",
    role: "user",
    parts: [{ type: "text", text: "前缘钝化之后，升阻比掉了多少？请标出处。" }],
  },
  {
    id: "assistant-1",
    role: "assistant",
    authorLabel: "文献分身 · 演示",
    metricsLabel: "演示 · 未接通模型",
    parts: [
      {
        type: "reasoning",
        id: "reason-1",
        status: "done",
        duration: "0.4s",
        text: "先看热流，再看升阻比。两篇文献对半径的定义不一致，不能直接相减。",
      },
      {
        type: "task-list",
        id: "tasks-1",
        tasks: [
          {
            title: "对上三篇文献的前缘定义",
            steps: [
              { label: "热流曲线只覆盖锐前缘", query: "leading edge" },
              { label: "半径增大后升阻比下降" },
            ],
          },
        ],
      },
      {
        type: "tool-call",
        id: "tool-1",
        toolName: "paper_read",
        title: "打开第 4 页",
        status: "approval-requested",
        command: "paper_read --page 4",
      },
      {
        type: "text",
        text: "半径增大后升阻比下降。具体掉多少，要回到 [原文第 4 页](" + DEMO_LINK_PAPER + ")。",
      },
      {
        type: "artifact",
        artifact: {
          id: "artifact-survey",
          kind: "调研报告",
          title: "乘波体前缘文献调研",
          summary: "三篇文献，半径定义还没对齐。",
          tabId: "tab-survey",
          address: "werden:survey/tab-survey",
        },
      },
    ],
  },
]

function tabForHref(href: string): ResearchDetailTab | undefined {
  const id = href.split("/").pop()
  return DEMO_DETAIL_TABS.find((tab) => tab.id === id)
}

export function ResearchWorkbenchDemo({ className }: { className?: string }) {
  const { shouldAnimate } = useMotionConfig()
  const [draft, setDraft] = React.useState("")
  const [status, setStatus] = React.useState<"idle" | "streaming">("idle")
  const [messages, setMessages] = React.useState(DEMO_MESSAGES)
  const [screen, setScreen] = React.useState<ResearchScreen>("home")
  const [activeAgentId, setActiveAgentId] = React.useState(
    DEMO_AGENTS[0]?.id ?? "werden-supervisor"
  )
  const [topics, setTopics] = React.useState<ResearchTopic[]>(DEMO_TOPICS)
  const [graphNodes, setGraphNodes] = React.useState<ResearchGraphNode[]>(DEMO_GRAPH_NODES)
  const [activeTopicId, setActiveTopicId] = React.useState<string | undefined>(undefined)
  const [tabs, setTabs] = React.useState<ResearchDetailTab[]>([])
  const [activeTabId, setActiveTabId] = React.useState<string | undefined>(undefined)
  const [detailOpen, setDetailOpen] = React.useState(false)
  const timers = React.useRef<number[]>([])
  const activeAgent =
    DEMO_AGENTS.find((item) => item.id === activeAgentId) ?? DEMO_AGENTS[0]

  React.useEffect(() => {
    const pending = timers.current
    return () => {
      for (const id of pending) window.clearTimeout(id)
    }
  }, [])

  function openTab(tab: ResearchDetailTab) {
    setTabs((current) => (current.some((item) => item.id === tab.id) ? current : [...current, tab]))
    setActiveTabId(tab.id)
    setDetailOpen(true)
  }

  function openHref(href: string) {
    const tab = tabForHref(href)
    if (tab !== undefined) openTab(tab)
  }

  function settle(id: string, text: string) {
    setMessages((current) =>
      current.map((message) =>
        message.id === id
          ? {
              ...message,
              streaming: false,
              metricsLabel: "演示 · 未接通模型",
              parts: [
                ...message.parts.filter((part) => part.type !== "text"),
                { type: "text", text },
              ],
            }
          : message
      )
    )
    setStatus("idle")
  }

  function send(text: string) {
    const trimmed = text.trim()
    if (trimmed.length === 0 || status === "streaming") return
    const replyId = `reply-${messages.length}`
    const speaker = activeAgent?.name ?? "小准"
    if (screen === "home") {
      setActiveTopicId((current) => current ?? topics[0]?.id)
      setScreen("stream")
    }
    setMessages((current) => [
      ...current,
      { id: `user-${current.length}`, role: "user", parts: [{ type: "text", text: trimmed }] },
      {
        id: replyId,
        role: "assistant",
        authorLabel: `${speaker} · 演示`,
        streaming: true,
        parts: [
          {
            type: "reasoning",
            id: `${replyId}-reason`,
            status: "streaming",
            text: "这是一条演示回复，没有发给模型。",
          },
        ],
      },
    ])
    setDraft("")
    setStatus("streaming")
    const finish = () =>
      settle(replyId, `${speaker}演示回复：${trimmed.slice(0, 42)}。对话尚未接通 DSH 会话。`)
    if (!shouldAnimate) {
      finish()
      return
    }
    const timer = window.setTimeout(finish, 700)
    timers.current.push(timer)
  }

  function handleNewSession(agentId: string) {
    const picked = DEMO_AGENTS.find((item) => item.id === agentId) ?? activeAgent
    setActiveTopicId((current) => current ?? topics[0]?.id)
    setMessages([
      {
        id: `marker-new-${Date.now()}`,
        role: "marker",
        markerLabel: `新会话 · ${picked?.name ?? "小准"}（演示）`,
        parts: [],
      },
    ])
    setScreen("stream")
  }

  function handleCreateTopic() {
    const nextIndex = topics.length + 1
    const id = `topic-new-${nextIndex}`
    const title = `新科研课题 ${nextIndex}`
    setTopics((current) => [
      ...current,
      { id, title, summary: "从零开始的空白课题（演示）。", nodes: [] },
    ])
    setGraphNodes((current) => [
      ...current,
      {
        id,
        topicId: id,
        title,
        kind: "topic",
        state: "idle",
        sessionCount: 0,
        x: 120 + (nextIndex - 1) * 260,
        y: 220,
      },
    ])
    setActiveTopicId(id)
    setScreen("canvas")
  }

  function onToolDecision(messageId: string, toolCallId: string, decision: ToolCallDecision) {
    setMessages((current) =>
      current.map((message) => {
        if (message.id !== messageId) return message
        return {
          ...message,
          parts: message.parts.map((part) => {
            if (part.type !== "tool-call" || part.id !== toolCallId) return part
            return {
              ...part,
              status: decision === "deny" ? "denied" : "completed",
              exitCode: decision === "deny" ? 1 : 0,
              terminalOutput: decision === "deny" ? "已拒绝" : "演示：没有真的打开论文。",
            }
          }),
        }
      })
    )
  }

  return (
    <ResearchWorkbench
      agentHub={<TeamHubDemo />}
      catalogImport={<ImportDemo />}
      {...(className !== undefined ? { className } : {})}
      demo
      screen={screen}
      onScreenChange={setScreen}
      activeAgentId={activeAgentId}
      onActiveAgentChange={(agent) => setActiveAgentId(agent.id)}
      topics={topics}
      graphNodes={graphNodes}
      {...(activeTopicId !== undefined ? { activeTopicId } : {})}
      onTopicChange={setActiveTopicId}
      composer={
        <ComposerPanel
          value={draft}
          onValueChange={setDraft}
          status={status}
          placeholder={`问问${activeAgent?.name ?? "小准"}。这是演示，不会发给模型。`}
          onSubmit={(payload) => send(payload.text)}
          onStop={() => setStatus("idle")}
        />
      }
      thread={
        <AgentChatThread
          messages={messages}
          onToolDecision={onToolDecision}
          onOpenArtifact={(artifact) => {
            const tab = DEMO_DETAIL_TABS.find((item) => item.id === artifact.tabId)
            if (tab !== undefined) openTab(tab)
          }}
          onActivateLink={openHref}
          className="h-full"
        />
      }
      detailOpen={detailOpen}
      onDetailOpenChange={setDetailOpen}
      detailTabs={tabs}
      onDetailTabsChange={setTabs}
      {...(activeTabId !== undefined ? { activeDetailTabId: activeTabId } : {})}
      onActiveDetailTabChange={setActiveTabId}
      onQuickPrompt={setDraft}
      onMiniSubmit={send}
      onExit={() => undefined}
      runningAgentIds={DEMO_RUNNING_AGENT_IDS}
      detailGuides={DEMO_PLUGIN_GUIDES}
      resolveGuide={resolveDemoGuide}
      renderDetailBody={renderDemoPluginBody}
      threadActivityKey={messages.length}
      onNewSession={handleNewSession}
      onCreateTopic={handleCreateTopic}
    />
  )
}

export function ResearchWorkbenchDemoFrame({ className }: { className?: string }) {
  return (
    <div className={cn("h-svh bg-background", className)}>
      <ResearchWorkbenchDemo className="h-full rounded-none border-0" />
    </div>
  )
}
