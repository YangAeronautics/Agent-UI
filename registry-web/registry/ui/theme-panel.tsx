"use client"

import * as React from "react"
import { PaletteIcon, RotateCcwIcon } from "lucide-react"

import {
  DENSITY_PRESETS,
  THEME_PRESETS,
  useThemeConfig,
  type ColorMode,
  type SpacingDensity,
  type ThemeSkin,
} from "@/registry/hooks/use-theme-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

const MODES: Array<{ id: ColorMode; label: string; hint: string }> = [
  { id: "light", label: "浅色", hint: "纸面" },
  { id: "dark", label: "深色", hint: "夜间" },
]

interface ThemePanelBaseProps {
  className?: string
  embedded?: boolean
}

interface ThemePanelControlledProps extends ThemePanelBaseProps {
  skin: ThemeSkin
  colorMode: ColorMode
  density: SpacingDensity
  onSkinChange: (skin: ThemeSkin) => void
  onColorModeChange: (mode: ColorMode) => void
  onDensityChange: (density: SpacingDensity) => void
}

interface ThemePanelUncontrolledProps extends ThemePanelBaseProps {
  skin?: undefined
  colorMode?: undefined
  density?: undefined
  onSkinChange?: undefined
  onColorModeChange?: undefined
  onDensityChange?: undefined
}

export type ThemePanelProps =
  | ThemePanelControlledProps
  | ThemePanelUncontrolledProps

function isControlled(
  props: ThemePanelProps
): props is ThemePanelControlledProps {
  return (
    props.skin !== undefined &&
    props.colorMode !== undefined &&
    props.density !== undefined &&
    props.onSkinChange !== undefined &&
    props.onColorModeChange !== undefined &&
    props.onDensityChange !== undefined
  )
}

interface ThemePanelViewProps extends ThemePanelBaseProps {
  skin: ThemeSkin
  mode: ColorMode
  density: SpacingDensity
  note: string | null
  onApply: (patch: {
    mode?: ColorMode
    skin?: ThemeSkin
    density?: SpacingDensity
  }) => void
}

export function ThemePanel(props: ThemePanelProps) {
  if (isControlled(props)) {
    return <ControlledThemePanel {...props} />
  }
  return (
    <GlobalThemePanel
      {...(props.className === undefined ? {} : { className: props.className })}
      {...(props.embedded === undefined ? {} : { embedded: props.embedded })}
    />
  )
}

function ControlledThemePanel({
  skin,
  colorMode,
  density,
  onSkinChange,
  onColorModeChange,
  onDensityChange,
  className,
  embedded,
}: ThemePanelControlledProps) {
  function apply(patch: {
    mode?: ColorMode
    skin?: ThemeSkin
    density?: SpacingDensity
  }) {
    if (patch.mode !== undefined) onColorModeChange(patch.mode)
    if (patch.skin !== undefined) onSkinChange(patch.skin)
    if (patch.density !== undefined) onDensityChange(patch.density)
  }

  return (
    <ThemePanelView
      skin={skin}
      mode={colorMode}
      density={density}
      note={null}
      onApply={apply}
      {...(className === undefined ? {} : { className })}
      {...(embedded === undefined ? {} : { embedded })}
    />
  )
}

function GlobalThemePanel({ className, embedded }: ThemePanelBaseProps) {
  const theme = useThemeConfig()
  const [saved, setSaved] = React.useState<string | null>(null)

  function apply(patch: {
    mode?: ColorMode
    skin?: ThemeSkin
    density?: SpacingDensity
  }) {
    theme.updateConfig(patch)
    setSaved("已应用到整个走廊")
  }

  return (
    <ThemePanelView
      skin={theme.skin}
      mode={theme.mode}
      density={theme.density}
      note={saved}
      onApply={apply}
      {...(className === undefined ? {} : { className })}
      {...(embedded === undefined ? {} : { embedded })}
    />
  )
}

function ThemePanelView({
  className,
  embedded = false,
  skin,
  mode: currentMode,
  density,
  note,
  onApply: apply,
}: ThemePanelViewProps) {
  return (
    <div
      data-slot="theme-panel"
      className={cn(
        "mx-auto flex w-full max-w-lg flex-col gap-5 rounded-2xl bg-card p-5",
        embedded ? "max-w-none" : "border",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <PaletteIcon className="size-4 text-muted-foreground" />
          <div>
            <h2 className="text-base font-semibold">主题</h2>
            <p className="text-xs text-muted-foreground">外观、皮肤和密度会马上生效。</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => apply({ mode: "light", skin: "studio", density: "default" })}
        >
          <RotateCcwIcon />
          重置
        </Button>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs text-muted-foreground">外观</legend>
        <div className="grid grid-cols-2 gap-2">
          {MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              aria-pressed={currentMode === mode.id}
              onClick={() => apply({ mode: mode.id })}
              className={cn(
                "flex flex-col gap-2 rounded-xl border p-3 text-left",
                currentMode === mode.id ? "border-ring bg-accent" : "bg-background"
              )}
            >
              <span
                className={cn(
                  "h-10 rounded-md border",
                  mode.id === "dark" ? "bg-foreground/80" : "bg-background"
                )}
              />
              <span className="text-sm font-medium">{mode.label}</span>
              <span className="text-xs text-muted-foreground">{mode.hint}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs text-muted-foreground">皮肤</legend>
        <div className="flex flex-col gap-1">
          {THEME_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              aria-pressed={skin === preset.value}
              onClick={() => apply({ skin: preset.value })}
              className={cn(
                "flex items-start gap-2.5 rounded-lg px-3 py-2 text-left",
                skin === preset.value ? "bg-accent" : "hover:bg-muted"
              )}
            >
              <span
                data-theme={preset.value}
                aria-hidden
                className="mt-0.5 flex shrink-0 items-center gap-0.5 rounded-full border p-1"
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--primary)" }}
                />
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--chart-3)" }}
                />
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: "var(--glow)" }}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{preset.label}</span>
                <span className="block text-xs text-muted-foreground">
                  {preset.description}
                </span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-xs text-muted-foreground">密度</legend>
        <div className="flex flex-wrap gap-2">
          {DENSITY_PRESETS.map((preset) => (
            <Button
              key={preset.value}
              variant={density === preset.value ? "secondary" : "outline"}
              size="sm"
              onClick={() => apply({ density: preset.value })}
            >
              {preset.label}
              <span className="text-xs text-muted-foreground">{preset.scale}</span>
            </Button>
          ))}
        </div>
      </fieldset>
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </div>
  )
}
