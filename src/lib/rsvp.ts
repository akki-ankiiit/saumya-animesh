import { wedding } from '../data/wedding'

export const days = [23, 24] as const
type Answer = 'yes' | 'no' | null
export interface RsvpDraft {
  name: string
  phone: string
  guests: string
  day23: Answer
  day24: Answer
  events: string[]
  accommodation: Answer
  accommodationGuests: string
  dietary: string
  message: string
}

export type RsvpErrors = Partial<Record<keyof RsvpDraft | 'events23' | 'events24', string>>
export const attending = (v: RsvpDraft) => v.day23 === 'yes' || v.day24 === 'yes'
const phoneDigits = (value: string) => value.replace(/[\s().-]/g, '')

export function validateRsvp(v: RsvpDraft): RsvpErrors {
  const errors: RsvpErrors = {}
  const { maxGuests, maxMessageLength } = wedding.rsvp
  const guests = Number(v.guests)
  if (v.name.trim().length < 2 || v.name.trim().length > 100) errors.name = 'Please enter your full name.'
  if (!/^\+?\d{10,15}$/.test(phoneDigits(v.phone))) errors.phone = 'Enter a phone number with 10 to 15 digits.'
  if (attending(v) && (!Number.isInteger(guests) || guests < 1 || guests > maxGuests)) {
    errors.guests = `Enter a guest count between 1 and ${maxGuests}.`
  }
  for (const day of days) {
    const date = `${day}${day === 23 ? 'rd' : 'th'} January`
    const answer = v[`day${day}`]
    if (!answer) errors[`day${day}`] = `Please tell us if you can join on ${date}.`
    if (answer === 'yes' && !wedding.events.some((ev) => ev.day === day && v.events.includes(ev.id))) {
      errors[`events${day}`] = `Choose at least one event for ${date}.`
    }
  }
  if (attending(v)) {
    if (!v.accommodation) errors.accommodation = 'Please tell us if you need accommodation.'
    const rooms = Number(v.accommodationGuests)
    if (v.accommodation === 'yes' && (!Number.isInteger(rooms) || rooms < 1 || rooms > guests)) {
      errors.accommodationGuests = 'Enter the number staying, from 1 up to your total guest count.'
    }
    if (v.dietary.length > maxMessageLength) errors.dietary = `Limit dietary details to ${maxMessageLength} characters.`
  }
  if (v.message.length > maxMessageLength) errors.message = `Limit your message to ${maxMessageLength} characters.`
  return errors
}

export async function submitRsvp(v: RsvpDraft): Promise<{ ok: true } | { ok: false; reason: string }> {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim()
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key?.startsWith('sb_publishable_')) {
    return { ok: false, reason: 'RSVP is unavailable. Please contact Saumya & Animesh directly.' }
  }
  if (Object.keys(validateRsvp(v)).length) return { ok: false, reason: 'Please check your answers.' }
  const staying = attending(v) && v.accommodation === 'yes'
  const first = v.day23 === 'yes'
  const second = v.day24 === 'yes'
  const row = {
    full_name: v.name.trim(),
    phone: phoneDigits(v.phone),
    guest_count: attending(v) ? Number(v.guests) : 0,
    attending_23_jan: first,
    attending_24_jan: second,
    haldi_pool_party: first && v.events.includes('haldi-pool-party'),
    sangeet_after_party: first && v.events.includes('sangeet-after-party'),
    pheras: second && v.events.includes('pheras'),
    reception: second && v.events.includes('reception'),
    accommodation_required: staying,
    accommodation_guests: staying ? Number(v.accommodationGuests) : 0,
    dietary_requirements: attending(v) ? v.dietary.trim() || null : null,
    message: v.message.trim() || null,
  }
  try {
    const { createClient } = await import('@supabase/supabase-js')
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    })
    // No .select(): the invitation only has permission to insert.
    const { error, status } = await db.from('wedding_rsvps').insert(row).abortSignal(AbortSignal.timeout(15000))
    if (!error && status === 201) return { ok: true }
    if (error?.code === '23505') return { ok: false, reason: 'An RSVP already exists. Please contact the couple to change it.' }
    if (status) return { ok: false, reason: 'We could not save your RSVP. Please check your answers and try again.' }
  } catch {
    // Keep configuration, database diagnostics and guest information out of the UI.
  }
  return { ok: false, reason: 'We could not confirm your RSVP. Check your connection and try again.' }
}
