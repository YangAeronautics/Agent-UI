"use client"

import * as React from "react"
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  GitBranchIcon,
  PlayIcon,
  ShieldAlertIcon,
} from "lucide-react"

import { AgentTemplate } from "@/app/agent-template/agent-template"
import {
  AuthCard,
  AuthMediaCarousel,
  type AuthLayout,
  type AuthMode,
} from "@/registry/blocks/agent-ui/auth-card"
import { TeamHubDemo } from "@/app/research-workbench/team-hub-demo"
import { ImportDemo } from "@/app/research-workbench/import-demo"
import { ResearchWorkbenchDemo } from "@/app/research-workbench/research-demo"
import { TexVisualEditor } from "@/registry/blocks/agent-ui/tex-visual-editor"
import { AiStart } from "@/registry/blocks/agent-ui/screens/ai-start"
import { CreateCardSchemes } from "@/registry/blocks/agent-ui/screens/create-card-schemes"
import { RecordPage } from "@/registry/blocks/agent-ui/screens/record-page"
import { SettingsModal } from "@/registry/blocks/agent-ui/screens/settings-modal"
import { SignInShowcase } from "@/registry/blocks/agent-ui/screens/sign-in-showcase"
import { UploadDocuments } from "@/registry/blocks/agent-ui/screens/upload-documents"
import { WorkflowCanvas } from "@/registry/blocks/agent-ui/screens/workflow-canvas"
import {
  AgentChatThread,
  type AgentThreadMessage,
} from "@/registry/blocks/agent-ui/agent-chat-thread"
import { AiProfileShell } from "@/registry/blocks/agent-ui/ai-profile/ai-profile-shell"
import { AgentCreator } from "@/registry/blocks/agent-ui/agent-creator/agent-editor"
import { INITIAL_AGENTS } from "@/registry/blocks/agent-ui/agent-creator/data"
import { AgentLimitsCard } from "@/registry/blocks/agent-ui/agent-limits-card"
import { AgentProgress } from "@/registry/blocks/agent-ui/agent-progress"
import {
  ComposerPanel,
  DEFAULT_MCP_SERVERS,
  DEFAULT_TRIGGER_SUGGESTIONS,
  EFFORT_LEVELS,
  type ComposerAttachmentItem as PanelAttachmentItem,
  type ComposerMcpServer,
  type ComposerPermissionMode,
} from "@/registry/blocks/agent-ui/composer-panel"
import { Button } from "@/registry/ui/button"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/registry/ui/code-block"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/registry/ui/item"
import { Spinner } from "@/registry/ui/spinner"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/registry/ui/trace"

import type { ShowcaseEntry } from "./types"

