import type { ReactNode } from 'react'

/** Renders "Date and venue" with the connecting word set in script, as in classic stationery. */
export function Title({ text }: { text: string }): ReactNode {
  const parts = text.split(/\b(and|&)\b/)
  return parts.map((p, i) => (i % 2 === 1 ? <span className="amp" key={i}>{p === '&' ? '&' : p}</span> : p))
}
