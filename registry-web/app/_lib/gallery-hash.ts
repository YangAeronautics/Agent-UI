/* ============================================================================
 * 画廊深链
 *
 * 静态导出（output: "export"）下没有路由处理器，也不能用 useSearchParams
 * 在服务端读参数，所以锚点只用 fragment，并在客户端 effect 里读取：
 *
 *   #<placementId>      单个展位 / 卡片，例如 #block-composer-takeovers
 *   #group-<groupId>    用途分组，例如 #group-conversation
 *   #slice-<sliceId>    批量画廊切片，例如 /batch/#slice-q1
 *   #card-<assetName>   纯源码资产卡片
 *
 * 写回一律用 history.replaceState（只改 fragment），不会触发页面跳转，
 * 也不会让静态导出的路径多出一层。
 * ============================================================================ */

export type GalleryHashTarget =
  | { kind: "placement"; id: string }
  | { kind: "slice"; id: string }
  | { kind: "group"; id: string }
  | { kind: "card"; id: string }

const PREFIX = {
  slice: "slice-",
  group: "group-",
  card: "card-",
} as const

export function parseGalleryHash(hash: string): GalleryHashTarget | null {
  const raw = hash.replace(/^#/, "").trim()
  if (!raw) return null

  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    // 非法转义时按原样处理，深链不能因为一个 % 就整页报错
    decoded = raw
  }

  if (decoded.startsWith(PREFIX.slice)) {
    return { kind: "slice", id: decoded.slice(PREFIX.slice.length) }
  }
  if (decoded.startsWith(PREFIX.group)) {
    return { kind: "group", id: decoded.slice(PREFIX.group.length) }
  }
  if (decoded.startsWith(PREFIX.card)) {
    return { kind: "card", id: decoded.slice(PREFIX.card.length) }
  }
  return { kind: "placement", id: decoded }
}

export function readGalleryHash(): GalleryHashTarget | null {
  if (typeof window === "undefined") return null
  return parseGalleryHash(window.location.hash)
}

/** 只改 fragment：不新增历史记录，也不触发滚动（滚动由调用方决定） */
export function replaceGalleryHash(fragment: string): void {
  if (typeof window === "undefined") return

  const next = fragment
    ? `#${fragment.replace(/^#/, "")}`
    : `${window.location.pathname}${window.location.search}`

  if (window.location.hash === next || (!fragment && !window.location.hash)) return
  window.history.replaceState(null, "", next)
}

export function scrollToElement(
  id: string,
  behavior: ScrollBehavior = "smooth"
): boolean {
  if (typeof document === "undefined") return false
  const element = document.getElementById(id)
  if (!element) return false
  element.scrollIntoView({ behavior, block: "start" })
  return true
}

/** 相对路径，天然带上 basePath（静态导出部署在子路径时也成立） */
export function batchSliceHref(sliceId: string): string {
  return `batch/#${PREFIX.slice}${sliceId}`
}

export function groupHash(groupId: string): string {
  return `${PREFIX.group}${groupId}`
}

export function placementHash(placementId: string): string {
  return placementId
}
