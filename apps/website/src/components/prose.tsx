import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

export function DocHeader({ title, lead }: { title: string; lead: ReactNode }) {
  return (
    <header className="doc-header">
      <h1>{title}</h1>
      <p className="lead">{lead}</p>
    </header>
  )
}

export interface PropRow {
  name: string
  type: string
  default?: string
  description: ReactNode
}

export function PropsTable({ rows }: { rows: PropRow[] }) {
  const t = useTranslations('docs')
  return (
    <div className="table-wrap">
      <table className="props">
        <thead>
          <tr>
            <th>{t('prop')}</th>
            <th>{t('type')}</th>
            <th>{t('default')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.name}>
              <td>
                <code className="prop-name">{r.name}</code>
                <div className="prop-desc">{r.description}</div>
              </td>
              <td>
                <code>{r.type}</code>
              </td>
              <td>{r.default ? <code>{r.default}</code> : <span className="muted">—</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Callout({ children, tone = 'note' }: { children: ReactNode; tone?: 'note' | 'warn' }) {
  return <div className={`callout ${tone}`}>{children}</div>
}
