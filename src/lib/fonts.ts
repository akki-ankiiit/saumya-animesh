/**
 * Load only the optional Abramo Script font used in the invitation. Without the local
 * licensed file, CSS falls back to Corinthia without a failing network request.
 */
const files = import.meta.glob('../assets/fonts-restricted/abramo-script-*.woff', { query: '?url', import: 'default', eager: true }) as Record<string, string>

const MAP: Record<string, { family: string; weight: number }> = {
  'abramo-script-400': { family: 'AbramoO', weight: 400 },
}

export const restrictedFontsAvailable = Object.keys(files).length > 0

export function installRestrictedFonts() {
  const css = Object.entries(files)
    .map(([path, url]) => {
      const key = path.split('/').pop()!.replace('.woff', '')
      const m = MAP[key]
      return m ? `@font-face{font-family:'${m.family}';font-weight:${m.weight};font-style:normal;font-display:swap;src:url('${url}') format('woff')}` : ''
    })
    .join('\n')
  if (!css) return
  const el = document.createElement('style')
  el.dataset.restrictedFonts = '1'
  el.textContent = css
  document.head.appendChild(el)
}