function AgentChatThreadInteractive() {
  const [stage, setStage] = React.useState<
    "approval" | "running-cmd" | "settled" | "denied"
  >("approval")
  const [replaySeed, setReplaySeed] = React.useState(0)
  const [extraReplies, setExtraReplies] = React.useState<AgentThreadMessage[]>(
    []
  )

  function handleReplay() {
    setStage("approval")
    setExtraReplies([])
    setReplaySeed((s) => s + 1)
  }

  function handleDecision(decision: "allow-once" | "allow-session" | "deny") {
    if (decision === "deny") {
      setStage("denied")
      return
    }
    setStage("running-cmd")
    window.setTimeout(() => {
      setStage("settled")
    }, 900)
  }

  const messages = React.useMemo<AgentThreadMessage[]>(() => {
    const isSettled = stage === "settled" || stage === "denied"
    const base: AgentThreadMessage[] = [
      {
        id: "m-marker",
        role: "marker",
        markerLabel: "今日 16:30 · 已挂载 auth-service 工作区上下文",
        parts: [],
      },
      {
        id: "m-user-1",
        role: "user",
        parts: [
          {
            type: "attachment",
            files: [
              {
                id: "f-1",
                name: "error-spike.csv",
                meta: "64 KB · 告警采样",
                kind: "sheet",
              },
            ],
          },
          {
            type: "text",
            text: "帮我排查高并发下鉴权连接池偶发挂起的原因，打上补丁后跑一下单测验证。",
          },
        ],
      },
      {
        id: `m-ai-1-${replaySeed}`,
        role: "assistant",
        authorLabel: "架构智能体 · Claude 4.5 Sonnet",
        streaming: !isSettled,
        metricsLabel: "耗时 2.9s · 消耗 1,380 Tokens",
        parts: [
          {
            type: "reasoning",
            id: "r-1",
            status: "done",
            duration: "1.2s",
            text: "告警显示请求卡在 session 读取阶段而非下游 DB 慢查询。优先扫描连接池初始化参数，确认是否缺少获取连接超时上限（acquireTimeoutMillis），避免连接耗尽时无限等待。",
          },
          {
            type: "task-list",
            id: "tl-1",
            workingLabel:
              stage === "approval"
                ? "已完成上下文检索，等待命令执行审批…"
                : "正在执行回归验证…",
            tasks: [
              {
                runningTitle: "正在检索鉴权与连接池源码…",
                title: "已定位并交叉验证 3 处上下文",
                steps: [
                  {
                    label: "扫描鉴权中间件与会话池配置",
                    chips: [
                      { label: "src/auth/middleware.ts" },
                      { label: "src/lib/session.ts" },
                    ],
                  },
                  {
                    label: "查阅连接池超时最佳实践与内部规范",
                    query: "acquireTimeoutMillis",
                    sources: [
                      {
                        title: "Tarn.js Pool Timeout Spec",
                        domain: "github.com/vincit",
                        href: "https://github.com",
                        kind: "web",
                      },
                      {
                        title: "高并发连接池防雪崩指南",
                        domain: "docs/reliability.md",
                        kind: "doc",
                      },
                      {
                        title: "session-pool.test.ts",
                        domain: "tests/auth",
                        kind: "code",
                      },
                      {
                        title: "Redis Cluster Failover Notes",
                        domain: "redis.io/docs",
                        kind: "web",
                      },
                    ],
                  },
                  {
                    label: "确认根因：createPool 未显式声明获取超时阈值",
                  },
                ],
              },
            ],
          },
          {
            type: "tool-call",
            id: "tc-diff",
            toolName: "edit_file",
            title: "为 session.ts 补充连接池获取超时保护",
            status: "completed",
            duration: "180ms",
            filePath: "src/lib/session.ts",
            startLine: 16,
            defaultOpen: stage === "approval",
            diffLines: [
              { text: "export const sessionPool = createPool({" },
              { text: "  max: 20,", variant: "default" },
              { text: "  idleTimeoutMillis: 30_000,", variant: "removed" },
              { text: "  idleTimeoutMillis: 15_000,", variant: "added" },
              { text: "  acquireTimeoutMillis: 3_000,", variant: "added" },
              { text: "})" },
            ],
          },
          {
            type: "tool-call",
            id: "tc-cmd",
            toolName: "run_command",
            title: "执行鉴权连接池并发回归单测",
            status:
              stage === "approval"
                ? "approval-requested"
                : stage === "running-cmd"
                  ? "running"
                  : stage === "denied"
                    ? "denied"
                    : "completed",
            duration: stage === "settled" ? "840ms" : undefined,
            command: "pnpm --filter auth-service test session-pool.test.ts",
            terminalOutput:
              stage === "running-cmd"
                ? "Running vitest v3.1...\n  ⋯ tests/auth/session-pool.test.ts"
                : stage === "settled"
                  ? "✓ tests/auth/session-pool.test.ts (8 tests) 812ms\n  ✓ rejects fast after 3000ms when pool is exhausted\n  ✓ recycles idle connections cleanly"
                  : undefined,
            exitCode: stage === "settled" ? 0 : undefined,
          },
          ...(stage === "settled"
            ? [
                {
                  type: "text" as const,
                  text: "已完成修复并通过全部 **8 项并发回归测试**（注意上方思考链与只读任务树已自动收拢为摘要行，点击即可随时回看）：\n\n- 在 `src/lib/session.ts` 中新增 `acquireTimeoutMillis: 3_000`，连接池耗尽时将在 3 秒内快速失败触发降级，彻底消除无限挂起。\n- 将空闲回收周期 `idleTimeoutMillis` 从 30s 收紧至 `15_000` ms，加速突发流量后的句柄释放。",
                },
              ]
            : stage === "denied"
              ? [
                  {
                    type: "text" as const,
                    text: "已按你的指令跳过本地测试命令执行；代码补丁 `src/lib/session.ts` 已保留在工作区，你可以稍后手动运行 `pnpm test` 验证。",
                  },
                ]
              : []),
        ],
      },
      ...extraReplies,
    ]
    return base
  }, [extraReplies, replaySeed, stage])

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          体验**轻重双轨 Tool-Call**：先点击下方黄框中的{" "}
          <strong className="text-foreground">「允许执行」</strong>{" "}
          观察终端跑通后思考链与任务树**自动整轮收拢** + 正文段落柔光显影：
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="xs" onClick={handleReplay}>
            <PlayIcon className="size-3" />
            <span>重播流式与审批全流程</span>
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() =>
              setExtraReplies((prev) => [
                ...prev,
                {
                  id: `u-follow-${Date.now()}`,
                  role: "user",
                  parts: [
                    {
                      type: "text",
                      text: "还需要同步检查监控告警阈值吗？",
                    },
                  ],
                },
                {
                  id: `a-follow-${Date.now()}`,
                  role: "assistant",
                  authorLabel: "架构智能体 · Claude 4.5 Sonnet",
                  metricsLabel: "耗时 0.8s · 310 Tokens",
                  parts: [
                    {
                      type: "text",
                      text: "建议在 Prometheus 中新增 `pool_waiting_clients > 5` 持续 30 秒的预警规则，可在彻底超时前提前扩容。",
                    },
                  ],
                },
              ])
            }
          >
            模拟追加一轮追问 (测吸底滚动)
          </Button>
        </div>
      </div>

      <div className="h-[580px] overflow-hidden rounded-3xl border bg-background shadow-xs">
        <AgentChatThread
          messages={messages}
          onToolDecision={(_msgId, _toolId, decision) =>
            handleDecision(decision)
          }
          onRegenerate={() => handleReplay()}
        />
      </div>
    </div>
  )
}

