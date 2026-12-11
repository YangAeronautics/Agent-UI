"use client"

import * as React from "react"
import { ArrowLeftIcon, MoonIcon, SunIcon } from "lucide-react"

import {
  PreviewBooth,
  SingleComponentCard,
  SingleComponentInspectorSheet,
} from "@/app/_components/gallery-shell"
import { BATCH_A1_ENTRIES } from "@/app/_demos/batch-a1.demo"
import { BATCH_A2_ENTRIES } from "@/app/_demos/batch-a2.demo"
import {
  BATCH_BRAND_ENTRIES,
  BATCH_BRAND_ITEMS,
} from "@/app/_demos/batch-brand.demo"
import { BATCH_M1_ITEMS } from "@/app/_demos/batch-m1.demo"
import { BATCH_M2_ITEMS } from "@/app/_demos/batch-m2.demo"
import { BATCH_Q1_ENTRIES } from "@/app/_demos/batch-q1.demo"
import { BATCH_Q2_ENTRIES } from "@/app/_demos/batch-q2.demo"
import { BATCH_R1_ENTRIES } from "@/app/_demos/batch-r1.demo"
import { BATCH_R2_ENTRIES } from "@/app/_demos/batch-r2.demo"
import { BATCH_S1_ENTRIES } from "@/app/_demos/batch-s1.demo"
import { BATCH_S2_ENTRIES } from "@/app/_demos/batch-s2.demo"
import { BATCH_SESSION_AGENT_ENTRIES } from "@/app/_demos/batch-session-agent.demo"
import { BATCH_SESSION_TREE_ENTRIES } from "@/app/_demos/batch-session-tree.demo"
import { BATCH_U1_ENTRIES } from "@/app/_demos/batch-u1.demo"
import { BATCH_U2_ENTRIES } from "@/app/_demos/batch-u2.demo"
import { readGalleryHash, replaceGalleryHash } from "@/app/_lib/gallery-hash"
import type { ShowcaseEntry, SingleComponentItem } from "@/app/_demos/types"
import { THEME_PRESETS, useThemeConfig } from "@/registry/hooks/use-theme-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

/**
 * 批量组件画廊：按 slice 平铺，一屏内只渲染一组，
 * 方便逐片核对暗色对比度与容器查询断点，而不被十几个展位同时抢注意力。
 *
 * 片数、组件数与副标题里的分类计数全部由 demo 数组求和得出，
 * 新增一个 slice 不需要再改文案。
 *
 * 深链：/batch/#slice-q1 直接落到对应切片，切换切片时用 replaceState 同步，
 * 从总览页「该组件在批量画廊」跳过来不会丢上下文。
 */
interface BatchSlice {
  id: string
  label: string
  hint: string
  /** 复合块展位；单件片可以没有 */
  entries?: ShowcaseEntry[]
  /** 单件卡片；纯复合块片可以没有 */
  items?: SingleComponentItem[]
}

const BLOCK_SLICES: BatchSlice[] = [
  { id: "q1", label: "配额卡组", hint: "单账户卡 / 密集表 / 历史折线 / 重置额度 / 窗口条", entries: BATCH_Q1_ENTRIES },
  { id: "q2", label: "计划与预算", hint: "档位价值 / 余额 / 花费上限 / 供应商预算 / 告警横幅", entries: BATCH_Q2_ENTRIES },
  { id: "u1", label: "用量图表", hint: "token 堆叠 / 日历热图 / 小时热图 / 占比环 / 模型排行", entries: BATCH_U1_ENTRIES },
  { id: "u2", label: "用量总览", hint: "筛选条 / 成本卡 / 缓存命中 / 趋势卡 / 覆盖说明", entries: BATCH_U2_ENTRIES },
  { id: "s1", label: "会话列表", hint: "分组列表 / 单行 / 控件 / 状态徽标 / 今日汇总", entries: BATCH_S1_ENTRIES },
  { id: "s2", label: "会话详情", hint: "头部 / 指标格 / 轮次柱 / 上下文折线 / 调用表 / 历史正文", entries: BATCH_S2_ENTRIES },
  { id: "a1", label: "子 Agent 与活动", hint: "时间线 / 份额卡 / 事件流 / 速度排行 / 状态灯", entries: BATCH_A1_ENTRIES },
  { id: "a2", label: "Agent 配置", hint: "切换行 / 模型选择 / 账户卡 / 供应商额度 / 权限档位", entries: BATCH_A2_ENTRIES },
  { id: "r1", label: "请求账本", hint: "账本表 / 单行 / 状态 chip / 详情卡 / 筛选条", entries: BATCH_R1_ENTRIES },
  { id: "r2", label: "请求分析", hint: "延迟分布 / token 拆分 / 错误率 / MCP 排行 / 用途占比", entries: BATCH_R2_ENTRIES },
]

const SINGLE_SLICES: BatchSlice[] = [
  { id: "m1", label: "指标动效原语", hint: "fx-delta-badge / mini-bars / progress-ring / legend-list / stat-tile", items: BATCH_M1_ITEMS },
  { id: "m2", label: "状态与骨架原子", hint: "metric-skeleton / data-empty-state / inline-error / freshness-label / section-heading", items: BATCH_M2_ITEMS },
]

/** 品牌库同时有两类：看板是复合块，6 个标记件是单件原子 */
const BRAND_SLICES: BatchSlice[] = [
  {
    id: "brand",
    label: "Agent Logo 库",
    hint: "36 个客户端品牌 · 官方打包标记（署名与移除方式见 docs/brand-icons-notice.md），未知 id 回退几何 monogram · 标记 / 头像 / 叠层 / 网格 / chip / 行 / 看板",
    entries: BATCH_BRAND_ENTRIES,
    items: BATCH_BRAND_ITEMS,
  },
]

