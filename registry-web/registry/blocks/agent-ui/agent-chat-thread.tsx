"use client"

import * as React from "react"
import {
  AlertTriangleIcon,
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"
import { MarkdownView } from "@/registry/ui/markdown-view"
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
import {
  type CitationAnchorItem,
} from "@/registry/ui/citation-badge"
import {
  TurnDeliverableCard,
  TurnDeliverableList,
  type DeliverableKind,
  type TurnDeliverableItem,
} from "@/registry/ui/deliverable-card"
import {
  LiteratureToolCard,
  type LiteratureToolMeta,
} from "@/registry/ui/literature-tool-card"
import {
  SubagentDispatchCard,
  type SubagentDispatchItem,
} from "@/registry/ui/subagent-dispatch-card"

export type {
  CitationAnchorItem,
  DeliverableKind,
  LiteratureToolMeta,
  SubagentDispatchItem,
  TurnDeliverableItem,
}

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
  /** 正文内 `[[cite:anchorId]]` 关联的四态原文锚点字典 */
  citations?: Record<string, CitationAnchorItem>
}

export interface AgentArtifactRef {
  id: string
  kind: string
  deliverableKind?: DeliverableKind
  title: string
  summary: string
  tabId: string
  version?: number
  verifiedCount?: number
  degradedReason?: string
  /** 资源地址，如 `werden:survey/<id>`。宿主据此在详情栏打开。 */
  address?: string
}

export interface AgentArtifactPart {
  type: "artifact"
  artifact: AgentArtifactRef
}

export interface AgentDeliverablesPart {
  type: "deliverables"
  id: string
  items: TurnDeliverableItem[]
}

export interface AgentSubagentDispatchPart {
  type: "subagent-dispatch"
  id: string
  item: SubagentDispatchItem
}

export interface AgentLiteratureToolPart {
  type: "literature-tool"
  id: string
  meta: LiteratureToolMeta
  defaultOpen?: boolean
}

export type AgentMessagePart =
  | AgentAttachmentPart
  | AgentReasoningPart
  | AgentTaskListPart
  | AgentToolCallPart
  | AgentLiteratureToolPart
  | AgentSubagentDispatchPart
  | AgentTextPart
  | AgentArtifactPart
  | AgentDeliverablesPart

export interface AgentThreadMessage {
  id: string
  role: "user" | "assistant" | "marker"
  /** 用户消息发送模式：普通提问、运行中补充引导（steer）或排队（queue） */
  mode?: "normal" | "steer" | "queue"
  /** marker 角色专用分割文案 */
  markerLabel?: string
  /** assistant 角色头信息，如 "架构智能体 · Claude 4.5 Sonnet" */
  authorLabel?: string
  /** 是否仍处于流式生成中（流式期间隐藏底部复制/重试栏） */
  streaming?: boolean
  /** 底部统计文案，如 "耗时 3.2s · 1,240 Tokens" */
  metricsLabel?: string
  /** 回合错误或中断信息 */
  error?: { code?: string; message: string }
  /** 整条消息共享的 `[[cite:anchorId]]` 原文锚点字典 */
  citations?: Record<string, CitationAnchorItem>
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
  /** 点击回合末尾交付物卡片 */
  onOpenDeliverable?: (item: TurnDeliverableItem) => void
  /** 点击分身派活卡「进入分身会话」切换主舞台 */
  onOpenSubagentSession?: (item: SubagentDispatchItem) => void
  /** 点击分身派活卡「在画布定位」跳转目标画布节点 */
  onLocateSubagentNode?: (item: SubagentDispatchItem) => void
  /** 点击引用角标「对照原文」打开详情栏 */
  onOpenCitation?: (citation: CitationAnchorItem) => void
  /** 点击文献工具卡中的论文标题 */
  onSelectPaper?: (paperId: string) => void
  /** 点击正文中 [标题](werden:...) 或内联 `werden:...` 协议链接 */
  onActivateLink?: (href: string) => void
  className?: string
  viewportClassName?: string
}

/* ============================================================================
 * 2. 助手正文完整 GFM Markdown + KaTeX + 引用角标渲染（复用 MarkdownView）
 * ============================================================================ */

