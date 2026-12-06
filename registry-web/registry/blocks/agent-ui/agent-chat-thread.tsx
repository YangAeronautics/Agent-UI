"use client"

import * as React from "react"
import {
  BotIcon,
  BrainIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  FileCode2Icon,
  FileSpreadsheetIcon,
  FileTextIcon,
  RotateCcwIcon,
  SparklesIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
} from "lucide-react"
import { motion } from "motion/react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"
import {
  AgentTaskList,
  type AgentTaskGroup,
} from "@/registry/motion/text/agent-task-list"
import { AgentThinking } from "@/registry/motion/text/agent-thinking"
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/registry/ui/attachment"
import { Avatar, AvatarFallback } from "@/registry/ui/avatar"
import { Bubble, BubbleContent } from "@/registry/ui/bubble"
import { Button } from "@/registry/ui/button"
import {
  CitationBadge,
  type CitationState,
} from "@/registry/ui/citation-badge"
import {
  StatsPills,
  TurnDeliverableList,
  TurnErrorBanner,
  type TurnDeliverable,
} from "@/registry/ui/deliverable-card"
import {
  LiteratureToolGroup,
  type LiteratureStep,
  type LiteratureStepStatus,
} from "@/registry/ui/literature-tool-card"
import { SubagentDispatchCard } from "@/registry/ui/subagent-dispatch-card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"
import { Marker, MarkerContent, MarkerIcon } from "@/registry/ui/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageHeader,
} from "@/registry/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from "@/registry/ui/message-scroller"
import {
  ToolCallCard,
  type ToolCallDecision,
  type ToolCallDiffLine,
  type ToolCallStatus,
} from "@/registry/ui/tool-call-card"

/* ============================================================================
 * 1. 多态消息分片协议 (Message Parts —— 对齐 Vercel AI SDK UIMessage.parts 理念)
 * ============================================================================ */

export interface AgentAttachmentPart {
  type: "attachment"
  files: Array<{
    id: string
    name: string
    meta: string
    kind?: "code" | "sheet" | "doc"
  }>
}

export interface AgentReasoningPart {
  type: "reasoning"
  id: string
  /** 推理过程文本（支持多段换行） */
  text: string
  status: "streaming" | "done"
  duration?: string
}

export interface AgentTaskListPart {
  type: "task-list"
  id: string
  tasks: AgentTaskGroup[]
  /** 受控已揭示单元数；不传则按内部定时器播放或全量展示 */
  revealed?: number
  run?: boolean
  workingLabel?: string | false
}

export interface AgentToolCallPart {
  type: "tool-call"
  id: string
  toolName: string
  title?: string
  status: ToolCallStatus
  duration?: string
  filePath?: string
  startLine?: number
  diffLines?: ToolCallDiffLine[]
  command?: string
  terminalOutput?: string
  exitCode?: number
  input?: unknown
  output?: unknown
  errorMessage?: string
  defaultOpen?: boolean
}

export interface AgentTextPart {
  type: "text"
  text: string
}

export interface AgentCitation {
  anchorId: string
  label: string
  state: CitationState
  quote?: string
  page?: number
  sourceTitle?: string
}

export interface AgentSubagentPart {
  type: "subagent"
  id: string
  variant?: "dispatch" | "report"
  title: string
  agentName: string
  status: "running" | "done" | "failed"
  summary?: string
  currentToolSummary?: string
}

export interface AgentTurnTail {
  deliverables?: TurnDeliverable[]
  stats?: {
    model: string
    durationLabel: string
    tokenLabel: string
  }
  error?: {
    code: string
    message: string
  }
}

export interface AgentArtifactRef {
  id: string
  kind: string
  title: string
  summary: string
  tabId: string
  /** 资源地址，如 `werden:survey/<id>`。宿主据此在详情栏打开。 */
  address?: string
}

export interface AgentArtifactPart {
  type: "artifact"
  artifact: AgentArtifactRef
}

