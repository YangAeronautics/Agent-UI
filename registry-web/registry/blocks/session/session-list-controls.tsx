"use client"

import * as React from "react"
import { SearchIcon, XIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/registry/ui/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui/select"

export type SessionRange = "active" | "recent" | "all"

export interface SessionListFilterValue {
  query: string
  /** 客户端来源，`all` 表示不限 */
  source: string
  range: SessionRange
  /** 项目，`all` 表示不限 */
  project: string
}

export interface SessionFilterOption {
  value: string
  label: string
}

export interface SessionListControlsProps
  extends Omit<React.ComponentProps<"div">, "children" | "onChange"> {
  value: SessionListFilterValue
  onChange: (next: SessionListFilterValue) => void
  /** 可选来源；不传时只显示搜索/范围/项目 */
  sources?: SessionFilterOption[]
  /** 可选项目，通常由会话数据去重得到 */
  projects?: SessionFilterOption[]
  /** 清空筛选，提供后才显示重置按钮 */
  onReset?: () => void
  /** 命中数量提示，如「18 个会话」 */
  resultLabel?: string
  /** 默认时间范围；用来判断「是否已被用户改动」，缺省视为 all */
  defaultRange?: SessionRange
  /** 禁用全部控件（例如底层请求未就绪） */
  disabled?: boolean
}

const RANGE_OPTIONS: Array<{ value: SessionRange; label: string }> = [
  { value: "active", label: "进行中" },
  { value: "recent", label: "最近" },
  { value: "all", label: "全部" },
]

export const SESSION_SOURCE_OPTIONS: SessionFilterOption[] = [
  { value: "claude-code", label: "Claude Code" },
  { value: "codex", label: "Codex" },
  { value: "cursor", label: "Cursor" },
  { value: "opencode", label: "OpenCode" },
]

const ALL = "all"

/**
 * 会话筛选栏：完全受控，不持有任何内部状态，
 * 便于把筛选写进 URL、跨会话恢复，或在 Agent 侧统一编排。
 */
export function SessionListControls({
  value,
  onChange,
  sources = SESSION_SOURCE_OPTIONS,
  projects = [],
  onReset,
  resultLabel,
  defaultRange = "all",
  disabled = false,
  className,
  ...props
}: SessionListControlsProps) {
  const patch = React.useCallback(
    (next: Partial<SessionListFilterValue>) => onChange({ ...value, ...next }),
    [onChange, value]
  )

  const dirty =
    value.query.trim().length > 0 ||
    value.source !== ALL ||
    value.project !== ALL ||
    value.range !== defaultRange

  return (
    <div
      {...props}
      data-slot="block-session-list-controls"
      aria-label="会话筛选"
      className={cn(
        "@container/controls flex w-full min-w-0 flex-col gap-2",
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-2 @lg/controls:flex-row @lg/controls:items-center">
        <InputGroup className="h-8">
          <InputGroupAddon align="inline-start">
            <SearchIcon aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={value.query}
            disabled={disabled}
            placeholder="搜索标题、项目或模型…"
            aria-label="搜索会话"
            onChange={(event) => patch({ query: event.target.value })}
            className="[&::-webkit-search-cancel-button]:appearance-none"
          />
          {value.query ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-xs"
                aria-label="清空搜索"
                disabled={disabled}
                onClick={() => patch({ query: "" })}
              >
                <XIcon aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>

        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="会话时间范围"
            className="flex shrink-0 items-center rounded-md border border-border bg-muted/40 p-0.5"
          >
            {RANGE_OPTIONS.map((option) => {
              const selected = value.range === option.value
              return (
                <Button
                  key={option.value}
                  type="button"
                  size="xs"
                  variant={selected ? "secondary" : "ghost"}
                  aria-pressed={selected}
                  disabled={disabled}
                  onClick={() => patch({ range: option.value })}
                >
                  {option.label}
                </Button>
              )
            })}
          </div>

          {sources.length > 0 ? (
            <Select
              value={value.source}
              disabled={disabled}
              onValueChange={(next) => patch({ source: next })}
            >
              <SelectTrigger
                size="sm"
                aria-label="按来源筛选"
                className="min-w-[7.5rem]"
              >
                <SelectValue placeholder="全部来源" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>全部来源</SelectItem>
                {sources.map((source) => (
                  <SelectItem key={source.value} value={source.value}>{source.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          {projects.length > 0 ? (
            <Select
              value={value.project}
              disabled={disabled}
              onValueChange={(next) => patch({ project: next })}
            >
              <SelectTrigger
                size="sm"
                aria-label="按项目筛选"
                className="min-w-[7.5rem] max-w-[12rem]"
              >
                <SelectValue placeholder="全部项目" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>全部项目</SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project.value} value={project.value}>{project.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>
      </div>

      {resultLabel || (dirty && onReset) ? (
        <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="truncate tabular-nums">{resultLabel}</span>
          {dirty && onReset ? (
            <Button
              type="button"
              size="xs"
              variant="link"
              disabled={disabled}
              onClick={onReset}
              className="shrink-0"
            >
              重置筛选
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
