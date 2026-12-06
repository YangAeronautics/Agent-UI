"use client"

import * as React from "react"
import {
  ArrowUpIcon,
  AtSignIcon,
  BotIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FileCode2Icon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FilmIcon,
  FolderGit2Icon,
  FolderIcon,
  GitBranchIcon,
  ImageIcon,
  ListChecksIcon,
  MicIcon,
  PaperclipIcon,
  PlusIcon,
  RouteIcon,
  SearchIcon,
  ShieldCheckIcon,
  SlashIcon,
  SparklesIcon,
  SquareIcon,
  TargetIcon,
  XIcon,
  ZapIcon,
} from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"
import { Kbd } from "@/registry/ui/kbd"
import { modelProviderMark } from "@/registry/ui/model-providers"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/ui/popover"
import { ScrollArea } from "@/registry/ui/scroll-area"
import { Separator } from "@/registry/ui/separator"
import { Slider } from "@/registry/ui/slider"
import { Switch } from "@/registry/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/registry/ui/tooltip"

/* ============================================================================
 * 0. 类型契约与默认数据集（纯数据驱动，外部业务可完全覆盖）
 * ============================================================================ */

export type ComposerPermissionMode = "auto" | "manual" | "plan" | "bypass"

export interface ComposerPermissionOption {
  id: ComposerPermissionMode
  label: string
  shortLabel: string
  description: string
}

export const COMPOSER_PERMISSIONS: ComposerPermissionOption[] = [
  {
    id: "auto",
    label: "Auto 自主模式",
    shortLabel: "Auto",
    description: "智能体自行判断安全边界，仅高危操作请求确认",
  },
  {
    id: "manual",
    label: "Manual 逐步审批",
    shortLabel: "Manual",
    description: "每次修改文件或执行终端命令前均需人工批准",
  },
  {
    id: "plan",
    label: "Plan 规划先行",
    shortLabel: "Plan",
    description: "先输出结构化实施方案，对齐后再进入编码执行",
  },
  {
    id: "bypass",
    label: "Bypass 全权放行",
    shortLabel: "Bypass",
    description: "在隔离沙盒内自动放行全部读写与测试命令",
  },
]

export interface ComposerWorkspaceFolder {
  id: string
  prefix: string
  name: string
  branch?: string
}

export const DEFAULT_WORKSPACE_FOLDERS: ComposerWorkspaceFolder[] = [
  { id: "ws-1", prefix: "products/", name: "agent-studio", branch: "main" },
  {
    id: "ws-2",
    prefix: "packages/",
    name: "shadcn-registry",
    branch: "feat/composer",
  },
  { id: "ws-3", prefix: "services/", name: "mcp-gateway", branch: "release" },
]

export type ComposerAttachmentKind =
  | "image"
  | "document"
  | "spreadsheet"
  | "code"
  | "video"

export interface ComposerAttachmentItem {
  id: string
  name: string
  kind: ComposerAttachmentKind
  /** 图片缩略图地址（可选） */
  previewUrl?: string
  /** 0~99 显示顺时针上传进度环与百分比；undefined 或 >=100 显示已完成与移除钮 */
  progress?: number
}

export interface ComposerMcpServer {
  id: string
  name: string
  initial: string
  status: "connected" | "error"
  toolCount: number
  enabled: boolean
}

export const DEFAULT_MCP_SERVERS: ComposerMcpServer[] = [
  {
    id: "figma",
    name: "Figma Design",
    initial: "F",
    status: "connected",
    toolCount: 26,
    enabled: true,
  },
  {
    id: "github",
    name: "GitHub Repo",
    initial: "G",
    status: "connected",
    toolCount: 34,
    enabled: true,
  },
  {
    id: "postgres",
    name: "Local Postgres",
    initial: "P",
    status: "error",
    toolCount: 12,
    enabled: false,
  },
]

export interface ComposerModelOption {
  id: string
  name: string
  tag?: string
}

export interface ComposerModelProvider {
  id: string
  name: string
  models: ComposerModelOption[]
}

