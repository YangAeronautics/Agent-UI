"use client"

/**
 * 科研市场（Research Market）：「市场」+「创造工坊」。
 *
 * 市场读社区仓库 `YangAeronautics/werden-science-community`，按智能体 / Skill / 插件分页签，
 * 每件单独预览、核对后导入；插件只展示元数据，安装交给 DSH 宿主。
 * 创造工坊管理本机 `workshop/` 草稿包：安装到本机（可带数据集）、脱敏导出、投稿到社区仓库，
 * 以及上传 SKILL.md 与插件清单。
 *
 * 交互与文案源自 Werden-Science `capability-market-panel.tsx` 与 `market-hub-panel.tsx`（main 74c7de4a）。
 * 视觉骨架与 `research-skill-hub` 同族。后端经 `client` 适配器注入。
 */

import * as React from "react"
import {
  BotIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileUpIcon,
  FolderArchiveIcon,
  Loader2Icon,
  PlugIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StoreIcon,
  XIcon,
} from "lucide-react"

import {
  COMMUNITY_CONTRIBUTING_URL,
  COMMUNITY_REPO,
  communityPackagePath,
  communityShortId,
  filterCommunity,
  filterHostPlugins,
  filterLocalSkills,
  formatMarketBytes,
  UPLOAD_LICENSES,
  type AgentImportPreview,
  type CommunityItem,
  type CommunityItemKind,
  type HostPlugin,
  type LocalSkill,
  type MarketFinding,
  type MarketImportPreview,
  type PluginManifestPreview,
  type ResearchMarketClient,
  type ResearchMarketMode,
  type ResearchMarketSection,
  type SkillImportPreview,
  type SkillUploadMeta,
  type WorkshopExportReceipt,
  type WorkshopInstallPreview,
  type WorkshopPack,
} from "@/registry/lib/research-market-model"
import { cn } from "@/registry/lib/utils"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/registry/ui/alert"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { Checkbox } from "@/registry/ui/checkbox"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Input } from "@/registry/ui/input"
import { Label } from "@/registry/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/ui/select"
import { Skeleton } from "@/registry/ui/skeleton"

export type * from "@/registry/lib/research-market-model"

export interface ResearchMarketProps {
  /** 市场后端适配器。 */
  client: ResearchMarketClient
  /** `market` 只显示市场；`workshop` 只显示创造工坊；`all` 两者都有。 */
  mode?: ResearchMarketMode
  /** 「去 DSH 创造模式」。缺省时不显示。 */
  onExitToCreationMode?: () => void
  /** 智能体导入或工坊安装成功后。可用于刷新工作台的智能体与技能列表。 */
  onInstalled?: () => void | Promise<void>
  /** 「去智能体配置」，导入智能体后的出口。缺省时不显示。 */
  onOpenAgents?: () => void
  /** 投稿因缺少 GitHub 令牌降级时的「配置 GitHub 令牌」。缺省时显示文字指引。 */
  onConfigureGithub?: () => void
  /** 浏览器下载文件。缺省时用 Blob + `<a download>`。 */
  onDownload?: (file: { filename: string; mime: string; base64: string }) => void
  className?: string
}

interface Feedback {
  tone: "success" | "warning"
  title: string
  body?: string
  action?: { label: string; onClick: () => void }
}

interface ReviewState {
  preview: MarketImportPreview
  source: "community" | "upload"
}

const DEFAULT_META: SkillUploadMeta = {
  publisherId: "research-lab",
  publisherName: "Research Lab",
  version: "1.0.0",
  license: "MIT",
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

function isAbort(err: unknown): boolean {
  return err instanceof Error && err.name === "AbortError"
}

function permissionLabel(permission: string, readOnly: boolean): string {
  if (readOnly || permission === "restrict") return "只能读，不能改"
  if (permission === "ask") return "改动前先问你"
  if (permission === "allow") return "可直接执行"
  return permission
}

function writeLabel(write: string): string {
  if (write === "deny" || write === "none") return "不能写文件"
  if (write === "ask") return "写文件前先问你"
  if (write === "allow") return "可以直接写文件"
  return write
}

function networkLabel(network: string): string {
  if (network === "deny" || network === "none") return "不联网"
  if (network === "ask") return "联网前先问你"
  if (network === "allow") return "可以联网"
  return network
}

function defaultDownload(file: { filename: string; mime: string; base64: string }) {
  const binary = atob(file.base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  const url = URL.createObjectURL(new Blob([bytes], { type: file.mime }))
  const link = document.createElement("a")
  link.href = url
  link.download = file.filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

function textToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ""
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

/* ---------- 小部件 ---------- */

function Spinner() {
  return <Loader2Icon aria-hidden className="size-3 animate-spin motion-reduce:animate-none" />
}

function StatusDot({ tone }: { tone: "success" | "warning" | "destructive" | "muted" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        tone === "success" && "bg-success",
        tone === "warning" && "bg-warning",
        tone === "destructive" && "bg-destructive",
        tone === "muted" && "bg-muted-foreground/50",
      )}
    />
  )
}

function IconTile({ children }: { children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/45 text-foreground/80"
    >
      {children}
    </span>
  )
}

function SectionEmpty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {children ? <EmptyDescription>{children}</EmptyDescription> : null}
      </EmptyHeader>
    </Empty>
  )
}

function CardsLoading({ label }: { label: string }) {
  return (
    <div role="status" className="grid grid-cols-1 gap-3 @xl/market:grid-cols-2 @4xl/market:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-3 rounded-xl border border-border/80 bg-card p-4">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-9" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
      <span className="sr-only">{label}</span>
    </div>
  )
}