function ComposerPanelInteractive() {
  const [text, setText] = React.useState(
    "请结合已挂载的架构宪章，检查新组件是否存在野生 CSS 变量或圆角越界。"
  )
  const [status, setStatus] = React.useState<"idle" | "streaming">("idle")
  const [contextPct, setContextPct] = React.useState(57)
  const [permission, setPermission] =
    React.useState<ComposerPermissionMode>("auto")
  const [modelId, setModelId] = React.useState("anthropic/claude-4.5-sonnet")
  const [effort, setEffort] = React.useState(2)
  const [mcpServers, setMcpServers] =
    React.useState<ComposerMcpServer[]>(DEFAULT_MCP_SERVERS)
  const [attachments, setAttachments] = React.useState<PanelAttachmentItem[]>([
    { id: "att-1", name: "api-spec.yaml", kind: "code" },
    { id: "att-2", name: "retention-q4.csv", kind: "spreadsheet" },
    { id: "att-3", name: "design-tokens.pdf", kind: "document", progress: 68 },
  ])
  const [lastSubmitSummary, setLastSubmitSummary] = React.useState<string | null>(
    null
  )

  function simulateUpload() {
    const id = `upload-${Date.now()}`
    setAttachments((prev) => [
      ...prev,
      { id, name: `trace-${prev.length + 1}.json`, kind: "code", progress: 14 },
    ])
    const steps = [42, 76, 100]
    steps.forEach((p, idx) => {
      setTimeout(() => {
        setAttachments((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, progress: p >= 100 ? undefined : p }
              : item
          )
        )
      }, (idx + 1) * 550)
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 pt-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          试着在输入框键入 <code>@</code> 或 <code>/</code>，或点开左下角{" "}
          <code>+</code> 开关 MCP、右下角切换厂商与 Effort 滑块：
        </span>
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="xs" onClick={simulateUpload}>
            模拟上传进度环
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() => setContextPct((p) => (p >= 80 ? 57 : 86))}
          >
            水位: {contextPct}%
          </Button>
          <Button
            variant="outline"
            size="xs"
            onClick={() =>
              setStatus((s) => (s === "idle" ? "streaming" : "idle"))
            }
          >
            {status === "streaming" ? "流式生成中" : "空闲待命"}
          </Button>
        </div>
      </div>

      <ComposerPanel
        value={text}
        onValueChange={setText}
        status={status}
        contextPercent={contextPct}
        contextTokensLabel={
          contextPct >= 80 ? "172K / 200K Tokens (建议压缩)" : "114K / 200K Tokens"
        }
        attachments={attachments}
        onRemoveAttachment={(id) =>
          setAttachments((prev) => prev.filter((a) => a.id !== id))
        }
        onAddAttachment={() => simulateUpload()}
        mcpServers={mcpServers}
        onToggleMcpServer={(id, enabled) =>
          setMcpServers((prev) =>
            prev.map((s) => (s.id === id ? { ...s, enabled } : s))
          )
        }
        defaultReferences={[DEFAULT_TRIGGER_SUGGESTIONS[0]]}
        permission={permission}
        onPermissionChange={setPermission}
        modelId={modelId}
        onModelChange={setModelId}
        effort={effort}
        onEffortChange={setEffort}
        onSubmit={(payload) => {
          setStatus("streaming")
          setLastSubmitSummary(
            `已发送 [${payload.permission.toUpperCase()} · ${payload.modelId} · Effort=${EFFORT_LEVELS[payload.effort]}] 引用 ${payload.references.length} 项：${payload.text || "(仅附件/引用)"}`
          )
        }}
        onStop={() => setStatus("idle")}
      />

      {lastSubmitSummary && (
        <div className="rounded-xl border bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
          {lastSubmitSummary}
        </div>
      )}
    </div>
  )
}

function AgentCreatorInteractive() {
  const [agent, setAgent] = React.useState(INITIAL_AGENTS[0])
  return (
    <div className="mx-auto h-[620px] w-full max-w-[356px]">
      <AgentCreator agent={agent} onChange={setAgent} />
    </div>
  )
}

