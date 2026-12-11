"use client"

import type { ShowcaseEntry } from "./types"

export const tokensTypographyDemo: ShowcaseEntry = {
  id: "tokens-typography",
  group: "L0 · 视觉与中文排版",
  navTitle: "OKLCH 色板与中文样张",
  title: "九皮肤 OKLCH 令牌矩阵与中文混排样张",
  badge: "9 Skins",
  sourceOrigin: "tokens",
  registryName: "theme-studio",
  sourcePath: "registry-web/registry/themes/theme-studio.json",
  description:
    "涵盖官方 32 项变量 + 扩展状态色 (success/warning/info/glow) + 中英混排黄金行高与盘古微距。",
  keywords:
    "theme token oklch studio aurora ocean forest ember sakura carbon caffeine mono 字体 中文 行高 spacing",
  usageSnippet: `import { useThemeConfig } from "@/registry/hooks/use-theme-config"

const { skin, setSkin, mode, toggleMode, density, setDensity } = useThemeConfig()`,
  render: () => (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 @3xl/main:grid-cols-8">
        {[
          { name: "primary", cls: "bg-primary text-primary-foreground" },
          { name: "secondary", cls: "bg-secondary text-secondary-foreground" },
          { name: "muted", cls: "bg-muted text-muted-foreground" },
          { name: "sidebar", cls: "bg-sidebar text-sidebar-foreground border" },
          { name: "glow (动效光)", cls: "bg-glow/20 text-foreground border border-glow/40" },
          { name: "success", cls: "bg-success text-success-foreground" },
          { name: "warning", cls: "bg-warning text-warning-foreground" },
          {
            name: "destructive",
            cls: "bg-destructive text-destructive-foreground",
          },
        ].map((sw) => (
          <div
            key={sw.name}
            className={`flex h-16 flex-col justify-between rounded-xl p-2.5 text-xs font-medium shadow-2xs ${sw.cls}`}
          >
            <span>{sw.name}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          5 阶无撞色图表序列（自动随 9 套皮肤切换色温）：
        </span>
        <div className="grid h-8 grid-cols-5 overflow-hidden rounded-xl border">
          <div className="bg-chart-1" title="chart-1" />
          <div className="bg-chart-2" title="chart-2" />
          <div className="bg-chart-3" title="chart-3" />
          <div className="bg-chart-4" title="chart-4" />
          <div className="bg-chart-5" title="chart-5" />
        </div>
      </div>

      <div className="rounded-xl border bg-background p-4">
        <h3 className="mb-2 text-base">
          智能体工作台排版验收：从模糊意图到可验证工程交付
        </h3>
        <p className="prose-cjk text-sm text-muted-foreground">
          系统在执行高权限 Shell 命令前会弹出审批卡片；拒绝后保留原始上下文状态，绝不静默重试。混排对齐测试：React
          19、Tailwind CSS v4、OKLCH 色域、对比度 4.5:1、预算 ¥12,480.50、日期
          2026-12-04。
        </p>
      </div>
    </div>
  ),
}
