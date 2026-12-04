import type { Metadata } from "next"

import { ResearchDemo } from "./research-demo"

export const metadata: Metadata = {
  title: "Prism · 科研智能体",
  description:
    "用本库组件搭的科研智能体演示。布局参照 Kimi 工作台：居中输入、同色侧栏、底部案例走廊，以及任务与成品分屏。",
}

export default function ResearchPage() {
  return <ResearchDemo />
}
