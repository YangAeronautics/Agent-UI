"use client"

import {
  BlocksIcon,
  BotIcon,
  ChevronRightIcon,
  CornerUpLeftIcon,
  LibraryIcon,
  MenuIcon,
  MessageSquareIcon,
  NetworkIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PanelRightOpenIcon,
  SparklesIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

import type {
  ResearchScreen,
  ResearchTopbarProps,
} from "./research-types"

function ScreenGlyph({ screen }: { screen: ResearchScreen | undefined }) {
  const cls = "size-3.5 shrink-0 text-sidebar-foreground/75"
  switch (screen) {
    case "canvas":
      return <NetworkIcon aria-hidden className={cls} />
    case "capabilities":
      return <BotIcon aria-hidden className={cls} />
    case "library":
      return <LibraryIcon aria-hidden className={cls} />
    case "skills":
      return <BlocksIcon aria-hidden className={cls} />
    case "onboarding":
      return <SparklesIcon aria-hidden className={cls} />
    default:
      return <MessageSquareIcon aria-hidden className={cls} />
  }
}

/**
 * Kimi 式一体化 L 形外框顶栏（`h-12`，与左栏同底色 `--sidebar`、零边线分割）：
 * - 左段：左栏收起/窄屏时的展开键与快捷返回 + 当前课题或屏幕面包屑标题
 * - 中段：沉槽式分段视图切换胶囊（对话|画布、团队配置|科研办公室、素材瀑布流|论文库、能力目录|外部收编）
 * - 右段：屏幕动作 + 诚实演示标记 + 右侧详情栏开关
 */
function ResearchTopbar({
  demo,
  sidebarCollapsed,
  showSidebarToggle = false,
  detailOpen,
  showDetailToggle,
  screen,
  topicTitle,
  pageTitle,
  pageCount,
  lineage,
  onReturnToParent,
  viewOptions,
  activeViewId,
  onViewChange,
  viewPillLabel,
  headerActions,
  onToggleSidebar,
  onDetailOpenChange,
  onExit,
  onOpenNavigation,
  className,
}: ResearchTopbarProps) {
  const SidebarIcon = sidebarCollapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon
  const sidebarLabel = sidebarCollapsed ? "展开左栏" : "收起左栏"
  const displayTitle = pageTitle ?? topicTitle ?? "对话"
  const resolvedActiveId =
    viewOptions && viewOptions.length > 0
      ? (activeViewId ?? viewOptions[0]?.id ?? "")
      : ""
  const hasRightChrome = Boolean(demo || (showDetailToggle && !detailOpen))

  return (
    <header
      data-slot="research-topbar"
      className={cn(
        "@container/topbar grid h-12 w-full min-w-0 shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,max-content)_minmax(0,1fr)] items-center gap-3 bg-sidebar px-3 text-sidebar-foreground select-none",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {onOpenNavigation ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="打开导航"
            title="打开导航"
            data-slot="research-topbar-navigation"
            onClick={onOpenNavigation}
          >
            <MenuIcon aria-hidden />
          </Button>
        ) : showSidebarToggle && onToggleSidebar ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={sidebarLabel}
            title={sidebarLabel}
            data-slot="research-topbar-sidebar-toggle"
            onClick={onToggleSidebar}
          >
            <SidebarIcon aria-hidden />
          </Button>
        ) : null}

        {sidebarCollapsed && showSidebarToggle ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="返回 DSH 对话"
            title="返回 DSH 对话"
            data-slot="research-header-exit-compact"
            onClick={onExit}
          >
            <CornerUpLeftIcon aria-hidden />
          </Button>
        ) : null}

        {lineage ? (
          <nav
            aria-label="会话层级"
            data-slot="research-session-lineage"
            className="flex min-w-0 items-center gap-1.5 text-xs"
          >
            <button
              type="button"
              data-slot="research-lineage-back"
              onClick={() => onReturnToParent?.(lineage.parentSessionId)}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-card/90 px-2.5 text-xs font-medium text-card-foreground shadow-2xs ring-1 ring-sidebar-border/80 outline-none transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-sidebar-ring/50"
            >
              <CornerUpLeftIcon aria-hidden className="size-3.5 text-primary" />
              <span>回总控</span>
            </button>
            <span className="hidden truncate text-muted-foreground @xl/topbar:inline">
              {lineage.parentLabel}
            </span>
            <ChevronRightIcon
              aria-hidden
              className="hidden size-3.5 shrink-0 text-muted-foreground @xl/topbar:inline"
            />
            <span className="truncate font-medium text-sidebar-foreground">
              {lineage.currentLabel}
            </span>
          </nav>
        ) : (
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden
              className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent/80 ring-1 ring-sidebar-border/60"
            >
              <ScreenGlyph screen={screen} />
            </span>
            <span
              data-slot="research-header-topic"
              title={displayTitle}
              className="truncate text-sm font-medium tracking-tight text-sidebar-foreground/95"
            >
              {displayTitle}
            </span>
            {pageCount !== undefined ? (
              <span className="hidden shrink-0 rounded-md bg-sidebar-accent px-1.5 py-0.5 text-xs text-muted-foreground tabular-nums @md/topbar:inline">
                {pageCount}
              </span>
            ) : null}
          </div>
        )}
      </div>

      <div className="flex min-w-0 justify-center">
        {viewOptions && viewOptions.length > 0 ? (
          <div
            role="radiogroup"
            aria-label={viewPillLabel ?? "切换视图模式"}
            data-slot="research-view-pill"
            className="inline-flex h-8 min-w-0 items-center overflow-x-auto rounded-xl bg-sidebar-accent/85 p-0.5 ring-1 ring-sidebar-border/70"
          >
            {viewOptions.map((option) => {
              const selected = resolvedActiveId === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  disabled={option.disabled}
                  aria-checked={selected}
                  onClick={() => onViewChange?.(option.id)}
                  className={cn(
                    "inline-flex h-7 items-center rounded-lg px-3.5 text-xs font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none",
                    option.disabled
                      ? "cursor-not-allowed text-muted-foreground/50"
                      : selected
                        ? "cursor-pointer bg-card text-card-foreground shadow-xs"
                        : "cursor-pointer text-muted-foreground hover:text-sidebar-foreground"
                  )}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      <div className="flex min-w-0 items-center justify-end gap-1.5">
        {headerActions ? (
          <div className="flex min-w-0 items-center gap-1.5">{headerActions}</div>
        ) : null}
        {headerActions && hasRightChrome ? (
          <span
            aria-hidden
            className="mx-0.5 hidden h-4 w-px shrink-0 bg-sidebar-border @lg/topbar:block"
          />
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="xs"
          data-slot="research-topbar-exit"
          onClick={onExit}
        >
          返回 DSH 会话
        </Button>
        {showDetailToggle && !detailOpen ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="展开右侧详情栏"
            title="展开右侧详情栏"
            aria-pressed={false}
            data-slot="research-topbar-detail"
            onClick={() => onDetailOpenChange(true)}
          >
            <PanelRightOpenIcon aria-hidden />
          </Button>
        ) : null}
      </div>
    </header>
  )
}

export { ResearchTopbar }
