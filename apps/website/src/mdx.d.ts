// .mdx modules expose an optional `meta` export with the page title/lead
declare module "*.mdx" {
  import type { ComponentType } from "react"
  export const meta: { title: string; lead: string }
  const Content: ComponentType<{ components?: Record<string, unknown> }>
  export default Content
}
