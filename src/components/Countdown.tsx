import { useEffect, useState } from 'react'
import { wedding } from '../data/wedding'
import { remainingUntil, zonedTimeToUtc } from '../lib/dates'

const target = zonedTimeToUtc(wedding.date.local, wedding.date.timeZone)
const pad = (n: number) => String(n).padStart(2, '0')

/** Replaces the original's embedded countdown widget; same layout (DD : HH : MM : SS with small captions). */
export function Countdown() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const r = remainingUntil(target, now)
  const { labels, doneText } = wedding.countdown
  if (r.done) return <p className="cd cd--done" role="status">{doneText}</p>
  const units = [['days', r.days, String(r.days)], ['hours', r.hours, pad(r.hours)], ['minutes', r.minutes, pad(r.minutes)], ['seconds', r.seconds, pad(r.seconds)]] as const
  return (
    <div className="cd" role="timer" aria-label={`${r.days} days, ${r.hours} hours, ${r.minutes} minutes until the wedding`}>
      {units.map(([k, , txt], i) => (
        <div className="cd__u" key={k}>
          <span className="cd__n" data-unit={k}>{txt}</span>
          <span className="cd__l">{labels[k]}</span>
          {i < 3 && <span className="cd__c" aria-hidden="true">:</span>}
        </div>
      ))}
    </div>
  )
}
