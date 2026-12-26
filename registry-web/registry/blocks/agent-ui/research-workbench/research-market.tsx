"use client"

/**
 * 科研市场（Research Market）。
 *
 * 源自 Werden-Science `packages/client/ui-kit/src/client/market-hub-panel.tsx`（main 74c7de4a），
 * 后端经 `client` 适配器注入。视觉骨架与 `research-skill-hub` 同族：h-11 平工具条、
 * 图标方块 + 标题的卡片头、底部状态行。颜色只出现在语义状态上。
 */

import * as React from "react"
import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DatabaseIcon,
  FileTextIcon,
  FolderArchiveIcon,
  LayersIcon,
  Loader2Icon,
  MessageSquareIcon,
  RefreshCwIcon,
  SearchIcon,
  StoreIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TerminalIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"

import {
  collectAgentTeams,
  collectDatasetCards,
  collectSkillCards,
  DEFAULT_MARKET_REPO,
  formatMarketBytes,
  type MarketAttachResult,
  type MarketCatalog,
  type MarketDatasetCard,
  type MarketExportReceipt,
  type MarketInstallPreview,
  type MarketItemDetail,
  type MarketPack,
  type ResearchMarketClient,
  type ResearchMarketItemSource,
  type ResearchMarketMode,
  type ResearchMarketSection,
} from "@/registry/lib/research-market-model"
import { cn } from "@/registry/lib/utils"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/registry/ui/alert"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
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
import { MarkdownView } from "@/registry/ui/markdown-view"
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/ui/popover"
import { Skeleton } from "@/registry/ui/skeleton"

export type * from "@/registry/lib/research-market-model"

export interface ResearchMarketProps {
  /** 市场后端适配器。 */
  client: ResearchMarketClient
  /** `market` 只显示货架三类；`workshop` 只显示创造工坊；`all` 两者都有。 */
  mode?: ResearchMarketMode
  /** 初始市场仓库（GitHub `owner/repo`）。 */
  defaultRepo?: string
  activeTopicId?: string
  activeTopicTitle?: string
  /** 「去 DSH 创造模式」。缺省时不显示该按钮。 */
  onExitToCreationMode?: () => void
  onPackInstalled?: () => void | Promise<void>
  onDatasetAttached?: (result: MarketAttachResult) => void
  /** 已安装的团队包「去对话」。缺省时不显示该按钮。 */
  onUsePack?: (packId: string) => void
  /** 投稿因缺少 GitHub 令牌降级时的「配置 GitHub 令牌」。缺省时显示文字指引。 */
  onConfigureGithub?: () => void
  className?: string
}

type DatasetDetailTab = "overview" | "files" | "cli"

interface DetailTarget {
  source: ResearchMarketItemSource
  packId: string
  datasetId?: string
  title: string
  category: string
  license: string
  sizeLabel: string
  restricted: boolean
}

interface Feedback {
  tone: "success" | "warning"
  title: string
  body?: string
}

const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

function depthLabel(depth: "L1" | "L2"): string {
  return depth === "L1" ? "队长" : "成员"
}

function permissionLabel(permission: string, readOnly: boolean): string {
  if (readOnly || permission === "restrict") return "只能读，不能改"
  if (permission === "ask") return "改动前先问你"
  if (permission === "allow") return "可直接执行"
  return permission
}

