import { SAMPLE_WIDTHS, loaders } from '../scenes'

export type RowBase = { x: number; y: number; w: number; h: number; o?: number }
export type Row =
  | (RowBase & { k: 't'; s: string; f: string; z: number; c: string; b?: string; i?: 1; l?: number; r?: number; u?: 1; ts?: string; a?: string; m?: number; p?: 1; lh?: number; lt?: 1 })
  | (RowBase & { k: 'i'; h5: string; e: string; W: number; H: number; r?: number; cl?: number[]; cp?: { id: string; x: number; y: number; w: number; h: number; ow: number; oh: number }; m?: unknown; d?: string; fi?: string; u?: string; op?: string; al?: string })
  | (RowBase & { k: 'b'; bg?: string; bi?: string; d?: string; bd?: string; bs?: string; cl?: number[]; cp?: { id: string; x: number; y: number; w: number; h: number; ow: number; oh: number } })
  | (RowBase & { k: 's'; html: string; c: string; fl: string; cl?: number[] })
  | (RowBase & { k: 'f'; src: string })
  | (RowBase & { k: 'c'; tag: string; href?: string; type?: string; ph?: string; name?: string; id?: string; aria?: string })

export interface Scene { w: number; vh: number; h: number; top: number; ch: number; rows: Row[] }
export type Route = 'home' | 'our-story' | 'details' | 'rsvp'

export const ROUTE_PATHS: Record<Route, string> = { home: '/', 'our-story': '/our-story', details: '/details', rsvp: '/rsvp' }
export const routeFromPath = (p: string): Route => {
  const c = p.replace(/\/+$/, '') || '/'
  return (Object.entries(ROUTE_PATHS).find(([, v]) => v === c)?.[0] as Route) ?? 'home'
}
/** Canva's own anchors map onto the real paths the original site pushes. */
export const HREF_TO_PATH: Record<string, string> = {
  '#page-PBxTVyp5yqN3jP5D': '/', '#page-PB5G9T3TBBYG00hs': '/our-story', '#page-PBR9lwGqVFZvz7bg': '/details', '#page-PBZ59R65nn7kD4Hc': '/rsvp', '#page-1': '/our-story',
}

export const sampleFor = (vw: number): number => SAMPLE_WIDTHS.reduce<number>((acc, s) => (vw >= s ? s : acc), SAMPLE_WIDTHS[0])
const cache = new Map<string, Promise<Scene>>()
export function loadScene(route: Route, vw: number): Promise<Scene> {
  const key = `${route}-${sampleFor(vw)}`
  if (!cache.has(key)) cache.set(key, loaders[key]().then((m) => m.default as Scene))
  return cache.get(key)!
}