function TraceApprovalDiffInteractive() {
  const [decision, setDecision] = React.useState<
    "pending" | "approved" | "rejected"
  >("pending")

  return (
    <div className="grid grid-cols-1 gap-4 @2xl/main:grid-cols-2">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border bg-background p-4">
        <Trace>
          <TraceCollapsible defaultOpen>
            <TraceCollapsibleTrigger>
              <TraceLine>
                <TraceIcon>
                  <CheckCircle2Icon className="text-success" />
                </TraceIcon>
                <TraceTitle>已完成 3 个知识源交叉验证</TraceTitle>
                <TraceDescription className="tabular-nums">1.6s</TraceDescription>
              </TraceLine>
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent className="flex flex-col gap-1.5">
              <div>1. 检索本地 AGENTS.md 架构红线约束</div>
              <div>2. 核验 registry.json Schema 字段兼容性</div>
              <div>3. 生成零硬编码 OKLCH 适配代码补丁</div>
            </TraceCollapsibleContent>
          </TraceCollapsible>

          <TraceLine status={decision === "pending" ? "running" : undefined}>
            <TraceIcon>
              {decision === "pending" ? (
                <Spinner className="size-3.5" />
              ) : decision === "approved" ? (
                <CheckCircle2Icon className="text-success" />
              ) : (
                <AlertTriangleIcon className="text-warning" />
              )}
            </TraceIcon>
            <TraceTitle>
              {decision === "pending"
                ? "等待用户审批写入补丁文件…"
                : decision === "approved"
                  ? "已放行并完成注册表编译"
                  : "已拒绝写入，保留原始工作区状态"}
            </TraceTitle>
          </TraceLine>
        </Trace>

        <Item
          variant="outline"
          size="sm"
          className="border-warning/35 bg-warning/8"
        >
          <ItemMedia variant="icon">
            <ShieldAlertIcon className="text-warning" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle className="text-xs">工具执行安全审批</ItemTitle>
            <ItemDescription className="font-mono text-[11px]">
              pnpm --dir registry-web registry:build
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            {decision === "pending" ? (
              <>
                <Button variant="outline" size="xs" onClick={() => setDecision("rejected")}>
                  拒绝
                </Button>
                <Button size="xs" onClick={() => setDecision("approved")}>
                  允许执行
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="xs" onClick={() => setDecision("pending")}>
                重置状态
              </Button>
            )}
          </ItemActions>
        </Item>
      </div>

      <CodeBlock size="sm">
        <CodeBlockHeader>
          <CodeBlockTitle>
            <GitBranchIcon />
            registry/themes/patch.diff
          </CodeBlockTitle>
          <CodeBlockActions>
            <CodeBlockCopyButton value="--glow: oklch(0.585 0.233 277);" />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent lineNumbers startLine={12}>
          <CodeBlockLine>export const tokenConfig = &#123;</CodeBlockLine>
          <CodeBlockLine variant="removed">
            {"  glow: 'rgba(120, 80, 255, 0.4)',"}
          </CodeBlockLine>
          <CodeBlockLine variant="added">
            {"  glow: 'color-mix(in oklab, var(--glow) 16%, transparent)',"}
          </CodeBlockLine>
          <CodeBlockLine variant="highlighted">
            {"  tabularNums: true,"}
          </CodeBlockLine>
          <CodeBlockLine>&#125;</CodeBlockLine>
        </CodeBlockContent>
      </CodeBlock>
    </div>
  )
}

