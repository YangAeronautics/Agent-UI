"use client"

import * as React from "react"
import { TeamHubDemo } from "./team-hub-demo"
import { ImportDemo } from "./import-demo"

import {
  AgentChatThread,
  type AgentThreadMessage,
  type CitationAnchorItem,
  type SubagentDispatchItem,
  type TurnDeliverableItem,
} from "@/registry/blocks/agent-ui/agent-chat-thread"
import { ComposerPanel } from "@/registry/blocks/agent-ui/composer-panel"
import type { ToolCallDecision } from "@/registry/ui/tool-call-card"
import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"

import {
  DEMO_AGENTS,
  DEMO_DETAIL_TABS,
  DEMO_DOSSIER_METRICS,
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
  ResearchSessionLineage,
  ResearchTopic,
} from "@/registry/blocks/agent-ui/research-workbench/research-types"

/** 演示：插件经贡献点注册的「开始」入口（文献子插件的三枚胶囊）。 */
const DEMO_PLUGIN_GUIDES: ResearchDetailGuide[] = [
  {
    id: "lit:survey",
    kind: "survey",
    label: "文献调研",
    description: "打开最近的调研综述与结论对照表",
    iconName: "survey",
    order: 20,
  },
  {
    id: "lit:paper",
    kind: "paper",
    label: "论文精读",
    description: "原页定位与四态出处核验",
    iconName: "paper",
    order: 25,
  },
  {
    id: "lit:search",
    kind: "paper-search",
    label: "检索与导入文献",
    description: "DOI、arXiv 或本地 PDF",
    iconName: "search",
    order: 30,
  },
]

function resolveDemoGuide(guide: ResearchDetailGuide): ResearchDetailTab | undefined {
  if (guide.kind === "survey") return DEMO_DETAIL_TABS.find((tab) => tab.kind === "survey")
  if (guide.kind === "paper") return DEMO_DETAIL_TABS.find((tab) => tab.kind === "paper")
  return {
    id: `plugin-${guide.id}`,
    kind: guide.kind,
    title: guide.label,
    address: `werden:${guide.kind}/`,
  }
}

function renderDemoPluginBody(tab: ResearchDetailTab): React.ReactNode | undefined {
  if (tab.kind !== "paper-search") return undefined
  return (
    <div className="flex flex-col gap-2 p-4 text-sm text-muted-foreground">
      <p>这是插件页签的演示占位。真实页面由文献子插件挂载。</p>
    </div>
  )
}

const DEMO_CITATIONS: Record<string, CitationAnchorItem> = {
  "anc-1": {
    id: "anc-1",
    index: 1,
    paperTitle: "Waverider leading-edge heating and L/D trade-off",
    authorsYear: "Anderson et al., 2024",
    page: 4,
    quote:
      "Increasing leading-edge radius from R = 0.5 mm to R = 2.0 mm at Mach 6 reduces peak stagnation heat flux by 41%, while inviscid-viscous L/D drops from 4.82 to 4.39 (-8.9%).",
    state: "verified",
    parseEngine: "mineru",
    precision: "block",
    address: DEMO_LINK_PAPER,
  },
  "anc-2": {
    id: "anc-2",
    index: 2,
    paperTitle: "Non-uniform bluntness optimization for hypersonic waveriders",
    authorsYear: "Chen & Liu, 2023",
    page: 7,
    quote:
      "Spanwise-graded leading-edge radius retains 96.4% of sharp-body L/D while satisfying the 1.2 MW/m² thermal limit at the symmetry plane.",
    state: "verified",
    parseEngine: "pdfjs",
    precision: "page",
    address: "werden:survey/tab-survey",
  },
  "anc-3": {
    id: "anc-3",
    index: 3,
    paperTitle: "Active transpiration cooling on blunted hypersonic intakes",
    authorsYear: "Santos et al., 2025",
    quote:
      "Abstract only: Transpiration cooling mass-flow budget under Mach 7 flight envelope requires full-text table verification.",
    state: "abstract_only",
    parseEngine: "abstract",
    precision: "text-only",
    address: "werden:survey/tab-survey",
  },
}

