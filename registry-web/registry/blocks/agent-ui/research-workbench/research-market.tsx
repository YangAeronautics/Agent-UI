"use client"

/**
 * 科研市场（Research Market）。
 *
 * 移植自 Werden-Science `packages/client/ui-kit/src/client/market-hub-panel.tsx`（main 74c7de4a），
 * 交互与文案保持原样；改动只有三处：后端请求改成注入的 `client` 适配器，
 * 安装复核弹窗改用域内 `Dialog`（挂进 PortalContainer，不锁宿主 body），
 * 空态与加载态改用 `Empty` / `Skeleton`，辅助文字不小于 `text-xs`。
 */

import * as React from "react"
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckIcon,
  CopyIcon,
  DatabaseIcon,
  DownloadIcon,
  FileCode2Icon,
  FileTextIcon,
  FolderArchiveIcon,
  GitPullRequestIcon,
  LayersIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TerminalIcon,
  UsersIcon,
} from "lucide-react"

import {
  collectAgentTeams,
  collectDatasetCards,
  collectSkillCards,
  DEFAULT_MARKET_REPO,
  formatMarketBytes,
  type MarketAttachResult,
  type MarketCatalog,
  type MarketExportReceipt,
  type MarketInstallPreview,
  type MarketItemDetail,
  type ResearchMarketClient,
  type ResearchMarketItemSource,
  type ResearchMarketMode,
  type ResearchMarketSection,
} from "@/registry/lib/research-market-model"
import { cn } from "@/registry/lib/utils"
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
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/registry/ui/empty"
import { Input } from "@/registry/ui/input"
import { MarkdownView } from "@/registry/ui/markdown-view"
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
  /** 「返回 DSH 打开创造模式」。缺省时不显示该按钮。 */
  onExitToCreationMode?: () => void
  onPackInstalled?: () => void | Promise<void>
  onDatasetAttached?: (result: MarketAttachResult) => void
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
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

function SectionEmpty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Empty className="rounded-2xl border border-border bg-card p-8">
      <EmptyHeader>
        <EmptyTitle className="text-sm">{title}</EmptyTitle>
        {children ? <EmptyDescription className="text-xs">{children}</EmptyDescription> : null}
      </EmptyHeader>
    </Empty>
  )
}

function MarketLoading() {
  return (
    <div role="status" aria-label="正在同步科研能力库与本地创造工坊目录" className="grid grid-cols-1 gap-4 @2xl/market:grid-cols-2 @5xl/market:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
      <span className="sr-only">正在同步科研能力库与本地创造工坊目录…</span>
    </div>
  )
}

