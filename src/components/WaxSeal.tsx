import { wedding } from '../data/wedding'

/** Hidden SVG filters shared by every seal. Rendered once in App. */
export function SealDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="mono-raised" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="0.28" result="b" />
          <feSpecularLighting in="b" surfaceScale="2.4" specularConstant="1.05" specularExponent="16" lightingColor="#ffd8cc" result="sp">
            <feDistantLight azimuth="225" elevation="50" />
          </feSpecularLighting>
          <feComposite in="sp" in2="SourceAlpha" operator="in" result="hi" />
          <feOffset in="SourceAlpha" dx="0.45" dy="0.65" result="o" />
          <feGaussianBlur in="o" stdDeviation="0.38" result="os" />
          <feFlood floodColor="#14000a" floodOpacity="0.75" />
          <feComposite in2="os" operator="in" result="shadow" />
          <feFlood floodColor="#8a2036" result="fc" />
          <feComposite in="fc" in2="SourceAlpha" operator="in" result="face" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="face" />
            <feMergeNode in="hi" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  )
}

/** Wax seal: a Blender-rendered blank seal plus a live, lit monogram so the initials stay configurable. */
export function WaxSeal({ className = '' }: { className?: string }) {
  const { partnerOne, partnerTwo, joiner } = wedding.couple
  return (
    <span className={`seal ${className}`} aria-hidden="true">
      <img src="/assets/stationery/wax-seal.webp" srcSet="/assets/stationery/wax-seal-sm.webp 420w, /assets/stationery/wax-seal.webp 800w" sizes="(max-width: 600px) 420px, 800px" alt="" width={800} height={800} decoding="async" draggable={false} />
      <svg className="seal__mono" viewBox="0 0 100 100" focusable="false">
        <g filter="url(#mono-raised)" textAnchor="middle" dominantBaseline="central">
          <text className="seal__mono-a" x="36.4" y="51.5">{partnerOne.initial}</text>
          <text className="seal__mono-j" x="63.6" y="51.5">{partnerTwo.initial}</text>
          <text className="seal__mono-amp" x="50" y="52.5">{joiner}</text>
        </g>
      </svg>
    </span>
  )
}
