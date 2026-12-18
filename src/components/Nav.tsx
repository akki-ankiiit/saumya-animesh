import { SECTIONS, type SectionId } from '../lib/nav'

interface Props {
  active: SectionId
  visible: boolean
  go: (id: SectionId) => void
}

export function Nav({ active, visible, go }: Props) {
  return (
    <nav className={`nav ${visible ? 'is-visible' : ''}`} aria-label="Primary" inert={!visible}>
      <ul className="nav__list">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <a
              href={s.path}
              className="nav__link"
              aria-current={active === s.id ? 'page' : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                e.preventDefault()
                go(s.id)
              }}
            >
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
