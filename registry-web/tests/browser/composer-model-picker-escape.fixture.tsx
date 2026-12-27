/**
 * 真实浏览器夹具（W590）：只挂真实 ComposerModelPicker + PortalContainerProvider，
 * 供 tests/browser/composer-model-picker-escape.py 用真实键盘事件驱动。
 * 数据为 DSH 目录形状的测试数据；不参与线上渲染。
 */
import * as React from "react"
import { createRoot } from "react-dom/client"
import { PortalContainerProvider } from "@/registry/ui/portal-container"
import {
  ComposerModelPicker,
  type ComposerModelProvider,
} from "@/registry/blocks/agent-ui/composer-panel"

const PROVIDERS: ComposerModelProvider[] = [
  {
    id: "deepseek-account",
    name: "DeepSeek 账号",
    models: [
      { id: '["deepseek-account","deepseek-v4"]', name: "DeepSeek V4" },
      {
        id: '["deepseek-account","deepseek-r1"]',
        name: "DeepSeek R1",
        reasoning: {
          efforts: [
            { id: "low", name: "低" },
            { id: "high", name: "高" },
          ],
          defaultEffort: "low",
        },
      },
    ],
  },
  {
    id: "relay",
    name: "Relay",
    models: [
      { id: '["relay","astra"]', name: "GPT-6.2 Astra" },
      { id: '["relay","opus"]', name: "Claude Opus 5.5" },
    ],
  },
]

function App() {
  const [portalEl, setPortalEl] = React.useState<HTMLDivElement | null>(null)
  return (
    <div
      data-werden-ui=""
      data-theme="studio"
      data-density="standard"
      style={{ position: "relative", minHeight: "100vh", padding: "24px", boxSizing: "border-box" }}
    >
      <PortalContainerProvider container={portalEl}>
        <div style={{ display: "flex", height: "70vh", alignItems: "flex-end", justifyContent: "flex-end" }}>
          <ComposerModelPicker
            providers={PROVIDERS}
            modelId={'["deepseek-account","deepseek-v4"]'}
            catalogMode
            onModelChange={() => {}}
            onReasoningEffortChange={() => {}}
          />
        </div>
        <div
          ref={setPortalEl}
          data-werden-portal=""
          className="pointer-events-none absolute inset-0 z-40"
          style={{ position: "absolute", inset: 0, zIndex: 40, pointerEvents: "none" }}
        />
      </PortalContainerProvider>
    </div>
  )
}

const rootEl = document.getElementById("root")
if (rootEl) createRoot(rootEl).render(<App />)
