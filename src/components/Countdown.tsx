import { useEffect, useState } from 'react'
import { wedding } from '../data/wedding'
import { remainingUntil, zonedTimeToUtc } from '../lib/dates'

const target = zonedTimeToUtc(wedding.date.local, wedding.date.timeZone)
const pad = (n: number) => String(n).padStart(2, '0')

export function Countdown() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const r = remainingUntil(target, now)
  const { labels, doneText } = wedding.countdown
  const units = [
    ['days', r.days],
    ['hours', r.hours],
    ['minutes', r.minutes],
    ['seconds', r.seconds],
  ] as const
  if (r.done) return <p className="countdown__done script" role="status">{doneText}</p>
  return (
    <div className="countdown" role="timer" aria-label={`${r.days} days, ${r.hours} hours, ${r.minutes} minutes until the wedding`}>
      {units.map(([key, value]) => (
        <div className="countdown__unit" key={key}>
          <span className="countdown__num" data-unit={key}>{key === 'days' ? String(value) : pad(value)}</span>
          <span className="countdown__label">{labels[key]}</span>
        </div>
      ))}
    </div>
  )
}