export type AgentMessagePart =
  | AgentAttachmentPart
  | AgentReasoningPart
  | AgentTaskListPart
  | AgentToolCallPart
  | AgentTextPart
  | AgentArtifactPart
  | AgentSubagentPart

export interface AgentThreadMessage {
  id: string
  role: "user" | "assistant" | "marker"
  /** marker 角色专用分割文案 */
  markerLabel?: string
  /** assistant 角色头信息，如 "架构智能体 · Claude 4.5 Sonnet" */
  authorLabel?: string
  /** 是否仍处于流式生成中（流式期间隐藏底部复制/重试栏） */
  streaming?: boolean
  /** 底部统计文案，如 "耗时 3.2s · 1,240 Tokens" */
  metricsLabel?: string
  /** 流式中插话，展示「补充引导」。 */
  steering?: boolean
  citations?: AgentCitation[]
  /** 回合末尾沉底：产物、统计、报错。 */
  turnTail?: AgentTurnTail
  parts: AgentMessagePart[]
}

export interface AgentChatThreadProps {
  messages: AgentThreadMessage[]
  /** 当整轮处于刚提交等待首包时的底部状态文案 */
  pendingLabel?: string | null
  /** 工具审批回调 */
  onToolDecision?: (
    messageId: string,
    toolCallId: string,
    decision: ToolCallDecision
  ) => void
  /** 重新生成某条 AI 回复 */
  onRegenerate?: (messageId: string) => void
  /** 点击产物卡片 */
  onOpenArtifact?: (artifact: AgentArtifactRef) => void
  /** 点击正文中 [标题](werden:...) 形式的链接 */
  onActivateLink?: (href: string) => void
  onOpenCitation?: (anchorId: string) => void
  onLocateSubagent?: (partId: string) => void
  onRetryTurn?: (messageId: string) => void
  onOpenDeliverable?: (item: TurnDeliverable) => void
  className?: string
  viewportClassName?: string
}

/* ============================================================================
 * 2. 轻量内联富文本与段落级柔光显影组件 (StreamedParagraphs)
 *    按段落 memo 渲染：已落地的段落绝不随新 Token 到达而重播闪烁
 * ============================================================================ */

const WERDEN_LINK_PATTERN = /^\[([^\]]+)\]\((werden:[^)\s]*)\)$/
const CITE_PATTERN = /^\[\[cite:([A-Za-z0-9_.:-]+)\]\]$/
const WERDEN_CHIP_PATTERN = /^werden:(paper|anchor)\/(\S+)$/
const INLINE_PATTERN =
  /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(werden:[^)\s]*\)|\[\[cite:[A-Za-z0-9_.:-]+\]\]|werden:(?:paper|anchor)\/[^\s)）]+)/g

function renderInlineCodeAndBold(
  line: string,
  onActivateLink?: (href: string) => void,
  citations?: AgentCitation[],
  onOpenCitation?: (anchorId: string) => void
): React.ReactNode[] {
  const tokens = line.split(INLINE_PATTERN)
  return tokens.map((tok, idx) => {
    const cite = CITE_PATTERN.exec(tok)
    if (cite) {
      const anchorId = cite[1] ?? ""
      const record = citations?.find((item) => item.anchorId === anchorId)
      return (
        <CitationBadge
          key={idx}
          anchorId={anchorId}
          label={record?.label ?? anchorId}
          state={record?.state ?? "missing"}
          {...(record?.quote !== undefined ? { quote: record.quote } : {})}
          {...(record?.page !== undefined ? { page: record.page } : {})}
          {...(record?.sourceTitle !== undefined ? { sourceTitle: record.sourceTitle } : {})}
          {...(onOpenCitation ? { onOpen: onOpenCitation } : {})}
        />
      )
    }
    const chip = WERDEN_CHIP_PATTERN.exec(tok)
    if (chip) {
      const kind = chip[1]
      const id = chip[2]
      const href = tok
      return (
        <button
          key={idx}
          type="button"
          data-slot="werden-chip"
          onClick={() => onActivateLink?.(href)}
          className="mx-0.5 inline-flex cursor-pointer items-center rounded-md bg-muted px-1.5 py-0.5 align-baseline text-xs text-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          {kind === "paper" ? "论文" : "锚点"} {id}
        </button>
      )
    }
    const link = WERDEN_LINK_PATTERN.exec(tok)
    if (link) {
      const label = link[1]
      const href = link[2]
      if (label !== undefined && href !== undefined) {
        return (
          <button
            key={idx}
            type="button"
            data-slot="thread-link"
            onClick={() => onActivateLink?.(href)}
            className="inline cursor-pointer rounded-sm font-medium text-primary underline underline-offset-2 outline-none hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {label}
          </button>
        )
      }
    }
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground"
        >
          {tok.slice(1, -1)}
        </code>
      )
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {tok.slice(2, -2)}
        </strong>
      )
    }
    return <React.Fragment key={idx}>{tok}</React.Fragment>
  })
}