const SCREEN_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-create-card-schemes",
    group: "L2 · 工作台屏幕",
    navTitle: "新建卡片方案",
    title: "新建卡片三套方案 (Create Card)",
    badge: "方案",
    sourceOrigin: "custom-block",
    registryName: "block-create-card-schemes",
    sourcePath: "registry-web/registry/blocks/agent-ui/screens/create-card-schemes.tsx",
    description:
      "三种新建共用一条描边圆点步骤。点标题可以跳步，下面换的是这一步的卡片。",
    keywords:
      "create card survey questionnaire wizard idea deck 新建 调研 问卷 向导 画布",
    usageSnippet: `import { CreateCardSchemes } from "@/components/blocks/agent-ui/screens/create-card-schemes"

<CreateCardSchemes />`,
    render: () => <CreateCardSchemes />,
  },
  {
    id: "block-record-page",
    group: "L2 · 工作台屏幕",
    navTitle: "记录页",
    title: "记录页 (Record Page)",
    badge: "屏幕",
    sourceOrigin: "custom-block",
    registryName: "block-record-page",
    sourcePath: "registry-web/registry/blocks/agent-ui/screens/record-page.tsx",
    description: "左侧档案可拖拽变宽，右侧用标签切换概览、笔记和文件。",
    keywords: "record page profile aside tabs 记录 档案 客户",
    usageSnippet: `import { RecordPage } from "@/components/blocks/agent-ui/screens/record-page"

<RecordPage title="北岸实验室" />`,
    render: () => <RecordPage />,
  },
  {
    id: "block-settings-modal",
    group: "L2 · 工作台屏幕",
    navTitle: "设置",
    title: "设置窗 (Settings Modal)",
    badge: "屏幕",
    sourceOrigin: "custom-block",
    registryName: "block-settings-modal",
    sourcePath: "registry-web/registry/blocks/agent-ui/screens/settings-modal.tsx",
    description: "左侧分组导航，右侧换页面。改资料后底部会短暂显示已保存。",
    keywords: "settings modal profile appearance billing 设置 资料 外观 账单",
    usageSnippet: `import { SettingsModal } from "@/components/blocks/agent-ui/screens/settings-modal"

<SettingsModal embedded />`,
    render: () => <SettingsModal embedded />,
  },
  {
    id: "block-workflow-canvas",
    group: "L2 · 工作台屏幕",
    navTitle: "工作流",
    title: "工作流列表与画布 (Workflow)",
    badge: "屏幕",
    sourceOrigin: "custom-block",
    registryName: "block-workflow-canvas",
    sourcePath: "registry-web/registry/blocks/agent-ui/screens/workflow-canvas.tsx",
    description: "同一块里切换列表和画布。列表可暂停，画布点选节点，现在运行会按顺序点亮。",
    keywords: "workflow list canvas nodes run 工作流 列表 画布",
    usageSnippet: `import { WorkflowCanvas } from "@/components/blocks/agent-ui/screens/workflow-canvas"

<WorkflowCanvas name="路由新线索" />`,
    render: () => <WorkflowCanvas />,
  },
  {
    id: "block-ai-start",
    group: "L2 · 工作台屏幕",
    navTitle: "AI 起步",
    title: "AI 起步 (AI Start)",
    badge: "屏幕",
    sourceOrigin: "custom-block",
    registryName: "block-ai-start",
    sourcePath: "registry-web/registry/blocks/agent-ui/screens/ai-start.tsx",
    description: "用一句话或一张模板开始，步骤会逐条打勾。减弱动效时一次显示完。",
    keywords: "ai start template prompt checklist 起步 模板 搭建",
    usageSnippet: `import { AiStart } from "@/components/blocks/agent-ui/screens/ai-start"

<AiStart heading="想怎么开始？" />`,
    render: () => <AiStart />,
  },
  {
    id: "block-upload-documents",
    group: "L2 · 工作台屏幕",
    navTitle: "上传文档",
    title: "上传文档 (Upload Documents)",
    badge: "屏幕",
    sourceOrigin: "custom-block",
    registryName: "block-upload-documents",
    sourcePath: "registry-web/registry/blocks/agent-ui/screens/upload-documents.tsx",
    description: "复用已有的 file-upload 拖放区，再加上客户和备注后归档。",
    keywords: "upload documents dropzone files 上传 文档 拖放",
    usageSnippet: `import { UploadDocuments } from "@/components/blocks/agent-ui/screens/upload-documents"

<UploadDocuments />`,
    render: () => <UploadDocuments />,
  },
  {
    id: "block-sign-in-showcase",
    group: "L2 · 工作台屏幕",
    navTitle: "登录展示",
    title: "登录展示 (Sign-in Showcase)",
    badge: "屏幕",
    sourceOrigin: "custom-block",
    registryName: "block-sign-in-showcase",
    sourcePath: "registry-web/registry/blocks/agent-ui/screens/sign-in-showcase.tsx",
    description: "登录页旁的四幕循环。减弱动效时停在当前一幕，圆点仍可切换。",
    keywords: "sign in showcase login scenes 登录 展示 动画",
    usageSnippet: `import { SignInShowcase } from "@/components/blocks/agent-ui/screens/sign-in-showcase"

<SignInShowcase />`,
    render: () => <SignInShowcase />,
  },
]

const TEX_MAIN = String.raw`\documentclass{article}
\usepackage{amsmath}
\usepackage{booktabs}
\begin{document}
\title{剪切层模态}
\author{林知夏}
\date{2026}
\maketitle

\begin{abstract}
正文以 \texttt{.tex} 为唯一事实源。
\end{abstract}

\section{控制方程}
密度 $\rho$ 满足
\begin{equation}
\frac{\partial \rho}{\partial t}+\nabla\cdot(\rho u)=0
\label{eq:mass}
\end{equation}

\input{sections/method}

\begin{tabular}{ll}
\toprule
格式 & 误差 \\
\midrule
基线 & 0.12 \\
紧致 & 0.04 \\
\bottomrule
\end{tabular}

\begin{figure}
\includegraphics{figures/shear.pdf}
\caption{平均速度剖面}
\end{figure}

\begin{algorithmic}
\State $x \gets 0$
\end{algorithmic}
\end{document}
`

const TEX_METHOD = String.raw`\section{数值格式}
采用紧致差分，并与式 \ref{eq:mass} 对照。

\begin{itemize}
\item 基线格式
\item 紧致格式
\end{itemize}
`

function TexVisualDemo() {
  const [files, setFiles] = React.useState<Record<string, string>>({
    "main.tex": TEX_MAIN,
    "sections/method.tex": TEX_METHOD,
  })
  return (
    <TexVisualEditor
      path="main.tex"
      source={files["main.tex"] ?? ""}
      files={files}
      onChange={(next) => setFiles((current) => ({ ...current, "main.tex": next }))}
      onChangeFile={(file, next) => setFiles((current) => ({ ...current, [file]: next }))}
    />
  )
}