function StreamedMarkdown({
  text,
  onActivateLink,
  citations,
  onOpenCitation,
}: {
  text: string
  onActivateLink?: (href: string) => void
  citations?: Record<string, CitationAnchorItem>
  onOpenCitation?: (citation: CitationAnchorItem) => void
}) {
  if (!text.trim()) return null
  return (
    <MarkdownView
      source={text}
      headingOffset={1}
      {...(citations ? { citations } : {})}
      {...(onOpenCitation ? { onOpenCitation } : {})}
      {...(onActivateLink ? { onActivateLink } : {})}
      className="w-full min-w-0 py-0.5"
    />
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
          {isStreaming ? "正在深度推理方案…" : "深度推理完成"}
        </span>
        {part.duration && (
          <span className="shrink-0 font-mono text-xs text-muted-foreground/80 tabular-nums">
            · {part.duration}
          </span>
        )}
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

function inferDeliverableKind(kindText: string): DeliverableKind {
  if (kindText.includes("调研") || kindText.includes("报告")) return "survey"
  if (kindText.includes("论文") || kindText.includes("文献")) return "paper"
  if (kindText.includes("素材") || kindText.includes("图")) return "material"
  if (kindText.includes("笔记")) return "note"
  return "file"
}

function ThreadArtifactCard({
  artifact,
  onOpen,
}: {
  artifact: AgentArtifactRef
  onOpen?: (artifact: AgentArtifactRef) => void
}) {
  return (
    <div data-slot="thread-artifact" className="w-full">
      <TurnDeliverableCard
        item={{
          id: artifact.id,
          kind: artifact.deliverableKind ?? inferDeliverableKind(artifact.kind),
          title: artifact.title,
          summary: artifact.summary,
          tabId: artifact.tabId,
          ...(artifact.version !== undefined ? { version: artifact.version } : {}),
          ...(artifact.verifiedCount !== undefined
            ? { verifiedCount: artifact.verifiedCount }
            : {}),
          ...(artifact.degradedReason !== undefined
            ? { degradedReason: artifact.degradedReason }
            : {}),
          ...(artifact.address !== undefined ? { address: artifact.address } : {}),
        }}
        {...(onOpen ? { onOpen: () => onOpen(artifact) } : {})}
      />
    </div>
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
  onOpenDeliverable,
  onOpenSubagentSession,
  onLocateSubagentNode,
  onOpenCitation,
  onSelectPaper,
  onActivateLink,
  className,
  viewportClassName,
}: AgentChatThreadProps) {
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
                        {msg.mode === "steer" || msg.mode === "queue" ? (
                          <div className="flex justify-end px-1">
                            <span
                              data-slot="user-message-mode"
                              className="inline-flex items-center rounded-full border border-info/35 bg-info/10 px-2 py-0.5 text-xs font-medium text-info"
                            >
                              {msg.mode === "steer" ? "补充引导" : "排队发送"}
                            </span>
                          </div>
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

              // Assistant 消息：检测是否已有最终回答文本到达或工具调用进入，用于驱动思考链自动收拢
              const plainText = collectAssistantPlainText(msg.parts)
              const hasFinalAnswer = plainText.trim().length > 0
              const hasStepAfterReasoning =
                hasFinalAnswer ||
                msg.parts.some(
                  (part) =>
                    part.type === "tool-call" ||
                    part.type === "literature-tool" ||
                    part.type === "subagent-dispatch"
                )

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

                      {msg.parts.map((part, idx) => {
                        switch (part.type) {
                          case "reasoning":
                            return (
                              <ReasoningBlock
                                key={part.id}
                                part={part}
                                autoCollapse={hasStepAfterReasoning}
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
                          case "literature-tool":
                            return (
                              <LiteratureToolCard
                                key={part.id}
                                meta={part.meta}
                                {...(part.defaultOpen !== undefined
                                  ? { defaultOpen: part.defaultOpen }
                                  : {})}
                                {...(onSelectPaper ? { onSelectPaper } : {})}
                              />
                            )
                          case "subagent-dispatch":
                            return (
                              <SubagentDispatchCard
                                key={part.id}
                                item={part.item}
                                {...(onOpenSubagentSession
                                  ? { onOpenChildSession: onOpenSubagentSession }
                                  : {})}
                                {...(onLocateSubagentNode
                                  ? { onLocateInCanvas: onLocateSubagentNode }
                                  : {})}
                              />
                            )
                          case "text": {
                            const mergedCitations =
                              part.citations || msg.citations
                                ? { ...(msg.citations ?? {}), ...(part.citations ?? {}) }
                                : undefined
                            return (
                              <StreamedMarkdown
                                key={`txt-${idx}`}
                                text={part.text}
                                {...(onActivateLink ? { onActivateLink } : {})}
                                {...(mergedCitations ? { citations: mergedCitations } : {})}
                                {...(onOpenCitation ? { onOpenCitation } : {})}
                              />
                            )
                          }
                          case "artifact":
                            return (
                              <ThreadArtifactCard
                                key={`artifact-${part.artifact.id}`}
                                artifact={part.artifact}
                                {...(onOpenArtifact ? { onOpen: onOpenArtifact } : {})}
                              />
                            )
                          case "deliverables":
                            return (
                              <TurnDeliverableList
                                key={part.id}
                                items={part.items}
                                {...(onOpenDeliverable
                                  ? { onOpen: onOpenDeliverable }
                                  : {})}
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

                      {msg.error ? (
                        <div
                          role="alert"
                          data-slot="turn-error-banner"
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <AlertTriangleIcon aria-hidden className="size-3.5 shrink-0" />
                            <span className="break-words">
                              {msg.error.code ? `[${msg.error.code}] ` : ""}
                              {msg.error.message}
                            </span>
                          </span>
                          {onRegenerate ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => onRegenerate(msg.id)}
                            >
                              <RotateCcwIcon aria-hidden />
                              重试
                            </Button>
                          ) : null}
                        </div>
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