export const DEFAULT_MODEL_PROVIDERS: ComposerModelProvider[] = [
  {
    id: "anthropic",
    name: "Anthropic",
    models: [
      { id: "anthropic/claude-4.5-sonnet", name: "Claude 4.5 Sonnet", tag: "主力" },
      { id: "anthropic/claude-4.5-opus", name: "Claude 4.5 Opus", tag: "旗舰" },
      { id: "anthropic/claude-4.5-haiku", name: "Claude 4.5 Haiku", tag: "极速" },
    ],
  },
  {
    id: "openai",
    name: "OpenAI",
    models: [
      { id: "openai/gpt-5.4", name: "GPT-5.4" },
      { id: "openai/gpt-5.4-mini", name: "GPT-5.4 Mini", tag: "高性价比" },
      { id: "openai/o4-pro", name: "o4 Pro", tag: "深度推理" },
    ],
  },
  {
    id: "google",
    name: "Google",
    models: [
      { id: "google/gemini-3-pro", name: "Gemini 3 Pro", tag: "百万窗口" },
      { id: "google/gemini-3-flash", name: "Gemini 3 Flash" },
    ],
  },
  {
    id: "xai",
    name: "xAI",
    models: [
      { id: "xai/grok", name: "Grok" },
      { id: "xai/grok-mini", name: "Grok Mini", tag: "极速" },
    ],
  },
  {
    id: "vertex",
    name: "Vertex AI",
    models: [{ id: "vertex/gemini", name: "Gemini" }],
  },
  {
    id: "meta",
    name: "Meta",
    models: [{ id: "meta/llama", name: "Llama" }],
  },
  {
    id: "mistral",
    name: "Mistral",
    models: [
      { id: "mistral/mistral-large", name: "Mistral Large" },
      { id: "mistral/codestral", name: "Codestral", tag: "代码" },
    ],
  },
  {
    id: "cohere",
    name: "Cohere",
    models: [{ id: "cohere/command", name: "Command" }],
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    models: [
      { id: "deepseek/deepseek-r2", name: "DeepSeek R2", tag: "思维链" },
      { id: "deepseek/deepseek-v3.2", name: "DeepSeek V3.2" },
    ],
  },
  {
    id: "qwen",
    name: "Qwen",
    models: [
      { id: "qwen/qwen-3.5-coder", name: "Qwen 3.5 Coder", tag: "代码专精" },
      { id: "qwen/qwen-3.5-max", name: "Qwen 3.5 Max" },
    ],
  },
  {
    id: "kimi",
    name: "Kimi",
    models: [{ id: "kimi/kimi", name: "Kimi" }],
  },
  {
    id: "zhipu",
    name: "Zhipu",
    models: [{ id: "zhipu/glm", name: "GLM" }],
  },
  {
    id: "zai",
    name: "Z.ai",
    models: [{ id: "zai/glm", name: "GLM" }],
  },
  {
    id: "minimax",
    name: "MiniMax",
    models: [{ id: "minimax/minimax", name: "MiniMax" }],
  },
  {
    id: "stepfun",
    name: "StepFun",
    models: [{ id: "stepfun/step", name: "Step" }],
  },
  {
    id: "doubao",
    name: "Doubao",
    models: [{ id: "doubao/doubao", name: "Doubao" }],
  },
  {
    id: "volcengine",
    name: "Volcengine",
    models: [{ id: "volcengine/doubao", name: "Doubao" }],
  },
  {
    id: "baidu",
    name: "Baidu",
    models: [{ id: "baidu/ernie", name: "ERNIE" }],
  },
  {
    id: "tencent",
    name: "Tencent",
    models: [{ id: "tencent/hunyuan", name: "Hunyuan" }],
  },
  {
    id: "xiaomi",
    name: "Xiaomi MiMo",
    models: [{ id: "xiaomi/mimo", name: "MiMo" }],
  },
  {
    id: "longcat",
    name: "LongCat",
    models: [{ id: "longcat/longcat", name: "LongCat" }],
  },
  {
    id: "huawei",
    name: "Huawei",
    models: [{ id: "huawei/pangu", name: "Pangu" }],
  },
  {
    id: "baichuan",
    name: "Baichuan",
    models: [{ id: "baichuan/baichuan", name: "Baichuan" }],
  },
  {
    id: "yi",
    name: "Yi",
    models: [{ id: "yi/yi", name: "Yi" }],
  },
  {
    id: "internlm",
    name: "InternLM",
    models: [{ id: "internlm/internlm", name: "InternLM" }],
  },
  {
    id: "spark",
    name: "Spark",
    models: [{ id: "spark/spark", name: "Spark" }],
  },
  {
    id: "sensenova",
    name: "SenseNova",
    models: [{ id: "sensenova/sensenova", name: "SenseNova" }],
  },
  {
    id: "amazon",
    name: "Amazon",
    models: [{ id: "amazon/nova", name: "Nova" }],
  },
  {
    id: "azure",
    name: "Azure",
    models: [{ id: "azure/phi", name: "Phi" }],
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    models: [{ id: "nvidia/nemotron", name: "Nemotron" }],
  },
  {
    id: "groq",
    name: "Groq",
    models: [{ id: "groq/llama", name: "Llama", tag: "高速" }],
  },
  {
    id: "perplexity",
    name: "Perplexity",
    models: [{ id: "perplexity/sonar", name: "Sonar" }],
  },
  {
    id: "voyage",
    name: "Voyage",
    models: [{ id: "voyage/voyage", name: "Voyage" }],
  },
  {
    id: "nous",
    name: "Nous Research",
    models: [{ id: "nous/hermes", name: "Hermes" }],
  },
  {
    id: "ai21",
    name: "AI21",
    models: [{ id: "ai21/jamba", name: "Jamba" }],
  },
  {
    id: "huggingface",
    name: "Hugging Face",
    models: [{ id: "huggingface/llama", name: "Llama", tag: "社区" }],
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    models: [{ id: "openrouter/auto", name: "Auto" }],
  },
  {
    id: "ollama",
    name: "Ollama (本地)",
    models: [
      { id: "ollama/qwen3-32b", name: "Qwen3 32B (Local)" },
      { id: "ollama/llama-4-scout", name: "Llama 4 Scout (Local)" },
    ],
  },
]

export const EFFORT_LEVELS = [
  "Low",
  "Medium",
  "Balanced",
  "High",
  "Very High",
  "Max",
] as const

export interface ComposerTriggerSuggestion {
  id: string
  trigger: "@" | "/"
  kind: "file" | "agent" | "command"
  label: string
  description: string
}

export const DEFAULT_TRIGGER_SUGGESTIONS: ComposerTriggerSuggestion[] = [
  {
    id: "file-agents",
    trigger: "@",
    kind: "file",
    label: "AGENTS.md",
    description: "工作区架构宪章",
  },
  {
    id: "file-tokens",
    trigger: "@",
    kind: "file",
    label: "app/globals.css",
    description: "三皮肤 OKLCH 令牌表",
  },
  {
    id: "file-registry",
    trigger: "@",
    kind: "file",
    label: "registry.json",
    description: "组件注册表清单",
  },
  {
    id: "agent-auditor",
    trigger: "@",
    kind: "agent",
    label: "样式门禁审查员",
    description: "子智能体 · 扫描 Token 与圆角合规性",
  },
  {
    id: "cmd-plan",
    trigger: "/",
    kind: "command",
    label: "plan",
    description: "拆解多步实施方案并等待确认",
  },
  {
    id: "cmd-ingest",
    trigger: "/",
    kind: "command",
    label: "ingest-component",
    description: "隔离拉取并纯净化改造外部组件",
  },
  {
    id: "cmd-review",
    trigger: "/",
    kind: "command",
    label: "review-diff",
    description: "检查当前分支变更与潜在回归风险",
  },
]

/* ============================================================================
 * 1. 厂商矢量标识。有彩色版的用原色（model-providers.color），
 *    只有单色标的跟随 currentColor。
 * ============================================================================ */
function ProviderGlyph({ providerId }: { providerId: string }) {
  const mark = modelProviderMark(providerId)
  if (!mark) return <BotIcon className="size-4" aria-hidden />
  const markup = mark.color ?? mark.body
  return (
    <svg
      viewBox={mark.viewBox}
      className="size-4"
      fill={mark.color == null ? "currentColor" : "none"}
      aria-hidden
      // Build-time mark from this repo, never caller- or user-supplied.
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  )
}

function PermissionGlyph({ mode }: { mode: ComposerPermissionMode }) {
  switch (mode) {
    case "auto":
      return <ZapIcon className="size-3.5 shrink-0" />
    case "manual":
      return <GitBranchIcon className="size-3.5 shrink-0" />
    case "plan":
      return <RouteIcon className="size-3.5 shrink-0" />
    case "bypass":
      return <ShieldCheckIcon className="size-3.5 shrink-0" />
  }
}

/* ============================================================================
 * 2. 模块 1：顶部环境状态耳标 (ComposerStatusTab)
 *    左：分支 + 本地工作目录切换下拉；右：16px 上下文窗口水位环 (>80% 琥珀预警)
 * ============================================================================ */

function ContextUsageRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent))
  const r = 6
  const c = 2 * Math.PI * r
  const isHigh = clamped >= 80

  return (
    <svg
      aria-hidden
      width="16"
      height="16"
      viewBox="0 0 16 16"
      className="shrink-0 -rotate-90"
    >
      <circle
        cx="8"
        cy="8"
        r={r}
        fill="none"
        className="stroke-border"
        strokeWidth="2.4"
      />
      <circle
        cx="8"
        cy="8"
        r={r}
        fill="none"
        className={cn(
          "transition-all duration-300",
          isHigh ? "stroke-warning" : "stroke-foreground/75"
        )}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeDasharray={`${(clamped / 100) * c} ${c}`}
      />
    </svg>
  )
}

export interface ComposerStatusTabProps {
  folders?: ComposerWorkspaceFolder[]
  selectedFolderId?: string
  onSelectFolder?: (folder: ComposerWorkspaceFolder) => void
  branch?: string
  /** 上下文占用百分比 (0~100) */
  contextPercent?: number
  contextTokensLabel?: string
  className?: string
}

export function ComposerStatusTab({
  folders = DEFAULT_WORKSPACE_FOLDERS,
  selectedFolderId,
  onSelectFolder,
  branch,
  contextPercent = 57,
  contextTokensLabel = "114K / 200K Tokens",
  className,
}: ComposerStatusTabProps) {
  const [open, setOpen] = React.useState(false)
  const [internalId, setInternalId] = React.useState(folders[0]?.id ?? "")
  const activeId = selectedFolderId ?? internalId
  const activeFolder =
    folders.find((f) => f.id === activeId) ?? folders[0]
  const displayBranch = branch ?? activeFolder?.branch ?? "main"
  const isHighContext = contextPercent >= 80

  return (
    <div
      data-slot="composer-status-tab"
      className={cn(
        "mx-6 flex h-8 items-center justify-between gap-3 rounded-t-2xl border border-b-0 border-border/70 bg-muted/60 px-3 text-xs text-muted-foreground",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs">
          <FolderGit2Icon className="size-3.5 text-muted-foreground" />
          <span className="truncate">{displayBranch}</span>
        </span>

        <span className="text-border" aria-hidden>
          ·
        </span>

        {folders.length > 0 && (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex min-w-0 cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs transition-colors hover:bg-background/80 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring outline-none"
              >
                <FolderIcon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium text-foreground/85">
                  {activeFolder?.name}
                </span>
                <ChevronDownIcon
                  className={cn(
                    "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
                    open && "rotate-180"
                  )}
                />
              </button>
            </PopoverTrigger>
            <PopoverContent
              side="top"
              align="start"
              sideOffset={8}
              className="w-64 rounded-2xl p-2"
            >
              <div className="px-2 py-1 text-xs font-medium text-muted-foreground">
                切换本地工作目录
              </div>
              <div className="mt-1 flex flex-col gap-0.5">
                {folders.map((folder) => {
                  const selected = folder.id === activeFolder?.id
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => {
                        setInternalId(folder.id)
                        onSelectFolder?.(folder)
                        setOpen(false)
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors outline-none",
                        selected
                          ? "bg-accent text-accent-foreground"
                          : "hover:bg-muted/70"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <FolderIcon className="size-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">
                          <span className="text-muted-foreground">
                            {folder.prefix}
                          </span>
                          <span className="font-medium text-foreground">
                            {folder.name}
                          </span>
                        </span>
                      </span>
                      {selected && (
                        <CheckIcon className="size-3.5 shrink-0 text-primary" />
                      )}
                    </button>
                  )
                })}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className={cn(
                "inline-flex shrink-0 cursor-default items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-xs tabular-nums",
                isHighContext && "bg-warning/15 text-warning"
              )}
            >
              <ContextUsageRing percent={contextPercent} />
              <span>{contextPercent}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="top">
            上下文窗口占用：{contextTokensLabel}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  )
}

/* ============================================================================
 * 3. 模块 2：56×56 多模态附件磁贴条 (ComposerAttachmentStrip)
 *    上传中沿圆角边框顺时针绘制 --glow 进度描边环 + 等宽百分比；完成后切换为移除按钮
 * ============================================================================ */

const TILE_SIZE = 56

function buildRoundedRectPath(
  width: number,
  height: number,
  inset: number,
  radius: number
) {
  const x0 = inset
  const y0 = inset
  const x1 = width - inset
  const y1 = height - inset
  const arc = (ex: number, ey: number) =>
    `A ${radius} ${radius} 0 0 1 ${ex} ${ey}`

  return [
    `M ${width / 2} ${y0}`,
    `H ${x1 - radius}`,
    arc(x1, y0 + radius),
    `V ${y1 - radius}`,
    arc(x1 - radius, y1),
    `H ${x0 + radius}`,
    arc(x0, y1 - radius),
    `V ${y0 + radius}`,
    arc(x0 + radius, y0),
    "Z",
  ].join(" ")
}

const TILE_PROGRESS_PATH = buildRoundedRectPath(TILE_SIZE, TILE_SIZE, 1, 11)

function AttachmentKindIcon({ kind }: { kind: ComposerAttachmentKind }) {
  switch (kind) {
    case "image":
      return <ImageIcon className="size-4 text-info" />
    case "spreadsheet":
      return <FileSpreadsheetIcon className="size-4 text-success" />
    case "code":
      return <FileCode2Icon className="size-4 text-glow" />
    case "video":
      return <FilmIcon className="size-4 text-warning" />
    default:
      return <FileTextIcon className="size-4 text-muted-foreground" />
  }
}

export function ComposerAttachmentTile({
  item,
  onRemove,
}: {
  item: ComposerAttachmentItem
  onRemove?: (id: string) => void
}) {
  const inFlight =
    typeof item.progress === "number" && item.progress < 100

  return (
    <div
      data-slot="composer-attachment-tile"
      title={item.name}
      className="group/tile relative flex size-14 shrink-0 flex-col justify-between overflow-hidden rounded-xl border bg-muted/45 p-1.5 transition-colors hover:bg-muted/70"
    >
      {item.kind === "image" && item.previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.previewUrl}
          alt={item.name}
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-300",
            inFlight && "opacity-55"
          )}
        />
      ) : (
        <>
          <div className={cn("flex items-center justify-between", inFlight && "opacity-65")}>
            <AttachmentKindIcon kind={item.kind} />
          </div>
          <span className="truncate font-mono text-xs leading-none text-muted-foreground">
            {item.name.split(".")[0]}
          </span>
        </>
      )}

      {/* 上传态顺时针圆角描边进度环 */}
      {inFlight && (
        <svg
          aria-hidden
          viewBox={`0 0 ${TILE_SIZE} ${TILE_SIZE}`}
          className="pointer-events-none absolute inset-0 size-14"
        >
          <path
            d={TILE_PROGRESS_PATH}
            fill="none"
            style={{ stroke: "var(--glow, var(--primary))" }}
            strokeWidth={2}
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={`${Math.max(4, item.progress ?? 0)} 200`}
            className="transition-[stroke-dasharray] duration-200 ease-linear"
          />
        </svg>
      )}

      {/* 右上角：上传中显示等宽百分比，完成后显示移除按钮 */}
      {inFlight ? (
        <span className="absolute top-1 right-1 rounded bg-background/85 px-1 font-mono text-xs leading-tight font-medium text-foreground tabular-nums">
          {Math.round(item.progress ?? 0)}%
        </span>
      ) : (
        onRemove && (
          <button
            type="button"
            aria-label={`移除附件 ${item.name}`}
            onClick={() => onRemove(item.id)}
            className="absolute top-1 right-1 flex size-4 cursor-pointer items-center justify-center rounded-full bg-background/85 text-muted-foreground opacity-85 shadow-2xs transition-opacity hover:bg-destructive hover:text-destructive-foreground group-hover/tile:opacity-100"
          >
            <XIcon className="size-3" />
          </button>
        )
      )}
    </div>
  )
}