function AuthCardInteractive() {
  const [mode, setMode] = React.useState<AuthMode>("signin")
  const [layout, setLayout] = React.useState<AuthLayout>("stacked")
  const [note, setNote] = React.useState("提交表单，或换一种登录方式")

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["signin", "登录"],
            ["signup", "注册"],
            ["verify", "验证码"],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            size="sm"
            variant={mode === value ? "secondary" : "outline"}
            onClick={() => setMode(value)}
          >
            {label}
          </Button>
        ))}
        {(
          [
            ["stacked", "通栏"],
            ["inline", "图标"],
            ["grid", "等分"],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            size="sm"
            variant={layout === value ? "secondary" : "ghost"}
            onClick={() => setLayout(value)}
          >
            {label}
          </Button>
        ))}
        <span className="text-xs text-muted-foreground">{note}</span>
      </div>
      <AuthCard
        mode={mode}
        layout={layout}
        email="ada@studio.dev"
        headingLevel={2}
        confirmPassword={mode === "signup"}
        centered={mode === "verify"}
        media={
          <AuthMediaCarousel
            slides={[
              { label: "Studio 靛蓝", className: "bg-primary/20" },
              { label: "Caffeine 暖咖", className: "bg-warning/25" },
              { label: "Mono 冷银", className: "bg-foreground/10" },
            ]}
          />
        }
        onSubmit={() =>
          setNote(mode === "verify" ? "已提交验证码" : mode === "signup" ? "已提交注册" : "已提交登录")
        }
        onComplete={() => setNote("验证码已填满")}
        onResend={() => setNote("已重新发送验证码")}
        onForgot={() => setNote("前往重置密码")}
        onProvider={(provider) => setNote(`准备使用 ${provider} 继续`)}
        onSwitch={() => setMode((current) => (current === "signin" ? "signup" : "signin"))}
      />
    </div>
  )
}

