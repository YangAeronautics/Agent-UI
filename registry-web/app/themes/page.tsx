import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon, ArrowUpRightIcon } from "lucide-react"

import { THEME_PRESETS, type ThemeSkin } from "@/registry/lib/theme-skins"
import { cn } from "@/registry/lib/utils"

export const metadata: Metadata = {
  title: "皮肤实验室 · 9 套 OKLCH 设计令牌",
  description:
    "并排对照 Studio、Aurora、Ocean、Forest、Ember、Sakura、Carbon、Caffeine 与 Mono 九套皮肤在亮暗两种模式下的实际界面效果。",
}

const SKIN_SPECS: Record<
  ThemeSkin,
  { en: string; radius: string; tags: string; isNew?: boolean }
> = {
  aurora: {
    en: "Violet Halo",
    radius: "0.75rem",
    tags: "AI 创作 · 智能体实验台",
    isNew: true,
  },
  ocean: {
    en: "Deep Teal",
    radius: "0.5rem",
    tags: "数据看板 · 监控台",
    isNew: true,
  },
  forest: {
    en: "Pine Calm",
    radius: "0.5rem",
    tags: "知识库 · 长文研究",
    isNew: true,
  },
  ember: {
    en: "Terracotta Sunset",
    radius: "0.75rem",
    tags: "营销落地页 · 品牌叙事",
    isNew: true,
  },
  sakura: {
    en: "Rose Mist",
    radius: "0.875rem",
    tags: "消费级应用 · 轻助手",
    isNew: true,
  },
  carbon: {
    en: "Obsidian Gold",
    radius: "0.25rem",
    tags: "高端订阅 · 旗舰展示",
    isNew: true,
  },
  studio: {
    en: "Default Flagship",
    radius: "0.625rem",
    tags: "主力工作台 · SaaS",
  },
  caffeine: { en: "Warm Editorial", radius: "0.5rem", tags: "深度对话 · 长文阅读" },
  mono: { en: "Technical Terminal", radius: "0.375rem", tags: "极客终端 · 高密度" },
}

const NEW_SKINS = THEME_PRESETS.filter((preset) => SKIN_SPECS[preset.value].isNew)
const CORE_SKINS = THEME_PRESETS.filter((preset) => !SKIN_SPECS[preset.value].isNew)

const STRIP_TOKENS = [
  "primary",
  "glow",
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
]

const BARS = [
  { className: "bg-chart-1", height: 42 },
  { className: "bg-chart-2", height: 68 },
  { className: "bg-chart-3", height: 54 },
  { className: "bg-chart-4", height: 88 },
  { className: "bg-chart-5", height: 61 },
  { className: "bg-chart-2", height: 76 },
  { className: "bg-chart-1", height: 48 },
]

function SkinDot({ skin, size = "size-3" }: { skin: ThemeSkin; size?: string }) {
  return (
    <span data-theme={skin} className="flex items-center justify-center">
      <span
        className={cn("rounded-full border border-foreground/15", size)}
        style={{ backgroundColor: "var(--primary)" }}
      />
    </span>
  )
}

