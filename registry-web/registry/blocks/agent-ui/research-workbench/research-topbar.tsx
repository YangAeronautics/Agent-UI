"use client"

import {
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PanelRightOpenIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

import type { ResearchTopbarProps } from "./research-types"

/**
 * 极简一体化外框顶部条：与左栏同底色（`--sidebar`），零分隔线，和左栏拼成 Kimi 式 L 形外框。
 * 左侧只放左栏折叠/展开键（或窄屏菜单键），右侧仅保留演示提示与基础外框操作。
 */
function ResearchTopbar({
  demo,
  sidebarCollapsed,
  detailOpen,
  showDetailToggle,
  onToggleSidebar,
  onDetailOpenChange,
  onExit,
  onOpenNavigation,
  className,
}: ResearchTopbarProps) {
  const SidebarIcon = sidebarCollapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon
  const sidebarLabel = sidebarCollapsed ? "展开左栏" : "收起左栏"

  return (
    <header
      data-slot="research-topbar"
      className={cn(
        "@container/topbar flex h-10 w-full min-w-0 shrink-0 items-center justify-between gap-2 bg-sidebar px-2.5 text-sidebar-foreground",
        className
      )}
    >
      <div className="flex shrink-0 items-center gap-1">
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
        ) : onToggleSidebar ? (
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
      </div>

      <div className="flex min-w-0 items-center gap-1.5">
        {demo ? (
          <>
            <span
              role="status"
              data-slot="research-topbar-demo"
              title="演示数据 · 对话尚未接通 DSH 会话"
              className="hidden max-w-64 truncate rounded-full bg-sidebar-accent/70 px-2.5 py-0.5 text-xs text-muted-foreground @xl/topbar:inline"
            >
              演示数据 · 对话尚未接通 DSH 会话
            </span>
            <span
              role="status"
              aria-label="演示数据 · 对话尚未接通 DSH 会话"
              className="rounded-full bg-sidebar-accent/70 px-2 py-0.5 text-xs text-muted-foreground @xl/topbar:hidden"
            >
              演示
            </span>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              data-slot="research-topbar-exit"
              onClick={onExit}
            >
              返回 DSH 会话
            </Button>
          </>
        ) : null}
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
