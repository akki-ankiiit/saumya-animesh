/** Date helpers. The wedding is stored as wall-clock time plus an IANA timezone, never as a bare Date. */

const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/

function wallClockOffset(ts: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(ts))
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - Math.floor(ts / 1000) * 1000
}

/** Converts a wall-clock time in an IANA timezone to a UTC timestamp (ms). */
export function zonedTimeToUtc(local: string, timeZone: string): number {
  const m = LOCAL_RE.exec(local)
  if (!m) throw new Error(`Invalid local date-time: ${local}`)
  const [, y, mo, d, h, mi, s] = m
  const guess = Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s ?? 0))
  let ts = guess - wallClockOffset(guess, timeZone)
  ts = guess - wallClockOffset(ts, timeZone)
  return ts
}

export interface Remaining {
  done: boolean
  days: number
  hours: number
  minutes: number
  seconds: number
}

export function remainingUntil(target: number, now: number): Remaining {
  const total = Math.max(0, Math.floor((target - now) / 1000))
  return {
    done: target - now <= 0,
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
}

export function formatInZone(ts: number, timeZone: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('en-US', { timeZone, ...opts }).format(new Date(ts))
}

/** Formats a calendar date given as YYYY-MM-DD without timezone drift. */
export function formatCalendarDate(ymd: string, opts: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...opts }).format(new Date(Date.UTC(y, m - 1, d, 12)))
}