function datasetTarget(ds: MarketDatasetCard): DetailTarget {
  return {
    source: ds.source,
    packId: ds.packId,
    datasetId: ds.id,
    title: ds.name,
    category: ds.category,
    license: ds.license,
    sizeLabel: ds.sizeLabel,
    restricted: ds.containsHumanOrPrivateData,
  }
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

function IconTile({ children, size = "md" }: { children: React.ReactNode; size?: "md" | "lg" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/45 text-foreground/80",
        size === "lg" ? "size-10" : "size-9",
      )}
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

function MarketLoading() {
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
      <span className="sr-only">正在读取市场目录…</span>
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
  look,
}: {
  items: readonly TabItem<T>[]
  value: T
  onChange: (id: T) => void
  label: string
  idBase: string
  look: "pill" | "underline"
}) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([])
  const onKeyDown = (event: React.KeyboardEvent) => {
    const n = items.length
    const idx = items.findIndex((i) => i.id === value)
    let next = -1
    if (event.key === "ArrowRight") next = (idx + 1) % n
    else if (event.key === "ArrowLeft") next = (idx - 1 + n) % n
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = n - 1
    if (next < 0) return
    event.preventDefault()
    const item = items[next]
    if (!item) return
    onChange(item.id)
    refs.current[next]?.focus()
  }
  const selectedIndex = items.findIndex((i) => i.id === value)
  React.useEffect(() => {
    refs.current[selectedIndex]?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [selectedIndex])
  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      data-hide-scrollbar
      className={cn(
        "flex min-w-0 items-center overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        look === "pill" ? "gap-1" : "gap-4 border-b border-border/60",
      )}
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
              "inline-flex shrink-0 cursor-pointer items-center gap-1.5 text-xs whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
              look === "pill"
                ? cn(
                    "h-8 rounded-md border px-2.5",
                    selected
                      ? "border-border/80 bg-card font-medium text-card-foreground shadow-2xs"
                      : "border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )
                : cn(
                    "relative h-9 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full",
                    selected
                      ? "font-medium text-foreground after:bg-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  ),
            )}
          >
            {Icon ? <Icon aria-hidden className="size-3.5" /> : null}
            <span>{item.label}</span>
            {item.count !== undefined ? (
              <span className="text-muted-foreground tabular-nums">{item.count}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- 主组件 ---------- */

export function ResearchMarket({
  client,
  mode = "all",
  defaultRepo = DEFAULT_MARKET_REPO,
  activeTopicId,
  activeTopicTitle,
  onExitToCreationMode,
  onPackInstalled,
  onDatasetAttached,
  onUsePack,
  onConfigureGithub,
  className,
}: ResearchMarketProps) {
  const idBase = React.useId()
  const detailIdBase = React.useId()
  const [section, setSection] = React.useState<ResearchMarketSection>(mode === "workshop" ? "workshop" : "datasets")
  const effectiveSection: ResearchMarketSection = mode === "workshop" ? "workshop" : section
  const [repoSlug, setRepoSlug] = React.useState(defaultRepo)
  const [repoDraft, setRepoDraft] = React.useState(defaultRepo)
  const [repoOpen, setRepoOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [refreshing, setRefreshing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [feedback, setFeedback] = React.useState<Feedback | null>(null)
  const [catalog, setCatalog] = React.useState<MarketCatalog | null>(null)

  const [detailTarget, setDetailTarget] = React.useState<DetailTarget | null>(null)
  const [detailTab, setDetailTab] = React.useState<DatasetDetailTab>("overview")
  const [detailLoading, setDetailLoading] = React.useState(false)
  const [detailError, setDetailError] = React.useState<string | null>(null)
  const [detailData, setDetailData] = React.useState<MarketItemDetail | null>(null)

  const [installModal, setInstallModal] = React.useState<MarketInstallPreview | null>(null)
  const [installError, setInstallError] = React.useState<string | null>(null)
  const [attachConfirm, setAttachConfirm] = React.useState<DetailTarget | null>(null)
  const [busy, setBusy] = React.useState<ReadonlySet<string>>(new Set())
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)
  const [exportReceipt, setExportReceipt] = React.useState<MarketExportReceipt | null>(null)

  const copyTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const requestSeq = React.useRef(0)
  const detailSeq = React.useRef(0)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const detailHeadingRef = React.useRef<HTMLHeadingElement>(null)
  const returnFocus = React.useRef<{ el: HTMLElement | null; scrollTop: number } | null>(null)

  React.useEffect(() => () => clearTimeout(copyTimer.current), [])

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

  /** `silent` 用于操作后的后台刷新：不切骨架屏，不丢滚动位置。 */
  const loadMarket = React.useCallback(
    async (targetRepo: string, silent = false) => {
      const seq = ++requestSeq.current
      if (silent) setRefreshing(true)
      else setLoading(true)
      setError(null)
      try {
        const res = await client.catalog({ repo: targetRepo })
        if (seq === requestSeq.current) setCatalog(res)
      } catch (err) {
        if (seq === requestSeq.current) setError(`读取市场目录失败：${errorText(err)}`)
      } finally {
        if (seq === requestSeq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [client],
  )

  React.useEffect(() => {
    void loadMarket(repoSlug)
  }, [loadMarket, repoSlug])

  const switchSection = (next: ResearchMarketSection) => {
    setSection(next)
    setDetailTarget(null)
    setFeedback(null)
    setError(null)
  }

  const loadDetail = React.useCallback(
    async (input: DetailTarget) => {
      const seq = ++detailSeq.current
      setDetailLoading(true)
      setDetailError(null)
      setDetailData(null)
      try {
        const res = await client.itemDetail({
          source: input.source,
          id: input.source === "installed-dataset" ? (input.datasetId ?? input.packId) : input.packId,
          ...(input.datasetId && input.source !== "installed-dataset" ? { datasetId: input.datasetId } : {}),
          repo: repoSlug,
        })
        if (seq === detailSeq.current) setDetailData(res)
      } catch (err) {
        if (seq === detailSeq.current) setDetailError(errorText(err))
      } finally {
        if (seq === detailSeq.current) setDetailLoading(false)
      }
    },
    [client, repoSlug],
  )

  const openDatasetDetail = (input: DetailTarget) => {
    returnFocus.current = {
      el: document.activeElement instanceof HTMLElement ? document.activeElement : null,
      scrollTop: bodyRef.current?.scrollTop ?? 0,
    }
    setDetailTarget(input)
    setDetailTab("overview")
    void loadDetail(input)
  }

  const closeDetail = () => {
    detailSeq.current++
    setDetailTarget(null)
    setDetailData(null)
    setDetailError(null)
    setDetailLoading(false)
    const saved = returnFocus.current
    requestAnimationFrame(() => {
      if (bodyRef.current && saved) bodyRef.current.scrollTop = saved.scrollTop
      saved?.el?.focus()
    })
  }

  React.useEffect(() => {
    if (detailTarget) detailHeadingRef.current?.focus()
  }, [detailTarget])

  const openInstallReview = (source: "market" | "workshop", packId: string) =>
    runBusy(`preview:${source}:${packId}`, async () => {
      setError(null)
      try {
        setInstallModal(await client.previewInstall({ source, packId, repo: repoSlug }))
      } catch (err) {
        setError(`读取安装信息失败：${errorText(err)}`)
      }
    })

  const closeInstall = () => {
    setInstallModal(null)
    setInstallError(null)
  }

  const handleConfirmInstall = () => {
    if (!installModal) return
    const preview = installModal
    void runBusy("install", async () => {
      setInstallError(null)
      try {
        const res = await client.confirmInstall({
          source: preview.source,
          packId: preview.packId,
          reviewedPermissions: true,
          repo: repoSlug,
        })
        closeInstall()
        setFeedback({
          tone: "success",
          title: `已安装「${preview.preview.meta.name}」`,
          body: `加入 ${res.installedAgents.length} 名智能体、${res.installedSkills.length} 项技能、${res.installedDatasets.length} 个数据集，现在就能用，不用重启。`,
        })
      } catch (err) {
        setInstallError(errorText(err))
        return
      }
      // 安装已成功；之后的刷新失败单独报告，不能算成安装失败。
      await loadMarket(repoSlug, true)
      try {
        await onPackInstalled?.()
      } catch (err) {
        setFeedback({
          tone: "warning",
          title: `已安装「${preview.preview.meta.name}」，但工作台没有刷新`,
          body: `${errorText(err)}。重新打开工作台后就能看到新成员。`,
        })
      }
    })
  }

  const attachDataset = (target: DetailTarget) =>
    runBusy(`attach:${target.datasetId ?? target.packId}`, async () => {
      if (!activeTopicId) return
      setError(null)
      try {
        const res = await client.attachDataset({
          datasetId: target.datasetId ?? target.packId,
          topicId: activeTopicId,
          ...(target.source !== "installed-dataset" ? { packId: target.packId, source: target.source } : {}),
          repo: repoSlug,
        })
        setFeedback({
          tone: "success",
          title: `已把「${res.title}」导入${activeTopicTitle ? `「${activeTopicTitle}」` : "当前课题"}`,
          body: `在画布上生成了一个数据集对象，文件在 ${res.datasetPath}。`,
        })
        await loadMarket(repoSlug, true)
        onDatasetAttached?.(res)
      } catch (err) {
        setError(`导入失败：${errorText(err)}`)
      }
    })

  const requestAttach = (target: DetailTarget) => {
    if (!activeTopicId) return
    if (target.restricted) setAttachConfirm(target)
    else void attachDataset(target)
  }

  const handleExportPack = (packId: string, createGithubPr: boolean) =>
    runBusy(`export:${packId}`, async () => {
      setError(null)
      setExportReceipt(null)
      try {
        const res = await client.exportPack({ packId, createGithubPr, repo: repoSlug })
        // 结果（含投稿降级）只在回执里说一次，不再在顶部重复。
        setFeedback(null)
        setExportReceipt(res)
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

  const applyRepo = () => {
    const next = repoDraft.trim()
    if (!REPO_PATTERN.test(next)) return
    setRepoOpen(false)
    if (next === repoSlug) {
      void loadMarket(next, catalog !== null)
      return
    }
    // 换仓：旧目录立即作废，避免拿旧包的 packId 去新仓库安装。
    setCatalog(null)
    setDetailTarget(null)
    setExportReceipt(null)
    setFeedback(null)
    setRepoSlug(next)
  }

  const datasetCards = React.useMemo(() => collectDatasetCards(catalog, query), [catalog, query])
  const agentTeamCards = React.useMemo(() => collectAgentTeams(catalog, query), [catalog, query])
  const marketSkillCards = React.useMemo(() => collectSkillCards(catalog, query), [catalog, query])
  const packsById = React.useMemo(
    () => new Map<string, MarketPack>((catalog?.packs ?? []).map((p) => [p.packId, p])),
    [catalog],
  )
  const workshopPacks = catalog?.workshopPacks ?? []
  const installedAgents = new Set(catalog?.installedState.agents ?? [])
  const repoDraftValid = REPO_PATTERN.test(repoDraft.trim())
  /** 首次加载失败时错误由主区空态承载，不再在顶部重复。 */
  const showTopError = error !== null && !(catalog === null && !detailTarget)

  const tabs: TabItem<ResearchMarketSection>[] = [
    // 目录未就绪时不显示数量，否则加载中和失败都会被看成「市场是空的」。
    { id: "datasets", label: "数据集", ...(catalog ? { count: datasetCards.length } : {}), icon: DatabaseIcon },
    { id: "agents", label: "智能体团队", ...(catalog ? { count: agentTeamCards.length } : {}), icon: UsersIcon },
    { id: "skills", label: "技能", ...(catalog ? { count: marketSkillCards.length } : {}), icon: SparklesIcon },
    ...(mode === "all"
      ? [
          {
            id: "workshop" as const,
            label: "创造工坊",
            ...(catalog ? { count: workshopPacks.length } : {}),
            icon: FolderArchiveIcon,
          },
        ]
      : []),
  ]

  const attachButton = (target: DetailTarget, size: "xs" | "sm") => {
    const key = `attach:${target.datasetId ?? target.packId}`
    return (
      <Button
        type="button"
        size={size}
        variant={size === "xs" ? "outline" : "default"}
        data-slot="research-market-attach"
        disabled={!activeTopicId || isBusy(key)}
        onClick={(event) => {
          event.stopPropagation()
          requestAttach(target)
        }}
      >
        {isBusy(key) ? <Spinner /> : null}
        {isBusy(key) ? "导入中…" : "导入到课题"}
      </Button>
    )
  }

  /* ---------- 各分区 ---------- */

  const renderDatasets = () => (
    <div className="space-y-3">
      {!activeTopicId ? (
        <Alert role="status">
          <ShieldAlertIcon aria-hidden />
          <AlertTitle>还没有选择课题</AlertTitle>
          <AlertDescription>导入数据集前，先在左栏上方选择或新建一个课题。</AlertDescription>
        </Alert>
      ) : activeTopicTitle ? (
        <p className="text-xs text-muted-foreground">
          导入到：<span className="font-medium text-foreground">{activeTopicTitle}</span>
        </p>
      ) : null}
      {datasetCards.length === 0 ? (
        <SectionEmpty title={query ? "没有匹配的数据集" : "市场里还没有数据集"}>
          {query ? "换个关键词试试。" : "可以在创造工坊里自己做一个数据集包。"}
        </SectionEmpty>
      ) : (
        <ul className="grid grid-cols-1 gap-3 @xl/market:grid-cols-2 @4xl/market:grid-cols-3">
          {datasetCards.map((ds) => {
            const target = datasetTarget(ds)
            return (
              <li
                key={`${ds.source}:${ds.id}`}
                data-slot="research-market-dataset-card"
                className="relative flex min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 text-card-foreground shadow-2xs transition-colors hover:border-border hover:bg-accent/35 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50 motion-reduce:transition-none"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <IconTile>
                    <DatabaseIcon className="size-4" strokeWidth={1.5} />
                  </IconTile>
                  <div className="min-w-0">
                    <h3 className="line-clamp-2 text-sm font-medium">
                      <button
                        type="button"
                        data-slot="research-market-dataset-open"
                        onClick={() => openDatasetDetail(target)}
                        className="cursor-pointer text-left outline-none after:absolute after:inset-0 after:rounded-xl"
                      >
                        {ds.name}
                      </button>
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {ds.category} · {ds.license}
                    </p>
                  </div>
                </div>
                <p className="line-clamp-2 text-xs/relaxed text-muted-foreground">{ds.summary}</p>
                {ds.containsHumanOrPrivateData ? (
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <ShieldAlertIcon aria-hidden className="size-3.5 shrink-0 text-warning" />
                    只含字典和工具，原始数据需自行申请
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-xs text-muted-foreground">
                  <span className="min-w-0 truncate tabular-nums">
                    {ds.installed ? "已在资料库 · " : ""}
                    {ds.sizeLabel} · {ds.fileCount} 个文件
                  </span>
                  <span className="relative z-10">{attachButton(target, "xs")}</span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )

  const renderAgents = () =>
    agentTeamCards.length === 0 ? (
      <SectionEmpty title={query ? "没有匹配的智能体团队" : "市场里还没有智能体团队"}>
        {query ? "换个关键词试试。" : "可以在创造工坊里自己做一个团队包。"}
      </SectionEmpty>
    ) : (
      <ul className="grid grid-cols-1 gap-3 @3xl/market:grid-cols-2">
        {agentTeamCards.map((pack) => {
          const installed = pack.agents.length > 0 && pack.agents.every((a) => installedAgents.has(a.id))
          const key = `preview:market:${pack.packId}`
          return (
            <li
              key={pack.packId}
              data-slot="research-market-agent-pack"
              className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 text-card-foreground shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <IconTile>
                    <UsersIcon className="size-4" strokeWidth={1.5} />
                  </IconTile>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{pack.name}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {pack.category} · <span className="tabular-nums">v{pack.version}</span> · {pack.author}
                    </p>
                  </div>
                </div>
                {installed ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <StatusDot tone="success" />
                    已安装
                  </span>
                ) : null}
              </div>
              <p className="line-clamp-2 text-xs/relaxed text-muted-foreground">{pack.summary}</p>
              <ul aria-label="团队成员" className="flex flex-wrap gap-1.5">
                {pack.agents.map((member) => (
                  <li key={member.id}>
                    <Badge variant="outline">
                      <span className="text-muted-foreground">{depthLabel(member.depthHint)}</span>
                      {member.name}
                      {member.readOnlyAuditor ? (
                        <ShieldCheckIcon role="img" aria-label="只读审计员" className="text-muted-foreground" />
                      ) : null}
                    </Badge>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-xs text-muted-foreground">
                <span className="min-w-0 truncate tabular-nums">
                  {pack.agents.length} 名智能体 · {pack.skills.length} 项技能 · {pack.datasets.length} 个数据集
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {installed && onUsePack ? (
                    <Button type="button" size="xs" onClick={() => onUsePack(pack.packId)}>
                      <MessageSquareIcon aria-hidden />
                      去对话
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    size="xs"
                    variant={installed ? "ghost" : "outline"}
                    disabled={isBusy(key)}
                    onClick={() => void openInstallReview("market", pack.packId)}
                  >
                    {isBusy(key) ? <Spinner /> : null}
                    {installed ? "重新安装" : "查看并安装"}
                  </Button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    )

  const renderSkills = () =>
    marketSkillCards.length === 0 ? (
      <SectionEmpty title={query ? "没有匹配的技能" : "市场里还没有技能"}>
        {query ? "换个关键词试试。" : "技能随资产包一起发布。"}
      </SectionEmpty>
    ) : (
      <ul className="grid grid-cols-1 gap-3 @xl/market:grid-cols-2 @4xl/market:grid-cols-3">
        {marketSkillCards.map((sk) => {
          const pack = packsById.get(sk.packId)
          const key = `preview:market:${sk.packId}`
          return (
            <li
              key={`${sk.packId}:${sk.id}`}
              data-slot="research-market-skill"
              className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 text-card-foreground shadow-2xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <IconTile>
                  <SparklesIcon className="size-4" strokeWidth={1.5} />
                </IconTile>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{sk.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {sk.name !== sk.id ? <span className="font-mono">{sk.id} · </span> : null}随「{sk.packName}」提供
                  </p>
                </div>
              </div>
              <p className="line-clamp-3 text-xs/relaxed text-muted-foreground">{sk.description}</p>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-xs text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  {sk.installed ? <StatusDot tone="success" /> : null}
                  <span className="truncate">{sk.installed ? "已安装" : "不能单独安装，随包一起装"}</span>
                </span>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={isBusy(key)}
                  onClick={() => void openInstallReview("market", sk.packId)}
                >
                  {isBusy(key) ? <Spinner /> : null}
                  {sk.installed ? "重新安装所属包" : "安装所属包…"}
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
    )

  const renderWorkshop = () => (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/30 p-4">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium text-foreground">在 DSH 创造模式里做自己的包</p>
          <p className="text-xs/relaxed text-muted-foreground">
            回到 DSH 原生会话，把模式切到「创造模式」，按提示做出的包会保存到
            <code className="mx-1 rounded-sm bg-muted px-1 font-mono">workshop/&lt;包名&gt;/</code>
            并出现在下面。
          </p>
        </div>
        {onExitToCreationMode ? (
          <Button type="button" variant="outline" size="xs" onClick={onExitToCreationMode}>
            去 DSH 创造模式
          </Button>
        ) : null}
      </div>

      {exportReceipt ? (
        <section
          aria-label="导出回执"
          data-slot="research-market-export-receipt"
          className="space-y-2 rounded-xl border border-border/80 bg-card p-4 text-xs"
        >
          <div className="flex items-center gap-1.5 font-medium text-foreground">
            <StatusDot tone="success" />
            <span className="min-w-0 truncate">
              已生成「
              {workshopPacks.find((wp) => wp.slug === exportReceipt.packId)?.preview?.meta.name ?? exportReceipt.packId}
              」的离线包
            </span>
            <span className="shrink-0 font-normal text-muted-foreground tabular-nums">
              · {formatMarketBytes(exportReceipt.byteLength)}
            </span>
          </div>
          {(
            [
              { key: "zip", label: "离线包", value: exportReceipt.zipPath },
              { key: "catalog", label: "目录条目", value: exportReceipt.catalogEntryPath },
            ] as const
          ).map((row) => (
            <div key={row.key} className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-muted-foreground">{row.label}</span>
              <span className="min-w-0 flex-1 truncate font-mono text-foreground">{row.value}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`复制${row.label}路径`}
                onClick={() => void copyText(`receipt-${row.key}`, row.value)}
              >
                {copiedKey === `receipt-${row.key}` ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
              </Button>
            </div>
          ))}
          {exportReceipt.pr.status === "credentials_missing" || exportReceipt.pr.status === "failed" ? (
            <Alert variant="warning" role="status" data-slot="research-market-pr-degraded">
              <ShieldAlertIcon aria-hidden />
              <AlertTitle>没有投稿到市场</AlertTitle>
              <AlertDescription>
                <p>{exportReceipt.pr.reason ?? "GitHub 投稿没有完成。"}</p>
                {exportReceipt.pr.status === "credentials_missing" ? (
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
                    disabled={isBusy(`export:${exportReceipt.packId}`)}
                    onClick={() => void handleExportPack(exportReceipt.packId, true)}
                  >
                    {isBusy(`export:${exportReceipt.packId}`) ? <Spinner /> : null}
                    重试投稿
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          ) : (
            <div className="flex items-center gap-1.5 border-t border-border/50 pt-2 text-muted-foreground">
              <StatusDot tone={exportReceipt.pr.status === "created" ? "success" : "muted"} />
              {exportReceipt.pr.status === "created" ? "已创建 Pull Request，审核通过后会出现在市场里" : "只导出了离线包，没有投稿"}
              {exportReceipt.pr.url ? (
                <a
                  href={exportReceipt.pr.url}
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
      ) : null}

      {workshopPacks.length === 0 ? (
        <SectionEmpty title="workshop/ 里还没有草稿包">在 DSH 创造模式里发一句话就能开始做。</SectionEmpty>
      ) : (
        <ul className="grid grid-cols-1 gap-3 @3xl/market:grid-cols-2">
          {workshopPacks.map((wp) => {
            const exportKey = `export:${wp.slug}`
            const installKey = `preview:workshop:${wp.slug}`
            return (
              <li
                key={wp.slug}
                data-slot="research-market-workshop-pack"
                className={cn(
                  "flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-2xs",
                  wp.valid ? "border-border/80" : "border-destructive/30",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <IconTile>
                      <FolderArchiveIcon className="size-4" strokeWidth={1.5} />
                    </IconTile>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {wp.preview ? wp.preview.meta.name : wp.slug}
                        {wp.preview ? (
                          <span className="ml-1.5 font-normal text-muted-foreground tabular-nums">
                            v{wp.preview.meta.version}
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">workshop/{wp.slug}/</p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <StatusDot tone={wp.valid ? "success" : "destructive"} />
                    {wp.valid ? "检查通过" : "需要修复"}
                  </span>
                </div>
                {wp.preview ? (
                  <p className="line-clamp-2 text-xs/relaxed text-muted-foreground">{wp.preview.meta.summary}</p>
                ) : (
                  <Alert variant="destructive">
                    <AlertTitle>这个草稿包还不能用</AlertTitle>
                    <AlertDescription>{wp.error ?? "包内容没有通过检查。"}</AlertDescription>
                  </Alert>
                )}
                <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/50 pt-2.5 text-xs text-muted-foreground">
                  <span className="min-w-0 truncate tabular-nums">
                    {wp.preview
                      ? `${wp.preview.agents.length} 名智能体 · ${wp.preview.skills.length} 项技能 · ${wp.preview.datasets.length} 个数据集`
                      : "改好文件后重新检查"}
                  </span>
                  {!wp.valid ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={refreshing}
                      onClick={() => void loadMarket(repoSlug, true)}
                    >
                      {refreshing ? <Spinner /> : <RefreshCwIcon aria-hidden />}
                      重新检查
                    </Button>
                  ) : null}
                  {wp.valid ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button type="button" variant="outline" size="xs" disabled={isBusy(exportKey)}>
                            {isBusy(exportKey) ? <Spinner /> : null}
                            导出
                            <ChevronDownIcon aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => void handleExportPack(wp.slug, false)}>
                            导出为 .zip（去掉密钥和个人数据）
                          </DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => void handleExportPack(wp.slug, true)}>
                            投稿到市场（创建 GitHub PR）
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Button
                        type="button"
                        size="xs"
                        disabled={isBusy(installKey)}
                        onClick={() => void openInstallReview("workshop", wp.slug)}
                      >
                        {isBusy(installKey) ? <Spinner /> : null}
                        安装到工作台
                      </Button>
                    </div>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )

  const renderDetail = (target: DetailTarget) => (
    <div data-slot="research-market-dataset-detail" className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="xs" onClick={closeDetail}>
          <ArrowLeftIcon aria-hidden />
          数据集
        </Button>
        {attachButton(target, "sm")}
      </div>

      <div className="flex min-w-0 items-start gap-3">
        <IconTile size="lg">
          <DatabaseIcon className="size-5" strokeWidth={1.5} />
        </IconTile>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 ref={detailHeadingRef} tabIndex={-1} className="text-base font-semibold text-foreground outline-none">
            {target.title}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{target.category}</Badge>
            <Badge variant="outline">许可 {target.license}</Badge>
            <Badge variant="outline">{target.sizeLabel}</Badge>
            {target.restricted ? (
              <Badge variant="outline">
                <ShieldAlertIcon aria-hidden className="text-warning" />
                需申请原始数据
              </Badge>
            ) : null}
          </div>
          {detailData?.summary ? <p className="text-xs/relaxed text-muted-foreground">{detailData.summary}</p> : null}
        </div>
      </div>

      <MarketTabs
        items={[
          { id: "overview", label: "说明", icon: FileTextIcon },
          { id: "files", label: "文件", ...(detailData ? { count: detailData.files.length } : {}), icon: LayersIcon },
          { id: "cli", label: "命令行用法", icon: TerminalIcon },
        ]}
        value={detailTab}
        onChange={setDetailTab}
        label="数据集详情"
        idBase={detailIdBase}
        look="underline"
      />

      <div role="tabpanel" id={`${detailIdBase}-panel`} aria-labelledby={`${detailIdBase}-tab-${detailTab}`}>
        {detailLoading ? (
          <div role="status" className="space-y-2 py-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
            <span className="sr-only">正在读取说明文档与文件清单…</span>
          </div>
        ) : detailError ? (
          <Alert variant="destructive">
            <AlertTitle>说明没有读出来</AlertTitle>
            <AlertDescription>
              <p>{detailError}</p>
              <Button type="button" variant="outline" size="xs" onClick={() => void loadDetail(target)}>
                重试
              </Button>
            </AlertDescription>
          </Alert>
        ) : detailData ? (
          detailTab === "overview" ? (
            <div data-slot="research-market-readme" className="rounded-xl border border-border/80 bg-card p-5">
              <MarkdownView source={detailData.readme} />
            </div>
          ) : detailTab === "files" ? (
            detailData.files.length === 0 ? (
              <SectionEmpty title="这个数据集没有可列出的文件" />
            ) : (
              <ul className="divide-y divide-border/60 rounded-xl border border-border/80 bg-card">
                {detailData.files.map((file) => (
                  <li key={file.path} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                    <span className="min-w-0 truncate font-mono text-foreground">{file.path}</span>
                    <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                      <Badge variant="outline">{file.role}</Badge>
                      <span className="w-16 text-right tabular-nums">{formatMarketBytes(file.sizeBytes)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">在终端里运行下面的命令控制这个数据集。</span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => void copyText("cli-usage", detailData.cliUsage)}
                >
                  {copiedKey === "cli-usage" ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
                  {copiedKey === "cli-usage" ? "已复制" : "复制全部"}
                </Button>
              </div>
              <div data-slot="research-market-cli" className="rounded-xl border border-border/80 bg-card p-5">
                <MarkdownView source={detailData.cliUsage} />
              </div>
            </div>
          )
        ) : null}
      </div>
    </div>
  )

  const renderSection = () => {
    if (detailTarget) return renderDetail(detailTarget)
    if (loading && !catalog) return <MarketLoading />
    if (!catalog && error) {
      return (
        <Empty data-slot="research-market-load-failed">
          <EmptyHeader>
            <EmptyTitle>没能读取市场目录</EmptyTitle>
            <EmptyDescription>
              {error}
              <br />
              来源：<span className="font-mono">{repoSlug}</span>
            </EmptyDescription>
          </EmptyHeader>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadMarket(repoSlug)}>
            <RefreshCwIcon aria-hidden />
            重试
          </Button>
        </Empty>
      )
    }
    switch (effectiveSection) {
      case "datasets":
        return renderDatasets()
      case "agents":
        return renderAgents()
      case "skills":
        return renderSkills()
      case "workshop":
        return renderWorkshop()
    }
  }

  return (
    <div
      data-slot="research-market"
      className={cn("@container/market flex h-full min-h-0 w-full flex-col bg-background text-foreground", className)}
    >
      {/* 工具条：分类页签 + 搜索 + 市场来源 */}
      <div className="flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-border/60 px-3 py-1.5 @xl/market:flex-nowrap @xl/market:py-0">
        {mode === "workshop" ? (
          <h2 className="flex items-center gap-2 truncate text-sm font-medium" id={`${idBase}-tab-workshop`}>
            <FolderArchiveIcon aria-hidden className="size-4 text-muted-foreground" />
            创造工坊
            {catalog ? (
              <span className="text-xs font-normal text-muted-foreground tabular-nums">{workshopPacks.length}</span>
            ) : null}
          </h2>
        ) : (
          <MarketTabs
            items={tabs}
            value={effectiveSection}
            onChange={switchSection}
            label="科研市场分类"
            idBase={idBase}
            look="pill"
          />
        )}

        <div className="flex w-full items-center gap-1 @xl/market:w-auto @xl/market:shrink-0">
          <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-border/80 bg-card px-2.5 text-xs transition-colors focus-within:ring-2 focus-within:ring-ring/40 @xl/market:w-56 @xl/market:flex-none">
            <SearchIcon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="sr-only">搜索科研市场</span>
            <input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setDetailTarget(null)
              }}
              placeholder="搜索…"
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </label>
          <Popover
            open={repoOpen}
            onOpenChange={(open) => {
              setRepoOpen(open)
              if (open) setRepoDraft(repoSlug)
            }}
          >
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" size="sm" aria-label={`市场来源：${repoSlug}，点击更改`}>
                {refreshing || loading ? <Spinner /> : <StoreIcon aria-hidden />}
                <span className="hidden max-w-40 truncate font-mono @3xl/market:inline">{repoSlug}</span>
                <ChevronDownIcon aria-hidden />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80">
              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  applyRepo()
                }}
              >
                <div className="space-y-1">
                  <p className="text-sm font-medium">市场来源</p>
                  <p className="text-xs text-muted-foreground">从哪个 GitHub 仓库读取目录。课题组自建市场时才需要改。</p>
                </div>
                <Input
                  value={repoDraft}
                  onChange={(event) => setRepoDraft(event.currentTarget.value)}
                  aria-label="市场仓库（owner/repo）"
                  aria-invalid={!repoDraftValid}
                  spellCheck={false}
                />
                {!repoDraftValid ? (
                  <p className="text-xs text-destructive">格式是 owner/repo，例如 {DEFAULT_MARKET_REPO}</p>
                ) : null}
                <div className="flex items-center justify-between gap-2">
                  <Button type="button" variant="ghost" size="xs" onClick={() => setRepoDraft(defaultRepo)}>
                    恢复默认
                  </Button>
                  <Button type="submit" size="xs" disabled={!repoDraftValid}>
                    {repoDraft.trim() === repoSlug ? "刷新目录" : "改用这个仓库"}
                  </Button>
                </div>
              </form>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* 反馈区：固定在工具条下方，长列表里滚动时也看得到 */}
      {catalog?.degraded || feedback || showTopError ? (
        <div className="shrink-0 space-y-2 border-b border-border/60 px-3 py-2">
          {catalog?.degraded ? (
            <Alert variant="warning" role="status" data-slot="research-market-degraded">
              <ShieldAlertIcon aria-hidden />
              <AlertTitle>目录可能不是最新的</AlertTitle>
              <AlertDescription>
                <p>{catalog.reason ?? "部分来源没有读到，显示的可能是缓存内容。"}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  disabled={refreshing}
                  onClick={() => void loadMarket(repoSlug, true)}
                >
                  {refreshing ? <Spinner /> : null}
                  重试
                </Button>
              </AlertDescription>
            </Alert>
          ) : null}
          {feedback ? (
            <Alert variant={feedback.tone} role="status" data-slot="research-market-notice">
              {feedback.tone === "success" ? <CheckIcon aria-hidden /> : <ShieldAlertIcon aria-hidden />}
              <AlertTitle>{feedback.title}</AlertTitle>
              {feedback.body ? <AlertDescription>{feedback.body}</AlertDescription> : null}
              <AlertAction>
                <Button type="button" variant="ghost" size="icon-xs" aria-label="关闭这条提示" onClick={() => setFeedback(null)}>
                  <XIcon aria-hidden />
                </Button>
              </AlertAction>
            </Alert>
          ) : null}
          {showTopError ? (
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
        ref={bodyRef}
        role={mode === "workshop" ? undefined : "tabpanel"}
        id={`${idBase}-panel`}
        aria-labelledby={`${idBase}-tab-${effectiveSection}`}
        className="min-h-0 flex-1 overflow-y-auto p-5"
      >
        {renderSection()}
      </div>

      {/* 安装前确认：权限、环境与随包内容 */}
      <Dialog
        open={installModal !== null}
        onOpenChange={(open) => {
          if (!open && !isBusy("install")) closeInstall()
        }}
      >
        {installModal ? (
          <DialogContent data-slot="research-market-install-review" size="lg">
            <DialogHeader>
              <DialogTitle>安装「{installModal.preview.meta.name}」</DialogTitle>
              <DialogDescription>
                v{installModal.preview.meta.version} · {installModal.preview.meta.license} · 来自
                {installModal.source === "workshop" ? "本机创造工坊" : ` ${installModal.repo}`}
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
                {!installModal.runtimes.python.available ? (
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
                      <StatusDot tone={installModal.runtimes.python.available ? "success" : "warning"} />
                      <span className="w-16 text-foreground">Python 3</span>
                      <span className={installModal.runtimes.python.available ? "text-muted-foreground" : "text-warning"}>
                        {installModal.runtimes.python.available
                          ? (installModal.runtimes.python.version ?? "已就绪")
                          : "没有找到"}
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <StatusDot tone={installModal.runtimes.rscript.available ? "success" : "muted"} />
                      <span className="w-16 text-foreground">R</span>
                      <span className="text-muted-foreground">
                        {installModal.runtimes.rscript.available
                          ? (installModal.runtimes.rscript.version ?? "已就绪")
                          : "没有安装，统计会改用 Python 计算。"}
                      </span>
                    </li>
                  </ul>
                </section>

                {installModal.preview.agents.length > 0 ? (
                  <section className="space-y-1.5">
                    <h4 className="font-medium text-muted-foreground">
                      加入的智能体 <span className="tabular-nums">{installModal.preview.agents.length}</span>
                    </h4>
                    <ul className="divide-y divide-border/60 rounded-lg border border-border/80">
                      {installModal.preview.agents.map((ag) => (
                        <li key={ag.id} className="flex items-center justify-between gap-2 px-3 py-2">
                          <span className="min-w-0 truncate">
                            <span className="mr-1.5 text-muted-foreground">{depthLabel(ag.depthHint)}</span>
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

                {installModal.preview.skills.length > 0 ? (
                  <section className="space-y-1.5">
                    <h4 className="font-medium text-muted-foreground">随包安装的技能</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {installModal.preview.skills.map((s) => (
                        <Badge key={s.id} variant="outline">
                          <span title={s.id}>{s.name}</span>
                        </Badge>
                      ))}
                    </div>
                  </section>
                ) : null}

                {installModal.preview.datasets.length > 0 ? (
                  <section className="space-y-1.5">
                    <h4 className="font-medium text-muted-foreground">随包下载的数据集</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {installModal.preview.datasets.map((d) => (
                        <Badge key={d.id} variant="outline">
                          {d.name}
                        </Badge>
                      ))}
                    </div>
                  </section>
                ) : null}

                <details className="text-muted-foreground">
                  <summary className="cursor-pointer select-none">技术细节</summary>
                  <p className="mt-1 font-mono break-all">SHA-256 {installModal.preview.manifestSha256}</p>
                </details>
              </div>
            </DialogBody>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBusy("install")}
                onClick={closeInstall}
              >
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                data-slot="research-market-confirm-install"
                disabled={isBusy("install")}
                onClick={handleConfirmInstall}
              >
                {isBusy("install") ? <Spinner /> : null}
                {isBusy("install")
                  ? "安装中…"
                  : installError
                    ? "重试安装"
                    : installModal.runtimes.python.available
                      ? "确认安装"
                      : "仍然安装"}
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>

      {/* 受限数据导入前确认 */}
      <Dialog open={attachConfirm !== null} onOpenChange={(open) => !open && setAttachConfirm(null)}>
        {attachConfirm ? (
          <DialogContent data-slot="research-market-attach-confirm">
            <DialogHeader>
              <DialogTitle>导入「{attachConfirm.title}」前请确认</DialogTitle>
              <DialogDescription>这个数据集涉及个人或受限数据。</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <ul className="list-disc space-y-1.5 pl-4 text-sm/relaxed text-muted-foreground">
                <li>包里只有变量字典、表型配方和命令行工具，不含原始数据。</li>
                <li>原始数据要你按各数据源的使用协议（DUA）自己申请，拿到后在本机只读绑定。</li>
                <li>许可：{attachConfirm.license}</li>
              </ul>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setAttachConfirm(null)}>
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const target = attachConfirm
                  setAttachConfirm(null)
                  void attachDataset(target)
                }}
              >
                确认导入
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  )
}