function Findings({ findings }: { findings: readonly MarketFinding[] }) {
  if (findings.length === 0) return null
  const errors = findings.filter((f) => f.severity === "error")
  const warnings = findings.filter((f) => f.severity === "warning")
  return (
    <div className="space-y-2">
      {errors.length > 0 ? (
        <Alert variant="destructive">
          <AlertTitle>检查没有通过</AlertTitle>
          <AlertDescription>
            <ul className="list-disc space-y-0.5 pl-4">
              {errors.map((f) => (
                <li key={`${f.code}-${f.message}`}>{f.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}
      {warnings.length > 0 ? (
        <Alert variant="warning">
          <ShieldAlertIcon aria-hidden />
          <AlertTitle>请留意</AlertTitle>
          <AlertDescription>
            <ul className="list-disc space-y-0.5 pl-4">
              {warnings.map((f) => (
                <li key={`${f.code}-${f.message}`}>{f.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}
    </div>
  )
}

interface TabItem<T extends string> {
  id: T
  label: string
  count?: number
  icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
}

/** 带完整 WAI-ARIA tabs 键盘行为（方向键 / Home / End，roving tabIndex）的页签条。 */
function MarketTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  idBase,
}: {
  items: readonly TabItem<T>[]
  value: T
  onChange: (id: T) => void
  label: string
  idBase: string
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  const selectedIndex = items.findIndex((i) => i.id === value)
  React.useEffect(() => {
    refs.current[selectedIndex]?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [selectedIndex])
  const onKeyDown = (event: React.KeyboardEvent) => {
    const n = items.length
    let next = -1
    if (event.key === "ArrowRight") next = (selectedIndex + 1) % n
    else if (event.key === "ArrowLeft") next = (selectedIndex - 1 + n) % n
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = n - 1
    const item = items[next]
    if (!item) return
    event.preventDefault()
    onChange(item.id)
    refs.current[next]?.focus()
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      data-hide-scrollbar
      className="flex min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {items.map((item, i) => {
        const selected = item.id === value
        const Icon = item.icon
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            id={`${idBase}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={`${idBase}-panel`}
            tabIndex={selected ? 0 : -1}
            data-slot={`research-market-tab-${item.id}`}
            onClick={() => onChange(item.id)}
            className={cn(
              "inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
              selected
                ? "border-border/80 bg-card font-medium text-card-foreground shadow-2xs"
                : "border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground",
            )}
          >
            {Icon ? <Icon aria-hidden className="size-3.5" /> : null}
            <span>{item.label}</span>
            {item.count !== undefined ? <span className="text-muted-foreground tabular-nums">{item.count}</span> : null}
          </button>
        )
      })}
    </div>
  )
}

/** 卡片骨架：图标方块 + 标题 + 副行，摘要，底部状态行。 */
function MarketCard({
  icon,
  title,
  subtitle,
  aside,
  summary,
  footerStart,
  footerEnd,
  tone = "default",
  slot,
  children,
}: {
  icon: React.ReactNode
  title: React.ReactNode
  subtitle: React.ReactNode
  aside?: React.ReactNode
  summary?: React.ReactNode
  footerStart: React.ReactNode
  footerEnd?: React.ReactNode
  tone?: "default" | "destructive"
  slot: string
  children?: React.ReactNode
}) {
  return (
    <li
      data-slot={slot}
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-2xs",
        tone === "destructive" ? "border-destructive/30" : "border-border/80",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconTile>{icon}</IconTile>
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-sm font-medium">{title}</h3>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {aside ? <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">{aside}</span> : null}
      </div>
      {summary ? <p className="line-clamp-2 text-xs/relaxed text-muted-foreground">{summary}</p> : null}
      {children}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-xs text-muted-foreground">
        <span className="min-w-0 truncate tabular-nums">{footerStart}</span>
        {footerEnd ? <div className="flex shrink-0 items-center gap-1.5">{footerEnd}</div> : null}
      </div>
    </li>
  )
}

/* ---------- 主组件 ---------- */

export function ResearchMarket({
  client,
  mode = "all",
  onExitToCreationMode,
  onInstalled,
  onOpenAgents,
  onConfigureGithub,
  onDownload = defaultDownload,
  className,
}: ResearchMarketProps) {
  const idBase = React.useId()
  const [section, setSection] = React.useState<ResearchMarketSection>(mode === "workshop" ? "workshop" : "agents")
  const effectiveSection: ResearchMarketSection = mode === "workshop" ? "workshop" : section
  const [query, setQuery] = React.useState("")

  // 各数据源独立加载与降级：社区索引失败时仍展示本机与宿主数据。
  const [community, setCommunity] = React.useState<readonly CommunityItem[] | null>(null)
  const [communityError, setCommunityError] = React.useState<string | null>(null)
  const [localSkills, setLocalSkills] = React.useState<readonly LocalSkill[] | null>(null)
  const [hostPlugins, setHostPlugins] = React.useState<readonly HostPlugin[] | null>(null)
  const [sideErrors, setSideErrors] = React.useState<readonly string[]>([])
  const [workshop, setWorkshop] = React.useState<readonly WorkshopPack[] | null>(null)
  const [workshopError, setWorkshopError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)

  const [feedback, setFeedback] = React.useState<Feedback | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState<ReadonlySet<string>>(new Set())

  const [review, setReview] = React.useState<ReviewState | null>(null)
  const [reviewChecked, setReviewChecked] = React.useState(false)
  const [reviewRename, setReviewRename] = React.useState(false)
  const [reviewError, setReviewError] = React.useState<string | null>(null)

  const [installPreview, setInstallPreview] = React.useState<WorkshopInstallPreview | null>(null)
  const [installError, setInstallError] = React.useState<string | null>(null)
  const [exportReceipt, setExportReceipt] = React.useState<WorkshopExportReceipt | null>(null)

  const [uploadOpen, setUploadOpen] = React.useState(false)
  const [skillFile, setSkillFile] = React.useState<{ name: string; content: string } | null>(null)
  const [meta, setMeta] = React.useState<SkillUploadMeta>(DEFAULT_META)
  const [pluginPreview, setPluginPreview] = React.useState<PluginManifestPreview | null>(null)
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)

  const loadSeq = React.useRef(0)
  const abortRef = React.useRef<AbortController | null>(null)
  const copyTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  React.useEffect(
    () => () => {
      abortRef.current?.abort()
      clearTimeout(copyTimer.current)
    },
    [],
  )

  const isBusy = (key: string) => busy.has(key)
  const runBusy = React.useCallback(async (key: string, task: () => Promise<void>) => {
    setBusy((prev) => new Set(prev).add(key))
    try {
      await task()
    } finally {
      setBusy((prev) => {
        const next = new Set(prev)
        next.delete(key)
        return next
      })
    }
  }, [])

  /** `silent`：操作后的后台刷新，不切骨架屏。 */
  const loadAll = React.useCallback(
    async (searchQuery: string, silent = false) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      const seq = ++loadSeq.current
      if (silent) setRefreshing(true)
      else setLoading(true)
      const [c, s, p, w] = await Promise.allSettled([
        client.searchCommunity({ query: searchQuery }, controller.signal),
        client.localSkills(controller.signal),
        client.hostPlugins(controller.signal),
        client.workshopPacks(controller.signal),
      ])
      if (seq !== loadSeq.current) return
      const side: string[] = []
      if (c.status === "fulfilled") {
        setCommunity(c.value)
        setCommunityError(null)
      } else if (!isAbort(c.reason)) {
        setCommunityError(errorText(c.reason))
      }
      if (s.status === "fulfilled") setLocalSkills(s.value)
      else if (!isAbort(s.reason)) side.push(`本机 Skill 列表读不到（${errorText(s.reason)}）`)
      if (p.status === "fulfilled") setHostPlugins(p.value)
      else if (!isAbort(p.reason)) side.push(`宿主插件清单读不到（${errorText(p.reason)}）`)
      if (w.status === "fulfilled") {
        setWorkshop(w.value)
        setWorkshopError(null)
      } else if (!isAbort(w.reason)) {
        setWorkshopError(errorText(w.reason))
      }
      setSideErrors(side)
      setLoading(false)
      setRefreshing(false)
    },
    [client],
  )

  React.useEffect(() => {
    void loadAll("")
  }, [loadAll])

  const switchSection = (next: ResearchMarketSection) => {
    setSection(next)
    setFeedback(null)
    setError(null)
  }

  /* ---------- 市场：预览与导入 ---------- */

  const openReview = (preview: MarketImportPreview, source: ReviewState["source"]) => {
    setReview({ preview, source })
    setReviewChecked(false)
    setReviewRename(false)
    setReviewError(null)
  }

  const closeReview = () => {
    setReview(null)
    setReviewError(null)
  }

  const previewCommunity = (item: CommunityItem) =>
    runBusy(`preview:${item.id}`, async () => {
      setError(null)
      try {
        openReview(await client.previewCommunity(item), "community")
      } catch (err) {
        setError(`读取「${item.name}」失败：${errorText(err)}`)
      }
    })

  const confirmReview = () => {
    if (!review || !reviewChecked) return
    const { preview } = review
    const token = preview.previewToken
    if (!token) {
      setReviewError("预览已过期，请关闭后重新预览。")
      return
    }
    void runBusy("review", async () => {
      setReviewError(null)
      try {
        if (preview.kind === "agent") {
          const res = await client.confirmAgentImport({ previewToken: token, conflict: reviewRename ? "rename" : "reject" })
          closeReview()
          setFeedback({
            tone: "success",
            title: `已导入智能体「${res.agentNames[0] ?? res.entryAgentId}」`,
            body: res.agentNames.length > 1 ? `共 ${res.agentNames.length} 名成员。` : undefined,
            ...(onOpenAgents ? { action: { label: "去智能体配置", onClick: onOpenAgents } } : {}),
          })
        } else {
          const res = await client.confirmSkillImport({ previewToken: token })
          closeReview()
          setFeedback({
            tone: "success",
            title: `已把 Skill「${res.installed}」${res.version} 存到本机`,
            body: "在智能体配置里就能给智能体装上它。",
          })
        }
      } catch (err) {
        setReviewError(errorText(err))
        return
      }
      await loadAll(query, true)
      try {
        await onInstalled?.()
      } catch (err) {
        setFeedback({ tone: "warning", title: "已导入，但工作台没有刷新", body: `${errorText(err)}。重新打开工作台后就能看到。` })
      }
    })
  }

  const downloadCommunity = (item: CommunityItem) =>
    runBusy(`download:${item.id}`, async () => {
      setError(null)
      try {
        const file = await client.downloadCommunity(item)
        onDownload(file)
        setFeedback({
          tone: "success",
          title: `已下载 ${file.filename}`,
          body:
            item.kind === "plugin"
              ? "这是插件清单，安装请在 DSH 宿主的插件页完成。"
              : "下载的文件已核对 SHA-256。要用它，仍需在这里预览并导入。",
        })
      } catch (err) {
        setError(`下载失败：${errorText(err)}`)
      }
    })

  /* ---------- 工坊：上传 ---------- */

  const onSkillFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (file.size > 64 * 1024) {
      setError("SKILL.md 不能超过 64 KB。")
      return
    }
    setSkillFile({ name: file.name, content: await file.text() })
  }

  const previewSkillUpload = () => {
    if (!skillFile) return
    void runBusy("upload-skill", async () => {
      setError(null)
      try {
        openReview(await client.previewSkillUpload({ content: skillFile.content, ...meta }), "upload")
      } catch (err) {
        setError(`检查 SKILL.md 失败：${errorText(err)}`)
      }
    })
  }

  const onPluginFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    if (file.size > 32 * 1024) {
      setError("插件清单不能超过 32 KB。")
      return
    }
    const content = await file.text()
    void runBusy("upload-plugin", async () => {
      setError(null)
      setPluginPreview(null)
      try {
        setPluginPreview(await client.previewPluginUpload({ content }))
      } catch (err) {
        setError(`检查插件清单失败：${errorText(err)}`)
      }
    })
  }

  /* ---------- 工坊：草稿包 ---------- */

  const openWorkshopInstall = (slug: string) =>
    runBusy(`ws-preview:${slug}`, async () => {
      setError(null)
      try {
        setInstallPreview(await client.previewWorkshopInstall({ slug }))
        setInstallError(null)
      } catch (err) {
        setError(`读取草稿包失败：${errorText(err)}`)
      }
    })

  const closeInstall = () => {
    setInstallPreview(null)
    setInstallError(null)
  }

  const confirmWorkshopInstall = () => {
    if (!installPreview) return
    const target = installPreview
    void runBusy("ws-install", async () => {
      setInstallError(null)
      try {
        const res = await client.confirmWorkshopInstall({ slug: target.slug })
        closeInstall()
        setFeedback({
          tone: "success",
          title: `已把「${target.preview.meta.name}」装到本机`,
          body: `加入 ${res.installedAgents.length} 名智能体、${res.installedSkills.length} 项技能、${res.installedDatasets.length} 个数据集，现在就能用，不用重启。`,
        })
      } catch (err) {
        setInstallError(errorText(err))
        return
      }
      await loadAll(query, true)
      try {
        await onInstalled?.()
      } catch (err) {
        setFeedback({ tone: "warning", title: "已安装，但工作台没有刷新", body: `${errorText(err)}。重新打开工作台后就能看到。` })
      }
    })
  }

  const exportPack = (slug: string, createPullRequest: boolean) =>
    runBusy(`export:${slug}`, async () => {
      setError(null)
      setFeedback(null)
      try {
        setExportReceipt(await client.exportWorkshopPack({ slug, createPullRequest }))
      } catch (err) {
        setError(`导出失败：${errorText(err)}`)
      }
    })

  const copyText = async (key: string, text: string) => {
    try {
      if (!navigator.clipboard) throw new Error("当前环境不允许访问剪贴板")
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
    } catch (err) {
      setError(`复制失败：${errorText(err)}。请手动选中文字复制。`)
    }
  }

  /* ---------- 派生数据 ---------- */

  const items = community ?? []
  const agentItems = React.useMemo(() => filterCommunity(items, "agent", query), [items, query])
  const skillItems = React.useMemo(() => filterCommunity(items, "skill", query), [items, query])
  const pluginItems = React.useMemo(() => filterCommunity(items, "plugin", query), [items, query])
  const localOnlySkills = React.useMemo(
    () => filterLocalSkills(localSkills ?? [], items, query),
    [localSkills, items, query],
  )
  const hostPluginRows = React.useMemo(() => filterHostPlugins(hostPlugins ?? [], query), [hostPlugins, query])
  const installedSkillIds = React.useMemo(() => new Set((localSkills ?? []).map((s) => s.id)), [localSkills])
  const workshopPacks = workshop ?? []
  const ready = !loading || community !== null || localSkills !== null

  const tabs: TabItem<ResearchMarketSection>[] = [
    { id: "agents", label: "智能体", ...(community ? { count: agentItems.length } : {}), icon: BotIcon },
    {
      id: "skills",
      label: "Skill",
      ...(community || localSkills ? { count: skillItems.length + localOnlySkills.length } : {}),
      icon: SparklesIcon,
    },
    {
      id: "plugins",
      label: "插件",
      ...(community || hostPlugins ? { count: pluginItems.length + hostPluginRows.length } : {}),
      icon: PlugIcon,
    },
    ...(mode === "all"
      ? [
          {
            id: "workshop" as const,
            label: "创造工坊",
            ...(workshop ? { count: workshopPacks.length } : {}),
            icon: FolderArchiveIcon,
          },
        ]
      : []),
  ]

  /* ---------- 渲染：市场 ---------- */

  const communityCard = (item: CommunityItem) => {
    const installed = item.kind === "skill" && installedSkillIds.has(communityShortId(item.id))
    const icon =
      item.kind === "agent" ? (
        <BotIcon className="size-4" strokeWidth={1.5} />
      ) : item.kind === "skill" ? (
        <SparklesIcon className="size-4" strokeWidth={1.5} />
      ) : (
        <PlugIcon className="size-4" strokeWidth={1.5} />
      )
    return (
      <MarketCard
        key={`${item.kind}:${item.id}@${item.version}`}
        slot={`research-market-${item.kind}`}
        icon={icon}
        title={item.name}
        subtitle={
          <>
            {item.publisher} · <span className="tabular-nums">v{item.version}</span> · {item.license}
          </>
        }
        aside={
          installed ? (
            <>
              <StatusDot tone="success" />
              已安装
            </>
          ) : null
        }
        summary={item.description}
        footerStart={<span className="tabular-nums">{formatMarketBytes(item.bytes)}</span>}
        footerEnd={
          item.kind === "plugin" ? (
            <>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                disabled={isBusy(`download:${item.id}`)}
                onClick={() => void downloadCommunity(item)}
              >
                {isBusy(`download:${item.id}`) ? <Spinner /> : <DownloadIcon aria-hidden />}
                下载清单
              </Button>
              <Button type="button" size="xs" variant="outline" asChild>
                <a href={`https://github.com/${COMMUNITY_REPO}/blob/main/${item.path}`} target="_blank" rel="noopener noreferrer">
                  安装说明
                  <ExternalLinkIcon aria-hidden />
                </a>
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label={`下载 ${item.name} 原件`}
                disabled={isBusy(`download:${item.id}`)}
                onClick={() => void downloadCommunity(item)}
              >
                {isBusy(`download:${item.id}`) ? <Spinner /> : <DownloadIcon aria-hidden />}
              </Button>
              <Button
                type="button"
                size="xs"
                variant={installed ? "ghost" : "outline"}
                disabled={isBusy(`preview:${item.id}`)}
                onClick={() => void previewCommunity(item)}
              >
                {isBusy(`preview:${item.id}`) ? <Spinner /> : null}
                {installed ? "重新导入" : "预览并导入"}
              </Button>
            </>
          )
        }
      />
    )
  }

  const communityUnavailable = community === null && communityError !== null

  const renderMarketKind = (kind: CommunityItemKind) => {
    if (loading && community === null) return <CardsLoading label="正在读取社区索引…" />
    const list = kind === "agent" ? agentItems : kind === "skill" ? skillItems : pluginItems
    const extras =
      kind === "skill"
        ? localOnlySkills.map((s) => (
            <MarketCard
              key={`local:${s.id}`}
              slot="research-market-local-skill"
              icon={<SparklesIcon className="size-4" strokeWidth={1.5} />}
              title={s.id}
              subtitle="本机 Skill · 不在社区仓库里"
              aside={
                <>
                  <StatusDot tone="success" />
                  已安装
                </>
              }
              summary={s.description}
              footerStart="可在智能体配置里装配"
            />
          ))
        : kind === "plugin"
          ? hostPluginRows.map((p) => (
              <MarketCard
                key={`host:${p.id}`}
                slot="research-market-host-plugin"
                icon={<PlugIcon className="size-4" strokeWidth={1.5} />}
                title={p.name}
                subtitle={<span className="font-mono">{p.id}</span>}
                aside={
                  <>
                    <StatusDot tone={p.status === "available" ? "success" : "warning"} />
                    {p.status === "available" ? "宿主已发现" : "未就绪"}
                  </>
                }
                summary={p.hostStatus ? `宿主状态：${p.hostStatus}` : undefined}
                footerStart="由 DSH 宿主管理"
              />
            ))
          : []

    const noun = kind === "agent" ? "智能体" : kind === "skill" ? "Skill" : "插件"
    return (
      <div className="space-y-3">
        {kind === "plugin" ? (
          <p className="text-xs text-muted-foreground">
            插件是宿主扩展。这里只展示目录和清单，不会解压、执行或静默安装；安装和启用请回到 DSH 宿主的插件页。
          </p>
        ) : null}
        {list.length === 0 && extras.length === 0 ? (
          communityUnavailable ? (
            <SectionEmpty title={`社区里的${noun}暂时读不到`}>原因见上方提示，可以稍后重试。</SectionEmpty>
          ) : (
            <SectionEmpty title={query ? `没有匹配的${noun}` : `社区仓库里还没有${noun}`}>
              {query ? "换个关键词试试。" : "可以在创造工坊里上传或投稿。"}
            </SectionEmpty>
          )
        ) : (
          <ul className="grid grid-cols-1 gap-3 @xl/market:grid-cols-2 @4xl/market:grid-cols-3">
            {list.map(communityCard)}
            {extras}
          </ul>
        )}
      </div>
    )
  }

  /* ---------- 渲染：工坊 ---------- */

  const renderReceipt = (receipt: WorkshopExportReceipt) => {
    const packName = workshopPacks.find((wp) => wp.slug === receipt.packId)?.preview?.meta.name ?? receipt.packId
    const prDegraded = receipt.pr.status === "credentials_missing" || receipt.pr.status === "failed"
    return (
      <section
        aria-label="导出回执"
        data-slot="research-market-export-receipt"
        className="space-y-2 rounded-xl border border-border/80 bg-card p-4 text-xs"
      >
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <StatusDot tone="success" />
          <span className="min-w-0 truncate">已生成「{packName}」的离线包</span>
          <span className="shrink-0 font-normal text-muted-foreground tabular-nums">
            · {formatMarketBytes(receipt.byteLength)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="关闭导出回执"
            className="ml-auto"
            onClick={() => setExportReceipt(null)}
          >
            <XIcon aria-hidden />
          </Button>
        </div>
        {(
          [
            { key: "zip", label: "离线包", value: receipt.zipPath },
            { key: "path", label: "投稿路径", value: receipt.communityPath },
          ] as const
        ).map((row) => (
          <div key={row.key} className="flex items-center gap-2">
            <span className="w-14 shrink-0 text-muted-foreground">{row.label}</span>
            <span className="min-w-0 flex-1 truncate font-mono text-foreground">{row.value}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`复制${row.label}`}
              onClick={() => void copyText(`receipt-${row.key}`, row.value)}
            >
              {copiedKey === `receipt-${row.key}` ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
            </Button>
          </div>
        ))}
        {prDegraded ? (
          <Alert variant="warning" role="status" data-slot="research-market-pr-degraded">
            <ShieldAlertIcon aria-hidden />
            <AlertTitle>没有投稿到社区仓库</AlertTitle>
            <AlertDescription>
              <p>{receipt.pr.reason ?? "GitHub 投稿没有完成。"}</p>
              {receipt.pr.status === "credentials_missing" ? (
                onConfigureGithub ? (
                  <Button type="button" variant="outline" size="xs" onClick={onConfigureGithub}>
                    配置 GitHub 令牌
                  </Button>
                ) : (
                  <p>令牌在 DSH 设置的「凭据」里添加。</p>
                )
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={isBusy(`export:${receipt.packId}`)}
                  onClick={() => void exportPack(receipt.packId, true)}
                >
                  {isBusy(`export:${receipt.packId}`) ? <Spinner /> : null}
                  重试投稿
                </Button>
              )}
            </AlertDescription>
          </Alert>
        ) : (
          <div className="flex items-center gap-1.5 border-t border-border/50 pt-2 text-muted-foreground">
            <StatusDot tone={receipt.pr.status === "created" ? "success" : "muted"} />
            {receipt.pr.status === "created"
              ? "已向社区仓库提交 Pull Request，审核通过后会出现在市场里"
              : "只导出了离线包，没有投稿"}
            {receipt.pr.url ? (
              <a
                href={receipt.pr.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto font-medium text-foreground underline underline-offset-4"
              >
                打开 PR
              </a>
            ) : null}
          </div>
        )}
      </section>
    )
  }

  const renderUpload = () => (
    <section
      aria-label="上传到社区"
      data-slot="research-market-upload"
      className="grid grid-cols-1 gap-3 rounded-xl border border-border/80 bg-card p-4 @3xl/market:grid-cols-2"
    >
      <div className="space-y-3">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">上传 Skill</h3>
          <p className="text-xs/relaxed text-muted-foreground">
            选一个 SKILL.md（开头要写 name 和 description）。先检查有没有密钥和私有路径，再决定存到本机，或下载投稿包提交到社区仓库。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="xs" asChild>
            <label className="cursor-pointer">
              <FileUpIcon aria-hidden />
              {skillFile ? "换一个文件" : "选择 SKILL.md"}
              <input
                type="file"
                accept=".md,text/markdown"
                className="sr-only"
                aria-label="选择 SKILL.md 文件"
                onChange={(event) => void onSkillFile(event)}
              />
            </label>
          </Button>
          {skillFile ? <span className="min-w-0 truncate font-mono text-xs text-muted-foreground">{skillFile.name}</span> : null}
        </div>
        <div className="grid grid-cols-1 gap-2 @lg/market:grid-cols-2">
          {(
            [
              { key: "publisherId", label: "发布者 ID" },
              { key: "publisherName", label: "发布者名称" },
              { key: "version", label: "版本" },
            ] as const
          ).map((field) => (
            <div key={field.key} className="space-y-1">
              <label htmlFor={`${idBase}-meta-${field.key}`} className="text-xs text-muted-foreground">
                {field.label}
              </label>
              <Input
                id={`${idBase}-meta-${field.key}`}
                value={meta[field.key]}
                onChange={(event) => setMeta({ ...meta, [field.key]: event.currentTarget.value })}
              />
            </div>
          ))}
          <div className="space-y-1">
            <label htmlFor={`${idBase}-meta-license`} className="text-xs text-muted-foreground">
              许可证
            </label>
            <Select value={meta.license} onValueChange={(license) => setMeta({ ...meta, license })}>
              <SelectTrigger id={`${idBase}-meta-license`} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {UPLOAD_LICENSES.map((license) => (
                  <SelectItem key={license} value={license}>
                    {license}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          投稿路径：
          <span className="font-mono">{communityPackagePath(meta.publisherId || "<发布者>", "<skill>", meta.version || "<版本>")}</span>
        </p>
        <Button type="button" size="xs" disabled={!skillFile || isBusy("upload-skill")} onClick={previewSkillUpload}>
          {isBusy("upload-skill") ? <Spinner /> : null}
          检查并预览
        </Button>
      </div>

      <div className="space-y-3 border-t border-border/50 pt-3 @3xl/market:border-t-0 @3xl/market:border-l @3xl/market:pt-0 @3xl/market:pl-4">
        <div className="space-y-1">
          <h3 className="text-sm font-medium">上传插件清单</h3>
          <p className="text-xs/relaxed text-muted-foreground">
            插件是可执行的宿主扩展。社区仓库只收 werden-plugin.v1 清单，不执行、不安装、也不存二进制文件。
          </p>
        </div>
        <Button type="button" variant="outline" size="xs" asChild>
          <label className="cursor-pointer">
            {isBusy("upload-plugin") ? <Spinner /> : <FileUpIcon aria-hidden />}
            选择插件清单 JSON
            <input
              type="file"
              accept=".json,application/json"
              className="sr-only"
              aria-label="选择插件清单 JSON 文件"
              onChange={(event) => void onPluginFile(event)}
            />
          </label>
        </Button>
        {pluginPreview ? (
          <div className="space-y-2" role="status">
            <p className="flex items-center gap-1.5 text-xs text-foreground">
              <StatusDot tone={pluginPreview.canConfirm ? "success" : "destructive"} />
              {pluginPreview.manifest.name} <span className="text-muted-foreground tabular-nums">v{pluginPreview.manifest.version}</span>
              <span className="text-muted-foreground">· {pluginPreview.canConfirm ? "清单有效" : "没有通过检查"}</span>
            </p>
            <Findings findings={pluginPreview.findings} />
            <p className="text-xs text-muted-foreground">
              投稿路径：<span className="font-mono break-all">{pluginPreview.path}</span>
            </p>
            {pluginPreview.canConfirm ? (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  onDownload({
                    filename: "plugin.werden-plugin.json",
                    mime: "application/json",
                    base64: textToBase64(pluginPreview.content),
                  })
                }
              >
                <DownloadIcon aria-hidden />
                下载规范化清单
              </Button>
            ) : null}
          </div>
        ) : null}
        {onOpenAgents ? (
          <p className="text-xs text-muted-foreground">
            要分享自建智能体？
            <Button type="button" variant="link" size="xs" onClick={onOpenAgents}>
              去智能体配置导出 .werden-agent.zip
            </Button>
          </p>
        ) : null}
      </div>
    </section>
  )

  const renderWorkshop = () => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-4">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium text-foreground">做自己的包，分享到社区</p>
          <p className="text-xs/relaxed text-muted-foreground">
            在 DSH 创造模式里做出的包会保存到
            <code className="mx-1 rounded-sm bg-muted px-1 font-mono">workshop/&lt;包名&gt;/</code>
            并出现在下面。也可以直接上传一个 SKILL.md 或插件清单。
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <Button type="button" variant="ghost" size="xs" asChild>
            <a href={COMMUNITY_CONTRIBUTING_URL} target="_blank" rel="noopener noreferrer">
              投稿指南
              <ExternalLinkIcon aria-hidden />
            </a>
          </Button>
          <Button
            type="button"
            variant={uploadOpen ? "secondary" : "outline"}
            size="xs"
            aria-expanded={uploadOpen}
            onClick={() => setUploadOpen((v) => !v)}
          >
            <FileUpIcon aria-hidden />
            上传文件
          </Button>
          {onExitToCreationMode ? (
            <Button type="button" variant="outline" size="xs" onClick={onExitToCreationMode}>
              去 DSH 创造模式
            </Button>
          ) : null}
        </div>
      </div>

      {uploadOpen ? renderUpload() : null}
      {exportReceipt ? renderReceipt(exportReceipt) : null}

      {loading && workshop === null ? (
        <CardsLoading label="正在读取 workshop/ 草稿包…" />
      ) : workshop === null && workshopError ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>没能读取 workshop/ 目录</EmptyTitle>
            <EmptyDescription>{workshopError}</EmptyDescription>
          </EmptyHeader>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadAll(query)}>
            <RefreshCwIcon aria-hidden />
            重试
          </Button>
        </Empty>
      ) : workshopPacks.length === 0 ? (
        <SectionEmpty title="workshop/ 里还没有草稿包">在 DSH 创造模式里发一句话就能开始做。</SectionEmpty>
      ) : (
        <ul className="grid grid-cols-1 gap-3 @3xl/market:grid-cols-2">
          {workshopPacks.map((wp) => renderWorkshopCard(wp))}
        </ul>
      )}
    </div>
  )

  const renderWorkshopCard = (wp: WorkshopPack) => {
    const exportKey = `export:${wp.slug}`
    const installKey = `ws-preview:${wp.slug}`
    const restricted = wp.preview?.datasets.some((d) => d.containsHumanOrPrivateData) ?? false
    return (
      <MarketCard
        key={wp.slug}
        slot="research-market-workshop-pack"
        tone={wp.valid ? "default" : "destructive"}
        icon={<FolderArchiveIcon className="size-4" strokeWidth={1.5} />}
        title={
          <>
            {wp.preview ? wp.preview.meta.name : wp.slug}
            {wp.preview ? (
              <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">v{wp.preview.meta.version}</span>
            ) : null}
          </>
        }
        subtitle={<span className="font-mono">workshop/{wp.slug}/</span>}
        aside={
          <>
            <StatusDot tone={wp.valid ? "success" : "destructive"} />
            {wp.valid ? "检查通过" : "需要修复"}
          </>
        }
        summary={wp.preview?.meta.summary}
        footerStart={
          wp.preview
            ? `${wp.preview.agents.length} 名智能体 · ${wp.preview.skills.length} 项 Skill · ${wp.preview.datasets.length} 个数据集`
            : "改好文件后重新检查"
        }
        footerEnd={
          wp.valid ? (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button type="button" variant="outline" size="xs" disabled={isBusy(exportKey)}>
                    {isBusy(exportKey) ? <Spinner /> : null}
                    分享
                    <ChevronDownIcon aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => void exportPack(wp.slug, true)}>
                    投稿到社区仓库（创建 PR）
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => void exportPack(wp.slug, false)}>
                    只导出 .zip（去掉密钥和个人数据）
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button type="button" size="xs" disabled={isBusy(installKey)} onClick={() => void openWorkshopInstall(wp.slug)}>
                {isBusy(installKey) ? <Spinner /> : null}
                装到本机
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={refreshing}
              onClick={() => void loadAll(query, true)}
            >
              {refreshing ? <Spinner /> : <RefreshCwIcon aria-hidden />}
              重新检查
            </Button>
          )
        }
      >
        {!wp.valid ? (
          <Alert variant="destructive">
            <AlertTitle>这个草稿包还不能用</AlertTitle>
            <AlertDescription>{wp.error ?? "包内容没有通过检查。"}</AlertDescription>
          </Alert>
        ) : restricted ? (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldAlertIcon aria-hidden className="size-3.5 shrink-0 text-warning" />
            含受限数据集：投稿时只带字典和工具，不带原始数据
          </p>
        ) : null}
      </MarketCard>
    )
  }

  const renderSection = () => {
    switch (effectiveSection) {
      case "agents":
        return renderMarketKind("agent")
      case "skills":
        return renderMarketKind("skill")
      case "plugins":
        return renderMarketKind("plugin")
      case "workshop":
        return renderWorkshop()
    }
  }

  /* ---------- 渲染：预览弹窗 ---------- */

  const renderReviewBody = (preview: MarketImportPreview) => {
    if (preview.kind === "agent") {
      const p: AgentImportPreview = preview
      const perms = p.manifest.permissions
      const deps = p.manifest.dependencies
      return (
        <>
          <section className="space-y-1.5">
            <h4 className="font-medium text-muted-foreground">
              成员 <span className="tabular-nums">{p.agents.length}</span>
            </h4>
            <ul className="divide-y divide-border/60 rounded-lg border border-border/80">
              {p.agents.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <span className="min-w-0 truncate">
                    <span className="font-medium text-foreground">{a.name}</span>
                    {a.id === p.manifest.entryAgentId ? <span className="ml-1.5 text-muted-foreground">入口</span> : null}
                  </span>
                  <span className="min-w-0 shrink truncate text-muted-foreground">{a.role}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="space-y-1.5">
            <h4 className="font-medium text-muted-foreground">能做什么</h4>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline">{writeLabel(perms.write)}</Badge>
              <Badge variant="outline">{networkLabel(perms.network)}</Badge>
              <Badge variant="outline">{perms.subprocess ? "可以运行命令" : "不运行命令"}</Badge>
              {perms.credentials.length > 0 ? (
                <Badge variant="outline">
                  <ShieldAlertIcon aria-hidden className="text-warning" />
                  需要凭据：{perms.credentials.join("、")}
                </Badge>
              ) : null}
            </div>
            {perms.dataScopes.length > 0 ? (
              <p className="text-muted-foreground">可读的数据：{perms.dataScopes.join("、")}</p>
            ) : null}
          </section>
          {deps.skills.length + deps.plugins.length + deps.mcp.length > 0 ? (
            <section className="space-y-1.5">
              <h4 className="font-medium text-muted-foreground">需要先有</h4>
              <div className="flex flex-wrap gap-1.5">
                {deps.skills.map((d) => (
                  <Badge key={`s:${d}`} variant="secondary">
                    Skill · {d}
                  </Badge>
                ))}
                {deps.plugins.map((d) => (
                  <Badge key={`p:${d}`} variant="secondary">
                    插件 · {d}
                  </Badge>
                ))}
                {deps.mcp.map((d) => (
                  <Badge key={`m:${d}`} variant="secondary">
                    MCP · {d}
                  </Badge>
                ))}
              </div>
            </section>
          ) : null}
          {(p.conflicts?.length ?? 0) > 0 ? (
            <Alert variant="warning">
              <ShieldAlertIcon aria-hidden />
              <AlertTitle>本机已有同名智能体</AlertTitle>
              <AlertDescription>
                <p>{p.conflicts?.join("、")}</p>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id={`${idBase}-rename`}
                    checked={reviewRename}
                    onCheckedChange={(v) => setReviewRename(v === true)}
                  />
                  <Label htmlFor={`${idBase}-rename`}>导入时给新成员改名，保留本机已有的</Label>
                </div>
              </AlertDescription>
            </Alert>
          ) : null}
        </>
      )
    }
    const p: SkillImportPreview = preview
    return (
      <>
        <details open className="rounded-lg border border-border/80">
          <summary className="cursor-pointer px-3 py-2 font-medium text-muted-foreground select-none">SKILL.md 正文</summary>
          <pre className="max-h-56 overflow-auto border-t border-border/60 px-3 py-2 font-mono text-xs/relaxed whitespace-pre-wrap break-all text-foreground">
            {p.content}
          </pre>
        </details>
        {(p.conflicts?.length ?? 0) > 0 ? (
          <Alert variant="warning">
            <ShieldAlertIcon aria-hidden />
            <AlertTitle>本机已有同名 Skill</AlertTitle>
            <AlertDescription>导入会用这个版本替换本机的 {p.conflicts?.join("、")}。</AlertDescription>
          </Alert>
        ) : null}
        {review?.source === "upload" ? (
          <p className="text-muted-foreground">
            投稿路径：
            <span className="font-mono break-all">{communityPackagePath(p.manifest.publisher.id, p.manifest.id, p.manifest.version)}</span>
          </p>
        ) : null}
      </>
    )
  }

  const reviewPreview = review?.preview
  const reviewNeedsRename = reviewPreview?.kind === "agent" && (reviewPreview.conflicts?.length ?? 0) > 0 && !reviewRename
  const reviewCanConfirm = !!reviewPreview && reviewPreview.canConfirm && !!reviewPreview.previewToken

  return (
    <div
      data-slot="research-market"
      className={cn("@container/market flex h-full min-h-0 w-full flex-col bg-background text-foreground", className)}
    >
      {/* 工具条 */}
      <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-border/60 px-3 py-1.5 @xl/market:flex-nowrap @xl/market:py-0">
        {mode === "workshop" ? (
          <h2 className="flex items-center gap-2 truncate text-sm font-medium" id={`${idBase}-tab-workshop`}>
            <FolderArchiveIcon aria-hidden className="size-4 text-muted-foreground" />
            创造工坊
          </h2>
        ) : (
          <MarketTabs items={tabs} value={effectiveSection} onChange={switchSection} label="科研市场分类" idBase={idBase} />
        )}

        <div className="flex w-full items-center gap-1 @xl/market:w-auto @xl/market:shrink-0">
          {effectiveSection !== "workshop" ? (
            <form
              role="search"
              className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-border/80 bg-card px-2.5 text-xs transition-colors focus-within:ring-2 focus-within:ring-ring/40 @xl/market:w-56 @xl/market:flex-none"
              onSubmit={(event) => {
                event.preventDefault()
                void loadAll(query, community !== null)
              }}
            >
              <SearchIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
              <label htmlFor={`${idBase}-search`} className="sr-only">
                搜索社区市场
              </label>
              <input
                id={`${idBase}-search`}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索名称、发布者…"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
              />
            </form>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            asChild
          >
            <a
              href={`https://github.com/${COMMUNITY_REPO}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`在 GitHub 打开社区仓库 ${COMMUNITY_REPO}`}
            >
              <StoreIcon aria-hidden />
              <span className="hidden max-w-48 truncate font-mono @3xl/market:inline">{COMMUNITY_REPO}</span>
            </a>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="刷新"
            disabled={loading || refreshing}
            onClick={() => void loadAll(query, ready)}
          >
            {loading || refreshing ? <Spinner /> : <RefreshCwIcon aria-hidden />}
          </Button>
        </div>
      </div>

      {/* 反馈区 */}
      {(communityError && effectiveSection !== "workshop") || sideErrors.length > 0 || feedback || error ? (
        <div className="shrink-0 space-y-2 border-b border-border/60 px-3 py-2">
          {communityError && effectiveSection !== "workshop" ? (
            <Alert variant="warning" role="status" data-slot="research-market-degraded">
              <ShieldAlertIcon aria-hidden />
              <AlertTitle>{community ? "社区索引没有更新" : "社区索引读不到"}</AlertTitle>
              <AlertDescription>
                <p>
                  {communityError}
                  {community ? "。下面是上次读到的目录。" : "。下面只显示本机和宿主已有的内容。"}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={refreshing || loading}
                  onClick={() => void loadAll(query, true)}
                >
                  {refreshing ? <Spinner /> : null}
                  重试
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}
          {sideErrors.length > 0 && effectiveSection !== "workshop" ? (
            <Alert variant="warning" role="status">
              <ShieldAlertIcon aria-hidden />
              <AlertTitle>部分本机信息读不到</AlertTitle>
              <AlertDescription>{sideErrors.join("；")}。「已安装」标记可能不准。</AlertDescription>
            </Alert>
          ) : null}
          {feedback ? (
            <Alert variant={feedback.tone} role="status" data-slot="research-market-notice">
              {feedback.tone === "success" ? <CheckIcon aria-hidden /> : <ShieldAlertIcon aria-hidden />}
              <AlertTitle>{feedback.title}</AlertTitle>
              {feedback.body || feedback.action ? (
                <AlertDescription>
                  {feedback.body ? <p>{feedback.body}</p> : null}
                  {feedback.action ? (
                    <Button type="button" variant="outline" size="xs" onClick={feedback.action.onClick}>
                      {feedback.action.label}
                    </Button>
                  ) : null}
                </AlertDescription>
              ) : null}
              <AlertAction>
                <Button type="button" variant="ghost" size="icon-xs" aria-label="关闭这条提示" onClick={() => setFeedback(null)}>
                  <XIcon aria-hidden />
                </Button>
              </AlertAction>
            </Alert>
          ) : null}
          {error ? (
            <Alert variant="destructive" data-slot="research-market-error">
              <AlertTitle>出错了</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
              <AlertAction>
                <Button type="button" variant="ghost" size="icon-xs" aria-label="关闭错误提示" onClick={() => setError(null)}>
                  <XIcon aria-hidden />
                </Button>
              </AlertAction>
            </Alert>
          ) : null}
        </div>
      ) : null}

      <div
        role={mode === "workshop" ? undefined : "tabpanel"}
        id={`${idBase}-panel`}
        aria-labelledby={`${idBase}-tab-${effectiveSection}`}
        className="min-h-0 flex-1 overflow-y-auto p-5"
      >
        {renderSection()}
      </div>

      {/* 社区条目 / 上传 Skill 的预览与导入 */}
      <Dialog
        open={review !== null}
        onOpenChange={(open) => {
          if (!open && !isBusy("review")) closeReview()
        }}
      >
        {reviewPreview ? (
          <DialogContent data-slot="research-market-review" size="lg">
            <DialogHeader>
              <DialogTitle>
                {review?.source === "upload" ? "检查 Skill" : reviewPreview.kind === "agent" ? "导入智能体" : "导入 Skill"}「
                {reviewPreview.manifest.name}」
              </DialogTitle>
              <DialogDescription>
                v{reviewPreview.manifest.version} · {reviewPreview.manifest.license} · 发布者{" "}
                {reviewPreview.manifest.publisher.displayName}
                {review?.source === "community" ? ` · 来自 ${COMMUNITY_REPO}` : " · 本机上传"}
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <div className="space-y-4 text-xs">
                {reviewError ? (
                  <Alert variant="destructive">
                    <AlertTitle>没能导入</AlertTitle>
                    <AlertDescription>{reviewError}</AlertDescription>
                  </Alert>
                ) : null}
                {reviewPreview.manifest.description ? (
                  <p className="text-sm/relaxed text-muted-foreground">{reviewPreview.manifest.description}</p>
                ) : null}
                <Findings findings={reviewPreview.findings} />
                {renderReviewBody(reviewPreview)}
                {reviewPreview.sha256 ? (
                  <details className="text-muted-foreground">
                    <summary className="cursor-pointer select-none">技术细节</summary>
                    <p className="mt-1 font-mono break-all">SHA-256 {reviewPreview.sha256}</p>
                  </details>
                ) : null}
                {reviewCanConfirm ? (
                  <div className="flex items-start gap-2 rounded-lg border border-border/80 p-3">
                    <Checkbox
                      id={`${idBase}-reviewed`}
                      checked={reviewChecked}
                      onCheckedChange={(v) => setReviewChecked(v === true)}
                    />
                    <Label htmlFor={`${idBase}-reviewed`} className="leading-relaxed">
                      我已看过来源、内容、权限和依赖
                    </Label>
                  </div>
                ) : (
                  <Alert variant="destructive">
                    <AlertTitle>现在不能导入</AlertTitle>
                    <AlertDescription>检查没有通过，或者预览已过期。修好后重新预览。</AlertDescription>
                  </Alert>
                )}
              </div>
            </DialogBody>
            <DialogFooter>
              {reviewPreview.kind === "skill" && reviewPreview.archiveBase64 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="sm:mr-auto"
                  onClick={() =>
                    onDownload({
                      filename: (reviewPreview as SkillImportPreview).filename ?? "skill.werden-skill.zip",
                      mime: "application/zip",
                      base64: (reviewPreview as SkillImportPreview).archiveBase64 ?? "",
                    })
                  }
                >
                  <DownloadIcon aria-hidden />
                  下载投稿包
                </Button>
              ) : null}
              <Button type="button" variant="outline" size="sm" disabled={isBusy("review")} onClick={closeReview}>
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                data-slot="research-market-confirm-review"
                disabled={!reviewCanConfirm || !reviewChecked || reviewNeedsRename || isBusy("review")}
                onClick={confirmReview}
              >
                {isBusy("review") ? <Spinner /> : <ShieldCheckIcon aria-hidden />}
                {isBusy("review")
                  ? "导入中…"
                  : reviewError
                    ? "重试"
                    : review?.source === "upload"
                      ? "存到本机"
                      : "确认导入"}
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* 工坊草稿包装到本机 */}
      <Dialog
        open={installPreview !== null}
        onOpenChange={(open) => {
          if (!open && !isBusy("ws-install")) closeInstall()
        }}
      >
        {installPreview ? (
          <DialogContent data-slot="research-market-install-review" size="lg">
            <DialogHeader>
              <DialogTitle>把「{installPreview.preview.meta.name}」装到本机</DialogTitle>
              <DialogDescription>
                v{installPreview.preview.meta.version} · {installPreview.preview.meta.license} · 来自本机 workshop/
                {installPreview.slug}/
              </DialogDescription>
            </DialogHeader>
            <DialogBody>
              <div className="space-y-4 text-xs">
                {installError ? (
                  <Alert variant="destructive">
                    <AlertTitle>安装失败</AlertTitle>
                    <AlertDescription>{installError}</AlertDescription>
                  </Alert>
                ) : null}
                {!installPreview.runtimes.python.available && installPreview.preview.datasets.length > 0 ? (
                  <Alert variant="warning">
                    <ShieldAlertIcon aria-hidden />
                    <AlertTitle>本机没有 Python 3</AlertTitle>
                    <AlertDescription>可以先装，但数据集的命令行工具要等装好 Python 3 后才能用。</AlertDescription>
                  </Alert>
                ) : null}
                <section className="space-y-1.5">
                  <h4 className="font-medium text-muted-foreground">本机环境</h4>
                  <ul className="space-y-1">
                    <li className="flex items-center gap-2">
                      <StatusDot tone={installPreview.runtimes.python.available ? "success" : "warning"} />
                      <span className="w-16 text-foreground">Python 3</span>
                      <span className="text-muted-foreground">
                        {installPreview.runtimes.python.available
                          ? (installPreview.runtimes.python.version ?? "已就绪")
                          : "没有找到"}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <StatusDot tone={installPreview.runtimes.rscript.available ? "success" : "muted"} />
                      <span className="w-16 text-foreground">R</span>
                      <span className="text-muted-foreground">
                        {installPreview.runtimes.rscript.available
                          ? (installPreview.runtimes.rscript.version ?? "已就绪")
                          : "没有安装，统计会改用 Python 计算。"}
                      </span>
                    </li>
                  </ul>
                </section>
                {installPreview.preview.agents.length > 0 ? (
                  <section className="space-y-1.5">
                    <h4 className="font-medium text-muted-foreground">
                      加入的智能体 <span className="tabular-nums">{installPreview.preview.agents.length}</span>
                    </h4>
                    <ul className="divide-y divide-border/60 rounded-lg border border-border/80">
                      {installPreview.preview.agents.map((ag) => (
                        <li key={ag.id} className="flex items-center justify-between gap-2 px-3 py-2">
                          <span className="min-w-0 truncate">
                            <span className="mr-1.5 text-muted-foreground">{ag.depthHint === "L1" ? "队长" : "成员"}</span>
                            <span className="font-medium text-foreground">{ag.name}</span>
                          </span>
                          {ag.readOnlyAuditor || ag.effectiveDefaultPermission !== "ask" ? (
                            <Badge variant={ag.readOnlyAuditor ? "secondary" : "outline"}>
                              {ag.readOnlyAuditor ? (
                                <ShieldCheckIcon aria-hidden />
                              ) : (
                                <ShieldAlertIcon aria-hidden className="text-warning" />
                              )}
                              {permissionLabel(ag.effectiveDefaultPermission, ag.readOnlyAuditor)}
                            </Badge>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                    <p className="text-muted-foreground">
                      没有标注的智能体改动文件前都会先问你。所有智能体都不能改动 Werden 的系统数据目录。
                    </p>
                  </section>
                ) : null}
                {installPreview.preview.skills.length > 0 ? (
                  <section className="space-y-1.5">
                    <h4 className="font-medium text-muted-foreground">随包安装的 Skill</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {installPreview.preview.skills.map((s) => (
                        <Badge key={s.id} variant="outline">
                          <span title={s.id}>{s.name}</span>
                        </Badge>
                      ))}
                    </div>
                  </section>
                ) : null}
                {installPreview.preview.datasets.length > 0 ? (
                  <section className="space-y-1.5">
                    <h4 className="font-medium text-muted-foreground">随包安装的数据集</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {installPreview.preview.datasets.map((d) => (
                        <Badge key={d.id} variant="outline">
                          {d.containsHumanOrPrivateData ? <ShieldAlertIcon aria-hidden className="text-warning" /> : null}
                          {d.name}
                        </Badge>
                      ))}
                    </div>
                    {installPreview.preview.datasets.some((d) => d.containsHumanOrPrivateData) ? (
                      <p className="text-muted-foreground">
                        带标记的数据集只含变量字典和工具。原始数据要按数据源的使用协议自己申请，再在本机只读绑定。
                      </p>
                    ) : null}
                  </section>
                ) : null}
                <details className="text-muted-foreground">
                  <summary className="cursor-pointer select-none">技术细节</summary>
                  <p className="mt-1 font-mono break-all">SHA-256 {installPreview.preview.manifestSha256}</p>
                </details>
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" disabled={isBusy("ws-install")} onClick={closeInstall}>
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                data-slot="research-market-confirm-install"
                disabled={isBusy("ws-install")}
                onClick={confirmWorkshopInstall}
              >
                {isBusy("ws-install") ? <Spinner /> : null}
                {isBusy("ws-install")
                  ? "安装中…"
                  : installError
                    ? "重试安装"
                    : !installPreview.runtimes.python.available && installPreview.preview.datasets.length > 0
                      ? "仍然安装"
                      : "确认安装"}
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  )
}
