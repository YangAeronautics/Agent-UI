"use client"

import * as React from "react"
import { ArrowRightIcon, ExternalLinkIcon, LayersIcon } from "lucide-react"

import {
  GalleryShell,
  PreviewBooth,
  SingleComponentCard,
  SingleComponentInspectorSheet,
  type GalleryView,
} from "@/app/_components/gallery-shell"
import {
  ASSET_TYPE_META,
  CatalogAssetCard,
  COVERAGE_META,
} from "@/app/_components/catalog-asset-card"
import {
  COMPOUND_BLOCK_ENTRIES,
  SINGLE_COMPONENT_ITEMS,
  tokensTypographyDemo,
  type SingleComponentItem,
} from "@/app/_demos"
import {
  GALLERY_ASSETS,
  GALLERY_PLACEMENTS,
  GALLERY_SLICES,
  GALLERY_STATS,
  PLACEMENT_BY_ID,
  type GalleryAsset,
  type GalleryCoverage,
  type GalleryPlacement,
} from "@/app/_lib/gallery-index"
import {
  GALLERY_GROUPS,
  groupIdFor,
  groupSingles,
  type GroupedSingles,
} from "@/app/_lib/gallery-groups"
import {
  batchSliceHref,
  groupHash,
  readGalleryHash,
  replaceGalleryHash,
  scrollToElement,
} from "@/app/_lib/gallery-hash"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"

/* ============================================================================
 * 画廊总览：四个入口
 *
 *  ① 按用途找 —— 「我要做会话列表 / 审批卡 / 设置面板」，按任务分组看卡片
 *  ② 全部资产 —— 全部注册资产的元数据，含没有展位的纯源码资产
 *  ③ 组合案例 —— 20 个全宽展位 + 三个整页场景
 *  ④ 设计底座 —— L0 令牌与三套主题
 *
 * 计数全部来自 GALLERY_STATS / demo 数组，页面不写死任何总数。
 * ============================================================================ */

/** 每个资产的首个页面展位 / 批量展位：用于「在画廊查看」跳转 */
const PAGE_PLACEMENT_BY_ASSET = new Map<string, GalleryPlacement>()
const BATCH_PLACEMENT_BY_ASSET = new Map<string, GalleryPlacement>()
for (const placement of GALLERY_PLACEMENTS) {
  const bucket =
    placement.surface === "page"
      ? PAGE_PLACEMENT_BY_ASSET
      : BATCH_PLACEMENT_BY_ASSET
  if (!bucket.has(placement.asset)) bucket.set(placement.asset, placement)
}

const ASSET_TYPES = ["block", "ui", "lib", "hook", "theme"] as const
type AssetType = (typeof ASSET_TYPES)[number]
const COVERAGE_ORDER: GalleryCoverage[] = [
  "previewed",
  "internal",
  "leaf",
  "theme",
]

const SCENE_LINKS = [
  { href: "research-canvas/", label: "研究画布整页", hint: "节点、选区与产物" },
  { href: "research-workbench/", label: "研究工作台整页", hint: "问答 + 证据链" },
  { href: "template/", label: "工作台模板整页", hint: "侧边栏 + 内容区骨架" },
]

function matchesText(query: string, ...fields: Array<string | undefined>) {
  return fields.some((field) => (field ?? "").toLowerCase().includes(query))
}