export const COMPOUND_BLOCK_ENTRIES: ShowcaseEntry[] = [
  {
    id: "block-research-agent-hub", group: "L2 · 智能体复合块", navTitle: "我的团队", title: "科研团队配置", sourceOrigin: "custom-block",
    registryName: "block-research-agent-hub", sourcePath: "registry-web/registry/blocks/agent-ui/research-workbench/research-agent-hub.tsx",
    description: "配置成员提示词、技能包及插件权限。", keywords: "research agents team preset 团队 智能体 权限",
    usageSnippet: `<ResearchAgentHub {...hubProps} />`, render: () => <TeamHubDemo />,
  },
  {
    id: "block-catalog-import-preview", group: "L2 · 智能体复合块", navTitle: "导入预览", title: "目录导入预览", sourceOrigin: "custom-block",
    registryName: "block-catalog-import-preview", sourcePath: "registry-web/registry/blocks/agent-ui/research-workbench/catalog-import-preview.tsx",
    description: "核对来源、许可与差异，再逐项确认导入。", keywords: "catalog import diff 来源 导入 确认",
    usageSnippet: `<CatalogImportPreview {...previewProps} />`, render: () => <ImportDemo />,
  },
  {
    id: "block-auth-card",
    group: "L2 · 智能体复合块",
    navTitle: "登录注册验证卡",
    title: "登录 / 注册 / 验证码卡 (Auth Card)",
    badge: "BoardUI 移植",
    sourceOrigin: "custom-block",
    registryName: "block-auth-card",
    sourcePath: "registry-web/registry/blocks/agent-ui/auth-card.tsx",
    description:
      "邮箱登录、注册与验证码三态，社交按钮可在通栏、图标和等分之间切换。传入 media 后在容器宽度足够时变成左右分栏，560px 与 375px 只保留表单。",
    keywords: "auth card login signup otp social 登录 注册 验证码 社交",
    usageSnippet: `import { AuthCard, AuthMediaCarousel } from "@/components/blocks/agent-ui/auth-card"

<AuthCard
  mode="signin"
  onSubmit={(data) => signIn(data)}
  onProvider={(provider) => oauth(provider)}
  media={<AuthMediaCarousel slides={[{ label: "Studio", className: "bg-primary/20" }]} />}
/>`,
    render: () => <AuthCardInteractive />,
  },
  {
    id: "block-tex-visual",
    group: "L2 · 文献阅读与写作",
    navTitle: "可视化 TeX",
    title: "可视化 TeX 编辑",
    badge: "文献",
    sourceOrigin: "custom-block",
    registryName: "block-tex-visual-editor",
    sourcePath: "registry-web/registry/blocks/agent-ui/tex-visual-editor.tsx",
    description:
      "光标落在题名、正文和列表上就能改，公式点进去即写回，离开后仍是排好的式子。纸面和源码是同一份字符串。未知环境留在源码岛。传入 files 才展开子文件。",
    keywords: "latex tex katex equation paper visual editor 公式 论文 可视化",
    usageSnippet: `import { TexVisualEditor } from "@/components/blocks/agent-ui/tex-visual-editor"

<TexVisualEditor
  path="main.tex"
  source={tex}
  files={files}
  onChange={setTex}
  onChangeFile={(file, next) => updateFile(file, next)}
/>`,
    render: () => <TexVisualDemo />,
  },
  ...SCREEN_ENTRIES,
  {
    id: "block-agent-workspace",
    group: "L2 · 智能体复合块",
    navTitle: "Agent 工作台模板",
    title: "Agent 工作台模板 (Agents + Dashboard)",
    badge: "旗舰拼装",
    sourceOrigin: "custom-block",
    registryName: "block-agent-workspace",
    sourcePath: "registry-web/registry/blocks/agent-ui/workspace/",
    description:
      "用本库外壳拼出智能体首页和仪表盘。对话流是 AgentChatThread，输入舱是旗舰 ComposerPanel：@ / 技能、模型与权限、最近对话、记忆和仪表盘卡片都可以点。",
    keywords:
      "agent workspace template dashboard composer chat thread 工作台 模板 仪表盘 对话流 输入舱",
    usageSnippet: `import { AgentWorkspace } from "@/components/blocks/agent-ui/workspace/agent-workspace"
import { AgentChatThread } from "@/components/blocks/agent-ui/agent-chat-thread"
import { ComposerPanel } from "@/components/blocks/agent-ui/composer-panel"

<AgentWorkspace
  composer={
    <ComposerPanel
      value={draft}
      onValueChange={setDraft}
      onSubmit={send}
    />
  }
  thread={<AgentChatThread messages={messages} />}
  conversationTitle={title}
  onOpenChat={openChat}
/>`,
    render: () => <AgentTemplate />,
  },
  {
    id: "block-research-workbench",
    group: "L2 · 智能体复合块",
    navTitle: "科研工作台模板",
    title: "科研工作台模板 (课题 · 对话 · 画布)",
    badge: "旗舰拼装",
    sourceOrigin: "custom-block",
    registryName: "block-research-workbench",
    sourcePath: "registry-web/registry/blocks/agent-ui/research-workbench/",
    description:
      "在多课题总览中查看关联对象，在单课题画布中预览外部引用、共享对象和导出交付物。对话使用演示数据。",
    keywords: "research workbench science canvas detail 科研 工作台 课题 画布 详情",
    usageSnippet: `import { ResearchWorkbench } from "@/components/blocks/agent-ui/research-workbench/research-workbench"
import { ComposerPanel } from "@/components/blocks/agent-ui/composer-panel"
import { AgentChatThread } from "@/components/blocks/agent-ui/agent-chat-thread"

<ResearchWorkbench composer={<ComposerPanel />} thread={<AgentChatThread messages={[]} />} />`,
    render: () => <ResearchWorkbenchDemo />,
  },
  {
    id: "block-agent-chat-thread",
    group: "L2 · 智能体复合块",
    navTitle: "轻重双轨智能体对话流",
    title: "轻重双轨多态 Tool-Call 与智能体对话流 (Agent Chat Thread)",
    badge: "核心新块",
    sourceOrigin: "custom-block",
    registryName: "block-agent-chat-thread",
    sourcePath: "registry-web/registry/blocks/agent-ui/agent-chat-thread.tsx",
    description:
      "融合官方 parts[] 多态消息协议与 task-list 弧形流式引擎：高频只读工具聚合进圆角生长任务树与叠放 Sources 溯源，重型修改/命令/高危审批采用可折叠 Diff 与三态闸门卡片，进入最终回答自动整轮收拢过程日志，配段落柔光显影与悬停零位移操作栏。",
    keywords:
      "agent chat thread tool-call task-list reasoning diff approval sources 对话流 工具调用 任务树 审批 溯源",
    usageSnippet: `import { AgentChatThread } from "@/components/blocks/agent-ui/agent-chat-thread"

<AgentChatThread
  messages={messages}
  onToolDecision={(messageId, toolCallId, decision) => {
    resolveToolApproval(messageId, toolCallId, decision)
  }}
  onRegenerate={(messageId) => retryTurn(messageId)}
/>`,
    render: () => <AgentChatThreadInteractive />,
  },
  {
    id: "block-composer-panel",
    group: "L2 · 智能体复合块",
    navTitle: "旗舰 AI 对话输入舱",
    title: "旗舰级双层 AI 对话输入舱 (Composer Panel)",
    badge: "核心新块",
    sourceOrigin: "custom-block",
    registryName: "block-composer-panel",
    sourcePath: "registry-web/registry/blocks/agent-ui/composer-panel.tsx",
    description:
      "融合 composer-panel 与 dashboard MCP 工具管理精髓：顶部环境状态耳标（分支/目录切换/上下文水位环）+ 56px 顺时针进度环附件条 + @ / 悬浮菜单 + MCP 即时开关 + 4 档权限 + 双栏厂商轨模型搜索与 6 档 Effort 滑块 + 语音声波/流式终止三态钮。",
    keywords:
      "composer panel prompt input ai chat model picker effort mcp permission attachment 输入框 对话舱 模型选择 权限 附件",
    usageSnippet: `import { ComposerPanel } from "@/components/blocks/agent-ui/composer-panel"

<ComposerPanel
  value={draft}
  onValueChange={setDraft}
  status={isStreaming ? "streaming" : "idle"}
  contextPercent={57}
  attachments={files}
  onSubmit={({ text, references, permission, modelId, effort }) => {
    runAgentTurn({ text, references, permission, modelId, effort })
  }}
  onStop={abortTurn}
/>`,
    render: () => <ComposerPanelInteractive />,
  },
  {
    id: "block-ai-profile",
    group: "L2 · 智能体复合块",
    navTitle: "AI 贡献档案模板",
    title: "AI 贡献档案页 (AI Profile Template)",
    badge: "BoardUI Pro",
    sourceOrigin: "custom-block",
    registryName: "block-ai-profile-shell",
    sourcePath: "registry-web/registry/blocks/agent-ui/ai-profile/",
    description:
      "完整 Pro 模板：封面活动热力图 + 30 天 Agent 柱状图 + Token 趋势折线 + 侧边导航，全部数据由 Props/数据模块驱动。",
    keywords: "ai profile template dashboard chart contribution 贡献 档案 模板 图表",
    usageSnippet: `import { AiProfileShell } from "@/components/blocks/agent-ui/ai-profile/ai-profile-shell"

<AiProfileShell contained />`,
    render: () => (
      <div className="mx-auto w-full max-w-5xl">
        <AiProfileShell contained />
      </div>
    ),
  },
  {
    id: "block-agent-creator",
    group: "L2 · 智能体复合块",
    navTitle: "智能体形象编辑器",
    title: "智能体创建与形象编辑器 (Agent Creator)",
    badge: "BoardUI 移植",
    sourceOrigin: "custom-block",
    registryName: "block-agent-editor",
    sourcePath: "registry-web/registry/blocks/agent-ui/agent-creator/",
    description:
      "受控侧边栏编辑器：程序化头像、表情与形状选择器、自定义主题色、档案字段与语音偏好，已剥离全部上游商业埋点代码。",
    keywords: "agent creator avatar editor persona voice 智能体 形象 编辑 头像",
    usageSnippet: `import { AgentCreator } from "@/components/blocks/agent-ui/agent-creator/agent-editor"
import { INITIAL_AGENTS } from "@/components/blocks/agent-ui/agent-creator/data"

const [agent, setAgent] = useState(INITIAL_AGENTS[0])
<AgentCreator agent={agent} onChange={setAgent} />`,
    render: () => <AgentCreatorInteractive />,
  },
  {
    id: "block-agent-limits-card",
    group: "L2 · 智能体复合块",
    navTitle: "上下文与配额看板",
    title: "上下文窗口与用量限额卡 (Agent Limits Card)",
    badge: "BoardUI 移植",
    sourceOrigin: "custom-block",
    registryName: "block-agent-limits-card",
    sourcePath: "registry-web/registry/blocks/agent-ui/agent-limits-card.tsx",
    description:
      "上下文窗口分段占用条 + 可折叠 Token 明细 + 多档滚动限额与重置时间，全部数值由数据 Props 驱动。",
    keywords: "context window token limits usage plan 上下文 配额 用量 限额",
    usageSnippet: `import { AgentLimitsCard } from "@/components/blocks/agent-ui/agent-limits-card"

<AgentLimitsCard
  context={{ max: 1_000_000, segments: [{ label: "Messages", tokens: 520_000 }] }}
  plan="Max (5x)"
  planHref="/settings/plan"
/>`,
    render: () => (
      <div className="mx-auto w-full max-w-[420px]">
        <AgentLimitsCard />
      </div>
    ),
  },
  {
    id: "block-agent-progress",
    group: "L2 · 智能体复合块",
    navTitle: "多步任务进度",
    title: "可折叠智能体任务进度 (Agent Progress)",
    badge: "BoardUI 移植",
    sourceOrigin: "custom-block",
    registryName: "block-agent-progress",
    sourcePath: "registry-web/registry/blocks/agent-ui/agent-progress.tsx",
    description:
      "多步任务状态的折叠式进度面板，活动/待办/完成三态带入场动效，支持暂停冻结与完成后回调，全量 reduced-motion 兜底。",
    keywords: "agent progress steps task 多步 进度 任务 状态",
    usageSnippet: `import { AgentProgress } from "@/components/blocks/agent-ui/agent-progress"

<AgentProgress
  steps={["解析需求", "生成组件", "无障碍检查"]}
  onFinished={() => sendAgentResponse()}
/>`,
    render: () => (
      <div className="mx-auto w-full max-w-[420px]">
        <AgentProgress paused />
      </div>
    ),
  },
  {
    id: "compound-trace-approval-diff",
    group: "组合范式 · 执行与审批",
    navTitle: "思考链 + 工具审批 + Diff",
    title: "思考链折叠树 + 安全工具审批卡 + 代码行级 Diff",
    badge: "执行三件套",
    sourceOrigin: "official-v4",
    registryName: "trace",
    sourcePath: "registry-web/registry/ui/{trace,item,code-block}.tsx",
    description:
      "将官方 Trace、三段式 Item 警告审批槽与 CodeBlock 差异高亮组合，构成智能体执行高权限操作前的标准人机协同界面。",
    keywords: "trace approval diff code-block item 思考链 审批 差异 协同",
    usageSnippet: `import { Trace, TraceCollapsible, TraceLine } from "@/components/ui/trace"
import { Item, ItemMedia, ItemContent, ItemActions } from "@/components/ui/item"
import { CodeBlock, CodeBlockContent, CodeBlockLine } from "@/components/ui/code-block"`,
    render: () => <TraceApprovalDiffInteractive />,
  },
]