const PARAGRAPH_INITIAL = { opacity: 0, y: 4, filter: "blur(4px)" }
const PARAGRAPH_ANIMATE = { opacity: 1, y: 0, filter: "blur(0px)" }
const PARAGRAPH_TRANSITION = {
  duration: 0.36,
  ease: [0.22, 0.61, 0.36, 1] as const,
}

const StreamedParagraph = React.memo(function StreamedParagraph({
  block,
  animate,
  onActivateLink,
  citations,
  onOpenCitation,
}: {
  block: string
  animate: boolean
  onActivateLink?: (href: string) => void
  citations?: AgentCitation[]
  onOpenCitation?: (anchorId: string) => void
}) {
  const lines = block.split("\n")
  const isBulletList = lines.every((l) => /^\s*[-*]\s+/.test(l))

  if (isBulletList) {
    return (
      <motion.ul
        initial={animate ? PARAGRAPH_INITIAL : false}
        animate={PARAGRAPH_ANIMATE}
        transition={PARAGRAPH_TRANSITION}
        className="prose-cjk flex list-disc flex-col gap-1 pl-5 text-sm text-foreground/95"
      >
        {lines.map((item, idx) => (
          <li key={idx}>
            {renderInlineCodeAndBold(
              item.replace(/^\s*[-*]\s+/, ""),
              onActivateLink,
              citations,
              onOpenCitation
            )}
          </li>
        ))}
      </motion.ul>
    )
  }

  return (
    <motion.p
      initial={animate ? PARAGRAPH_INITIAL : false}
      animate={PARAGRAPH_ANIMATE}
      transition={PARAGRAPH_TRANSITION}
      className="prose-cjk whitespace-pre-wrap text-sm text-foreground/95"
    >
      {renderInlineCodeAndBold(block, onActivateLink, citations, onOpenCitation)}
    </motion.p>
  )
})

function StreamedParagraphs({
  text,
  animate,
  onActivateLink,
  citations,
  onOpenCitation,
}: {
  text: string
  animate: boolean
  onActivateLink?: (href: string) => void
  citations?: AgentCitation[]
  onOpenCitation?: (anchorId: string) => void
}) {
  const paragraphs = React.useMemo(
    () =>
      text
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
    [text]
  )

  if (paragraphs.length === 0) return null
  return (
    <div className="flex w-full flex-col gap-2.5 py-0.5">
      {paragraphs.map((para, index) => (
        <StreamedParagraph
          key={index}
          block={para}
          animate={animate}
          {...(onActivateLink ? { onActivateLink } : {})}
          {...(citations ? { citations } : {})}
          {...(onOpenCitation ? { onOpenCitation } : {})}
        />
      ))}
    </div>
  )
}

/* ============================================================================
 * 3. 可自动收拢的思考链分片 (ReasoningBlock)
 * ============================================================================ */

