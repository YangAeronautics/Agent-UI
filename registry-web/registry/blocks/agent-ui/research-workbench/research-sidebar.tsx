"use client"

import * as React from "react"
import {
  BlocksIcon,
  BotIcon,
  CompassIcon,
  CornerUpLeftIcon,
  FlaskConicalIcon,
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

/** 左侧栏四个核心入口（与 L 形外框顶栏同底色无缝衔接，不放课题树）。 */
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

function isChatScreen(screen: ResearchScreen): boolean {
  return CHAT_SCREENS.includes(screen)
}

function ResearchSidebar({
  ingest,
  collapsed,
  screen,
  userName,
  userRole = "科研工作台",
  colorMode = "system",
  resolvedColorMode,
  diagnosticsDegraded = false,
  onScreenChange,
  onExit,
  onOpenSettings,
  onColorModeChange,
  onToggleSidebar,
  showHeaderToggle = false,
  hideCollapseButton = false,
  className,
}: ResearchSidebarProps) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [status, setStatus] = React.useState<UserStatusId>("online")
  const currentStatus =
    USER_STATUSES.find((item) => item.id === status) ?? USER_STATUSES[0]
  // `system` has no toggle direction of its own; resolve it to the host's current palette.
  const effectiveMode = resolvedColorMode ?? (colorMode === "dark" ? "dark" : "light")

  function openSettingsTab(tab: ResearchSettingsTab) {
    setMenuOpen(false)
    if (onOpenSettings) {
      onOpenSettings(tab)
    } else {
      onScreenChange(tab === "profile" ? "profile" : "settings")
    }
  }

  // 折叠态（宿主 56px 窄轨）：顶部 48px 与 L 形外框顶栏同基线对齐，左下角常驻返回出口。
  if (collapsed) {
    return (
      <nav
        data-slot="research-sidebar"
        data-collapsed=""
        aria-label="科研工作台导航（已收起）"
        className={cn(
          "flex h-full min-h-0 w-full min-w-0 flex-col items-center justify-between bg-sidebar pb-2.5 text-sidebar-foreground select-none",
          className
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-center">
          {onToggleSidebar ? (
            <button
              type="button"
              aria-label="展开左栏"
              title="展开左栏"
              data-slot="research-sidebar-expand"
              onClick={onToggleSidebar}
              className="flex size-8 cursor-pointer items-center justify-center rounded-xl text-sidebar-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
            >
              <PanelLeftOpenIcon aria-hidden className="size-4" />
            </button>
          ) : null}
        </div>
        <button
          type="button"
          aria-label="返回 DSH"
          title="返回 DSH 对话"
          data-slot="research-sidebar-exit"
          onClick={onExit}
          className="flex size-8 cursor-pointer items-center justify-center rounded-xl text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
        >
          <CornerUpLeftIcon aria-hidden className="size-4" />
        </button>
      </nav>
    )
  }

  return (
    <nav
      data-slot="research-sidebar"
      aria-label="科研工作台导航"
      className={cn(
        "flex h-full min-h-0 w-full min-w-0 flex-col bg-sidebar text-sidebar-foreground select-none",
        className
      )}
    >
      {showHeaderToggle ? (
        <div className="flex h-11 shrink-0 items-center justify-between gap-2 px-3.5 pt-1">
          <span className="flex min-w-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-sidebar-foreground">
            <span
              aria-hidden
              className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs"
            >
              <FlaskConicalIcon className="size-3.5" />
            </span>
            <span className="truncate">科研工作台</span>
          </span>
          {onToggleSidebar && !hideCollapseButton ? (
            <button
              type="button"
              aria-label="收起左栏"
              title="收起左栏"
              data-slot="research-sidebar-collapse"
              onClick={onToggleSidebar}
              className="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
            >
              <PanelLeftCloseIcon aria-hidden className="size-4" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 py-2">
        <ul className="flex w-full min-w-0 flex-col gap-1">
          {MAIN_ENTRIES.map((entry) => {
            const Icon = entry.icon
            const isChat = entry.screen === "home"
            const active = isChat ? isChatScreen(screen) : entry.screen === screen
            return (
              <li key={entry.screen} className="list-none">
                <button
                  type="button"
                  aria-label={entry.screen === "library" && ingest?.running ? `${entry.label}，已完成 ${ingest.done}/${ingest.total}` : entry.label}
                  aria-current={active ? "page" : undefined}
                  title={entry.label}
                  data-slot="research-sidebar-item"
                  data-screen={entry.screen}
                  data-active={active ? "" : undefined}
                  onClick={() => onScreenChange(entry.screen)}
                  className={cn(
                    "group flex h-10 w-full min-w-0 cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl px-2.5 text-left text-sm outline-none transition-all focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none",
                    active
                      ? "bg-card/95 font-medium text-card-foreground shadow-xs ring-1 ring-sidebar-border/85 dark:bg-sidebar-accent dark:text-sidebar-accent-foreground"
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-6.5 shrink-0 items-center justify-center rounded-lg transition-colors motion-reduce:transition-none",
                      active
                        ? "bg-primary/12 text-primary dark:bg-primary/20"
                        : "bg-sidebar-accent/65 text-muted-foreground group-hover:bg-sidebar-accent group-hover:text-sidebar-foreground"
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="truncate">{entry.label}</span>
                  {entry.screen === "library" && ingest?.running ? <span data-slot="ingest-nav-indicator" className="ml-auto flex items-center gap-1 text-xs tabular-nums"><span aria-hidden className="size-3 rounded-full border border-primary border-r-transparent motion-safe:animate-spin"/>{ingest.done}/{ingest.total}</span> : active ? (
                    <span
                      aria-hidden
                      className="ml-auto size-1.5 shrink-0 rounded-full bg-primary/80"
                    />
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <div
        data-slot="research-sidebar-footer"
        className="flex shrink-0 flex-col gap-1.5 px-2.5 pt-1 pb-2.5"
      >
        <button
          type="button"
          aria-label="返回 DSH"
          data-slot="research-sidebar-exit"
          onClick={onExit}
          className="flex h-8 w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-left text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent/75 hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
        >
          <CornerUpLeftIcon aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">返回 DSH 对话</span>
        </button>

        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="打开用户菜单"
              data-slot="research-sidebar-user-trigger"
              className="flex h-11 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-2xl bg-sidebar-accent/55 px-2.5 text-left text-sidebar-foreground ring-1 ring-sidebar-border/65 outline-none transition-colors hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring/50 motion-reduce:transition-none"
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
              <span className="hidden max-w-20 shrink-0 truncate rounded-md bg-card/75 px-1.5 py-0.5 text-xs text-muted-foreground ring-1 ring-sidebar-border/60 dark:bg-background/60">
                {userRole}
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
                  onClick={() => openSettingsTab("workflow")}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <SettingsIcon className="size-4 text-muted-foreground" />
                  <span>设置</span>
                </button>
              </li>
              <li className="list-none">
                <button
                  type="button"
                  data-slot="research-user-menu-environment"
                  onClick={() => openSettingsTab("storage")}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <CompassIcon className="size-4 text-muted-foreground" />
                  <span className="flex-1">环境就绪检查</span>
                  {diagnosticsDegraded ? (
                    <span aria-hidden className="size-1.5 rounded-full bg-warning" />
                  ) : null}
                </button>
              </li>
              {onColorModeChange ? (
                <li className="list-none">
                  <button
                    type="button"
                    data-slot="research-user-menu-mode"
                    onClick={() => {
                      onColorModeChange(effectiveMode === "dark" ? "light" : "dark")
                      setMenuOpen(false)
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {effectiveMode === "dark" ? (
                      <SunIcon className="size-4 text-muted-foreground" />
                    ) : (
                      <MoonIcon className="size-4 text-muted-foreground" />
                    )}
                    <span>
                      {effectiveMode === "dark" ? "切换浅色模式" : "切换深色模式"}
                      {colorMode === "system" ? "（当前跟随宿主）" : ""}
                    </span>
                  </button>
                </li>
              ) : null}
            </ul>

            <div className="my-1 h-px bg-border/60" />

            <button
              type="button"
              data-slot="research-user-menu-exit"
              onClick={() => {
                setMenuOpen(false)
                onExit()
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-destructive outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <LogOutIcon className="size-4" />
              <span>返回 DSH 对话</span>
            </button>
          </PopoverContent>
        </Popover>
      </div>
    </nav>
  )
}

export { ResearchSidebar }
