import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const storageKey = 'wedding-admin-session'
export const db = url && key?.startsWith('sb_publishable_') ? createClient(url, key, {
  auth: { storage: sessionStorage, storageKey, detectSessionInUrl: false },
  global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
}) : null

export const events = [
  ['haldi_pool_party', 'Haldi & Pool Party', '23 Jan'],
  ['sangeet_after_party', 'Sangeet & After Party', '23 Jan'],
  ['pheras', 'Pheras', '24 Jan'],
  ['reception', 'Reception', '24 Jan'],
] as const

export type Guest = Record<typeof events[number][0], boolean> & {
  id: string
  created_at: string
  full_name: string
  phone: string | null
  guest_count: number
  attending_23_jan: boolean
  attending_24_jan: boolean
  accommodation_required: boolean
  accommodation_guests: number
  dietary_requirements: string | null
  message: string | null
}

export const attendance = (g: Guest) => g.attending_23_jan
  ? g.attending_24_jan ? 'Both days' : '23 Jan only'
  : g.attending_24_jan ? '24 Jan only' : 'Declined'

export const guestCount = (g: Guest) => g.attending_23_jan || g.attending_24_jan ? g.guest_count : 0
export const beds = (g: Guest) => g.accommodation_required ? g.accommodation_guests || 0 : 0

export class AccessDenied extends Error {}

export class DeleteError extends Error {}

export async function deleteResponse(id: Guest['id']) {
  if (!db || !id) throw new AccessDenied()
  // RLS can silently filter a DELETE. Require the exact returned row before updating the UI.
  const { data, error, status } = await db.from('wedding_rsvps').delete().eq('id', id)
    .select('id').abortSignal(AbortSignal.timeout(15000)).single()
  if (status === 401) throw new DeleteError('Your session expired. Sign in again to delete responses.')
  if (status === 403 || error?.code === '42501') {
    throw new DeleteError('Supabase denied deletion. Check the administrator DELETE permission on wedding_rsvps.')
  }
  if (error?.code === 'PGRST116') {
    // A row hidden by the DELETE policy can still be visible to the admin SELECT policy.
    const check = await db.from('wedding_rsvps').select('id').eq('id', id)
      .abortSignal(AbortSignal.timeout(8000)).maybeSingle()
    if (!check.error && check.data?.id === id) {
      throw new DeleteError('This RSVP is still present. Check the administrator DELETE policy on wedding_rsvps in Supabase.')
    }
    if (!check.error && !check.data) throw new DeleteError('This RSVP is no longer visible. Close the dialog and refresh the guest list.')
  }
  if (error?.code === '23503') throw new DeleteError('Another record references this RSVP. Resolve that link before deleting it.')
  if (error || data?.id !== id) throw new Error('Deletion not confirmed')
}

export async function readResponses(signal: AbortSignal) {
  if (!db) throw new AccessDenied()
  const check = await db.rpc('is_wedding_admin').abortSignal(signal)
  if (check.status === 401 || check.status === 403 || (!check.error && check.data !== true)) throw new AccessDenied()
  if (check.error) throw new Error('Authorization unavailable')

  // Fetch every page so totals and exports cover the entire guest list, not just the visible page.
  const rows: Guest[] = []
  const columns = 'id,created_at,full_name,phone,guest_count,attending_23_jan,attending_24_jan,haldi_pool_party,sangeet_after_party,pheras,reception,accommodation_required,accommodation_guests,dietary_requirements,message'
  do {
    const { data, error, count, status } = await db.from('wedding_rsvps').select(columns, { count: 'exact' })
      .order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(rows.length, rows.length + 499).abortSignal(signal)
    if (status === 401 || status === 403) throw new AccessDenied()
    if (error || !data) throw new Error('Responses unavailable')
    rows.push(...data)
    if (!data.length || rows.length >= (count ?? rows.length)) break
  } while (!signal.aborted)
  // Exclude only the connectivity check submitted through the live RSVP form.
  return [...new Map(rows.map(row => [row.id, row])).values()].filter(
    row => !(row.full_name === 'RSVP Integration Test - Please Ignore' && row.phone === '2025550147'),
  )
}

const date = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
export const formatDate = (g: Guest) => date.format(new Date(g.created_at))
