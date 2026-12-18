import { wedding } from '../data/wedding'

export interface RsvpPayload {
  name: string
  attending: boolean
  plusOne: boolean
  plusOneName: string
  dietary: string
  message: string
  submittedAt: string
}

export type RsvpResult =
  | { status: 'delivered' }
  | { status: 'dev-only'; reason: string }
  | { status: 'failed'; reason: string }

const DEV_KEY = 'wedding:rsvp-dev-log'

/**
 * Isolated submission adapter. Swap the body of `deliver` to target Google Sheets, Supabase, etc.
 * With no endpoint configured nothing leaves the browser and the result is explicitly `dev-only`.
 */
export async function submitRsvp(payload: RsvpPayload, endpoint = wedding.rsvp.endpoint): Promise<RsvpResult> {
  if (!endpoint) {
    try {
      const log = JSON.parse(localStorage.getItem(DEV_KEY) ?? '[]') as RsvpPayload[]
      log.push(payload)
      localStorage.setItem(DEV_KEY, JSON.stringify(log))
    } catch {
      /* storage unavailable: still dev-only */
    }
    console.info('[rsvp] Development mode: no endpoint configured. Response was NOT delivered.', payload)
    return { status: 'dev-only', reason: 'No RSVP endpoint is configured.' }
  }
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) return { status: 'failed', reason: `The server replied ${res.status}.` }
    return { status: 'delivered' }
  } catch {
    return { status: 'failed', reason: 'Network error.' }
  }
}

export type RsvpErrors = Partial<Record<'name' | 'attending' | 'plusOneName' | 'message', string>>

export function validateRsvp(
  v: { name: string; attending: boolean | null; plusOne: boolean; plusOneName: string; message: string },
  maxMessage = wedding.rsvp.maxMessageLength,
): RsvpErrors {
  const e: RsvpErrors = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your full name.'
  if (v.attending === null) e.attending = 'Please let us know if you can attend.'
  if (v.attending && v.plusOne && v.plusOneName.trim().length < 2) e.plusOneName = 'Please enter your guest’s full name.'
  if (v.message.length > maxMessage) e.message = `Please keep your message under ${maxMessage} characters.`
  return e
}