function Specimen({ skin, mode }: { skin: ThemeSkin; mode: "light" | "dark" }) {
  return (
    <div
      data-theme={skin}
      className={cn(
        "overflow-hidden rounded-xl border bg-background text-foreground shadow-2xs",
        mode === "dark" && "dark"
      )}
    >
      <div className="flex items-center justify-between border-b px-2.5 py-1.5">
        <div className="flex items-center gap-1">
          <span className="size-1.5 rounded-full bg-destructive/70" />
          <span className="size-1.5 rounded-full bg-warning/80" />
          <span className="size-1.5 rounded-full bg-success/80" />
        </div>
        <span className="font-mono text-3xs tracking-eyebrow text-muted-foreground uppercase">
          {mode}
        </span>
      </div>

      <div className="flex min-h-38">
        <div className="w-10 shrink-0 border-r bg-sidebar p-1.5">
          <div className="mb-2 size-5 rounded-md bg-sidebar-primary" />
          <div className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-sidebar-accent" />
            <div className="flex h-4 items-center rounded-sm border border-sidebar-border bg-sidebar-accent px-1">
              <span className="h-1 w-3/4 rounded-full bg-sidebar-accent-foreground/70" />
            </div>
            <div className="h-1.5 rounded-full bg-sidebar-accent/60" />
            <div className="h-1.5 rounded-full bg-sidebar-accent/60" />
            <div className="h-1.5 w-2/3 rounded-full bg-sidebar-accent/60" />
          </div>
        </div>

        <div className="min-w-0 flex-1 p-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">季度运行概览</p>
              <p className="truncate text-3xs text-muted-foreground">
                9 skins · 48 tasks · 12 agents
              </p>
            </div>
            <span className="shrink-0 rounded-md bg-accent px-1.5 py-0.5 text-3xs font-medium text-accent-foreground">
              Live
            </span>
          </div>

          <div className="mt-2 flex items-end gap-1.5">
            <span className="text-lg leading-none font-semibold tracking-tight tabular-nums">
              12,480
            </span>
            <span className="rounded bg-success/15 px-1 py-0.5 text-3xs font-medium text-success tabular-nums">
              ↑ 18.2%
            </span>
          </div>

          <div className="mt-2 flex h-9 items-end gap-1">
            {BARS.map((bar, index) => (
              <span
                key={`${bar.className}-${index}`}
                className={cn(
                  "flex-1 rounded-sm border border-foreground/10",
                  bar.className
                )}
                style={{ height: `${bar.height}%` }}
              />
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1">
            <span className="rounded-md bg-primary px-1.5 py-1 text-3xs font-medium text-primary-foreground">
              运行
            </span>
            <span className="rounded-md bg-secondary px-1.5 py-1 text-3xs font-medium text-secondary-foreground">
              导出
            </span>
            <span className="rounded-md border bg-background px-1.5 py-1 text-3xs font-medium text-muted-foreground">
              设置
            </span>
            <span className="rounded-md bg-glow/15 px-1.5 py-1 text-3xs font-medium text-primary">
              微光
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap gap-1">
            <span className="inline-flex items-center gap-1 rounded bg-success/15 px-1 py-0.5 text-3xs font-medium text-foreground">
              <span className="size-1 rounded-full bg-success" />
              SUCCESS
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-warning/15 px-1 py-0.5 text-3xs font-medium text-foreground">
              <span className="size-1 rounded-full bg-warning" />
              WARNING
            </span>
            <span className="inline-flex items-center gap-1 rounded bg-destructive/12 px-1 py-0.5 text-3xs font-medium text-foreground">
              <span className="size-1 rounded-full bg-destructive" />
              DANGER
            </span>
          </div>
        </div>
      </div>

      <div className="border-t px-2.5 py-1.5">
        <div className="flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-3xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-glow" />
          输入指令，或按 ⌘K 唤起命令…
        </div>
      </div>

      <div className="flex items-center gap-1 border-t px-2.5 py-1.5">
        {STRIP_TOKENS.map((token) => (
          <span
            key={token}
            title={`--${token}`}
            className="h-1.5 flex-1 rounded-full"
            style={{ backgroundColor: `var(--${token})` }}
          />
        ))}
      </div>
    </div>
  )
}

function SkinCard({ preset }: { preset: (typeof THEME_PRESETS)[number] }) {
  const spec = SKIN_SPECS[preset.value]

  return (
    <article className="flex flex-col gap-3.5 rounded-2xl border bg-card p-4 text-card-foreground transition-colors hover:border-ring/40">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <h2 className="text-base font-semibold tracking-tight">{preset.label}</h2>
            <span className="font-mono text-2xs tracking-eyebrow text-muted-foreground uppercase">
              {spec.en}
            </span>
            {spec.isNew ? (
              <span className="rounded bg-primary px-1 py-0.5 text-3xs font-medium text-primary-foreground">
                NEW
              </span>
            ) : (
              <span className="rounded bg-muted px-1 py-0.5 text-3xs font-medium text-muted-foreground">
                CORE
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {preset.description}
          </p>
        </div>
        <SkinDot skin={preset.value} size="size-4" />
      </header>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Specimen skin={preset.value} mode="light" />
        <Specimen skin={preset.value} mode="dark" />
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 text-2xs text-muted-foreground">
        <span className="truncate">{spec.tags}</span>
        <span className="font-mono">
          radius {spec.radius} · theme-{preset.value}
        </span>
      </footer>
    </article>
  )
}

function SectionHead({
  title,
  hint,
  count,
}: {
  title: string
  hint: string
  count: number
}) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <div className="flex items-baseline gap-2">
        <h2 className="text-sm font-semibold">{title}</h2>
        <span className="font-mono text-2xs text-muted-foreground tabular-nums">
          {String(count).padStart(2, "0")}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}

export default function ThemesLabPage() {
  return (
    <main className="min-h-svh bg-background text-foreground">
      <div className="mx-auto flex max-w-7xl flex-col gap-9 px-4 pt-7 pb-16 lg:px-8">
        <header className="flex flex-col gap-5 border-b pb-7">
          <div className="flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeftIcon className="size-3.5" />
              返回组件走廊
            </Link>
            <span className="font-mono text-2xs tracking-caps text-muted-foreground uppercase">
              design tokens / skins · 09
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                皮肤实验室
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                六套新增 OKLCH 皮肤，连同三套既有基准。每套皮肤在同比尺寸下分别渲染亮色与暗色样本，
                主按钮、状态色、KPI、图表序列与侧边栏一次看全。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              {THEME_PRESETS.map((preset) => (
                <span
                  key={preset.value}
                  className="inline-flex items-center gap-1.5 text-2xs text-muted-foreground"
                >
                  <SkinDot skin={preset.value} size="size-2.5" />
                  {preset.label}
                </span>
              ))}
            </div>
          </div>
        </header>

        <section>
          <SectionHead
            title="新增系列"
            hint="冷调 / 自然 / 轻消费 / 高定，四组气质覆盖不同业务"
            count={NEW_SKINS.length}
          />
          <div className="grid gap-4 xl:grid-cols-2">
            {NEW_SKINS.map((preset) => (
              <SkinCard key={preset.value} preset={preset} />
            ))}
          </div>
        </section>

        <section>
          <SectionHead
            title="既有基准"
            hint="默认旗舰、护眼阅读与极客终端，保持向后兼容"
            count={CORE_SKINS.length}
          />
          <div className="grid gap-4 xl:grid-cols-2">
            {CORE_SKINS.map((preset) => (
              <SkinCard key={preset.value} preset={preset} />
            ))}
          </div>
        </section>

        <footer className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">接入方式</h2>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              在走廊里实时切换
              <ArrowUpRightIcon className="size-3" />
            </Link>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-muted px-3 py-2.5 font-mono text-xs leading-relaxed text-muted-foreground">
            <code>{`const { setSkin, toggleMode } = useThemeConfig()

setSkin("aurora")          // data-theme="aurora"
toggleMode()               // .dark

// 局部嵌套：同一页并排亮/暗样本（不影响整页主题）
<div data-theme="sakura" className="dark">…</div>`}</code>
          </pre>
        </footer>
      </div>
    </main>
  )
}
