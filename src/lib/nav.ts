export type SectionId = 'home' | 'our-story' | 'details' | 'rsvp'

export const SECTIONS: { id: SectionId; path: string; label: string }[] = [
  { id: 'home', path: '/', label: 'Home' },
  { id: 'our-story', path: '/our-story', label: 'Our Story' },
  { id: 'details', path: '/details', label: 'Details' },
  { id: 'rsvp', path: '/rsvp', label: 'RSVP' },
]

export function pathToId(pathname: string): SectionId {
  const clean = pathname.replace(/\/+$/, '') || '/'
  return SECTIONS.find((s) => s.path === clean)?.id ?? 'home'
}

export const idToPath = (id: SectionId) => SECTIONS.find((s) => s.id === id)!.path
