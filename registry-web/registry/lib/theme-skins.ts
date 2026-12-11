/**
 * 皮肤清单的纯数据模块（无 "use client"）。
 * 供客户端 Hook、主题面板与服务端预览页共同读取，避免跨客户端边界取数组。
 */
export type ThemeSkin =
  | "studio"
  | "aurora"
  | "ocean"
  | "forest"
  | "ember"
  | "sakura"
  | "carbon"
  | "caffeine"
  | "mono"

export interface ThemePreset {
  value: ThemeSkin
  label: string
  description: string
}

export const THEME_PRESETS: ReadonlyArray<ThemePreset> = [
  {
    value: "studio",
    label: "Studio",
    description: "高对比旗舰工作台（极简黑白 + 靛蓝微光）",
  },
  {
    value: "aurora",
    label: "Aurora",
    description: "冷紫极光与青色辉光（AI 创作与实验台）",
  },
  {
    value: "ocean",
    label: "Ocean",
    description: "深海青与数据蓝（看板、监控与基础设施）",
  },
  {
    value: "forest",
    label: "Forest",
    description: "松林苔原沉静绿（知识库与长文研究）",
  },
  {
    value: "ember",
    label: "Ember",
    description: "陶土与落日琥珀（营销与品牌叙事）",
  },
  {
    value: "sakura",
    label: "Sakura",
    description: "樱粉雾面与圆润曲线（消费级轻应用）",
  },
  {
    value: "carbon",
    label: "Carbon",
    description: "黑曜石与香槟金（高端订阅与旗舰展示）",
  },
  {
    value: "caffeine",
    label: "Caffeine",
    description: "暖咖纸感护眼（适合长文阅读与深度对话）",
  },
  {
    value: "mono",
    label: "Mono",
    description: "零阴影极客终端（全等宽字体 + 扁平线框）",
  },
]
