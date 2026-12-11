import * as React from "react"

import { getAgentBrand, type AgentBrand } from "@/registry/lib/agent-brands"
import { cn } from "@/registry/lib/utils"
import { AgentMark, type AgentMarkSize } from "@/registry/ui/agent-mark"

export interface AgentLogoStackProps
  extends Omit<React.ComponentProps<"div">, "children"> {
  brands: readonly AgentBrand[]
  /** 最多画几个标记，超出折成 +N */
  max?: number
  size?: AgentMarkSize
  /** 无障碍名称；缺省列出全部被折叠的名字 */
  label?: string
  /** 标记之间是否留白边（叠在图片上时关掉） */
  ring?: boolean
}

/**
 * 重叠标记组：一行里交代「这条会话经过了哪些客户端」。
 * 折叠数用同一个尺寸的圆片承载，视觉上仍是标记序列的一部分。
 */
export function AgentLogoStack({
  brands,
  max = 4,
  size = "sm",
  label,
  ring = true,
  className,
  ...props
}: AgentLogoStackProps) {
  const limit = Math.max(1, max)
  const shown = brands.slice(0, limit)
  const hidden = brands.slice(limit)
  const names = brands.map((brand) => getAgentBrand(brand).name)
  const accessibleName =
    label ??
    (names.length === 0
      ? "没有客户端"
      : names.length === 1
        ? names[0]
        : `${names.slice(0, limit).join("、")}${hidden.length > 0 ? ` 等 ${names.length} 个客户端` : ""}`)

  if (brands.length === 0) {
    return (
      <div
        {...props}
        data-slot="agent-logo-stack"
        data-empty="true"
        aria-hidden="true"
        className={cn("inline-flex items-center text-xs text-muted-foreground", className)}
      >
        —
      </div>
    )
  }

  return (
    <div
      {...props}
      data-slot="agent-logo-stack"
      role="img"
      aria-label={accessibleName}
      className={cn("inline-flex items-center", className)}
    >
      <div className="flex items-center -space-x-1.5">
        {shown.map((brand, index) => (
          <AgentMark
            key={`${getAgentBrand(brand).id}-${index}`}
            brand={brand}
            size={size}
            decorative
            className={cn(
              "relative",
              ring && "rounded-md bg-card ring-2 ring-card"
            )}
          />
        ))}

        {hidden.length > 0 ? (
          <span
            aria-hidden="true"
            title={hidden.map((brand) => getAgentBrand(brand).name).join("、")}
            className={cn(
              "relative inline-flex items-center justify-center rounded-full bg-muted font-medium text-muted-foreground tabular-nums",
              ring && "ring-2 ring-card",
              size === "xs" && "size-5 text-xs",
              size === "sm" && "size-6 text-xs",
              size === "md" && "size-8 text-xs",
              size === "lg" && "size-10 text-sm",
              size === "xl" && "size-14 text-base"
            )}
          >
            +{hidden.length}
          </span>
        ) : null}
      </div>
    </div>
  )
}