export function ResearchMarket({
  client,
  mode = "all",
  defaultRepo = DEFAULT_MARKET_REPO,
  activeTopicId,
  activeTopicTitle,
  onExitToCreationMode,
  onPackInstalled,
  onDatasetAttached,
  className,
}: ResearchMarketProps) {
  const [section, setSection] = React.useState<ResearchMarketSection>(mode === "workshop" ? "workshop" : "datasets")
  const effectiveSection: ResearchMarketSection = mode === "workshop" ? "workshop" : section
  const [repoSlug, setRepoSlug] = React.useState(defaultRepo)
  const [query, setQuery] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)
  const [catalog, setCatalog] = React.useState<MarketCatalog | null>(null)

  const [detailTarget, setDetailTarget] = React.useState<DetailTarget | null>(null)
  const [detailTab, setDetailTab] = React.useState<DatasetDetailTab>("overview")
  const [detailLoading, setDetailLoading] = React.useState(false)
  const [detailData, setDetailData] = React.useState<MarketItemDetail | null>(null)

  const [installModal, setInstallModal] = React.useState<MarketInstallPreview | null>(null)
  const [actionBusy, setActionBusy] = React.useState(false)
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null)
  const [exportReceipt, setExportReceipt] = React.useState<MarketExportReceipt | null>(null)
  const copyTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  React.useEffect(() => () => clearTimeout(copyTimer.current), [])

  const loadMarket = React.useCallback(
    async (targetRepo: string) => {
      setLoading(true)
      setError(null)
      try {
        setCatalog(await client.catalog({ repo: targetRepo }))
      } catch (err) {
        setError(errorText(err))
      } finally {
        setLoading(false)
      }
    },
    [client],
  )

  React.useEffect(() => {
    void loadMarket(repoSlug)
  }, [loadMarket, repoSlug])

  const openDatasetDetail = React.useCallback(
    async (input: DetailTarget) => {
      setDetailTarget(input)
      setDetailTab("overview")
      setDetailLoading(true)
      setDetailData(null)
      setError(null)
      try {
        const res = await client.itemDetail({
          source: input.source,
          id: input.source === "installed-dataset" ? (input.datasetId ?? input.packId) : input.packId,
          ...(input.datasetId && input.source !== "installed-dataset" ? { datasetId: input.datasetId } : {}),
          repo: repoSlug,
        })
        setDetailData(res)
      } catch (err) {
        setError(errorText(err))
      } finally {
        setDetailLoading(false)
      }
    },
    [client, repoSlug],
  )

  const openInstallReview = React.useCallback(
    async (source: "market" | "workshop", packId: string) => {
      setActionBusy(true)
      setError(null)
      try {
        setInstallModal(await client.previewInstall({ source, packId, repo: repoSlug }))
      } catch (err) {
        setError(errorText(err))
      } finally {
        setActionBusy(false)
      }
    },
    [client, repoSlug],
  )

  const handleConfirmInstall = React.useCallback(async () => {
    if (!installModal) return
    setActionBusy(true)
    setError(null)
    try {
      const res = await client.confirmInstall({
        source: installModal.source,
        packId: installModal.packId,
        reviewedPermissions: true,
        repo: repoSlug,
      })
      setInstallModal(null)
      setNotice(
        `已热装载资产包 ${res.packId}：智能体 ${res.installedAgents.length} 名、技能 ${res.installedSkills.length} 项、数据库 ${res.installedDatasets.length} 个（无需重启即可使用）。`,
      )
      await loadMarket(repoSlug)
      await onPackInstalled?.()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setActionBusy(false)
    }
  }, [client, installModal, loadMarket, onPackInstalled, repoSlug])

  const handleAttachDataset = React.useCallback(
    async (datasetId: string, packId?: string, source: ResearchMarketItemSource = "market") => {
      if (!activeTopicId) {
        setError("请先在左栏上方选择一个当前课题，再将该数据库导入课题生成 Dataset 对象。")
        return
      }
      setActionBusy(true)
      setError(null)
      try {
        const res = await client.attachDataset({
          datasetId,
          topicId: activeTopicId,
          ...(packId && source !== "installed-dataset" ? { packId, source } : {}),
          repo: repoSlug,
        })
        setNotice(`已将「${res.title}」导入当前课题并生成 Dataset 对象（路径：${res.datasetPath}）。`)
        await loadMarket(repoSlug)
        onDatasetAttached?.(res)
      } catch (err) {
        setError(errorText(err))
      } finally {
        setActionBusy(false)
      }
    },
    [activeTopicId, client, loadMarket, onDatasetAttached, repoSlug],
  )

  const handleExportPack = React.useCallback(
    async (packId: string, createGithubPr: boolean) => {
      setActionBusy(true)
      setError(null)
      setExportReceipt(null)
      try {
        const res = await client.exportPack({ packId, createGithubPr, repo: repoSlug })
        setExportReceipt(res)
        setNotice(
          res.pr.status === "created"
            ? `已通过脱敏安检并向 ${repoSlug} 提交 Pull Request！`
            : `已通过脱敏安检并生成离线包：${res.zipPath}`,
        )
      } catch (err) {
        setError(errorText(err))
      } finally {
        setActionBusy(false)
      }
    },
    [client, repoSlug],
  )

  const copyText = React.useCallback((key: string, text: string) => {
    void navigator.clipboard?.writeText(text)
    setCopiedKey(key)
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
  }, [])

  const datasetCards = React.useMemo(() => collectDatasetCards(catalog, query), [catalog, query])
  const agentTeamCards = React.useMemo(() => collectAgentTeams(catalog, query), [catalog, query])
  const marketSkillCards = React.useMemo(() => collectSkillCards(catalog, query), [catalog, query])
  const workshopPacks = catalog?.workshopPacks ?? []

  const tabs = [
    { id: "datasets", label: "全部数据集", count: datasetCards.length, icon: DatabaseIcon },
    { id: "agents", label: "智能体市场", count: agentTeamCards.length, icon: UsersIcon },
    { id: "skills", label: "科研技能", count: marketSkillCards.length, icon: SparklesIcon },
    ...(mode === "all"
      ? [{ id: "workshop" as const, label: "创造工坊 & 上传", count: workshopPacks.length, icon: FolderArchiveIcon }]
      : []),
  ] as const

  return (
    <div
      data-slot="research-market"
      className={cn(
        "@container/market flex h-full min-h-0 w-full flex-col gap-4 overflow-y-auto px-6 py-5 text-foreground",
        className,
      )}
    >
      {/* 顶部工具条：分类页签、搜索与市场仓库 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5">
        {mode === "workshop" ? (
          <div className="flex items-center gap-2" data-slot="research-market-workshop-header">
            <FolderArchiveIcon aria-hidden className="size-4 text-primary" />
            <span className="text-sm font-medium text-foreground">
              创造工坊 · 本地 DIY 智能体与科研包 (<span className="tabular-nums">{workshopPacks.length}</span>)
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="科研能力市场分类">
            {tabs.map((tab) => {
              const Icon = tab.icon
              const active = effectiveSection === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-slot={`research-market-tab-${tab.id}`}
                  onClick={() => {
                    setSection(tab.id)
                    setDetailTarget(null)
                  }}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  <span>
                    {tab.label} (<span className="tabular-nums">{tab.count}</span>)
                  </span>
                </button>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            placeholder="搜索数据库、智能体团队或技能…"
            aria-label="搜索科研能力市场"
            className="h-8 w-52"
          />
          <Input
            value={repoSlug}
            onChange={(e) => setRepoSlug(e.currentTarget.value)}
            aria-label="GitHub 市场仓库"
            className="h-8 w-60"
          />
          <Button type="button" variant="outline" size="sm" disabled={loading} onClick={() => void loadMarket(repoSlug)}>
            <RefreshCwIcon aria-hidden className={cn("size-3.5", loading && "animate-spin motion-reduce:animate-none")} />
            刷新
          </Button>
        </div>
      </div>

      {/* 降级 / 提示 / 错误横幅 */}
      {catalog?.degraded && catalog.reason ? (
        <div
          role="status"
          data-slot="research-market-degraded"
          className="flex items-center gap-2 rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-2 text-xs text-foreground"
        >
          <AlertTriangleIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span>{catalog.reason}</span>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          data-slot="research-market-notice"
          className="flex items-center justify-between gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3.5 py-2 text-xs text-foreground"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
          >
            关闭
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          data-slot="research-market-error"
          className="flex items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
        >
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="shrink-0 cursor-pointer underline">
            关闭
          </button>
        </div>
      ) : null}

      {detailTarget ? (
        /* 数据集详情：概述 README | 文件 | CLI 使用 */
        <div
          data-slot="research-market-dataset-detail"
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <Button type="button" variant="ghost" size="sm" onClick={() => setDetailTarget(null)}>
              <ArrowLeftIcon aria-hidden className="size-3.5" />
              返回全部数据集
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              {activeTopicTitle ? (
                <span className="text-xs text-muted-foreground">当前课题：{activeTopicTitle}</span>
              ) : null}
              <Button
                type="button"
                size="sm"
                data-slot="research-market-use-files"
                disabled={actionBusy}
                onClick={() =>
                  void handleAttachDataset(
                    detailTarget.datasetId ?? detailTarget.packId,
                    detailTarget.packId,
                    detailTarget.source,
                  )
                }
              >
                <FileCode2Icon aria-hidden className="size-3.5" />
                使用文件（导入当前课题）
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-start gap-4">
            <div className="flex h-24 w-36 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/10 px-3 text-center font-mono text-xs font-semibold tracking-wide text-foreground uppercase">
              {(detailTarget.datasetId ?? detailTarget.packId).replace(/-/g, " ")}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <h3 className="text-base font-semibold text-foreground">{detailTarget.title}</h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">{detailTarget.category}</span>
                <span className="rounded-md border border-border px-2 py-0.5">许可：{detailTarget.license}</span>
                <span className="rounded-md border border-border px-2 py-0.5">规模：{detailTarget.sizeLabel}</span>
              </div>
              {detailData?.summary ? (
                <p className="pt-1 text-xs leading-relaxed text-muted-foreground">{detailData.summary}</p>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1 border-b border-border" role="tablist" aria-label="数据集详情">
            {(
              [
                { id: "overview", label: "概述", icon: FileTextIcon },
                { id: "files", label: `文件 (${detailData?.files.length ?? 0})`, icon: LayersIcon },
                { id: "cli", label: "CLI 使用", icon: TerminalIcon },
              ] as const
            ).map((t) => {
              const Icon = t.icon
              const active = detailTab === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-slot={`research-market-detail-tab-${t.id}`}
                  onClick={() => setDetailTab(t.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-3.5 py-2 text-xs font-medium transition-colors",
                    active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden className="size-3.5" />
                  <span className="tabular-nums">{t.label}</span>
                </button>
              )
            })}
          </div>

          {detailLoading ? (
            <div role="status" className="space-y-2 py-4">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <span className="sr-only">正在读取数据库说明文档与文件清单…</span>
            </div>
          ) : detailData ? (
            detailTab === "overview" ? (
              <div
                data-slot="research-market-readme"
                className="max-h-[480px] overflow-auto rounded-xl border border-border bg-muted/25 p-5"
              >
                <MarkdownView source={detailData.readme} />
              </div>
            ) : detailTab === "files" ? (
              detailData.files.length === 0 ? (
                <SectionEmpty title="这个数据集没有可列出的文件" />
              ) : (
                <div className="divide-y divide-border rounded-xl border border-border">
                  {detailData.files.map((file) => (
                    <div key={file.path} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                      <span className="min-w-0 truncate font-mono text-foreground">{file.path}</span>
                      <div className="flex shrink-0 items-center gap-2 text-muted-foreground">
                        <span className="rounded bg-muted px-1.5 py-0.5 uppercase">{file.role}</span>
                        <span className="tabular-nums">{formatMarketBytes(file.sizeBytes)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">数据库控制 CLI 与安装指南</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => copyText("cli-usage", detailData.cliUsage)}>
                    {copiedKey === "cli-usage" ? (
                      <>
                        <CheckIcon aria-hidden className="size-3.5" />
                        已复制
                      </>
                    ) : (
                      <>
                        <CopyIcon aria-hidden className="size-3.5" />
                        复制说明
                      </>
                    )}
                  </Button>
                </div>
                <div
                  data-slot="research-market-cli"
                  className="max-h-[440px] overflow-auto rounded-xl border border-border bg-muted/25 p-5"
                >
                  <MarkdownView source={detailData.cliUsage} />
                </div>
              </div>
            )
          ) : null}
        </div>
      ) : loading ? (
        <MarketLoading />
      ) : effectiveSection === "datasets" ? (
        datasetCards.length === 0 ? (
          <SectionEmpty title="当前货架暂无匹配的数据库项目">
            可切换至「创造工坊 & 上传」在 DSH 创造模式（preset: cordis）中生成任意学科数据库目录（README.md + 文件 + CLI）。
          </SectionEmpty>
        ) : (
          <div className="grid grid-cols-1 gap-4 @2xl/market:grid-cols-2 @5xl/market:grid-cols-3">
            {datasetCards.map((ds) => {
              const target: DetailTarget = {
                source: ds.source,
                packId: ds.packId,
                datasetId: ds.id,
                title: ds.name,
                category: ds.category,
                license: ds.license,
                sizeLabel: ds.sizeLabel,
              }
              return (
                <article
                  key={`${ds.source}:${ds.id}`}
                  data-slot="research-market-dataset-card"
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-primary/40"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => void openDatasetDetail(target)}
                      className="flex h-24 w-full cursor-pointer items-center justify-center bg-primary/10 px-4 text-center font-mono text-xs font-bold tracking-wider text-foreground uppercase transition-opacity hover:opacity-90"
                    >
                      {ds.id.replace(/-/g, " ")}
                    </button>
                    <div className="space-y-2 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                          {ds.category}
                        </span>
                        {ds.containsHumanOrPrivateData ? (
                          <span className="shrink-0 rounded-md border border-warning/40 bg-warning/10 px-2 py-0.5 text-xs text-foreground">
                            受限微数据本地绑定
                          </span>
                        ) : null}
                      </div>
                      <h4 className="line-clamp-1 text-sm font-semibold text-foreground">{ds.name}</h4>
                      <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{ds.summary}</p>
                    </div>
                  </div>

                  <div className="space-y-3 px-4 pb-4">
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-muted/40 p-2.5 text-xs">
                      <div className="min-w-0">
                        <div className="text-muted-foreground">规模</div>
                        <div className="truncate font-semibold text-foreground">{ds.sizeLabel}</div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-muted-foreground">文件 / CLI</div>
                        <div className="font-semibold text-foreground tabular-nums">
                          {ds.fileCount} / {ds.cliCount ?? 0}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-muted-foreground">许可</div>
                        <div className="truncate font-semibold text-foreground">{ds.license}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => void openDatasetDetail(target)}>
                        查看概述与 CLI
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        className="flex-1"
                        disabled={actionBusy}
                        onClick={() => void handleAttachDataset(ds.id, ds.packId, ds.source)}
                      >
                        导入当前课题
                      </Button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )
      ) : effectiveSection === "agents" ? (
        agentTeamCards.length === 0 ? (
          <SectionEmpty title="智能体市场暂无匹配的团队包">可在 DSH 创造模式手搓后一键装载并发布至此。</SectionEmpty>
        ) : (
          <div className="grid grid-cols-1 gap-4 @4xl/market:grid-cols-2">
            {agentTeamCards.map((pack) => {
              const allInstalled = pack.agents.every((a) => catalog?.installedState.agents.includes(a.id))
              return (
                <article
                  key={pack.packId}
                  data-slot="research-market-agent-pack"
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        {pack.category} · v<span className="tabular-nums">{pack.version}</span>
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {pack.license} · {pack.author}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-foreground">{pack.name}</h4>
                    <p className="text-xs leading-relaxed text-muted-foreground">{pack.summary}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {pack.agents.map((member) => (
                        <span
                          key={member.id}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs",
                            member.readOnlyAuditor
                              ? "border-primary/40 bg-primary/10 text-foreground"
                              : "border-border bg-muted/40 text-foreground",
                          )}
                        >
                          <span className="font-mono font-semibold">{member.depthHint}</span>
                          <span>{member.name}</span>
                          {member.readOnlyAuditor ? (
                            <ShieldCheckIcon className="size-3 text-primary" aria-label="独立只读审计员" />
                          ) : null}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      含 {pack.agents.length} 名成员 · {pack.skills.length} 项配套技能
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant={allInstalled ? "outline" : "default"}
                      disabled={actionBusy}
                      onClick={() => void openInstallReview("market", pack.packId)}
                    >
                      <DownloadIcon aria-hidden className="size-3.5" />
                      {allInstalled ? "重新核验装载" : "预览权限并安装"}
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        )
      ) : effectiveSection === "skills" ? (
        marketSkillCards.length === 0 ? (
          <SectionEmpty title="暂无外部市场技能条目">内置核心技能请在顶部切换至「能力目录」查看。</SectionEmpty>
        ) : (
          <div className="grid grid-cols-1 gap-3 @2xl/market:grid-cols-2">
            {marketSkillCards.map((sk) => (
              <div
                key={`${sk.packId}:${sk.id}`}
                data-slot="research-market-skill"
                className="flex flex-col justify-between gap-2 rounded-xl border border-border bg-card p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs font-semibold text-foreground">{sk.id}</span>
                    <span className="shrink-0 truncate rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      所属包：{sk.packName}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{sk.description}</p>
                </div>
                <div className="flex items-center justify-end pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant={sk.installed ? "outline" : "default"}
                    disabled={actionBusy}
                    onClick={() => void openInstallReview("market", sk.packId)}
                  >
                    {sk.installed ? "已安装（重新装载）" : "安装所属资产包"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* 创造工坊：本地草稿包的装载、脱敏导出与市场投稿 */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="min-w-0 flex-1 space-y-1">
              <h4 className="text-sm font-semibold text-foreground">
                基于 DSH 原生「创造模式（preset: cordis）」手搓自定义智能体与数据库
              </h4>
              <p className="text-xs leading-relaxed text-muted-foreground">
                切回 DSH 原生会话并将模式切换为「创造模式」，系统已自动为创造模式注入
                <code className="mx-1 rounded bg-muted px-1.5 py-0.5 font-mono">werden-creator-guide</code>
                指南技能。手搓落在
                <code className="mx-1 rounded bg-muted px-1.5 py-0.5 font-mono">workshop/&lt;pack-id&gt;/</code>
                的草稿包将自动出现在下方，可一键热装载至本工作台或经密钥/微数据脱敏后导出上传 GitHub 市场。
              </p>
            </div>
            {onExitToCreationMode ? (
              <Button type="button" variant="outline" size="sm" onClick={onExitToCreationMode}>
                返回 DSH 打开创造模式
              </Button>
            ) : null}
          </div>

          {exportReceipt ? (
            <div
              data-slot="research-market-export-receipt"
              className="space-y-1.5 rounded-xl border border-primary/40 bg-primary/10 p-3.5 text-xs text-foreground"
            >
              <div className="font-semibold">
                脱敏打包结果（SHA-256: <span className="font-mono">{exportReceipt.sha256.slice(0, 16)}</span>…）
              </div>
              <div className="font-mono break-all">离线 ZIP：{exportReceipt.zipPath}</div>
              <div className="font-mono break-all">目录清单：{exportReceipt.catalogEntryPath}</div>
              {exportReceipt.pr.reason ? <div className="text-muted-foreground">{exportReceipt.pr.reason}</div> : null}
              {exportReceipt.pr.url ? (
                <a
                  href={exportReceipt.pr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary underline"
                >
                  <GitPullRequestIcon aria-hidden className="size-3.5" />
                  打开已创建的 GitHub Pull Request
                </a>
              ) : null}
            </div>
          ) : null}

          {workshopPacks.length === 0 ? (
            <SectionEmpty title="本地 workshop/ 目录暂无待收编草稿包">请在 DSH 创造模式中发送提示词创建。</SectionEmpty>
          ) : (
            <div className="grid grid-cols-1 gap-3 @4xl/market:grid-cols-2">
              {workshopPacks.map((wp) => (
                <div
                  key={wp.slug}
                  data-slot="research-market-workshop-pack"
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-semibold text-foreground">{wp.slug}</span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
                          wp.valid ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {wp.valid ? "安检通过" : "待修复"}
                      </span>
                    </div>
                    {wp.preview ? (
                      <>
                        <div className="text-sm font-semibold text-foreground">
                          {wp.preview.meta.name} (v<span className="tabular-nums">{wp.preview.meta.version}</span>)
                        </div>
                        <p className="text-xs text-muted-foreground">{wp.preview.meta.summary}</p>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          包含：数据库 {wp.preview.datasets.length} 个 · 智能体 {wp.preview.agents.length} 名 · 技能{" "}
                          {wp.preview.skills.length} 项
                        </div>
                      </>
                    ) : (
                      <p className="text-xs text-destructive">{wp.error}</p>
                    )}
                  </div>

                  {wp.valid ? (
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={actionBusy}
                        onClick={() => void handleExportPack(wp.slug, false)}
                      >
                        脱敏导出 .zip
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={actionBusy}
                        onClick={() => void handleExportPack(wp.slug, true)}
                      >
                        <GitPullRequestIcon aria-hidden className="size-3.5" />
                        上传至市场 PR
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={actionBusy}
                        onClick={() => void openInstallReview("workshop", wp.slug)}
                      >
                        一键核验装载
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 安装前的权限与运行环境复核 */}
      <Dialog
        open={installModal !== null}
        onOpenChange={(open) => {
          if (!open && !actionBusy) setInstallModal(null)
        }}
      >
        {installModal ? (
          <DialogContent data-slot="research-market-install-review" size="lg">
            <DialogHeader>
              <DialogTitle>
                确认装载：{installModal.preview.meta.name} (v{installModal.preview.meta.version})
              </DialogTitle>
              <DialogDescription>
                来源：{installModal.source === "workshop" ? "本地创造工坊沙箱" : installModal.repo} · 许可证：
                {installModal.preview.meta.license} · SHA-256：
                <span className="font-mono">{installModal.preview.manifestSha256.slice(0, 16)}</span>…
              </DialogDescription>
            </DialogHeader>

            <DialogBody>
              <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <div className="mb-1.5 font-semibold text-foreground">本机统计与脚本环境体检</div>
                <div className="flex flex-wrap gap-4 text-muted-foreground">
                  <span>
                    Python 3：
                    <strong className="ml-1 text-foreground">
                      {installModal.runtimes.python.available ? (installModal.runtimes.python.version ?? "已就绪") : "未检出"}
                    </strong>
                  </span>
                  <span>
                    Rscript：
                    <strong className="ml-1 text-foreground">
                      {installModal.runtimes.rscript.available
                        ? (installModal.runtimes.rscript.version ?? "已就绪")
                        : "未安装（将自动采用纯 Python 引擎）"}
                    </strong>
                  </span>
                </div>
              </div>

              {installModal.preview.agents.length > 0 ? (
                <div className="space-y-1.5">
                  <div className="font-semibold text-foreground">
                    将注册的多层级智能体成员（<span className="tabular-nums">{installModal.preview.agents.length}</span>{" "}
                    名，<code className="font-mono">.werden/</code> 写权限全部强制 deny）
                  </div>
                  <div className="divide-y divide-border rounded-xl border border-border">
                    {installModal.preview.agents.map((ag) => (
                      <div key={ag.id} className="flex items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0 truncate">
                          <span className="mr-1.5 rounded bg-muted px-1.5 py-0.5 font-mono">{ag.depthHint}</span>
                          <span className="font-medium text-foreground">{ag.name}</span>
                          <span className="ml-2 text-muted-foreground">({ag.id})</span>
                        </div>
                        <span className="shrink-0 rounded-md border border-border px-2 py-0.5 font-mono">
                          {ag.readOnlyAuditor ? "restrict (硬锁只读审计)" : `default: ${ag.effectiveDefaultPermission}`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {installModal.preview.skills.length > 0 ? (
                <div>
                  <span className="font-semibold text-foreground">将热加载的技能：</span>
                  <span className="ml-1 text-muted-foreground">
                    {installModal.preview.skills.map((s) => s.id).join("、")}
                  </span>
                </div>
              ) : null}

              {installModal.preview.datasets.length > 0 ? (
                <div>
                  <span className="font-semibold text-foreground">将下载至能力库的数据库项目：</span>
                  <span className="ml-1 text-muted-foreground">
                    {installModal.preview.datasets.map((d) => d.name).join("、")}
                  </span>
                </div>
              ) : null}
              </div>
            </DialogBody>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" disabled={actionBusy} onClick={() => setInstallModal(null)}>
                取消
              </Button>
              <Button
                type="button"
                size="sm"
                data-slot="research-market-confirm-install"
                disabled={actionBusy}
                onClick={() => void handleConfirmInstall()}
              >
                确认权限并立即热装载
              </Button>
            </DialogFooter>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  )
}