const DEMO_DELIVERABLES: TurnDeliverableItem[] = [
  {
    id: "deliv-survey-v2",
    kind: "survey",
    title: "乘波体前缘钝化气动热与升阻比权衡调研综述",
    summary: "已对齐 3 篇文献的前缘半径无量纲基准，附结论↔原文对照表。",
    version: 2,
    verifiedCount: 2,
    degradedReason: "1 条引文仅题录摘要（待补全文 PDF）",
    tabId: "tab-survey",
    address: "werden:survey/tab-survey",
  },
  {
    id: "deliv-paper-anderson",
    kind: "paper",
    title: "Waverider leading-edge heating (Anderson et al., 2024)",
    summary: "MinerU 版面精排已完成 · 共 12 页 · 第 4 页含核心实验对照曲线",
    verifiedCount: 1,
    tabId: "tab-paper",
    address: DEMO_LINK_PAPER,
  },
]

const SUPERVISOR_MESSAGES: AgentThreadMessage[] = [
  {
    id: "marker-sup",
    role: "marker",
    markerLabel: "课题主会话 · 演示记录",
    parts: [],
  },
  {
    id: "user-sup-1",
    role: "user",
    parts: [
      {
        type: "text",
        text: "乘波体前缘钝化之后，驻点热流能降多少、升阻比掉了多少？请派文献分身核对原文页码并整理综述。",
      },
    ],
  },
  {
    id: "assistant-sup-1",
    role: "assistant",
    authorLabel: "小准 · 课题总控",
    metricsLabel: "演示 · 协同 1 个专业分身 · 3 处证据锚点",
    citations: DEMO_CITATIONS,
    parts: [
      {
        type: "reasoning",
        id: "reason-sup-1",
        status: "done",
        duration: "0.6s",
        text: "该问题同时涉及气动热峰值下降幅度与升阻比损失比例。不同论文对前缘钝化半径 R 的无量纲基准不同，先派发「文献情报」分身拉取原文第 4 页与第 7 页定量表格，通过出处审计后再汇总。",
      },
      {
        type: "subagent-dispatch",
        id: "dispatch-lit-1",
        item: {
          dispatchId: "disp-lit-01",
          parentSessionId: "sess-supervisor",
          childSessionId: "sess-literature-01",
          agentName: "文献情报",
          presetId: "werden-literature@v4",
          nodeTitle: "乘波体前缘热流文献调研",
          task: "检索 Ma 6–7 乘波体前缘钝化半径对驻点热流与升阻比影响的定量实验/CFD 数据，定位原文页码并执行出处审计。",
          summary:
            "已筛查 12 篇候选论文，精读 2 篇本地全文并定位页级/块级锚点；1 篇外文新刊仅获取摘要已显式标黄。",
          status: "completed",
          tone: 2,
          duration: "14.2s",
          tokens: 6840,
          verifiedCitations: 2,
        },
      },
      {
        type: "text",
        text: "综合文献分身核验的原文数据，前缘钝化对热防护与气动效率呈显著非线性权衡：\n\n1. **均匀钝化的热流收益与升阻比代价**：在 $Ma = 6$ 工况下，前缘半径由 $0.5\\text{ mm}$ 增至 $2.0\\text{ mm}$ 时，驻点热流峰值下降 **41%**，但粘性升阻比由 $4.82$ 降至 $4.39$（损失 **8.9%**）[[cite:anc-1]]。\n2. **展向非均匀钝化折中方案**：在对称面采用较大钝化半径并向翼尖平滑过渡，可在满足 $1.2\\text{ MW/m}^2$ 热流上限的同时保留锐前缘构型 **96.4%** 的升阻比[[cite:anc-2]]。\n3. **主动发汗冷却耦合潜力**：$Ma = 7$ 更高热流包线下的冷却工质流量预算目前仅有题录摘要线索，尚未获取全文表格，已按规范标为待补全文核实[[cite:anc-3]]。",
      },
      {
        type: "deliverables",
        id: "deliv-sup-1",
        items: DEMO_DELIVERABLES,
      },
    ],
  },
]