/** 会话历史管理：两位作者各出两个展位，合到同一片里读起来才是一个页面 */
const SESSION_MGMT_SLICES: BatchSlice[] = [
  {
    id: "session-mgmt",
    label: "会话历史管理",
    hint: "按 Agent 的历史页 / 全文检索 / 会话家族树 / 回收站",
    entries: [...BATCH_SESSION_AGENT_ENTRIES, ...BATCH_SESSION_TREE_ENTRIES],
  },
]

const SLICES: BatchSlice[] = [
  ...BLOCK_SLICES,
  ...SESSION_MGMT_SLICES,
  ...SINGLE_SLICES,
  ...BRAND_SLICES,
]

function sliceCount(slice: BatchSlice) {
  return (slice.entries?.length ?? 0) + (slice.items?.length ?? 0)
}

const SLICE_COUNT = SLICES.length
/** 展位数与单件卡数分开统计：品牌片两者都有，按 slice 计数会让「组」相加超出总数 */
const BOOTH_COUNT = SLICES.reduce(
  (total, slice) => total + (slice.entries?.length ?? 0),
  0
)
const CARD_COUNT = SLICES.reduce(
  (total, slice) => total + (slice.items?.length ?? 0),
  0
)
const COMPONENT_COUNT = BOOTH_COUNT + CARD_COUNT

export default function BatchGalleryPage() {
  const [activeId, setActiveId] = React.useState<string>(BLOCK_SLICES[0].id)
  const [inspectingItem, setInspectingItem] =
    React.useState<SingleComponentItem | null>(null)
  const active = SLICES.find((slice) => slice.id === activeId) ?? SLICES[0]
  const { mode, skin, setSkin, toggleMode, mounted } = useThemeConfig()

  // 支持 /batch/#slice-q1：从总览页跳过来时直接落到对应切片
  React.useEffect(() => {
    const target = readGalleryHash()
    if (target?.kind !== "slice") return
    if (SLICES.some((slice) => slice.id === target.id)) setActiveId(target.id)
  }, [])

  function selectSlice(sliceId: string) {
    setActiveId(sliceId)
    replaceGalleryHash(`slice-${sliceId}`)
  }

  const entries = active.entries ?? []
  const items = active.items ?? []

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon-xs" asChild aria-label="返回组件画廊">
                <a href="../" title="返回组件画廊（按用途找 / 全部资产）">
                  <ArrowLeftIcon />
                </a>
              </Button>
              <h1 className="truncate text-base font-semibold tracking-tight">
                批量组件画廊 · {COMPONENT_COUNT} 件
              </h1>
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {SLICE_COUNT} 个 slice · {BOOTH_COUNT} 个展位 + {CARD_COUNT} 张单件卡 ·
              数据全部来自确定性 fixtures
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 皮肤与亮暗分开：暗色对比度是这批组件的主要验收项，单键切换最省事 */}
            <div className="flex items-center gap-1 rounded-full border border-border/70 p-0.5">
              {THEME_PRESETS.map((preset) => (
                <Button
                  key={preset.value}
                  size="xs"
                  variant={skin === preset.value ? "secondary" : "ghost"}
                  aria-pressed={skin === preset.value}
                  title={preset.description}
                  onClick={() => setSkin(preset.value)}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
            <Button
              size="xs"
              variant="outline"
              onClick={toggleMode}
              aria-label={mode === "dark" ? "切换到浅色模式" : "切换到深色模式"}
            >
              {mode === "dark" ? <SunIcon /> : <MoonIcon />}
              <span>{mounted ? (mode === "dark" ? "浅色" : "深色") : "主题"}</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start">
        <nav
          aria-label="批次切片"
          className="flex shrink-0 gap-1 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:w-56 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {SLICES.map((slice) => {
            const selected = slice.id === active.id
            return (
              <button
                key={slice.id}
                type="button"
                aria-current={selected ? "true" : undefined}
                onClick={() => selectSlice(slice.id)}
                className={cn(
                  "flex shrink-0 flex-col items-start gap-0.5 rounded-xl px-3 py-2 text-left transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                  selected
                    ? "bg-primary/12 text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                <span className="flex w-full items-center gap-2">
                  <span className="text-sm font-medium">{slice.label}</span>
                  <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                    {sliceCount(slice)}
                  </span>
                </span>
                <span className="hidden max-w-full truncate text-xs text-muted-foreground lg:block">
                  {slice.hint}
                </span>
              </button>
            )
          })}
        </nav>

        <main className="flex min-w-0 flex-1 flex-col gap-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-3">
            {/* 可见切片标签只是导航状态，不参与大纲：层级交给 booth（h2）与卡片（h3） */}
            <p className="text-sm font-semibold">
              {active.label}
              <span className="ml-2 font-mono text-xs text-muted-foreground">
                batch-{active.id}
              </span>
            </p>
            <p className="text-xs text-muted-foreground">{active.hint}</p>
          </div>

          {entries.map((entry) => (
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

          {items.length > 0 ? (
            <div className="flex flex-col gap-4">
              {/* 单件卡片标题是共享卡片组件里的 h3，这里补一个组级 h2，
                  否则单件片会从 h1 直接跳到 h3；混合片也用它把两组分开 */}
              <h2 className="sr-only">
                {entries.length > 0 ? `${active.label} · 单件原子` : active.label}
              </h2>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <SingleComponentCard
                    key={item.id}
                    item={item}
                    onInspect={setInspectingItem}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* 与总览页共用同一个抽屉：卡片上的「查看代码」不再是死链接 */}
      <SingleComponentInspectorSheet
        item={inspectingItem}
        onClose={() => setInspectingItem(null)}
      />
    </div>
  )
}
