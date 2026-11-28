import { codeToHtml } from 'shiki'

/** Build-time highlighting with light + dark themes as CSS variables. */
export function highlight(code: string, lang = 'tsx') {
  return codeToHtml(code.trim(), {
    lang,
    themes: { light: 'github-light', dark: 'github-dark-dimmed' },
    defaultColor: false,
  })
}
