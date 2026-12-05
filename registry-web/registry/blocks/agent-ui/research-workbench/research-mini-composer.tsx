"use client"

import * as React from "react"
import {
  ArrowUpIcon,
  LayoutGridIcon,
  Maximize2Icon,
  MicIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"

import type { ResearchMiniComposerProps } from "./research-types"

/**
 * 极简悬浮迷你输入框：画布与全宽详情态下的轻量输入胶囊。
 * 严格控宽、剥离模型/分支/上下文等重型控件，只留四点展开键、单行输入与语音/发送键。
 */
function ResearchMiniComposer({
  placeholder = "Ask anything",
  threadOpen,
  onToggleThread,
  onExpand,
  onSubmit,
  className,
}: ResearchMiniComposerProps) {
  const [value, setValue] = React.useState("")
  const [voiceActive, setVoiceActive] = React.useState(false)
  const canSend = value.trim().length > 0

  function submit() {
    const trimmed = value.trim()
    if (trimmed.length === 0) return
    onSubmit?.(trimmed)
    setValue("")
  }

  return (
    <div
      data-slot="research-mini-composer"
      className={cn(
        "pointer-events-auto flex w-full max-w-[340px] flex-col gap-1.5 rounded-2xl border border-border/80 bg-card/95 p-2 text-card-foreground shadow-lg backdrop-blur-md",
        className
      )}
    >
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          aria-label={threadOpen ? "收起对话浮层" : "展开对话浮层"}
          title={threadOpen ? "收起对话浮层" : "展开对话浮层"}
          aria-expanded={threadOpen}
          data-slot="research-dock-toggle"
          onClick={onToggleThread}
          className={cn(
            "inline-flex size-5 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
            threadOpen && "text-foreground"
          )}
        >
          <LayoutGridIcon aria-hidden className="size-3.5" />
        </button>
        {threadOpen && onExpand ? (
          <button
            type="button"
            aria-label="展开全屏对话"
            title="展开全屏对话"
            onClick={onExpand}
            className="inline-flex h-5 cursor-pointer items-center gap-1 rounded-md px-1.5 text-xs text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
          >
            <Maximize2Icon aria-hidden className="size-3" />
            <span>展开</span>
          </button>
        ) : null}
      </div>

      <div className="flex h-9 items-center gap-2 rounded-xl border border-border/60 bg-background/80 px-3 transition-colors focus-within:border-ring/60 focus-within:ring-2 focus-within:ring-ring/30">
        <input
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault()
              submit()
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          data-slot="research-mini-input"
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
        />
        {canSend ? (
          <button
            type="button"
            aria-label="发送消息"
            title="发送"
            data-slot="research-mini-send"
            onClick={submit}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
          >
            <ArrowUpIcon aria-hidden className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            aria-label={voiceActive ? "停止语音输入（演示）" : "语音输入（演示）"}
            title={voiceActive ? "语音输入（演示）" : "语音输入（演示）"}
            aria-pressed={voiceActive}
            data-slot="research-mini-mic"
            onClick={() => setVoiceActive((current) => !current)}
            className={cn(
              "inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none",
              voiceActive
                ? "bg-primary/15 text-primary"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            )}
          >
            <MicIcon aria-hidden className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  )
}

export { ResearchMiniComposer }
