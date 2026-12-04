import type { MDXComponents } from 'mdx/types'
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import { Code } from '@/components/code'
import { ElementDemo } from '@/components/demos/element-demo'
import { FormatDemo } from '@/components/demos/format-demo'
import { ShadcnDemo } from '@/components/demos/shadcn-demo'
import { Callout, PropsTable } from '@/components/prose'
import { Link } from '@/i18n/navigation'

function heading(Tag: 'h2' | 'h3') {
  return function Heading({ id, children }: { id?: string; children?: ReactNode }) {
    return (
      <Tag id={id}>
        <a href={`#${id}`} className="anchor">
          {children}
        </a>
      </Tag>
    )
  }
}

type CodeEl = ReactElement<{ className?: string; children?: string; 'data-meta'?: string }>

/** ```tsx title="file.tsx" → highlighted <Code> (meta kept by remark-code-meta). */
function Pre({ children }: { children?: ReactNode }) {
  const el = children as CodeEl
  const lang = el.props.className?.replace('language-', '') ?? 'text'
  const title = /title="([^"]+)"/.exec(el.props['data-meta'] ?? '')?.[1]
  return <Code code={String(el.props.children ?? '')} lang={lang} title={title} />
}

/** Internal links keep the current locale. */
function A({ href = '', children, ...props }: ComponentProps<'a'>) {
  if (href.startsWith('/')) {
    return <Link href={href}>{children}</Link>
  }
  if (href.startsWith('#')) return <a href={href} {...props}>{children}</a>
  return (
    <a href={href} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  )
}

const components: MDXComponents = {
  h2: heading('h2'),
  h3: heading('h3'),
  pre: Pre,
  a: A,
  table: props => (
    <div className="table-wrap">
      <table className="props" {...props} />
    </div>
  ),
  Callout,
  ElementDemo,
  FormatDemo,
  PropsTable,
  ShadcnDemo,
}

export function useMDXComponents(overrides: MDXComponents): MDXComponents {
  return { ...components, ...overrides }
}
