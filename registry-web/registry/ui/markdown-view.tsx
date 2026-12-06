"use client"

import * as React from "react"
import { lexer, type Token, type Tokens } from "marked"

import {
  displayMathOnly,
  mathAtomIndexOf,
  protectMath,
  protectTableCitationPipes,
  restoreMath,
  type MathAtoms,
} from "@/registry/lib/markdown-source"
import { cn } from "@/registry/lib/utils"
import {
  CitationBadge,
  type CitationAnchorItem,
} from "@/registry/ui/citation-badge"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/registry/ui/code-block"
import { MathTex } from "@/registry/ui/math-tex"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"

/**
 * 只读 Markdown 渲染。
 *
 * 移植文献仓 `src/ui/vendor/zhunxing/markdown/renderer.tsx` 与预览壳 `MarkdownView`：
 * GFM 词法树变成 React 节点，不注入 HTML，远程图片默认关闭，公式走 KaTeX，
 * 支持学术引用角标 `[[cite:anchorId]]`、`[[paper:id|label]]` 与 `werden:` 协议链接。
 */

const INLINE_REF = /\[\[cite:([A-Za-z0-9_.,-]+)\]\]|\[\[paper:([^\]|]+)\|([^\]]*)\]\]/gu
const WERDEN_PROTO = /^werden:(?:paper|anchor|survey|material|node|files)\//i

type MarkdownViewProps = {
  source: string
  /** 为 true 时才加载 http(s) 图片。默认只显示替代文本。 */
  allowRemoteImages?: boolean
  /**
   * 标题视觉层级偏移。0 表示 `#` 仍是 h1。
   * 文献仓右栏预览用 3，让窄栏里的一级标题从 h4 起排。
   */
  headingOffset?: number
  /** 显示「预览 / 源码」切换。源码只读，不改写原文。 */
  sourceToggle?: boolean
  /** 正文内 `[[cite:anchorId]]` 关联的四态原文锚点字典 */
  citations?: Record<string, CitationAnchorItem>
  /** 点击引用角标「对照原文」打开右侧详情栏 */
  onOpenCitation?: (citation: CitationAnchorItem) => void
  /** 点击 `werden:` 协议链接或内联地址芯片 */
  onActivateLink?: (href: string) => void
  className?: string
}

interface RenderOptions {
  allowRemoteImages: boolean
  headingOffset: number
  citations?: Record<string, CitationAnchorItem> | undefined
  onOpenCitation?: ((citation: CitationAnchorItem) => void) | undefined
  onActivateLink?: ((href: string) => void) | undefined
}

function safeHref(href: string | undefined): string | undefined {
  return typeof href === "string" && /^https?:\/\//i.test(href) ? href : undefined
}

function headingLevel(depth: number, offset: number): 1 | 2 | 3 | 4 | 5 | 6 {
  const base = Math.min(Math.max(depth, 1), 6)
  const shifted = Math.min(Math.max(base + offset, 1), 6)
  if (
    shifted === 1 ||
    shifted === 2 ||
    shifted === 3 ||
    shifted === 4 ||
    shifted === 5 ||
    shifted === 6
  ) {
    return shifted
  }
  return 6
}

const HEADING_CLASS: Record<1 | 2 | 3 | 4 | 5 | 6, string> = {
  1: "m-0 text-lg font-semibold tracking-tight text-foreground",
  2: "m-0 text-base font-semibold tracking-tight text-foreground",
  3: "m-0 text-sm font-semibold text-foreground",
  4: "m-0 text-sm font-medium text-foreground",
  5: "m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
  6: "m-0 text-xs font-medium text-muted-foreground",
}