function ReasoningBlock({
  part,
  autoCollapse,
}: {
  part: AgentReasoningPart
  autoCollapse: boolean
}) {
  const [manualOpen, setManualOpen] = React.useState<boolean | null>(null)
  const isStreaming = part.status === "streaming"
  const open = manualOpen ?? (isStreaming || !autoCollapse)

  return (
    <Collapsible
      open={open}
      onOpenChange={setManualOpen}
      className="w-full min-w-0"
    >
      <CollapsibleTrigger className="group/reason flex w-fit max-w-full cursor-pointer items-center gap-2 rounded-lg px-1 py-1 text-left text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <BrainIcon
          className={cn(
            "size-3.5 shrink-0",
            isStreaming ? "text-glow" : "text-muted-foreground"
          )}
        />
        <span
          className={cn(
            "truncate font-medium",
            isStreaming && "fx-thinking-shimmer motion-reduce:animate-none"
          )}
        >
          {isStreaming
            ? "正在深度推理方案…"
            : autoCollapse
              ? `已深度思考${part.duration ? ` ${part.duration}` : ""}`
              : "深度推理完成"}
        </span>
        {part.duration && !autoCollapse ? (
          <span className="shrink-0 font-mono text-xs text-muted-foreground/80 tabular-nums">
            · {part.duration}
          </span>
        ) : null}
        <ChevronDownIcon
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </CollapsibleTrigger>

      <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        <div className="mt-1 ml-2.5 border-l border-border pl-3.5 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
          {part.text}
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function ThreadArtifactCard({
  artifact,
  onOpen,
}: {
  artifact: AgentArtifactRef
  onOpen?: (artifact: AgentArtifactRef) => void
}) {
  return (
    <button
      type="button"
      data-slot="thread-artifact"
      onClick={() => onOpen?.(artifact)}
      className="flex w-full cursor-pointer flex-col gap-1 rounded-xl border bg-card px-3.5 py-3 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="text-xs font-medium text-muted-foreground">
        {artifact.kind}
      </span>
      <span className="text-sm font-medium text-foreground">
        {artifact.title}
      </span>
      <span className="truncate text-xs text-muted-foreground">
        {artifact.summary}
      </span>
    </button>
  )
}

/* ============================================================================
 * 4. 悬停/聚焦零位移操作栏 (MessageActionBar)
 * ============================================================================ */

function MessageActionBar({
  fullText,
  metricsLabel,
  hidden,
  onRegenerate,
}: {
  fullText: string
  metricsLabel?: string
  hidden?: boolean
  onRegenerate?: () => void
}) {
  const [copied, setCopied] = React.useState(false)
  const [feedback, setFeedback] = React.useState<"up" | "down" | null>(null)

  function handleCopy() {
    if (!fullText) return
    navigator.clipboard
      .writeText(fullText)
      .then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1600)
      })
      .catch(() => {})
  }

  return (
    <div
      data-slot="message-action-bar"
      className={cn(
        "flex min-h-7 w-full items-center justify-between gap-2 pt-0.5 transition-opacity duration-150",
        hidden
          ? "pointer-events-none opacity-0"
          : "opacity-0 group-focus-within/message:opacity-100 group-hover/message:opacity-100"
      )}
    >
      <div className="flex items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={copied ? "已复制回复" : "复制回复"}
          title={copied ? "已复制" : "复制 Markdown"}
          onClick={handleCopy}
        >
          {copied ? (
            <CheckIcon className="text-success" />
          ) : (
            <CopyIcon className="text-muted-foreground" />
          )}
        </Button>

        {onRegenerate && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="重新生成"
            title="重新生成本轮回复"
            onClick={onRegenerate}
          >
            <RotateCcwIcon className="text-muted-foreground" />
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="有帮助"
          aria-pressed={feedback === "up"}
          onClick={() => setFeedback((f) => (f === "up" ? null : "up"))}
          className={cn(feedback === "up" && "bg-success/12 text-success")}
        >
          <ThumbsUpIcon />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="需改进"
          aria-pressed={feedback === "down"}
          onClick={() => setFeedback((f) => (f === "down" ? null : "down"))}
          className={cn(
            feedback === "down" && "bg-destructive/12 text-destructive"
          )}
        >
          <ThumbsDownIcon />
        </Button>
      </div>

      {metricsLabel && (
        <span className="truncate font-mono text-xs text-muted-foreground tabular-nums">
          {metricsLabel}
        </span>
      )}
    </div>
  )
}

