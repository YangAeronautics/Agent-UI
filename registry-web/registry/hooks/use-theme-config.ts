"use client"

import * as React from "react"

import type { ThemeSkin } from "@/registry/lib/theme-skins"

export { THEME_PRESETS } from "@/registry/lib/theme-skins"
export type { ThemePreset, ThemeSkin } from "@/registry/lib/theme-skins"

export type ColorMode = "light" | "dark"
export type SpacingDensity = "compact" | "default" | "comfortable"

export interface ThemeConfigState {
  skin: ThemeSkin
  mode: ColorMode
  density: SpacingDensity
}

export const DENSITY_PRESETS: ReadonlyArray<{
  value: SpacingDensity
  label: string
  scale: string
}> = [
  { value: "compact", label: "紧凑", scale: "90%" },
  { value: "default", label: "标准", scale: "100%" },
  { value: "comfortable", label: "舒展", scale: "110%" },
]

const STORAGE_KEY = "my-ui:theme-config"

const DEFAULT_STATE: ThemeConfigState = {
  skin: "studio",
  mode: "light",
  density: "default",
}

function applyDomAttributes(next: ThemeConfigState) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.dataset.theme = next.skin
  root.dataset.density = next.density
  root.classList.toggle("dark", next.mode === "dark")
  root.style.colorScheme = next.mode
}

/**
 * 统一管理多皮肤 (data-theme)、亮暗模式 (.dark) 与动态间距密度 (data-density)
 * 支持多组件间通过自定义事件同步状态，并持久化至 localStorage
 */
export function useThemeConfig() {
  const [config, setConfigState] = React.useState<ThemeConfigState>(DEFAULT_STATE)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ThemeConfigState>
        const merged: ThemeConfigState = {
          skin: parsed.skin ?? DEFAULT_STATE.skin,
          mode:
            parsed.mode ??
            (window.matchMedia("(prefers-color-scheme: dark)").matches
              ? "dark"
              : "light"),
          density: parsed.density ?? DEFAULT_STATE.density,
        }
        setConfigState(merged)
        applyDomAttributes(merged)
      } else {
        const prefersDark = window.matchMedia(
          "(prefers-color-scheme: dark)"
        ).matches
        const initial: ThemeConfigState = {
          ...DEFAULT_STATE,
          mode: prefersDark ? "dark" : "light",
        }
        setConfigState(initial)
        applyDomAttributes(initial)
      }
    } catch {
      applyDomAttributes(DEFAULT_STATE)
    }

    const handleSync = (e: Event) => {
      const detail = (e as CustomEvent<ThemeConfigState>).detail
      if (detail) setConfigState(detail)
    }
    window.addEventListener("my-ui:theme-change", handleSync)
    return () => window.removeEventListener("my-ui:theme-change", handleSync)
  }, [])

  const updateConfig = React.useCallback(
    (patch: Partial<ThemeConfigState>) => {
      setConfigState((prev) => {
        const next = { ...prev, ...patch }
        applyDomAttributes(next)
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
          window.dispatchEvent(
            new CustomEvent("my-ui:theme-change", { detail: next })
          )
        } catch {
          // Ignore storage quota errors
        }
        return next
      })
    },
    []
  )

  return {
    ...config,
    mounted,
    setSkin: (skin: ThemeSkin) => updateConfig({ skin }),
    setMode: (mode: ColorMode) => updateConfig({ mode }),
    toggleMode: () =>
      updateConfig({ mode: config.mode === "dark" ? "light" : "dark" }),
    setDensity: (density: SpacingDensity) => updateConfig({ density }),
    updateConfig,
  }
}