const LITERATURE_CHILD_MESSAGES: AgentThreadMessage[] = [
  {
    id: "marker-lit",
    role: "marker",
    markerLabel: "专业分身子会话 · 由「小准 · 课题总控」派发",
    parts: [],
  },
  {
    id: "user-lit-1",
    role: "user",
    parts: [
      {
        type: "text",
        text: "【总控派活】检索 Ma 6–7 乘波体前缘钝化半径对驻点热流与升阻比影响的定量数据，定位原文页码并执行出处审计。",
      },
    ],
  },
  {
    id: "assistant-lit-1",
    role: "assistant",
    authorLabel: "文献情报 · v4",
    metricsLabel: "演示 · 子会话执行轨迹",
    citations: DEMO_CITATIONS,
    parts: [
      {
        type: "literature-tool",
        id: "lit-search-1",
        defaultOpen: true,
        meta: {
          variant: "search",
          toolName: "werden_lit_search",
          title: "多源学术检索：waverider blunted leading edge aerothermal L/D",
          status: "completed",
          duration: "2.1s",
          query: "waverider blunted leading edge heat flux lift-to-drag ratio",
          totalHits: 12,
          sourcesChecked: ["OpenAlex", "Crossref", "arXiv"],
          degraded: true,
          degradedReason:
            "Semantic Scholar 匿名配额触发 429 限流，已自动降级为 OpenAlex + Crossref + arXiv 联合去重，未伪造缺失源结果。",
          hits: [
            {
              paperId: "anderson-2024",
              title: "Waverider leading-edge heating and L/D trade-off",
              year: 2024,
              venue: "Journal of Spacecraft and Rockets",
              hasPdf: true,
              citationCount: 19,
            },
            {
              paperId: "chen-2023",
              title: "Non-uniform bluntness optimization for hypersonic waveriders",
              year: 2023,
              venue: "Aerospace Science and Technology",
              hasPdf: true,
              citationCount: 34,
            },
            {
              paperId: "santos-2025",
              title: "Active transpiration cooling on blunted hypersonic intakes",
              year: 2025,
              venue: "AIAA SciTech Forum",
              hasPdf: false,
              citationCount: 3,
            },
          ],
        },
      },
      {
        type: "literature-tool",
        id: "lit-parse-1",
        meta: {
          variant: "parse",
          toolName: "werden_paper_parse",
          title: "精排解析本地 PDF：Anderson_2024_JSR.pdf",
          status: "completed",
          duration: "6.8s",
          paperTitle: "Waverider leading-edge heating and L/D trade-off",
          parseEngine: "mineru",
          pageRange: "P.1 – P.12",
          anchorCount: 38,
          passagePreview:
            "Table 2 (Page 4): R = 0.5 mm → q_w = 2.05 MW/m², L/D = 4.82; R = 2.0 mm → q_w = 1.21 MW/m² (-41%), L/D = 4.39 (-8.9%).",
        },
      },
      {
        type: "literature-tool",
        id: "lit-audit-1",
        meta: {
          variant: "audit",
          toolName: "werden_evidence_audit",
          title: "写入综述前执行出处完整性审计",
          status: "completed",
          duration: "0.4s",
          checkedClaims: 3,
          passedClaims: 3,
        },
      },
      {
        type: "tool-call",
        id: "tool-lit-1",
        toolName: "paper_export_bibtex",
        title: "写入课题参考文献库 topics/waverider/refs.bib",
        status: "approval-requested",
        command: "paper_export_bibtex --topic waverider --entries 3",
      },
      {
        type: "text",
        text: "已完成检索、版面级解析与出处审计，定量对比已写入综述 `v2`[[cite:anc-1,anc-2]]，其中 Santos 2025 因缺少本地全文 PDF 标记为摘要级线索[[cite:anc-3]]。点击左上角「回总控」即可返回主对话。",
      },
      {
        type: "deliverables",
        id: "deliv-lit-1",
        items: DEMO_DELIVERABLES,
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
  const [supervisorMessages, setSupervisorMessages] = React.useState(SUPERVISOR_MESSAGES)
  const [childMessages, setChildMessages] = React.useState(LITERATURE_CHILD_MESSAGES)
  const [lineage, setLineage] = React.useState<
    ResearchSessionLineage | undefined
  >(undefined)
  const [screen, setScreen] = React.useState<ResearchScreen>("home")
  const [activeAgentId, setActiveAgentId] = React.useState(
    DEMO_AGENTS[0]?.id ?? "werden-supervisor"
  )
  const [topics, setTopics] = React.useState<ResearchTopic[]>(DEMO_TOPICS)
  const [graphNodes, setGraphNodes] = React.useState<ResearchGraphNode[]>(DEMO_GRAPH_NODES)
  const createdObjectSequence = React.useRef(0)
  const [activeTopicId, setActiveTopicId] = React.useState<string | undefined>(undefined)
  const [tabs, setTabs] = React.useState<ResearchDetailTab[]>([])
  const [activeTabId, setActiveTabId] = React.useState<string | undefined>(undefined)
  const [detailOpen, setDetailOpen] = React.useState(false)
  const timers = React.useRef<number[]>([])

  const activeMessages = lineage ? childMessages : supervisorMessages
  const setActiveMessages = lineage ? setChildMessages : setSupervisorMessages

  const activeAgent =
    DEMO_AGENTS.find((item) => item.id === activeAgentId) ?? DEMO_AGENTS[0]

  React.useEffect(() => {
    const pending = timers.current
    return () => {
      for (const id of pending) window.clearTimeout(id)
    }
  }, [])

  function openTab(tab: ResearchDetailTab) {
    setTabs((current) =>
      current.some((item) => item.id === tab.id) ? current : [...current, tab]
    )
    setActiveTabId(tab.id)
    setDetailOpen(true)
  }

  function openHref(href: string) {
    const tab = tabForHref(href)
    if (tab !== undefined) openTab(tab)
  }

  function handleOpenDeliverable(item: TurnDeliverableItem) {
    const target =
      (item.tabId
        ? DEMO_DETAIL_TABS.find((t) => t.id === item.tabId)
        : undefined) ??
      (item.address ? tabForHref(item.address) : undefined) ??
      DEMO_DETAIL_TABS[0]
    if (target) openTab(target)
  }

  function handleOpenCitation(citation: CitationAnchorItem) {
    const target =
      (citation.address ? tabForHref(citation.address) : undefined) ??
      DEMO_DETAIL_TABS.find((t) =>
        citation.page !== undefined ? t.kind === "paper" : t.kind === "survey"
      )
    if (target) openTab(target)
  }

  function handleOpenSubagentSession(dispatch: SubagentDispatchItem) {
    setActiveTopicId((current) => current ?? topics[0]?.id)
    setActiveAgentId("werden-literature")
    setLineage({
      parentSessionId: dispatch.parentSessionId,
      parentLabel: "小准 · 课题总控",
      currentLabel: `${dispatch.agentName} · ${dispatch.nodeTitle ?? "子会话"}`,
    })
    setScreen("stream")
  }

  function handleReturnToParent() {
    setLineage(undefined)
    setActiveAgentId("werden-supervisor")
    setScreen("stream")
  }

  function settle(id: string, text: string) {
    setActiveMessages((current) =>
      current.map((message) =>
        message.id === id
          ? {
              ...message,
              streaming: false,
              metricsLabel: "演示 · 未接通真实模型",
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
    const replyId = `reply-${activeMessages.length}`
    const speaker = activeAgent?.name ?? "小准"
    if (screen === "home") {
      setActiveTopicId((current) => current ?? topics[0]?.id)
      setScreen("stream")
    }
    setActiveMessages((current) => [
      ...current,
      {
        id: `user-${current.length}`,
        role: "user",
        parts: [{ type: "text", text: trimmed }],
      },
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
            text: "正在检索本地课题证据库（演示状态，尚未发送至宿主模型）…",
          },
        ],
      },
    ])
    setDraft("")
    setStatus("streaming")
    const finish = () =>
      settle(
        replyId,
        `${speaker}演示回复：已记录「${trimmed.slice(0, 42)}」。组件库预览页仅演示流式布局与卡片交互。`
      )
    if (!shouldAnimate) {
      finish()
      return
    }
    const timer = window.setTimeout(finish, 700)
    timers.current.push(timer)
  }

  function handleNewSession(agentId: string) {
    const picked = DEMO_AGENTS.find((item) => item.id === agentId) ?? activeAgent
    setLineage(undefined)
    setActiveAgentId(agentId)
    setActiveTopicId((current) => current ?? topics[0]?.id)
    setSupervisorMessages([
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

  function onToolDecision(
    messageId: string,
    toolCallId: string,
    decision: ToolCallDecision
  ) {
    setActiveMessages((current) =>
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
              terminalOutput:
                decision === "deny"
                  ? "用户已拒绝导出 BibTeX。"
                  : "已写入 topics/waverider/refs.bib（共 3 条题录）。",
            }
          }),
        }
      })
    )
  }

  return (
    <ResearchWorkbench
      renderAgentHub={(view) => <TeamHubDemo activeView={view} hideHeader />}
      agentHubCount={5}
      catalogImport={<ImportDemo />}
      {...(className !== undefined ? { className } : {})}
      demo
      screen={screen}
      onScreenChange={setScreen}
      activeAgentId={activeAgentId}
      onActiveAgentChange={(agent) => {
        setActiveAgentId(agent.id)
        if (lineage && agent.id !== "werden-literature") {
          setLineage(undefined)
        }
      }}
      lineage={lineage}
      onReturnToParent={handleReturnToParent}
      dossierMetrics={DEMO_DOSSIER_METRICS}
      topics={topics}
      graphNodes={graphNodes}
      {...(activeTopicId !== undefined ? { activeTopicId } : {})}
      onTopicChange={setActiveTopicId}
      composer={
        <ComposerPanel
          value={draft}
          onValueChange={setDraft}
          status={status}
          placeholder={`问问${activeAgent?.name ?? "小准"}。这是组件库演示，不会发给模型。`}
          onSubmit={(payload) => send(payload.text)}
          onStop={() => setStatus("idle")}
        />
      }
      thread={
        <AgentChatThread
          messages={activeMessages}
          onToolDecision={onToolDecision}
          onOpenArtifact={(artifact) => {
            const tab = DEMO_DETAIL_TABS.find((item) => item.id === artifact.tabId)
            if (tab !== undefined) openTab(tab)
          }}
          onOpenDeliverable={handleOpenDeliverable}
          onOpenCitation={handleOpenCitation}
          onOpenSubagentSession={handleOpenSubagentSession}
          onSelectPaper={() => {
            const paperTab = DEMO_DETAIL_TABS.find((t) => t.kind === "paper")
            if (paperTab) openTab(paperTab)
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
      threadActivityKey={activeMessages.length}
      onNewSession={handleNewSession}
      onCreateTopic={handleCreateTopic}
      onAskWithReference={(_topicId, reference) => setDraft(`@${reference.address} `)}
      onShareObject={(targetTopicId, objectId) => {
        setGraphNodes((current) => {
          const external = current.find((node) => node.id === objectId && node.topicId === targetTopicId && node.ghost)
          const source = external?.ghost && current.find((node) => node.id === objectId && node.topicId === external.ghost?.topicId && !node.ghost)
          if (!external || !source) return current
          const sharedTopics = topics.filter((topic) => topic.id === targetTopicId || current.some((node) => node.id === objectId && node.topicId === topic.id && !node.ghost))
            .map(({ id, title }) => ({ id, title }))
          return current.map((node) => {
            if (node === external) {
              const placement = { ...node }
              delete placement.ghost
              return { ...placement, sharedTopics, placementRevision: 0 }
            }
            return node.id === objectId && !node.ghost ? { ...node, sharedTopics } : node
          })
        })
      }}
      onMoveObject={(targetTopicId, objectId, position, expectedRevision) => {
        setGraphNodes((current) => current.map((node) => node.id === objectId && node.topicId === targetTopicId && node.placementRevision === expectedRevision
          ? { ...node, ...position, placementRevision: expectedRevision + 1 }
          : node))
      }}
      onCreateObject={(targetTopicId, input) => {
        const id = `demo-object-${++createdObjectSequence.current}`
        setGraphNodes((current) => [...current, {
          id, topicId: targetTopicId, kind: input.kind, title: input.title,
          ...input.position, state: "idle", placementRevision: 0,
        }])
      }}
      onExportTopic={(targetTopicId) => {
        const topic = topics.find((item) => item.id === targetTopicId)
        if (!topic) return
        const objects = graphNodes.filter((node) => node.kind !== "topic" && !node.ghost && node.topicId === targetTopicId)
        const markdown = [`# ${topic.title}`, topic.summary, ...objects.map((node) => `## ${node.title}\n\n${node.preview?.markdown ?? node.preview?.summary ?? ""}`)].join("\n\n")
        const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }))
        const link = document.createElement("a")
        link.href = url
        link.download = `${targetTopicId}-demo.md`
        link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }}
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