export default function GalleryHomePage() {
  const [view, setView] = React.useState<GalleryView>("purpose")
  const [query, setQuery] = React.useState("")
  const [inspectingItem, setInspectingItem] =
    React.useState<SingleComponentItem | null>(null)

  // ① 按用途找
  const [activeGroupId, setActiveGroupId] = React.useState<string>(
    GALLERY_GROUPS[0]?.id ?? ""
  )
  const [showAllGroups, setShowAllGroups] = React.useState(false)

  // ② 全部资产
  const [typeFilter, setTypeFilter] = React.useState<AssetType | "all">("all")
  const [coverageFilter, setCoverageFilter] = React.useState<
    GalleryCoverage | "all"
  >("all")

  // 深链待滚动目标 + 批量画廊提示
  const [pendingScroll, setPendingScroll] = React.useState<string | null>(null)
  const [batchNotice, setBatchNotice] = React.useState<{
    slice: string
    from: "placement" | "slice"
  } | null>(null)

  const q = query.trim().toLowerCase()

  /* ---------------------------- 搜索与分组 ---------------------------- */

  const searchedSingles = React.useMemo(() => {
    if (!q) return SINGLE_COMPONENT_ITEMS
    return SINGLE_COMPONENT_ITEMS.filter((item) =>
      matchesText(q, item.title, item.registryName, item.description, item.keywords)
    )
  }, [q])

  const groups = React.useMemo(
    () => groupSingles(searchedSingles),
    [searchedSingles]
  )

  const activeGroup: GroupedSingles | undefined = React.useMemo(() => {
    if (showAllGroups) return undefined
    return groups.find((entry) => entry.group.id === activeGroupId) ?? groups[0]
  }, [groups, activeGroupId, showAllGroups])

  const visibleCompounds = React.useMemo(() => {
    if (!q) return COMPOUND_BLOCK_ENTRIES
    return COMPOUND_BLOCK_ENTRIES.filter((entry) =>
      matchesText(
        q,
        entry.title,
        entry.navTitle,
        entry.description,
        entry.keywords,
        entry.registryName
      )
    )
  }, [q])

  const searchedAssets = React.useMemo(() => {
    if (!q) return GALLERY_ASSETS
    return GALLERY_ASSETS.filter((asset) =>
      matchesText(q, asset.name, asset.title, asset.description, asset.path)
    )
  }, [q])

  const visibleAssets = React.useMemo(() => {
    return searchedAssets.filter(
      (asset) =>
        (typeFilter === "all" || asset.type === typeFilter) &&
        (coverageFilter === "all" || asset.coverage === coverageFilter)
    )
  }, [searchedAssets, typeFilter, coverageFilter])

  const typeCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: searchedAssets.length }
    for (const type of ASSET_TYPES) counts[type] = 0
    for (const asset of searchedAssets) {
      counts[asset.type] = (counts[asset.type] ?? 0) + 1
    }
    return counts
  }, [searchedAssets])

  const coverageCounts = React.useMemo(() => {
    const counts: Record<string, number> = { all: searchedAssets.length }
    for (const coverage of COVERAGE_ORDER) counts[coverage] = 0
    for (const asset of searchedAssets) {
      counts[asset.coverage] = (counts[asset.coverage] ?? 0) + 1
    }
    return counts
  }, [searchedAssets])

  const themeAssets = React.useMemo(
    () => GALLERY_ASSETS.filter((asset) => asset.type === "theme"),
    []
  )

  /* ------------------------------- 深链 ------------------------------- */

  const goToPlacement = React.useCallback((placement: GalleryPlacement) => {
    if (placement.surface === "batch") {
      setBatchNotice({ slice: placement.slice, from: "placement" })
      return
    }
    setBatchNotice(null)
    if (placement.slice === "compounds") {
      setView("booths")
    } else if (placement.slice === "singles") {
      setView("purpose")
      setShowAllGroups(false)
      setActiveGroupId(groupIdFor(placement.asset))
    } else {
      setView("tokens")
    }
    setPendingScroll(placement.id)
    replaceGalleryHash(placement.id)
  }, [])

  // 解析 #group-* / #slice-* / #card-* / #<placementId>
  const applyGalleryHash = React.useCallback(() => {
    const target = readGalleryHash()
    if (!target) return

    if (target.kind === "group") {
      const known = GALLERY_GROUPS.some((group) => group.id === target.id)
      const groupId = known ? target.id : (GALLERY_GROUPS[0]?.id ?? "")
      setView("purpose")
      setShowAllGroups(false)
      setActiveGroupId(groupId)
      setPendingScroll(`group-${groupId}`)
      if (!known && groupId) replaceGalleryHash(groupHash(groupId))
      return
    }
    if (target.kind === "slice") {
      setBatchNotice({ slice: target.id, from: "slice" })
      return
    }
    if (target.kind === "card") {
      setView("assets")
      setPendingScroll(`card-${target.id}`)
      return
    }

    const placement = PLACEMENT_BY_ID.get(target.id)
    if (placement) {
      goToPlacement(placement)
      return
    }
    // 未知锚点：清掉坏 hash，不让地址栏留一个永远滚不到的目标
    replaceGalleryHash("")
  }, [goToPlacement])

  // 首屏解析一次；站内只改 hash（不刷新文档）时也要重新解析
  React.useEffect(() => {
    applyGalleryHash()
    window.addEventListener("hashchange", applyGalleryHash)
    return () => window.removeEventListener("hashchange", applyGalleryHash)
  }, [applyGalleryHash])

  // 视图 / 分组渲染完成后再滚动，避免目标节点还不存在
  React.useEffect(() => {
    if (!pendingScroll) return
    const raf = requestAnimationFrame(() => {
      scrollToElement(pendingScroll)
      setPendingScroll(null)
    })
    return () => cancelAnimationFrame(raf)
  }, [pendingScroll, view, activeGroupId, showAllGroups])

  // 搜索把当前分组筛空时，让高亮分组与 URL 一起回落到第一个仍有结果的分组
  React.useEffect(() => {
    if (showAllGroups || groups.length === 0) return
    if (groups.some((entry) => entry.group.id === activeGroupId)) return
    const next = groups[0].group.id
    setActiveGroupId(next)
    replaceGalleryHash(groupHash(next))
  }, [groups, activeGroupId, showAllGroups])

  /* ------------------------------ 交互 ------------------------------ */

  function changeView(next: GalleryView) {
    setView(next)
    setBatchNotice(null)
    setPendingScroll(null)
    replaceGalleryHash(next === "purpose" ? groupHash(activeGroupId) : "")
  }

  function selectGroup(groupId: string) {
    setShowAllGroups(false)
    setActiveGroupId(groupId)
    setPendingScroll(`group-${groupId}`)
    replaceGalleryHash(groupHash(groupId))
  }

  /* ---------------------------- 二级工具栏 ---------------------------- */

  const groupToolbar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div
        role="group"
        aria-label="按用途分组"
        className="flex flex-wrap items-center gap-1.5"
      >
        {groups.map((entry) => {
          const selected =
            !showAllGroups && entry.group.id === (activeGroup?.group.id ?? activeGroupId)
          return (
            <Button
              key={entry.group.id}
              aria-pressed={selected}
              variant={selected ? "secondary" : "ghost"}
              size="xs"
              onClick={() => selectGroup(entry.group.id)}
              title={entry.group.hint}
            >
              <span>{entry.group.label}</span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {entry.items.length}
              </span>
            </Button>
          )
        })}
        <Button
          variant={showAllGroups ? "secondary" : "outline"}
          size="xs"
          aria-pressed={showAllGroups}
          onClick={() => {
            setShowAllGroups((prev) => !prev)
            replaceGalleryHash("")
          }}
        >
          <LayersIcon className="size-3.5" />
          <span>{showAllGroups ? "只看一组" : "展开全部"}</span>
        </Button>
      </div>

      <span className="hidden text-xs text-muted-foreground xl:inline">
        {activeGroup
          ? activeGroup.group.hint
          : `${groups.length} 个用途分组 · 共 ${searchedSingles.length} 个可预览组件`}
      </span>
    </div>
  )

  const assetToolbar = (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted-foreground">层级</span>
          {(["all", ...ASSET_TYPES] as const).map((type) => {
            const selected = typeFilter === type
            const label =
              type === "all" ? "全部" : (ASSET_TYPE_META[type]?.label ?? type)
            return (
              <Button
                key={type}
                variant={selected ? "secondary" : "ghost"}
                size="xs"
                aria-pressed={selected}
                onClick={() => setTypeFilter(type)}
              >
                {label}
                <span className="text-muted-foreground tabular-nums">
                  {typeCounts[type] ?? 0}
                </span>
              </Button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-muted-foreground">可预览性</span>
          {(["all", ...COVERAGE_ORDER] as const).map((coverage) => {
            const selected = coverageFilter === coverage
            const label =
              coverage === "all" ? "全部" : COVERAGE_META[coverage].label
            return (
              <Button
                key={coverage}
                variant={selected ? "secondary" : "ghost"}
                size="xs"
                aria-pressed={selected}
                onClick={() => setCoverageFilter(coverage)}
                title={
                  coverage === "all" ? undefined : COVERAGE_META[coverage].hint
                }
              >
                {label}
                <span className="text-muted-foreground tabular-nums">
                  {coverageCounts[coverage] ?? 0}
                </span>
              </Button>
            )
          })}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {GALLERY_STATS.registry.total} 项注册资产 ·{" "}
        {GALLERY_STATS.coverage.previewed} 项可预览 ·{" "}
        {GALLERY_STATS.coverage.internal} 项仅源码分发 ·{" "}
        {GALLERY_STATS.coverage.leaf} 项待补展位 ·{" "}
        {GALLERY_STATS.coverage.theme} 项设计令牌
      </p>
    </div>
  )

  const boothToolbar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {COMPOUND_BLOCK_ENTRIES.map((entry) => (
          <Button
            key={entry.id}
            variant="ghost"
            size="xs"
            asChild
          >
            <a href={`#${entry.id}`}>{entry.navTitle}</a>
          </Button>
        ))}
      </div>
      <span className="hidden text-xs text-muted-foreground lg:inline">
        支持右上角切换 100% / 560px 分屏 / 375px 手机视口，验证 @container 容器自适应
      </span>
    </div>
  )

  const batchNoticeSlice = batchNotice
    ? GALLERY_SLICES.find((slice) => slice.id === batchNotice.slice)
    : undefined
  const batchNoticeBar = batchNotice ? (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-info/30 bg-info/8 px-3 py-2 text-xs">
      <span className="text-muted-foreground">
        {batchNotice.from === "slice"
          ? `批量画廊切片「${batchNoticeSlice?.label ?? batchNotice.slice}」：`
          : `该组件在批量画廊的「${batchNoticeSlice?.label ?? batchNotice.slice}」切片里：`}
      </span>
      <Button variant="outline" size="xs" asChild>
        <a href={batchSliceHref(batchNotice.slice)}>
          打开 /batch/#slice-{batchNotice.slice}
          <ArrowRightIcon />
        </a>
      </Button>
    </div>
  ) : null

  const subToolbar =
    view === "purpose"
      ? groupToolbar
      : view === "assets"
        ? assetToolbar
        : view === "booths"
          ? boothToolbar
          : undefined

  /* ------------------------------ 渲染 ------------------------------ */

  return (
    <>
      <GalleryShell
        activeView={view}
        onViewChange={changeView}
        singleCount={SINGLE_COMPONENT_ITEMS.length}
        compoundCount={COMPOUND_BLOCK_ENTRIES.length}
        totalRegistryCount={GALLERY_STATS.registry.total}
        searchQuery={query}
        onSearchChange={setQuery}
        subToolbar={
          <>
            {batchNoticeBar}
            {subToolbar}
          </>
        }
      >
        {/* ① 按用途找 ------------------------------------------------ */}
        {view === "purpose" &&
          (searchedSingles.length === 0 ? (
            <Empty className="rounded-3xl border py-16">
              <EmptyHeader>
                <EmptyTitle>没有匹配的组件</EmptyTitle>
                <EmptyDescription>
                  试试「会话」「审批」「画布」「表格」，或到「全部资产」里按注册名搜索——
                  那里也包含 {GALLERY_STATS.coverage.internal +
                    GALLERY_STATS.coverage.leaf}{" "}
                  项没有独立展位的纯源码资产。
                </EmptyDescription>
              </EmptyHeader>
              {searchedAssets.length > 0 && (
                <EmptyContent>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setView("assets")}
                  >
                    在「全部资产」中找到 {searchedAssets.length} 项 →
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          ) : (
            <div className="flex flex-col gap-8">
              {(showAllGroups ? groups : activeGroup ? [activeGroup] : []).map(
                (entry) => (
                  <section
                    key={entry.group.id}
                    id={`group-${entry.group.id}`}
                    className="flex scroll-mt-28 flex-col gap-3"
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <h2 className="text-sm font-semibold text-foreground">
                        {entry.group.label}
                      </h2>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {entry.items.length} 个组件
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {entry.group.hint}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {entry.items.map((item) => (
                        <div
                          key={item.id}
                          id={item.id}
                          className="grid min-w-0 scroll-mt-28"
                        >
                          <SingleComponentCard
                            item={item}
                            onInspect={setInspectingItem}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                )
              )}

              {!showAllGroups && (
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed px-4 py-3 text-xs text-muted-foreground">
                  <span>
                    还差什么？复合块（对话舱、工作台、审批接管）在「组合案例」，纯源码资产在「全部资产」。
                  </span>
                  <Button variant="ghost" size="xs" onClick={() => setView("booths")}>
                    组合案例 {COMPOUND_BLOCK_ENTRIES.length}
                    <ArrowRightIcon />
                  </Button>
                  <Button variant="ghost" size="xs" onClick={() => setView("assets")}>
                    全部资产 {GALLERY_STATS.registry.total}
                    <ArrowRightIcon />
                  </Button>
                </div>
              )}
            </div>
          ))}

        {/* ② 全部资产 ------------------------------------------------ */}
        {view === "assets" &&
          (visibleAssets.length === 0 ? (
            <Empty className="rounded-3xl border py-16">
              <EmptyHeader>
                <EmptyTitle>当前筛选下没有资产</EmptyTitle>
                <EmptyDescription>
                  清空层级 / 可预览性筛选，或换个关键词。可预览组件也可以回到「按用途找」按任务浏览。
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTypeFilter("all")
                      setCoverageFilter("all")
                    }}
                  >
                    清空筛选
                  </Button>
                  {searchedSingles.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setView("purpose")}
                    >
                      按用途找 {searchedSingles.length}
                    </Button>
                  )}
                </div>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleAssets.map((asset: GalleryAsset) => {
                const pagePlacement = PAGE_PLACEMENT_BY_ASSET.get(asset.name)
                const batchPlacement = BATCH_PLACEMENT_BY_ASSET.get(asset.name)
                return (
                  <div key={asset.name} id={`card-${asset.name}`} className="scroll-mt-28">
                    <CatalogAssetCard
                      asset={asset}
                      onPreview={
                        pagePlacement
                          ? () => goToPlacement(pagePlacement)
                          : undefined
                      }
                      previewHref={
                        !pagePlacement && batchPlacement
                          ? batchSliceHref(batchPlacement.slice)
                          : undefined
                      }
                      previewLabel={
                        pagePlacement ? "在画廊查看" : "在批量画廊查看"
                      }
                    />
                  </div>
                )
              })}
            </div>
          ))}

        {/* ③ 组合案例 ------------------------------------------------ */}
        {view === "booths" && (
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
              <span>整页场景：</span>
              {SCENE_LINKS.map((scene) => (
                <Button key={scene.href} variant="outline" size="xs" asChild>
                  <a href={scene.href} title={scene.hint}>
                    {scene.label}
                    <ExternalLinkIcon />
                  </a>
                </Button>
              ))}
              <span className="mx-1 hidden h-4 w-px bg-border sm:block" />
              <span>按切片平铺的数据看板：</span>
              <Button variant="outline" size="xs" asChild>
                <a href="batch/">
                  批量画廊 /batch
                  <ExternalLinkIcon />
                </a>
              </Button>
            </div>

            {visibleCompounds.length === 0 ? (
              <Empty className="rounded-3xl border py-16">
                <EmptyHeader>
                  <EmptyTitle>没有匹配的组合案例</EmptyTitle>
                  <EmptyDescription>
                    试试「workbench」「composer」「审批」，或回到「按用途找」。
                  </EmptyDescription>
                </EmptyHeader>
                {searchedSingles.length > 0 && (
                  <EmptyContent>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setView("purpose")}
                    >
                      按用途找 {searchedSingles.length}
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            ) : (
              <div className="flex flex-col gap-6">
                {visibleCompounds.map((entry) => (
                  <PreviewBooth
                    key={entry.id}
                    id={entry.id}
                    title={entry.title}
                    registryName={entry.registryName}
                    sourceOrigin={entry.sourceOrigin}
                    sourcePath={entry.sourcePath}
                    description={entry.description}
                    usageSnippet={entry.usageSnippet}
                  >
                    {entry.render()}
                  </PreviewBooth>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ④ 设计底座 ------------------------------------------------ */}
        {view === "tokens" && (
          <div className="flex flex-col gap-6">
            <PreviewBooth
              id={tokensTypographyDemo.id}
              title={tokensTypographyDemo.title}
              registryName={tokensTypographyDemo.registryName}
              sourceOrigin={tokensTypographyDemo.sourceOrigin}
              sourcePath={tokensTypographyDemo.sourcePath}
              description={tokensTypographyDemo.description}
              usageSnippet={tokensTypographyDemo.usageSnippet}
            >
              {tokensTypographyDemo.render()}
            </PreviewBooth>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  主题皮肤
                </h2>
                <span className="text-xs text-muted-foreground">
                  三套皮肤共用同一组语义变量；顶栏可实时切换
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {themeAssets.map((asset) => (
                  <CatalogAssetCard key={asset.name} asset={asset} />
                ))}
              </div>
            </section>
          </div>
        )}
      </GalleryShell>

      <SingleComponentInspectorSheet
        item={inspectingItem}
        onClose={() => setInspectingItem(null)}
      />
    </>
  )
}
