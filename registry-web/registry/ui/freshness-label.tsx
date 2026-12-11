"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"

export type FreshnessStatus = "fresh" | "stale" | "expired" | "unknown"

export interface FreshnessLabelProps
  extends Omit<React.ComponentProps<"span">, "children"> {
  /** 数据最后观测时间；接受 Date、毫秒时间戳或 ISO 字符串 */
  takenAt: Date | number | string
  /** 固定“当前时间”，SSR 快照与测试用；传入后不再走时钟 */
  now?: Date | number
  /** 超过多少分钟算滞后，默认 15 */
  staleAfterMinutes?: number
  /** 超过多少分钟算超期，默认 60 */
  expiredAfterMinutes?: number
  /** 前缀，默认「更新」 */
  label?: string
  locale?: string
  /** 是否每 refreshMs 重算一次相对时间，默认开启 */
  live?: boolean
  refreshMs?: number
  className?: string
}

const DOT_CLASS: Record<FreshnessStatus, string> = {
  fresh: "bg-success",
  stale: "bg-warning",
  expired: "bg-destructive",
  unknown: "bg-muted-foreground/50",
}

const STATUS_HINT: Record<FreshnessStatus, string> = {
  fresh: "数据为最新",
  stale: "可能滞后",
  expired: "已超期",
  unknown: "更新时间未知",
}

function toMs(value: Date | number | string): number {
  if (value instanceof Date) return value.getTime()
  if (typeof value === "number") return value
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? Number.NaN : parsed
}

function pickUnit(diffMs: number): {
  value: number
  unit: Intl.RelativeTimeFormatUnit
} {
  const seconds = Math.max(0, Math.round(diffMs / 1000))
  if (seconds < 60) return { value: seconds, unit: "second" }

  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return { value: minutes, unit: "minute" }

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { value: hours, unit: "hour" }

  return { value: Math.floor(hours / 24), unit: "day" }
}

/**
 * 数据新鲜度：一块统计到底有多旧，比“最后更新时间”更好扫。
 *
 * 状态点用语义色区分 fresh / stale / expired，阈值由调用方给，
 * 因为配额 5 小时窗口与 30 天账本对“旧”的定义完全不同。
 */
export function FreshnessLabel({
  takenAt,
  now,
  staleAfterMinutes = 15,
  expiredAfterMinutes = 60,
  label = "更新",
  locale = "zh-CN",
  live = true,
  refreshMs = 30_000,
  className,
  ...props
}: FreshnessLabelProps) {
  // 时钟只用来触发重算，值本身在渲染时读取，避免多存一份状态。
  const [, tick] = React.useReducer((count: number) => count + 1, 0)

  React.useEffect(() => {
    if (!live || now !== undefined) return
    const timer = window.setInterval(tick, refreshMs)
    return () => window.clearInterval(timer)
  }, [live, now, refreshMs, tick])

  const takenMs = toMs(takenAt)
  const nowMs = now === undefined ? Date.now() : toMs(now)

  const status: FreshnessStatus = (() => {
    if (!Number.isFinite(takenMs) || !Number.isFinite(nowMs)) return "unknown"
    const ageMinutes = Math.max(0, (nowMs - takenMs) / 60_000)
    if (ageMinutes < staleAfterMinutes) return "fresh"
    if (ageMinutes < expiredAfterMinutes) return "stale"
    return "expired"
  })()

  const relativeText = (() => {
    if (status === "unknown") return "—"
    // 时钟偏移或服务端提前打点会让差值为负，此时显示「刚刚」而不是「0 秒钟前」
    if (nowMs - takenMs <= 0) return "刚刚"
    const { value, unit } = pickUnit(Math.max(0, nowMs - takenMs))
    // numeric: "always" —— 中文的“现在”接在“更新”后面读不通，宁可写“1秒钟前”
    return new Intl.RelativeTimeFormat(locale, { numeric: "always" }).format(
      -value,
      unit
    )
  })()

  return (
    <span
      {...props}
      data-slot="freshness-label"
      data-status={status}
      // 相对时间随客户端时钟变化，服务端渲染的那一次必然可能不同。
      suppressHydrationWarning
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-1.5 text-xs text-muted-foreground",
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", DOT_CLASS[status])}
      />
      <span className="truncate" suppressHydrationWarning>
        {label} {relativeText}
      </span>
      {status === "stale" || status === "expired" ? (
        <span
          className={cn(
            "shrink-0 font-medium",
            status === "expired" ? "text-destructive" : "text-warning"
          )}
        >
          {STATUS_HINT[status]}
        </span>
      ) : null}
      {/* 滞后/超期的提示已经可见，只有最新与未知需要补一句给读屏 */}
      {status === "fresh" || status === "unknown" ? (
        <span className="sr-only">，{STATUS_HINT[status]}</span>
      ) : null}
    </span>
  )
}
