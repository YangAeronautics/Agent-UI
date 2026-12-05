"use client"

import * as React from "react"
import {
  BlocksIcon,
  BotIcon,
  CompassIcon,
  ImagesIcon,
  LogOutIcon,
  MessageSquareIcon,
  MoonIcon,
  MoreHorizontalIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SettingsIcon,
  SunIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/ui/popover"

import type {
  ResearchScreen,
  ResearchSettingsTab,
  ResearchSidebarProps,
} from "./research-types"

interface NavEntry {
  screen: ResearchScreen
  label: string
  icon: LucideIcon
}

/** 左侧栏核心入口（严格按 Agent 工作台模板尺寸与间距，暂不放课题树）。 */
const MAIN_ENTRIES: NavEntry[] = [
  { screen: "home", label: "对话", icon: MessageSquareIcon },
  { screen: "capabilities", label: "智能体", icon: BotIcon },
  { screen: "library", label: "素材库", icon: ImagesIcon },
  { screen: "skills", label: "科研能力库", icon: BlocksIcon },
]

const CHAT_SCREENS: ResearchScreen[] = ["home", "stream", "canvas"]

const USER_STATUSES = [
  { id: "online", label: "在线", dot: "bg-success" },
  { id: "focus", label: "专注科研", dot: "bg-info" },
  { id: "away", label: "离开", dot: "bg-warning" },
] as const

type UserStatusId = (typeof USER_STATUSES)[number]["id"]

/** 与 Agent 工作台模板 SidebarMenuButton (size="sm" / default) 一致的按钮密度。 */
const navRowClass =
  "flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 overflow-hidden rounded-md px-2 text-left text-sm text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none [&>svg]:size-4 [&>svg]:shrink-0"

const activeNavRowClass =
  "bg-sidebar-accent font-medium text-sidebar-accent-foreground"

function isChatScreen(screen: ResearchScreen): boolean {
  return CHAT_SCREENS.includes(screen)
}

function ResearchSidebar({
  collapsed,
  screen,
  userName,
  userRole = "科研工作台",
  colorMode = "light",
  onScreenChange,
  onExit,
  onOpenSettings,
  onColorModeChange,
  onToggleSidebar,
  showHeaderToggle = false,
  className,
}: ResearchSidebarProps) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [status, setStatus] = React.useState<UserStatusId>("online")
  const currentStatus =
    USER_STATUSES.find((item) => item.id === status) ?? USER_STATUSES[0]

  function openSettingsTab(tab: ResearchSettingsTab) {
    setMenuOpen(false)
    if (onOpenSettings) {
      onOpenSettings(tab)
    } else {
      onScreenChange(tab === "profile" ? "profile" : "settings")
    }
  }

  // 折叠态仅在宿主窄轨模式下保留展开键，其余所有图标完全隐藏。
  if (collapsed) {
    return (
      <nav
        data-slot="research-sidebar"
        data-collapsed=""
        aria-label="科研工作台导航（已收起）"
        className={cn(
          "flex h-full min-h-0 w-full min-w-0 flex-col items-center bg-sidebar pt-1 text-sidebar-foreground",
          className
        )}
      >
        {onToggleSidebar ? (
          <button
            type="button"
            aria-label="展开左栏"
            title="展开左栏"
            data-slot="research-sidebar-expand"
            onClick={onToggleSidebar}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
          >
            <PanelLeftOpenIcon aria-hidden className="size-4" />
          </button>
        ) : null}
      </nav>
    )
  }

  return (
    <nav
      data-slot="research-sidebar"
      aria-label="科研工作台导航"
      className={cn(
        "flex h-full min-h-0 w-full min-w-0 flex-col bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      {showHeaderToggle && onToggleSidebar ? (
        <div className="flex h-10 shrink-0 items-center px-2.5">
          <button
            type="button"
            aria-label="收起左栏"
            title="收起左栏"
            data-slot="research-sidebar-collapse"
            onClick={onToggleSidebar}
            className="flex size-8 cursor-pointer items-center justify-center rounded-md text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
          >
            <PanelLeftCloseIcon aria-hidden className="size-4" />
          </button>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-2">
        <ul className="flex w-full min-w-0 flex-col gap-1">
          {MAIN_ENTRIES.map((entry) => {
            const Icon = entry.icon
            const isChat = entry.screen === "home"
            const active = isChat ? isChatScreen(screen) : entry.screen === screen
            return (
              <li key={entry.screen} className="list-none">
                <button
                  type="button"
                  aria-label={entry.label}
                  aria-current={active ? "page" : undefined}
                  title={entry.label}
                  data-slot="research-sidebar-item"
                  data-screen={entry.screen}
                  data-active={active ? "" : undefined}
                  onClick={() => onScreenChange(entry.screen)}
                  className={cn(navRowClass, active && activeNavRowClass)}
                >
                  <Icon aria-hidden />
                  <span className="truncate">{entry.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div
        data-slot="research-sidebar-footer"
        className="shrink-0 p-2"
      >
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="打开用户菜单"
              data-slot="research-sidebar-user-trigger"
              className="flex h-10 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-xl px-2 text-left text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
            >
              <span
                aria-hidden
                className="relative flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-primary-foreground"
                style={{
                  background:
                    "linear-gradient(135deg, var(--chart-1), var(--chart-2), var(--chart-4))",
                }}
              >
                {userName.slice(0, 1)}
                <span
                  className={cn(
                    "absolute right-0 bottom-0 size-2 rounded-full ring-2 ring-sidebar",
                    currentStatus.dot
                  )}
                />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {userName}
              </span>
              <MoreHorizontalIcon
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
              />
            </button>
          </PopoverTrigger>
          <PopoverContent
            side="top"
            align="start"
            sideOffset={8}
            data-slot="research-user-menu"
            className="pointer-events-auto w-60 rounded-2xl border bg-card p-2 text-card-foreground shadow-lg"
          >
            <div className="flex items-center gap-2.5 px-2 py-1.5">
              <span
                aria-hidden
                className="relative flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-primary-foreground"
                style={{
                  background:
                    "linear-gradient(135deg, var(--chart-1), var(--chart-2), var(--chart-4))",
                }}
              >
                {userName.slice(0, 1)}
                <span
                  className={cn(
                    "absolute right-0 bottom-0 size-2 rounded-full ring-2 ring-card",
                    currentStatus.dot
                  )}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{userName}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {userRole}
                </span>
              </span>
            </div>

            <div className="flex flex-wrap gap-1 px-1 py-1.5">
              {USER_STATUSES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={status === item.id}
                  onClick={() => setStatus(item.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
                    status === item.id
                      ? "bg-accent font-medium text-accent-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span className={cn("size-1.5 rounded-full", item.dot)} />
                  {item.label}
                </button>
              ))}
            </div>

            <div className="my-1 h-px bg-border/60" />

            <ul className="flex flex-col gap-0.5">
              <li className="list-none">
                <button
                  type="button"
                  data-slot="research-user-menu-profile"
                  onClick={() => openSettingsTab("profile")}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <UserRoundIcon className="size-4 text-muted-foreground" />
                  <span>AI 贡献档案</span>
                </button>
              </li>
              <li className="list-none">
                <button
                  type="button"
                  data-slot="research-user-menu-settings"
                  onClick={() => openSettingsTab("general")}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <SettingsIcon className="size-4 text-muted-foreground" />
                  <span>设置</span>
                </button>
              </li>
              <li className="list-none">
                <button
                  type="button"
                  data-slot="research-user-menu-onboarding"
                  onClick={() => {
                    setMenuOpen(false)
                    onScreenChange("onboarding")
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <CompassIcon className="size-4 text-muted-foreground" />
                  <span>环境就绪引导</span>
                </button>
              </li>
              {onColorModeChange ? (
                <li className="list-none">
                  <button
                    type="button"
                    data-slot="research-user-menu-mode"
                    onClick={() => {
                      onColorModeChange(colorMode === "dark" ? "light" : "dark")
                      setMenuOpen(false)
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {colorMode === "dark" ? (
                      <SunIcon className="size-4 text-muted-foreground" />
                    ) : (
                      <MoonIcon className="size-4 text-muted-foreground" />
                    )}
                    <span>{colorMode === "dark" ? "切换浅色模式" : "切换深色模式"}</span>
                  </button>
                </li>
              ) : null}
            </ul>

            <div className="my-1 h-px bg-border/60" />

            <button
              type="button"
              data-slot="research-sidebar-exit"
              onClick={() => {
                setMenuOpen(false)
                onExit()
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-destructive outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <LogOutIcon className="size-4" />
              <span>返回 DSH</span>
            </button>
          </PopoverContent>
        </Popover>
      </div>
    </nav>
  )
}

export { ResearchSidebar }
