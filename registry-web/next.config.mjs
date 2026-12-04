/** @type {import('next').NextConfig} */

/**
 * GitHub Pages 部署配置（项目站点：https://<owner>.github.io/<repo>/）
 *
 * `NEXT_PUBLIC_BASE_PATH` 由部署环境注入：
 *   - 本地 dev / 本地 `next build`：留空，站点挂在根路径 http://localhost:3000
 *   - GitHub Actions（Pages）：/Agent-UI，配合 output: "export" 生成纯静态站点
 *
 * 静态导出（output: "export"）要求整个 app 可在构建期预渲染：
 * 本仓库的走廊页面是纯客户端交互组件，无 API Route / ISR / middleware，
 * 因此可直接导出为 out/ 目录，交给 Pages 以静态文件托管。
 *
 * 关于 `_next/` 资产前缀：Next 在设置 basePath 时会自动给静态资源加前缀，
 * 官方文档明确不建议为子路径部署再手工设置 assetPrefix（会重复拼接），
 * 所以这里只设 basePath。
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() || ""

const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // 本地用 127.0.0.1 打开 dev server 时，允许 HMR，否则页面渲染了但点不动
  allowedDevOrigins: ["127.0.0.1"],
  output: "export",
  // Pages 是纯静态托管，Next 图片优化服务不可用
  images: { unoptimized: true },
  // 导出为 /index.html 形式，避免 Pages 对无扩展名路径的 404
  trailingSlash: true,
  basePath: basePath || undefined,
}

export default nextConfig
