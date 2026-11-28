/**
 * Keeps the fenced code "meta" (```tsx title="file.tsx") on the <code>
 * element as data-meta, so the <pre> component can render a title.
 */
export default function remarkCodeMeta() {
  return tree => {
    const walk = node => {
      if (node.type === 'code' && node.meta) {
        node.data ??= {}
        node.data.hProperties = { ...node.data.hProperties, 'data-meta': node.meta }
      }
      node.children?.forEach(walk)
    }
    walk(tree)
  }
}
