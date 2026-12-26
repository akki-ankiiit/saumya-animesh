import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { wedding } from '../data/wedding'
import { remainingUntil, zonedTimeToUtc } from '../lib/dates'

const target = wedding.date.local ? zonedTimeToUtc(wedding.date.local, wedding.date.timeZone) : null
const endOfWeddingDay = wedding.date.local
  ? zonedTimeToUtc(`${wedding.date.local.slice(0, 10)}T00:00`, wedding.date.timeZone) + 86400000
  : 0
const pad = (n: number) => String(n).padStart(2, '0')

const calendarParams = new URLSearchParams({
  action: 'TEMPLATE',
  text: `${wedding.siteTitle}’s wedding`,
  // Google Calendar uses an exclusive end date for all-day events.
  dates: '20270123/20270125',
  ctz: wedding.date.timeZone,
  location: `${wedding.venue.name}, ${wedding.venue.city}`,
  details: wedding.events
    .map(({ day, month, timeLabel, name, note }) => `${day} ${month} · ${timeLabel} — ${name}${note ? ` (${note})` : ''}`)
    .join('\n'),
})
const calendarUrl = `https://calendar.google.com/calendar/render?${calendarParams}`

function Digit({ value }: { value: string }) {
  const reel = useRef<HTMLSpanElement>(null)
  const previous = useRef(value)
  useLayoutEffect(() => {
    const el = reel.current!
    const last = previous.current
    previous.current = value
    if (last === value || matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden) return
    el.dataset.last = last
    const roll = el.animate({ transform: ['translateY(-100%)', 'translateY(0)'] }, {
      duration: 460, easing: 'cubic-bezier(.22,1,.36,1)',
    })
    return () => roll.cancel()
  }, [value])
  return (
    <span className="digit">
      <span ref={reel}>{value}</span>
    </span>
  )
}

export function Countdown() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!target) return
    let timeout: number
    function tick() {
      clearTimeout(timeout)
      const time = Date.now()
      setNow(time)
      if (document.hidden || time >= endOfWeddingDay) return
      timeout = window.setTimeout(tick, time >= target! ? endOfWeddingDay - time : 1000 - (time % 1000))
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timeout)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  if (!target) return <h2>{wedding.date.display}</h2>
  const r = remainingUntil(target, now)
  if (r.done)
    return (
      <h2 role="status">
        {now < endOfWeddingDay ? wedding.countdown.doneText : 'Thank you for celebrating with us'}
      </h2>
    )
  return (
    <>
      <h2>Until our Pheras</h2>
      <p>24 January 2027 · 11:00 AM IST</p>
      <div
        className="cd"
        role="timer"
        aria-label={`${r.days} days, ${r.hours} hours, ${r.minutes} minutes and ${r.seconds} seconds until the wedding day`}
      >
        {(['days', 'hours', 'minutes', 'seconds'] as const).map((k) => (
          <div className="cd__u" key={k}>
            <span className="cd__n" data-unit={k}>
              {pad(r[k])
                .split('')
                .map((value, i) => (
                  <Digit key={i} value={value} />
                ))}
            </span>
            <span className="cd__l">{wedding.countdown.labels[k]}</span>
          </div>
        ))}
      </div>
      <div className="calendar-options">
        <a href={calendarUrl} target="_blank" rel="noreferrer">Save both days to Google Calendar</a>
      </div>
    </>
  )
}
