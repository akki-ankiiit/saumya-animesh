/**
 * Loads the original's commercial fonts if (and only if) their files exist in src/assets/fonts-restricted/.
 * That folder is git-ignored: Roxborough CF (Connary Fagen), Abramo Script (PeachCreme) and two Monotype / Modular Infotech
 * fonts are third-party commercial software and need their own web licence before publishing. Without the files the
 * CSS fallbacks (Italiana, Corinthia, Cormorant Garamond, Lora) are used and no failing request is made.
 */
const files = import.meta.glob('../assets/fonts-restricted/*.woff', { query: '?url', import: 'default', eager: true }) as Record<string, string>

const MAP: Record<string, { family: string; weight: number }> = {
  'abramo-script-400': { family: 'AbramoO', weight: 400 },
  'roxborough-cf-400': { family: 'RoxboroughO', weight: 400 },
  'monotype-sans-400': { family: 'MonoSansO', weight: 400 },
  'monotype-sans-800': { family: 'MonoSansO', weight: 800 },
  'modular-body-400': { family: 'BodyO', weight: 400 },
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
