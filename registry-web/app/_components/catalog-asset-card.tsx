"use client"

import * as React from "react"
import { CheckIcon, ScanEyeIcon, TerminalIcon } from "lucide-react"

import type { GalleryAsset } from "@/app/_lib/gallery-index"
import { REGISTRY_BASE_URL } from "@/app/_lib/registry-base"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

/* ============================================================================
 * 纯源码资产卡片
 *
 * 306 项资产里有 129 项没有独立展位（复合块的内部依赖、工具库、Hook、主题）。
 * 它们此前只能靠搜索碰运气，这里给一张「元数据卡」：
 * 注册名、层级、一句话说明、源码路径、安装命令。
 * 卡片本身不渲染组件，因此可以一次性铺满整页而不用背 129 个渲染树。
 * ============================================================================ */

export const ASSET_TYPE_META: Record<
  string,
  { label: string; pill: string }
> = {
  block: { label: "复合块", pill: "border-success/30 bg-success/15 text-success" },
  ui: { label: "原子组件", pill: "border-transparent bg-secondary text-secondary-foreground" },
  lib: { label: "工具库", pill: "border-transparent bg-muted text-muted-foreground" },
  hook: { label: "Hook", pill: "border-transparent bg-muted text-muted-foreground" },
  theme: { label: "视觉主题", pill: "border-info/25 bg-info/12 text-info" },
}

export const COVERAGE_META: Record<
  GalleryAsset["coverage"],
  { label: string; hint: string; pill: string }
> = {
  previewed: {
    label: "可预览",
    hint: "画廊里有实时展位",
    pill: "border-success/30 bg-success/15 text-success",
  },
  internal: {
    label: "仅源码",
    hint: "作为复合块的内部依赖分发，没有独立展位",
    pill: "border-transparent bg-secondary text-secondary-foreground",
  },
  leaf: {
    label: "待补展位",
    hint: "已注册、可由 CLI 安装，但还没有预览",
    pill: "border-info/25 bg-info/12 text-info",
  },
  theme: {
    label: "设计令牌",
    hint: "主题级资产，不作为单个组件预览",
    pill: "border-glow/30 bg-glow/15 text-foreground",
  },
}

export function CatalogAssetCard({
  asset,
  onPreview,
  previewHref,
  previewLabel = "在画廊查看",
}: {
  asset: GalleryAsset
  /** 有页面展位时由外层决定怎么跳（切换入口 + 滚动），卡片本身不关心路由 */
  onPreview?: () => void
  /** 只在批量画廊有展位时给一个普通链接（带 hash 深链） */
  previewHref?: string
  previewLabel?: string
}) {
  const [copied, setCopied] = React.useState(false)
  const typeMeta = ASSET_TYPE_META[asset.type] ?? {
    label: asset.type,
    pill: "border-transparent bg-muted text-muted-foreground",
  }
  const coverageMeta = COVERAGE_META[asset.coverage]
  const cliCommand = `npx shadcn@latest add ${REGISTRY_BASE_URL}/r/${asset.name}.json`

  function copyCommand() {
    navigator.clipboard.writeText(cliCommand).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    })
  }

  return (
    <article
      data-slot="catalog-asset-card"
      className="@container/card group flex min-w-0 flex-col gap-2.5 rounded-2xl border border-border/75 bg-card p-4 text-card-foreground shadow-2xs transition-all duration-200 hover:border-border hover:shadow-sm"
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
            typeMeta.pill
          )}
        >
          {typeMeta.label}
        </span>
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
            coverageMeta.pill
          )}
          title={coverageMeta.hint}
        >
          {coverageMeta.label}
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="truncate text-sm font-semibold text-foreground" title={asset.title}>
          {asset.title}
        </h3>
        <code className="truncate font-mono text-xs text-muted-foreground">
          {asset.name}
        </code>
      </div>

      {asset.description && (
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {asset.description}
        </p>
      )}

      <code
        className="truncate rounded-lg border bg-muted/30 px-2 py-1 font-mono text-xs text-muted-foreground"
        title={`registry-web/${asset.path}`}
      >
        registry-web/{asset.path}
      </code>

      <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
        <Button
          variant="outline"
          size="xs"
          onClick={copyCommand}
          title={cliCommand}
        >
          {copied ? <CheckIcon className="text-success" /> : <TerminalIcon />}
          <span>{copied ? "已复制" : "复制命令"}</span>
        </Button>
        {onPreview && (
          <Button variant="ghost" size="xs" onClick={onPreview}>
            <ScanEyeIcon />
            <span>{previewLabel}</span>
          </Button>
        )}
        {!onPreview && previewHref && (
          <Button variant="ghost" size="xs" asChild>
            <a href={previewHref}>
              <ScanEyeIcon />
              <span>{previewLabel}</span>
            </a>
          </Button>
        )}
      </div>
    </article>
  )
}