/* ============================================================================
 * 5. 主复合块：AgentChatThread
 * ============================================================================ */

function isLiteratureTool(name: string) {
  return /search|read|retriev|lookup|paper_|文献|检索|阅读/i.test(name)
}

function literatureStatus(status: ToolCallStatus): LiteratureStepStatus {
  switch (status) {
    case "running":
    case "approval-requested":
      return "running"
    case "error":
    case "denied":
      return "error"
    case "completed":
      return "done"
    default: {
      const unreachable: never = status
      return unreachable
    }
  }
}

function toLiteratureStep(part: AgentToolCallPart): LiteratureStep {
  return {
    id: part.id,
    toolName: part.toolName,
    title: part.title ?? part.toolName,
    status: literatureStatus(part.status),
    ...(part.command !== undefined ? { detail: part.command } : {}),
  }
}

type AssistantUnit =
  | { kind: "part"; part: AgentMessagePart }
  | { kind: "literature"; id: string; steps: LiteratureStep[] }

function groupAssistantParts(parts: AgentMessagePart[]): AssistantUnit[] {
  const units: AssistantUnit[] = []
  let buffer: AgentToolCallPart[] = []
  const flush = () => {
    const first = buffer[0]
    if (!first) return
    if (buffer.length === 1) units.push({ kind: "part", part: first })
    else {
      units.push({
        kind: "literature",
        id: first.id,
        steps: buffer.map(toLiteratureStep),
      })
    }
    buffer = []
  }
  for (const part of parts) {
    if (part.type === "tool-call" && isLiteratureTool(part.toolName)) {
      buffer.push(part)
      continue
    }
    flush()
    units.push({ kind: "part", part })
  }
  flush()
  return units
}

function collectAssistantPlainText(parts: AgentMessagePart[]): string {
  return parts
    .filter((p): p is AgentTextPart => p.type === "text")
    .map((p) => p.text)
    .join("\n\n")
}