function renderCitationText(
  value: string,
  keyPrefix: string,
  options: RenderOptions
): React.ReactNode {
  const parts: React.ReactNode[] = []
  const source = value
  const expression = new RegExp(INLINE_REF.source, "gu")
  let last = 0
  let match: RegExpExecArray | null
  while ((match = expression.exec(source)) !== null) {
    if (match.index > last) parts.push(source.slice(last, match.index))
    const citeIds = match[1]
    if (citeIds !== undefined) {
      const ids = citeIds
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
      parts.push(
        <React.Fragment key={`${keyPrefix}:cite:${match.index}`}>
          {ids.map((id, subIdx) => {
            const found = options.citations?.[id]
            if (found) {
              return (
                <CitationBadge
                  key={`${id}-${subIdx}`}
                  citation={found}
                  {...(options.onOpenCitation
                    ? { onOpenDetail: options.onOpenCitation }
                    : {})}
                />
              )
            }
            return (
              <span
                key={`${id}-${subIdx}`}
                data-slot="citation-badge-pending"
                className="mx-0.5 inline-flex h-5 items-center rounded-md border border-border/80 bg-muted px-1.5 font-mono text-xs text-muted-foreground"
              >
                [{id}]
              </span>
            )
          })}
        </React.Fragment>
      )
    } else {
      const id = match[2] ?? ""
      const label = match[3] ?? ""
      parts.push(
        <span
          key={`${keyPrefix}:paper:${match.index}`}
          data-slot="markdown-citation"
          title={id}
          className="mx-0.5 inline-flex rounded-md bg-secondary px-1.5 py-0.5 align-baseline text-xs text-secondary-foreground"
        >
          {label || id}
        </span>
      )
    }
    last = match.index + match[0].length
  }
  if (parts.length === 0) return source
  if (last < source.length) parts.push(source.slice(last))
  return parts
}

function renderMathText(
  value: string,
  atoms: MathAtoms,
  keyPrefix: string,
  options: RenderOptions
): React.ReactNode {
  const parts = String(value ?? "").split(new RegExp(`(${atoms.tokenSource})`, "gu"))
  return parts.map((part, index) => {
    const atomIndex = mathAtomIndexOf(part, atoms)
    if (atomIndex !== null) {
      const atom = atoms[atomIndex]
      if (atom !== undefined) {
        return (
          <MathTex
            key={`${keyPrefix}:math:${index}`}
            tex={atom.tex}
            display={atom.display}
          />
        )
      }
    }
    if (part === "") return null
    const restored = restoreMath(part, atoms)
    return (
      <React.Fragment key={`${keyPrefix}:text:${index}`}>
        {renderCitationText(restored, `${keyPrefix}:${index}`, options)}
      </React.Fragment>
    )
  })
}

const HEADING_TAG = {
  1: "h1",
  2: "h2",
  3: "h3",
  4: "h4",
  5: "h5",
  6: "h6",
} as const