export function ComposerAttachmentStrip({
  attachments,
  onRemove,
  className,
}: {
  attachments: ComposerAttachmentItem[]
  onRemove?: (id: string) => void
  className?: string
}) {
  if (attachments.length === 0) return null
  return (
    <div
      data-slot="composer-attachment-strip"
      className={cn("flex flex-wrap items-center gap-2 px-1 pt-0.5 pb-2", className)}
    >
      {attachments.map((item) => (
        <ComposerAttachmentTile
          key={item.id}
          item={item}
          {...(onRemove ? { onRemove } : {})}
        />
      ))}
    </div>
  )
}

/* ============================================================================
 * 4. 模块 4A：左下角「+ 挂载与 MCP 服务即时开关菜单」 (ComposerAddMenu)
 * ============================================================================ */
export interface ComposerAddMenuProps {
  onAddAttachment?: (kind: ComposerAttachmentKind) => void
  onSelectQuickAction?: (action: "goal" | "plan") => void
  mcpServers?: ComposerMcpServer[]
  onToggleMcpServer?: (serverId: string, enabled: boolean) => void
}

export function ComposerAddMenu({
  onAddAttachment,
  onSelectQuickAction,
  mcpServers = DEFAULT_MCP_SERVERS,
  onToggleMcpServer,
}: ComposerAddMenuProps) {
  const [open, setOpen] = React.useState(false)
  const enabledCount = mcpServers.filter(
    (s) => s.status === "connected" && s.enabled
  ).length

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          aria-label="添加上下文与管理 MCP 工具"
          className="relative rounded-full"
        >
          <PlusIcon
            className={cn(
              "size-4 transition-transform duration-200",
              open && "rotate-45"
            )}
          />
          {enabledCount > 0 && (
            <span
              aria-hidden
              className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-success ring-2 ring-card"
            />
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-2"
      >
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="px-2 py-1 text-xs font-medium text-muted-foreground">
              添加上下文与动作
            </span>
            <button
              type="button"
              onClick={() => {
                onAddAttachment?.("document")
                setOpen(false)
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted/70"
            >
              <PaperclipIcon className="size-4 shrink-0 text-muted-foreground" />
              <span className="font-medium text-foreground">上传文件或目录</span>
              <span className="ml-auto text-muted-foreground">PDF / CSV / 代码</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectQuickAction?.("goal")
                setOpen(false)
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted/70"
            >
              <TargetIcon className="size-4 shrink-0 text-info" />
              <span className="font-medium text-foreground">设定验收目标</span>
              <span className="truncate text-muted-foreground">绑定自动化判据</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectQuickAction?.("plan")
                setOpen(false)
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-muted/70"
            >
              <ListChecksIcon className="size-4 shrink-0 text-glow" />
              <span className="font-medium text-foreground">切换至 Plan 模式</span>
              <span className="truncate text-muted-foreground">先拆解任务图</span>
            </button>
          </div>

          <Separator />

          {/* 融合 dashboard settings-tools 的 MCP Server 状态点与即时开关 */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between px-2 py-0.5">
              <span className="text-xs font-medium text-muted-foreground">
                MCP 工具服务
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {enabledCount} 已启用
              </span>
            </div>

            {mcpServers.map((server) => (
              <div
                key={server.id}
                className="flex items-center justify-between gap-2.5 rounded-xl px-2 py-1.5 hover:bg-muted/50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="relative flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary text-xs font-semibold text-secondary-foreground">
                    {server.initial}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -bottom-0.5 -left-0.5 size-2 rounded-full ring-2 ring-popover",
                        server.status === "connected"
                          ? "bg-success"
                          : "bg-destructive"
                      )}
                    />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-xs font-medium text-foreground">
                      {server.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground tabular-nums">
                      {server.status === "connected"
                        ? `${server.toolCount} 个工具就绪`
                        : "连接异常 · 需重连"}
                    </span>
                  </div>
                </div>

                <Switch
                  size="sm"
                  disabled={server.status !== "connected"}
                  checked={server.status === "connected" && server.enabled}
                  aria-label={`启用 ${server.name}`}
                  onCheckedChange={(checked) =>
                    onToggleMcpServer?.(server.id, checked)
                  }
                />
              </div>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ============================================================================
 * 5. 模块 4B：左下角「4 档执行权限模式选择器」 (ComposerPermissionMenu)
 * ============================================================================ */
export function ComposerPermissionMenu({
  value,
  defaultValue = "auto",
  onChange,
}: {
  value?: ComposerPermissionMode
  defaultValue?: ComposerPermissionMode
  onChange?: (mode: ComposerPermissionMode) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [internal, setInternal] =
    React.useState<ComposerPermissionMode>(defaultValue)
  const selected = value ?? internal
  const current =
    COMPOSER_PERMISSIONS.find((p) => p.id === selected) ??
    COMPOSER_PERMISSIONS[0]

  if (!current) return null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className={cn(
            "h-8 gap-1.5 rounded-full px-2.5 text-xs text-muted-foreground hover:bg-muted/80 hover:text-foreground",
            open && "bg-muted/80 text-foreground",
            selected === "plan" && "bg-glow/12 text-foreground",
            selected === "bypass" && "bg-warning/15 text-warning"
          )}
        >
          <PermissionGlyph mode={current.id} />
          <span>{current.shortLabel}</span>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-2"
      >
        <div className="mb-1 flex items-center justify-between px-2 pt-0.5">
          <span className="text-xs font-medium text-muted-foreground">
            智能体执行权限 (Permissions)
          </span>
        </div>
        <div role="radiogroup" aria-label="权限模式" className="flex flex-col gap-1">
          {COMPOSER_PERMISSIONS.map((opt) => {
            const active = opt.id === selected
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setInternal(opt.id)
                  onChange?.(opt.id)
                  setOpen(false)
                }}
                className={cn(
                  "flex w-full cursor-pointer items-start gap-2.5 rounded-xl p-2 text-left transition-colors outline-none",
                  active ? "bg-accent text-accent-foreground" : "hover:bg-muted/70"
                )}
              >
                <span className="mt-0.5 text-muted-foreground">
                  <PermissionGlyph mode={opt.id} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center justify-between gap-2 text-xs font-medium text-foreground">
                    <span>{opt.label}</span>
                    {active && <CheckIcon className="size-3.5 text-primary" />}
                  </span>
                  <span className="text-xs leading-snug text-muted-foreground">
                    {opt.description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ============================================================================
 * 6. 模块 5A：右下角「双栏厂商侧轨模型搜索 + 6 档推理强度滑块」 (ComposerModelPicker)
 * ============================================================================ */
export interface ComposerModelPickerProps {
  providers?: ComposerModelProvider[]
  modelId?: string
  defaultModelId?: string
  onModelChange?: (modelId: string) => void
  /** 0~5 对应 EFFORT_LEVELS (Low -> Max) */
  effort?: number
  defaultEffort?: number
  onEffortChange?: (effort: number) => void
}

function findProviderAndModel(
  providers: ComposerModelProvider[],
  id: string
) {
  for (const provider of providers) {
    const found = provider.models.find((m) => m.id === id)
    if (found) return { provider, model: found }
  }
  return {
    provider: providers[0],
    model: providers[0]?.models[0],
  }
}

export function ComposerModelPicker({
  providers = DEFAULT_MODEL_PROVIDERS,
  modelId,
  defaultModelId = "anthropic/claude-4.5-sonnet",
  onModelChange,
  effort,
  defaultEffort = 2,
  onEffortChange,
}: ComposerModelPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [effortOpen, setEffortOpen] = React.useState(false)
  const [internalModel, setInternalModel] = React.useState(defaultModelId)
  const [internalEffort, setInternalEffort] = React.useState(defaultEffort)
  const [browsingProviderId, setBrowsingProviderId] = React.useState<
    string | null
  >(null)
  const [searchQuery, setSearchQuery] = React.useState<string | null>(null)
  const searchInputRef = React.useRef<HTMLInputElement>(null)

  const currentModelId = modelId ?? internalModel
  const currentEffort = effort ?? internalEffort
  const selected = findProviderAndModel(providers, currentModelId)
  const activeProvider =
    providers.find((p) => p.id === browsingProviderId) ?? selected.provider

  const isSearching = searchQuery !== null
  const effortLabel =
    EFFORT_LEVELS[currentEffort] ?? EFFORT_LEVELS[defaultEffort]
  const isMaxEffort = currentEffort === EFFORT_LEVELS.length - 1

  React.useEffect(() => {
    if (isSearching) searchInputRef.current?.focus()
  }, [isSearching])

  const filteredModels = React.useMemo(() => {
    if (!isSearching) {
      if (!activeProvider) return []
      return activeProvider.models.map((m) => ({
        provider: activeProvider,
        model: m,
      }))
    }
    const q = searchQuery.trim().toLowerCase()
    return providers.flatMap((p) =>
      p.models
        .filter(
          (m) =>
            !q ||
            m.name.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q)
        )
        .map((m) => ({ provider: p, model: m }))
    )
  }, [activeProvider, isSearching, providers, searchQuery])

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setSearchQuery(null)
          setEffortOpen(false)
        } else {
          setBrowsingProviderId(selected.provider?.id ?? null)
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className={cn(
            "h-8 gap-1.5 rounded-full px-2.5 text-xs text-muted-foreground hover:bg-muted/80 hover:text-foreground",
            open && "bg-muted/80 text-foreground"
          )}
        >
          <ProviderGlyph providerId={selected.provider?.id ?? "anthropic"} />
          <span className="max-w-36 truncate font-medium text-foreground">
            {selected.model?.name ?? "选择模型"}
          </span>
          <ChevronDownIcon
            className={cn(
              "size-3.5 text-muted-foreground transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="end"
        sideOffset={8}
        onKeyDown={(e) => {
          if (
            !isSearching &&
            (e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k"))
          ) {
            e.preventDefault()
            setSearchQuery("")
          }
        }}
        className="flex h-72 w-[340px] max-w-[calc(100vw-2rem)] gap-2 overflow-hidden rounded-2xl p-2"
      >
        {/* 左栏：42px 竖向厂商图标轨 */}
        <div
          role="tablist"
          aria-label="模型服务商"
          aria-orientation="vertical"
          className="flex w-10 shrink-0 flex-col items-center gap-1 overflow-y-auto rounded-xl bg-muted/60 p-1"
        >
          {providers.map((provider) => {
            const active =
              !isSearching && provider.id === activeProvider?.id
            return (
              <button
                key={provider.id}
                type="button"
                role="tab"
                aria-selected={active}
                title={provider.name}
                aria-label={provider.name}
                onClick={() => {
                  setBrowsingProviderId(provider.id)
                  setSearchQuery(null)
                }}
                className={cn(
                  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors outline-none",
                  active
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
                )}
              >
                <ProviderGlyph providerId={provider.id} />
              </button>
            )
          })}
        </div>

        {/* 右栏：顶部搜索切换 + 模型列表 + 选中项二级 Effort 滑块 */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-7 shrink-0 items-center justify-between gap-1.5 border-b px-1.5 pb-1">
            {isSearching ? (
              <>
                <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      e.stopPropagation()
                      setSearchQuery(null)
                    }
                  }}
                  placeholder="搜索全部厂商与模型…"
                  className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="button"
                  onClick={() => setSearchQuery(null)}
                  className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
                >
                  取消
                </button>
              </>
            ) : (
              <>
                <span className="truncate text-xs font-semibold text-foreground">
                  {activeProvider?.name}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <SearchIcon className="size-3" />
                  <span>搜索</span>
                  <Kbd>/</Kbd>
                </button>
              </>
            )}
          </div>

          <ScrollArea className="mt-1.5 flex-1 pr-1">
            <div className="flex flex-col gap-1">
              {filteredModels.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground">
                  未找到匹配的模型
                </div>
              ) : (
                filteredModels.map(({ provider, model }) => {
                  const checked = model.id === currentModelId
                  return (
                    <div
                      key={model.id}
                      className={cn(
                        "flex items-center justify-between gap-1.5 rounded-xl px-2 py-1.5 transition-colors",
                        checked ? "bg-accent" : "hover:bg-muted/60"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setInternalModel(model.id)
                          onModelChange?.(model.id)
                        }}
                        className="flex min-w-0 flex-1 cursor-pointer flex-col text-left outline-none"
                      >
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-medium text-foreground">
                            {model.name}
                          </span>
                          {model.tag && !checked && (
                            <Badge
                              variant="outline"
                              className="px-1.5 py-0 text-xs font-normal text-muted-foreground"
                            >
                              {model.tag}
                            </Badge>
                          )}
                        </span>
                        {isSearching && (
                          <span className="truncate text-xs text-muted-foreground">
                            {provider.name}
                          </span>
                        )}
                      </button>

                      {/* 选中模型行专属：二级 Effort 推理强度调节器 */}
                      {checked ? (
                        <Popover open={effortOpen} onOpenChange={setEffortOpen}>
                          <PopoverTrigger asChild>
                            <button
                              type="button"
                              className={cn(
                                "inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-full border bg-background px-2 py-0.5 text-xs font-medium transition-colors hover:bg-muted",
                                isMaxEffort &&
                                  "border-glow/40 bg-glow/15 text-foreground"
                              )}
                            >
                              <span>{effortLabel}</span>
                              <ChevronRightIcon
                                className={cn(
                                  "size-3 text-muted-foreground transition-transform",
                                  effortOpen && "rotate-90"
                                )}
                              />
                            </button>
                          </PopoverTrigger>
                          <PopoverContent
                            side="bottom"
                            align="end"
                            sideOffset={8}
                            className="w-64 rounded-2xl p-3"
                          >
                            <div className="flex flex-col gap-2.5">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">
                                  推理强度 (Effort)
                                </span>
                                <span
                                  className={cn(
                                    "font-semibold",
                                    isMaxEffort ? "text-glow" : "text-foreground"
                                  )}
                                >
                                  {effortLabel}
                                </span>
                              </div>

                              <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>Faster 极速</span>
                                <span>Smarter 深度</span>
                              </div>

                              {/* 遵循后台动效预算：Max 档采用克制的 --glow 微光轨道与刻度高亮 */}
                              <div
                                className={cn(
                                  "rounded-xl border p-2.5 transition-colors",
                                  isMaxEffort
                                    ? "border-glow/40 bg-glow/12"
                                    : "bg-muted/40"
                                )}
                              >
                                <Slider
                                  min={0}
                                  max={EFFORT_LEVELS.length - 1}
                                  step={1}
                                  value={[currentEffort]}
                                  onValueChange={(vals) => {
                                    const next = vals[0] ?? 0
                                    setInternalEffort(next)
                                    onEffortChange?.(next)
                                  }}
                                />
                                <div className="mt-2 flex items-center justify-between px-1">
                                  {EFFORT_LEVELS.map((lvl, idx) => (
                                    <span
                                      key={lvl}
                                      className={cn(
                                        "h-1.5 w-0.5 rounded-[1px] transition-colors",
                                        idx <= currentEffort
                                          ? isMaxEffort
                                            ? "bg-glow"
                                            : "bg-primary"
                                          : "bg-border"
                                      )}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          </PopoverContent>
                        </Popover>
                      ) : null}
                    </div>
                  )
                })
              )}
            </div>
          </ScrollArea>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/* ============================================================================
 * 7. 模块 5B：语音输入均衡器按钮 (ComposerMicButton)
 * ============================================================================ */
const MIC_BAR_SPEC = [
  { heightClass: "h-2.5", duration: "0.85s", delay: "-0.35s" },
  { heightClass: "h-4", duration: "0.68s", delay: "-0.12s" },
  { heightClass: "h-3", duration: "0.95s", delay: "-0.55s" },
  { heightClass: "h-3.5", duration: "0.76s", delay: "-0.25s" },
]

export function ComposerMicButton({
  listening: controlledListening,
  onListeningChange,
}: {
  listening?: boolean
  onListeningChange?: (listening: boolean) => void
}) {
  const [internal, setInternal] = React.useState(false)
  const { shouldAnimate } = useMotionConfig()
  const listening = controlledListening ?? internal

  function toggle() {
    const next = !listening
    setInternal(next)
    onListeningChange?.(next)
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label={listening ? "停止语音输入" : "开始语音输入"}
      aria-pressed={listening}
      onClick={toggle}
      className={cn(
        "rounded-full transition-colors",
        listening && "border-glow/45 bg-glow/12 text-foreground"
      )}
    >
      {listening ? (
        <span aria-hidden className="flex items-center justify-center gap-0.5">
          {MIC_BAR_SPEC.map((bar, idx) => (
            <span
              key={idx}
              style={
                shouldAnimate
                  ? {
                      animationDuration: bar.duration,
                      animationDelay: bar.delay,
                      backgroundColor: "var(--glow, var(--primary))",
                    }
                  : { backgroundColor: "var(--glow, var(--primary))" }
              }
              className={cn(
                "w-0.5 rounded-full motion-reduce:animate-none",
                bar.heightClass,
                shouldAnimate && "fx-mic-bar"
              )}
            />
          ))}
        </span>
      ) : (
        <MicIcon className="size-4" />
      )}
    </Button>
  )
}

/* ============================================================================
 * 8. 旗舰级主组件：AI 对话与智能体指令输入舱 (ComposerPanel)
 * ============================================================================ */

export type ComposerDispatchMode = "steer" | "queue"

export interface ComposerPanelProps {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (payload: {
    text: string
    references: ComposerTriggerSuggestion[]
    permission: ComposerPermissionMode
    modelId: string
    effort: number
    dispatch: ComposerDispatchMode
  }) => void
  onStop?: () => void
  status?: "idle" | "streaming"
  /** 流式中的发送方式。steer 插话引导，queue 排队。 */
  dispatchMode?: ComposerDispatchMode
  defaultDispatchMode?: ComposerDispatchMode
  onDispatchModeChange?: (mode: ComposerDispatchMode) => void
  placeholder?: string
  /** 顶部环境耳标；传 null 可隐藏 */
  statusTab?: React.ReactNode | null
  folders?: ComposerWorkspaceFolder[]
  contextPercent?: number
  contextTokensLabel?: string
  /** 56px 附件磁贴列表 */
  attachments?: ComposerAttachmentItem[]
  onRemoveAttachment?: (id: string) => void
  onAddAttachment?: (kind: ComposerAttachmentKind) => void
  /** MCP 工具列表 */
  mcpServers?: ComposerMcpServer[]
  onToggleMcpServer?: (serverId: string, enabled: boolean) => void
  /** @ 引用与 / 斜杠候选源 */
  suggestions?: ComposerTriggerSuggestion[]
  defaultReferences?: ComposerTriggerSuggestion[]
  /** 权限、模型与推理强度受控/初始值 */
  permission?: ComposerPermissionMode
  defaultPermission?: ComposerPermissionMode
  onPermissionChange?: (mode: ComposerPermissionMode) => void
  providers?: ComposerModelProvider[]
  modelId?: string
  defaultModelId?: string
  onModelChange?: (modelId: string) => void
  effort?: number
  defaultEffort?: number
  onEffortChange?: (effort: number) => void
  className?: string
}

/** 识别光标前的 @query 或 /query 触发词 */
function detectActiveTrigger(
  text: string,
  caret: number
): { trigger: "@" | "/"; query: string; start: number; end: number } | null {
  const before = text.slice(0, caret)
  const match = /(?:^|\s)([@/])([^\s@/]{0,24})$/.exec(before)
  if (!match) return null
  const trigger = match[1] as "@" | "/"
  const query = match[2] ?? ""
  const end = caret
  const start = end - query.length - 1
  return { trigger, query, start, end }
}

export function ComposerPanel({
  value,
  defaultValue = "",
  onValueChange,
  onSubmit,
  onStop,
  status = "idle",
  dispatchMode,
  defaultDispatchMode = "steer",
  onDispatchModeChange,
  placeholder = "输入任务指令，输入 @ 引用文件/子智能体，输入 / 唤起工作流技能…",
  statusTab,
  folders,
  contextPercent = 57,
  contextTokensLabel,
  attachments = [],
  onRemoveAttachment,
  onAddAttachment,
  mcpServers,
  onToggleMcpServer,
  suggestions = DEFAULT_TRIGGER_SUGGESTIONS,
  defaultReferences = [],
  permission,
  defaultPermission = "auto",
  onPermissionChange,
  providers = DEFAULT_MODEL_PROVIDERS,
  modelId,
  defaultModelId = "anthropic/claude-4.5-sonnet",
  onModelChange,
  effort,
  defaultEffort = 2,
  onEffortChange,
  className,
}: ComposerPanelProps) {
  const [internalText, setInternalText] = React.useState(defaultValue)
  const [references, setReferences] =
    React.useState<ComposerTriggerSuggestion[]>(defaultReferences)
  const [internalPermission, setInternalPermission] =
    React.useState<ComposerPermissionMode>(defaultPermission)
  const [internalModel, setInternalModel] = React.useState(defaultModelId)
  const [internalEffort, setInternalEffort] = React.useState(defaultEffort)
  const [internalDispatch, setInternalDispatch] =
    React.useState<ComposerDispatchMode>(defaultDispatchMode)

  const [triggerMatch, setTriggerMatch] = React.useState<{
    trigger: "@" | "/"
    query: string
    start: number
    end: number
  } | null>(null)
  const [activeIndex, setActiveIndex] = React.useState(0)

  const textareaRef = React.useRef<HTMLTextAreaElement>(null)

  const text = value ?? internalText
  const activePermission = permission ?? internalPermission
  const activeModelId = modelId ?? internalModel
  const activeEffort = effort ?? internalEffort
  const activeDispatch = dispatchMode ?? internalDispatch
  const isStreaming = status === "streaming"
  const canSend =
    text.trim().length > 0 || references.length > 0 || attachments.length > 0

  // 自适应多行高度 (1 行起步，最高 200px)
  React.useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "0px"
    el.style.height = `${Math.min(200, Math.max(44, el.scrollHeight))}px`
  }, [text])

  function updateText(next: string, caretPos?: number) {
    if (value === undefined) setInternalText(next)
    onValueChange?.(next)
    const pos = caretPos ?? next.length
    const detected = detectActiveTrigger(next, pos)
    setTriggerMatch(detected)
    setActiveIndex(0)
  }

  const matchedSuggestions = React.useMemo(() => {
    if (!triggerMatch) return []
    const q = triggerMatch.query.toLowerCase()
    return suggestions.filter(
      (item) =>
        item.trigger === triggerMatch.trigger &&
        !references.some((r) => r.id === item.id) &&
        (!q ||
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q))
    )
  }, [references, suggestions, triggerMatch])

  function pickSuggestion(item: ComposerTriggerSuggestion) {
    if (!triggerMatch) return
    const nextText =
      text.slice(0, triggerMatch.start) + text.slice(triggerMatch.end)
    setReferences((prev) =>
      prev.some((r) => r.id === item.id) ? prev : [...prev, item]
    )
    setTriggerMatch(null)
    updateText(nextText.trimStart(), triggerMatch.start)
    requestAnimationFrame(() => textareaRef.current?.focus())
  }

  function handleSend() {
    if (!canSend) return
    onSubmit?.({
      text: text.trim(),
      references,
      permission: activePermission,
      modelId: activeModelId,
      effort: activeEffort,
      dispatch: isStreaming ? activeDispatch : "steer",
    })
    if (value === undefined) setInternalText("")
    setTriggerMatch(null)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing) return

    if (triggerMatch && matchedSuggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault()
        setActiveIndex((i) => (i + 1) % matchedSuggestions.length)
        return
      }
      if (e.key === "ArrowUp") {
        e.preventDefault()
        setActiveIndex(
          (i) =>
            (i - 1 + matchedSuggestions.length) % matchedSuggestions.length
        )
        return
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault()
        const picked = matchedSuggestions[activeIndex] ?? matchedSuggestions[0]
        if (picked) pickSuggestion(picked)
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        setTriggerMatch(null)
        return
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div
      data-slot="block-composer-panel"
      className={cn("@container/composer relative flex w-full flex-col", className)}
    >
      {/* 悬浮 @ 引用 / 斜杠指令候选菜单 */}
      {triggerMatch && matchedSuggestions.length > 0 && (
        <div
          role="listbox"
          aria-label={
            triggerMatch.trigger === "@" ? "引用上下文候选" : "斜杠工作流指令"
          }
          className="absolute bottom-full left-0 z-30 mb-2 w-80 max-w-full rounded-2xl border bg-popover p-1.5 text-popover-foreground shadow-md"
        >
          <div className="flex items-center justify-between px-2 py-1 text-xs text-muted-foreground">
            <span>
              {triggerMatch.trigger === "@"
                ? "选择关联文件或子智能体"
                : "选择斜杠工作流技能"}
            </span>
            <Kbd>↵</Kbd>
          </div>
          <div className="flex flex-col gap-0.5">
            {matchedSuggestions.map((item, idx) => {
              const active = idx === activeIndex
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    pickSuggestion(item)
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors",
                    active ? "bg-accent text-accent-foreground" : "hover:bg-muted/60"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {item.kind === "command" ? (
                      <SlashIcon className="size-3.5 shrink-0 text-glow" />
                    ) : item.kind === "agent" ? (
                      <BotIcon className="size-3.5 shrink-0 text-info" />
                    ) : (
                      <FileCode2Icon className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="truncate font-medium text-foreground">
                      {item.trigger}
                      {item.label}
                    </span>
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* 模块 1：顶部内缩环境状态耳标 */}
      {statusTab === undefined ? (
        <ComposerStatusTab
          {...(folders ? { folders } : {})}
          contextPercent={contextPercent}
          {...(contextTokensLabel === undefined ? {} : { contextTokensLabel })}
        />
      ) : (
        statusTab
      )}

      {/* 主圆角输入舱卡片（流式生成时呈现克制的 --glow 呼吸边框高亮） */}
      <div
        className={cn(
          "flex w-full flex-col rounded-3xl border bg-card p-3 text-card-foreground shadow-xs transition-all duration-200 focus-within:border-ring/60 focus-within:ring-2 focus-within:ring-ring/20",
          isStreaming && "border-glow/50 ring-2 ring-glow/15"
        )}
      >
        {/* 模块 2：56px 多模态附件磁贴条 */}
        <ComposerAttachmentStrip
          attachments={attachments}
          {...(onRemoveAttachment ? { onRemove: onRemoveAttachment } : {})}
        />

        {/* 已选中的 @文件 / @智能体 / 斜杠指令引用胶囊条 */}
        {references.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 px-1 pb-2">
            {references.map((refItem) => (
              <span
                key={refItem.id}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-medium",
                  refItem.kind === "command"
                    ? "border-glow/35 bg-glow/12 text-foreground"
                    : "bg-muted/70 text-foreground"
                )}
              >
                {refItem.kind === "command" ? (
                  <SparklesIcon className="size-3 text-glow" />
                ) : refItem.kind === "agent" ? (
                  <BotIcon className="size-3 text-info" />
                ) : (
                  <AtSignIcon className="size-3 text-muted-foreground" />
                )}
                <span className="max-w-44 truncate">{refItem.label}</span>
                <button
                  type="button"
                  aria-label={`移除引用 ${refItem.label}`}
                  onClick={() =>
                    setReferences((prev) =>
                      prev.filter((r) => r.id !== refItem.id)
                    )
                  }
                  className="ml-0.5 cursor-pointer rounded-full p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <XIcon className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* 模块 3：自适应多行文本输入区 */}
        <div className="px-1.5 py-0.5">
          <textarea
            ref={textareaRef}
            rows={1}
            aria-label="AI 对话消息输入"
            value={text}
            placeholder={placeholder}
            onChange={(e) =>
              updateText(e.target.value, e.target.selectionStart ?? undefined)
            }
            onClick={(e) => {
              const target = e.currentTarget
              setTriggerMatch(
                detectActiveTrigger(target.value, target.selectionStart ?? 0)
              )
            }}
            onKeyDown={handleKeyDown}
            className="block max-h-52 w-full resize-none bg-transparent text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>

        {/* 模块 4 & 5：底部双侧控制工具栏 */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pt-1">
          {/* 左下：+ 挂载与 MCP 开关 + 4 档执行权限模式 */}
          <div className="flex items-center gap-1.5">
            <ComposerAddMenu
              {...(onAddAttachment ? { onAddAttachment } : {})}
              {...(mcpServers ? { mcpServers } : {})}
              {...(onToggleMcpServer ? { onToggleMcpServer } : {})}
              onSelectQuickAction={(action) => {
                if (action === "plan") {
                  setInternalPermission("plan")
                  onPermissionChange?.("plan")
                } else if (action === "goal") {
                  const goalCmd = suggestions.find((s) => s.id === "cmd-plan")
                  if (goalCmd && !references.some((r) => r.id === goalCmd.id)) {
                    setReferences((prev) => [...prev, goalCmd])
                  }
                }
              }}
            />

            <ComposerPermissionMenu
              value={activePermission}
              onChange={(mode) => {
                setInternalPermission(mode)
                onPermissionChange?.(mode)
              }}
            />
          </div>

          {/* 右下：双栏模型路由/Effort 滑块 + 语音声波 + 发送/终止三态钮 */}
          <div className="flex items-center gap-2">
            <ComposerModelPicker
              providers={providers}
              modelId={activeModelId}
              onModelChange={(next) => {
                setInternalModel(next)
                onModelChange?.(next)
              }}
              effort={activeEffort}
              onEffortChange={(next) => {
                setInternalEffort(next)
                onEffortChange?.(next)
              }}
            />

            <ComposerMicButton />

            {isStreaming ? (
              <SegmentedControl
                aria-label="发送方式"
                className="w-auto"
                selectedKeys={[activeDispatch]}
                onSelectionChange={(keys) => {
                  const next = [...keys][0]
                  if (next !== "steer" && next !== "queue") return
                  if (dispatchMode === undefined) setInternalDispatch(next)
                  onDispatchModeChange?.(next)
                }}
              >
                <SegmentedControlItem id="steer" className="px-2 text-xs">
                  插话
                </SegmentedControlItem>
                <SegmentedControlItem id="queue" className="px-2 text-xs">
                  排队
                </SegmentedControlItem>
              </SegmentedControl>
            ) : null}
            <Button
              type="button"
              size="icon-sm"
              disabled={!canSend}
              aria-label={isStreaming && activeDispatch === "queue" ? "排队发送" : "发送消息"}
              onClick={handleSend}
              className="rounded-full"
            >
              <ArrowUpIcon className="size-4" />
            </Button>
            {isStreaming ? (
              <Button
                type="button"
                variant="destructive"
                size="icon-sm"
                aria-label="停止生成"
                onClick={onStop}
                className="rounded-full"
              >
                <SquareIcon className="size-3.5 fill-current" />
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