export function AgentChatThread({
  messages,
  pendingLabel,
  onToolDecision,
  onRegenerate,
  onOpenArtifact,
  onActivateLink,
  onOpenCitation,
  onLocateSubagent,
  onRetryTurn,
  onOpenDeliverable,
  className,
  viewportClassName,
}: AgentChatThreadProps) {
  const { shouldAnimate } = useMotionConfig()

  return (
    <div
      data-slot="block-agent-chat-thread"
      className={cn("flex h-full min-h-0 w-full flex-col", className)}
    >
      <MessageScroller className="flex-1">
        <MessageScrollerViewport className={cn("px-4 pt-5 pb-12", viewportClassName)}>
          <MessageScrollerContent className="mx-auto w-full max-w-3xl gap-6">
            {messages.map((msg) => {
              if (msg.role === "marker") {
                return (
                  <MessageScrollerItem key={msg.id}>
                    <Marker variant="separator">
                      <MarkerIcon>
                        <SparklesIcon />
                      </MarkerIcon>
                      <MarkerContent>
                        {msg.markerLabel ?? "会话上下文节点"}
                      </MarkerContent>
                    </Marker>
                  </MessageScrollerItem>
                )
              }

              if (msg.role === "user") {
                return (
                  <MessageScrollerItem key={msg.id} scrollAnchor>
                    <Message align="end">
                      <MessageContent>
                        {msg.steering ? (
                          <span className="self-end rounded-md bg-info/15 px-1.5 py-0.5 text-xs text-foreground">
                            补充引导
                          </span>
                        ) : null}
                        {msg.parts.map((part, idx) => {
                          if (part.type === "attachment") {
                            return (
                              <AttachmentGroup key={idx}>
                                {part.files.map((f) => (
                                  <Attachment key={f.id} size="xs">
                                    <AttachmentMedia>
                                      {f.kind === "sheet" ? (
                                        <FileSpreadsheetIcon />
                                      ) : f.kind === "code" ? (
                                        <FileCode2Icon />
                                      ) : (
                                        <FileTextIcon />
                                      )}
                                    </AttachmentMedia>
                                    <AttachmentContent>
                                      <AttachmentTitle>{f.name}</AttachmentTitle>
                                      <AttachmentDescription>
                                        {f.meta}
                                      </AttachmentDescription>
                                    </AttachmentContent>
                                  </Attachment>
                                ))}
                              </AttachmentGroup>
                            )
                          }
                          if (part.type === "text") {
                            return (
                              <Bubble key={idx} variant="default">
                                <BubbleContent>{part.text}</BubbleContent>
                              </Bubble>
                            )
                          }
                          return null
                        })}
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                )
              }

              // Assistant 消息：检测是否已有最终回答文本到达，用于驱动上方思考链与只读任务树自动整轮收拢
              const plainText = collectAssistantPlainText(msg.parts)
              const hasFinalAnswer = plainText.trim().length > 0
              const collapseReasoning = msg.parts.some(
                (part) =>
                  part.type === "tool-call" ||
                  (part.type === "text" && part.text.trim().length > 0)
              )
              const units = groupAssistantParts(msg.parts)

              return (
                <MessageScrollerItem key={msg.id}>
                  <Message align="start">
                    <MessageAvatar className="self-start">
                      <Avatar className="size-7">
                        <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                          <BotIcon className="size-3.5" />
                        </AvatarFallback>
                      </Avatar>
                    </MessageAvatar>

                    <MessageContent className="gap-2.5">
                      {msg.authorLabel && (
                        <MessageHeader className="px-1">
                          {msg.authorLabel}
                        </MessageHeader>
                      )}

                      {units.map((unit, idx) => {
                        if (unit.kind === "literature") {
                          return <LiteratureToolGroup key={unit.id} steps={unit.steps} />
                        }
                        const part = unit.part
                        switch (part.type) {
                          case "reasoning":
                            return (
                              <ReasoningBlock
                                key={part.id}
                                part={part}
                                autoCollapse={collapseReasoning}
                              />
                            )
                          case "task-list":
                            return (
                              <AgentTaskList
                                key={part.id}
                                tasks={part.tasks}
                                {...(part.revealed === undefined
                                  ? {}
                                  : { revealed: part.revealed })}
                                {...(part.run === undefined
                                  ? {}
                                  : { run: part.run })}
                                collapseOnComplete="all"
                                forceCollapsed={hasFinalAnswer}
                                workingLabel={
                                  hasFinalAnswer
                                    ? false
                                    : (part.workingLabel ?? "正在执行只读工具链…")
                                }
                              />
                            )
                          case "tool-call":
                            return (
                              <ToolCallCard
                                key={part.id}
                                toolName={part.toolName}
                                status={part.status}
                                {...(part.title === undefined
                                  ? {}
                                  : { title: part.title })}
                                {...(part.duration === undefined
                                  ? {}
                                  : { duration: part.duration })}
                                {...(part.filePath === undefined
                                  ? {}
                                  : { filePath: part.filePath })}
                                {...(part.startLine === undefined
                                  ? {}
                                  : { startLine: part.startLine })}
                                {...(part.diffLines === undefined
                                  ? {}
                                  : { diffLines: part.diffLines })}
                                {...(part.command === undefined
                                  ? {}
                                  : { command: part.command })}
                                {...(part.terminalOutput === undefined
                                  ? {}
                                  : { terminalOutput: part.terminalOutput })}
                                {...(part.exitCode === undefined
                                  ? {}
                                  : { exitCode: part.exitCode })}
                                input={part.input}
                                output={part.output}
                                {...(part.errorMessage === undefined
                                  ? {}
                                  : { errorMessage: part.errorMessage })}
                                {...(part.defaultOpen === undefined
                                  ? {}
                                  : { defaultOpen: part.defaultOpen })}
                                {...(onToolDecision
                                  ? {
                                      onDecision: (decision: ToolCallDecision) =>
                                        onToolDecision(msg.id, part.id, decision),
                                    }
                                  : {})}
                              />
                            )
                          case "text":
                            return (
                              <StreamedParagraphs
                                key={`txt-${idx}`}
                                text={part.text}
                                animate={shouldAnimate}
                                {...(onActivateLink ? { onActivateLink } : {})}
                                {...(msg.citations ? { citations: msg.citations } : {})}
                                {...(onOpenCitation ? { onOpenCitation } : {})}
                              />
                            )
                          case "subagent":
                            return (
                              <SubagentDispatchCard
                                key={part.id}
                                {...(part.variant !== undefined ? { variant: part.variant } : {})}
                                title={part.title}
                                agentName={part.agentName}
                                status={part.status}
                                {...(part.summary !== undefined ? { summary: part.summary } : {})}
                                {...(part.currentToolSummary !== undefined
                                  ? { currentToolSummary: part.currentToolSummary }
                                  : {})}
                                {...(onLocateSubagent
                                  ? { onLocateInCanvas: () => onLocateSubagent(part.id) }
                                  : {})}
                              />
                            )
                          case "artifact":
                            return (
                              <ThreadArtifactCard
                                key={`artifact-${part.artifact.id}`}
                                artifact={part.artifact}
                                {...(onOpenArtifact ? { onOpen: onOpenArtifact } : {})}
                              />
                            )
                          case "attachment":
                            return null
                          default: {
                            const unhandled: never = part
                            return unhandled
                          }
                        }
                      })}

                      {msg.turnTail?.deliverables && msg.turnTail.deliverables.length > 0 ? (
                        <TurnDeliverableList
                          items={msg.turnTail.deliverables}
                          {...(onOpenDeliverable ? { onOpen: onOpenDeliverable } : {})}
                        />
                      ) : null}
                      {msg.turnTail?.stats ? (
                        <StatsPills
                          model={msg.turnTail.stats.model}
                          durationLabel={msg.turnTail.stats.durationLabel}
                          tokenLabel={msg.turnTail.stats.tokenLabel}
                        />
                      ) : null}
                      {msg.turnTail?.error ? (
                        <TurnErrorBanner
                          code={msg.turnTail.error.code}
                          message={msg.turnTail.error.message}
                          {...(onRetryTurn ? { onRetry: () => onRetryTurn(msg.id) } : {})}
                        />
                      ) : null}

                      <MessageActionBar
                        fullText={plainText}
                        {...(msg.metricsLabel === undefined
                          ? {}
                          : { metricsLabel: msg.metricsLabel })}
                        hidden={msg.streaming || !hasFinalAnswer}
                        {...(onRegenerate
                          ? { onRegenerate: () => onRegenerate(msg.id) }
                          : {})}
                      />
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              )
            })}

            {pendingLabel && (
              <MessageScrollerItem>
                <div className="pl-9">
                  <AgentThinking
                    variant="wave"
                    tone="accent"
                    label={pendingLabel}
                  />
                </div>
              </MessageScrollerItem>
            )}
          </MessageScrollerContent>
        </MessageScrollerViewport>

        <MessageScrollerButton />
      </MessageScroller>
    </div>
  )
}