function renderToken(
  token: Token,
  key: string,
  atoms: MathAtoms,
  options: RenderOptions
): React.ReactNode {
  switch (token.type) {
    case "space":
    case "def":
      return null
    case "heading": {
      const depth = Math.min(Math.max(token.depth, 1), 6)
      const level = headingLevel(token.depth, options.headingOffset)
      const Tag = HEADING_TAG[level]
      return (
        <Tag
          key={key}
          data-md-depth={options.headingOffset === 0 ? undefined : depth}
          className={HEADING_CLASS[level]}
        >
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </Tag>
      )
    }
    case "paragraph": {
      const only = displayMathOnly(token.text, atoms)
      if (only !== null) {
        return (
          <div key={key} data-slot="markdown-math-paragraph">
            <MathTex tex={only.tex} display />
          </div>
        )
      }
      return (
        <p key={key} className="m-0 leading-relaxed">
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </p>
      )
    }
    case "text":
      return token.tokens ? (
        <React.Fragment key={key}>
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </React.Fragment>
      ) : (
        <React.Fragment key={key}>
          {renderMathText(token.text, atoms, key, options)}
        </React.Fragment>
      )
    case "escape":
      return (
        <React.Fragment key={key}>{restoreMath(token.text, atoms)}</React.Fragment>
      )
    case "strong":
      return (
        <strong key={key} className="font-semibold text-foreground">
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </strong>
      )
    case "em":
      return <em key={key}>{renderTokens(token.tokens ?? [], key, atoms, options)}</em>
    case "del":
      return <del key={key}>{renderTokens(token.tokens ?? [], key, atoms, options)}</del>
    case "codespan": {
      const text = restoreMath(token.text, atoms)
      if (options.onActivateLink && WERDEN_PROTO.test(text)) {
        return (
          <button
            key={key}
            type="button"
            data-slot="thread-link"
            onClick={() => options.onActivateLink?.(text)}
            className="mx-0.5 inline-flex cursor-pointer items-center rounded-md border border-primary/30 bg-primary/8 px-1.5 py-0.5 font-mono text-xs text-primary outline-none transition-colors hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {text}
          </button>
        )
      }
      return (
        <code
          key={key}
          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground"
        >
          {text}
        </code>
      )
    }
    case "br":
      return <br key={key} />
    case "hr":
      return <hr key={key} className="border-border" />
    case "code": {
      const codeText = restoreMath(token.text, atoms)
      const lang = (token.lang || "").trim()
      return (
        <CodeBlock key={key} size="sm" data-slot="markdown-code" data-lang={lang || undefined}>
          <CodeBlockHeader>
            <CodeBlockTitle>{lang || "code"}</CodeBlockTitle>
            <CodeBlockActions>
              <CodeBlockCopyButton value={codeText} />
            </CodeBlockActions>
          </CodeBlockHeader>
          <pre className="m-0 overflow-x-auto p-3 font-mono text-xs leading-relaxed text-foreground">
            <code>{codeText}</code>
          </pre>
        </CodeBlock>
      )
    }
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="m-0 rounded-r-lg border-s-2 border-primary/45 bg-muted/30 py-1.5 ps-3 pe-2 text-muted-foreground"
        >
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </blockquote>
      )
    case "link": {
      const rawHref = typeof token.href === "string" ? token.href : ""
      const children = renderTokens(token.tokens ?? [], key, atoms, options)
      if (rawHref.startsWith("werden:") && options.onActivateLink) {
        return (
          <button
            key={key}
            type="button"
            data-slot="thread-link"
            onClick={() => options.onActivateLink?.(rawHref)}
            className="inline cursor-pointer rounded-sm font-medium text-primary underline underline-offset-2 outline-none hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {children}
          </button>
        )
      }
      const href = safeHref(token.href)
      return href ? (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
        >
          {children}
        </a>
      ) : (
        <span key={key} title={token.href}>
          {children}
        </span>
      )
    }
    case "image": {
      const href = safeHref(token.href)
      const alt = restoreMath(token.text, atoms) || "图片"
      if (options.allowRemoteImages && href !== undefined) {
        return (
          // 远程图只有调用方显式打开才请求，并带 no-referrer。
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={key}
            src={href}
            alt={alt}
            title={token.href}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-auto max-w-full rounded-lg"
          />
        )
      }
      return (
        <span key={key} data-slot="markdown-image" title={token.href} className="text-muted-foreground">
          {alt}
        </span>
      )
    }
    case "list": {
      const items = token.items.map((item: Tokens.ListItem, index: number) => (
        <li
          key={`${key}:${index}`}
          className={item.task ? "list-none" : undefined}
        >
          {renderTokens(item.tokens ?? [], `${key}:${index}`, atoms, options)}
        </li>
      ))
      if (token.ordered) {
        const start =
          typeof token.start === "number" && token.start !== 1 ? token.start : undefined
        return (
          <ol key={key} start={start} className="m-0 list-decimal ps-5">
            {items}
          </ol>
        )
      }
      return (
        <ul key={key} className="m-0 list-disc ps-5">
          {items}
        </ul>
      )
    }
    case "list_item":
      return (
        <React.Fragment key={key}>
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </React.Fragment>
      )
    case "table":
      return (
        <div
          key={key}
          data-slot="markdown-table"
          className="overflow-x-auto rounded-xl border border-border/80 bg-card"
        >
          <table className="w-full border-collapse text-xs">
            <thead className="bg-muted/50">
              <tr>
                {token.header.map((cell: Tokens.TableCell, index: number) => (
                  <th
                    key={`${key}:h:${index}`}
                    className={cn(
                      alignClass(cell.align ?? token.align[index] ?? null),
                      "font-semibold text-foreground"
                    )}
                  >
                    {renderTokens(cell.tokens, `${key}:h:${index}`, atoms, options)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {token.rows.map((row: Tokens.TableCell[], rowIndex: number) => (
                <tr key={`${key}:${rowIndex}`} className="last:[&>td]:border-b-0">
                  {row.map((cell: Tokens.TableCell, index: number) => (
                    <td
                      key={`${key}:${rowIndex}:${index}`}
                      className={alignClass(cell.align ?? token.align[index] ?? null)}
                    >
                      {renderTokens(
                        cell.tokens,
                        `${key}:${rowIndex}:${index}`,
                        atoms,
                        options
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case "checkbox":
      return (
        <input
          key={key}
          type="checkbox"
          checked={token.checked}
          disabled
          readOnly
          aria-label={token.checked ? "已完成" : "未完成"}
          className="me-2 align-middle"
        />
      )
    case "html":
      return (
        <span key={key}>{restoreMath(token.text || token.raw, atoms)}</span>
      )
    default:
      return (
        <span key={key}>{restoreMath(rawOf(token), atoms)}</span>
      )
  }
}

function rawOf(token: Token): string {
  if ("raw" in token && typeof token.raw === "string") return token.raw
  if ("text" in token && typeof token.text === "string") return token.text
  return ""
}

function alignClass(align: "left" | "center" | "right" | null): string {
  const position =
    align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left"
  return cn(
    "border-b border-border px-2 py-1.5 align-top font-normal",
    position
  )
}

function renderTokens(
  tokens: Token[],
  prefix: string,
  atoms: MathAtoms,
  options: RenderOptions
): React.ReactNode[] {
  let offset = 0
  const nodes: React.ReactNode[] = []
  for (const token of tokens) {
    const key = `${prefix}:${offset}:${token.type}`
    offset += "raw" in token && typeof token.raw === "string" ? token.raw.length : 0
    const node = renderToken(token, key, atoms, options)
    if (node !== null && node !== undefined) nodes.push(node)
  }
  return nodes
}

function renderMarkdown(source: string, options: RenderOptions): React.ReactNode {
  const { text, atoms } = protectMath(protectTableCitationPipes(source))
  const tokens = lexer(text, { gfm: true }) as Token[]
  return renderTokens(tokens, "md", atoms, options)
}

function guardLocalLinks(event: React.MouseEvent<HTMLElement>) {
  const target = event.target
  if (!(target instanceof Element)) return
  const anchor = target.closest("a")
  if (!anchor) return
  const href = anchor.getAttribute("href") ?? ""
  if (href === "" || href.startsWith("#")) event.preventDefault()
}

function MarkdownView({
  source,
  allowRemoteImages = false,
  headingOffset = 0,
  sourceToggle = false,
  citations,
  onOpenCitation,
  onActivateLink,
  className,
}: MarkdownViewProps) {
  const [mode, setMode] = React.useState<"preview" | "source">("preview")
  const offset = Number.isFinite(headingOffset) ? Math.trunc(headingOffset) : 0
  const body = React.useMemo(
    () =>
      renderMarkdown(source, {
        allowRemoteImages,
        headingOffset: offset,
        citations,
        onOpenCitation,
        onActivateLink,
      }),
    [allowRemoteImages, citations, offset, onActivateLink, onOpenCitation, source]
  )
  const lineCount = source.split(/\r?\n/u).length
  const empty = source.trim() === ""

  return (
    <div data-slot="markdown-view" className={cn("flex min-w-0 flex-col gap-3", className)}>
      {sourceToggle ? (
        <div className="flex items-center justify-between gap-3">
          <span className="tabular-nums text-xs text-muted-foreground">
            {lineCount.toLocaleString("zh-CN")} 行
          </span>
          <div className="w-36">
            <SegmentedControl
              aria-label="Markdown 显示方式"
              selectedKeys={new Set([mode])}
              onSelectionChange={(keys) => {
                const next = keys.values().next().value
                if (next === "preview" || next === "source") setMode(next)
              }}
            >
              <SegmentedControlItem id="preview">预览</SegmentedControlItem>
              <SegmentedControlItem id="source">源码</SegmentedControlItem>
            </SegmentedControl>
          </div>
        </div>
      ) : null}
      {empty ? (
        <p className="m-0 text-sm text-muted-foreground">没有可渲染的 Markdown。</p>
      ) : mode === "source" && sourceToggle ? (
        <pre
          data-slot="markdown-source"
          className="m-0 overflow-x-auto whitespace-pre-wrap rounded-lg bg-muted/70 p-3 font-mono text-xs text-foreground"
        >
          {source}
        </pre>
      ) : (
        <article
          data-slot="markdown-view-body"
          className="prose-cjk flex min-w-0 flex-col gap-3 text-sm text-foreground"
          onClick={guardLocalLinks}
        >
          {body}
        </article>
      )}
    </div>
  )
}

export type { MarkdownViewProps }
export { MarkdownView }
