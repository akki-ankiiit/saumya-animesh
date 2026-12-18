import { useRef, useState, type FormEvent } from 'react'
import { wedding } from '../data/wedding'
import { attending, days, submitRsvp, validateRsvp, type RsvpDraft, type RsvpErrors } from '../lib/rsvp'

const initial: RsvpDraft = {
  name: '', phone: '', guests: '1', day23: null, day24: null, events: [],
  accommodation: null, accommodationGuests: '', dietary: '', message: '',
}
const ordinal = (d: number) => `${d}${d === 23 ? 'rd' : 'th'}`

export function RsvpForm() {
  const { labels, maxGuests, maxMessageLength } = wedding.rsvp
  const [draft, setDraft] = useState(initial)
  const [checked, setChecked] = useState(false)
  const [failure, setFailure] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const sending = status === 'sending'
  const pending = useRef(false)
  const errors = checked ? validateRsvp(draft) : {}
  const joining = attending(draft)

  function update(changes: Partial<RsvpDraft>) {
    setFailure('')
    setDraft({ ...draft, ...changes })
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending.current) return
    setChecked(true)
    const first = Object.keys(validateRsvp(draft))[0]
    if (first) {
      e.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    pending.current = true
    setFailure('')
    setStatus('sending')
    const result = await submitRsvp(draft)
    if (result.ok) {
      setStatus('done')
    } else {
      pending.current = false
      setStatus('idle')
      setFailure(result.reason)
    }
  }

  if (status === 'done') {
    return (
      <div className="rf rf--done" role="status" tabIndex={-1} ref={(node) => node?.focus()} data-result="delivered">
        <h3 className="rf__h">Thank you, {draft.name.trim().split(/\s/)[0]}!</h3>
        <p>Your RSVP has been received.<br />{joining ? wedding.rsvp.thanksAccepted : wedding.rsvp.thanksDeclined}</p>
      </div>
    )
  }

  const error = (key: keyof RsvpErrors) => errors[key] && (
    <p className="rf__err" id={`rsvp-${key}-error`}>{errors[key]}</p>
  )
  function field(key: 'name' | 'phone' | 'guests' | 'accommodationGuests' | 'dietary' | 'message') {
    return {
      name: key, id: `rsvp-${key}`, value: draft[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update({ [key]: e.target.value }),
      'aria-invalid': errors[key] ? true : undefined,
      'aria-describedby': errors[key] ? `rsvp-${key}-error` : undefined,
    }
  }
  function question(key: 'day23' | 'day24' | 'accommodation', title: string) {
    const lodging = key === 'accommodation'
    return (
      <fieldset className="rf__f" aria-describedby={errors[key] ? `rsvp-${key}-error` : undefined}>
        <legend>{title}*</legend>
        <div className="rf__row">
          {(['yes', 'no'] as const).map((value) => (
            <label className={`rf__opt ${draft[key] === value ? 'is-on' : ''}`} key={value}>
              <input type="radio" name={key} value={value} required checked={draft[key] === value} onChange={() => {
                const next = { ...draft, [key]: value }
                if (!lodging && value === 'no') {
                  next.events = draft.events.filter((id) => !wedding.events.some((ev) => `day${ev.day}` === key && ev.id === id))
                }
                if (!attending(next)) {
                  next.accommodation = null
                  next.dietary = ''
                }
                if (next.accommodation !== 'yes') next.accommodationGuests = ''
                update(next)
              }} />
              <span>{value === 'yes' ? (lodging ? 'Yes' : 'Yes, I can') : (lodging ? 'No' : "No, I can't")}</span>
            </label>
          ))}
        </div>
        {error(key)}
      </fieldset>
    )
  }

  return (
    <form className="rf" onSubmit={onSubmit} noValidate aria-busy={sending}>
      {Object.keys(errors).length > 0 && (
        <div className="rf__alert" role="alert" id="rsvp-summary">
          <p>Please check the following:</p>
          <ul>{Object.values(errors).map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}
      <fieldset className="rf__fields" disabled={sending}>
        <div className="rf__f">
          <label htmlFor="rsvp-name">{labels.name}*</label>
          <input {...field('name')} type="text" autoComplete="name" maxLength={100} required />
          {error('name')}
        </div>
        <div className="rf__f">
          <label htmlFor="rsvp-phone">Phone number*</label>
          <input {...field('phone')} type="tel" autoComplete="tel" maxLength={25} required />
          {error('phone')}
        </div>
        {!(draft.day23 === 'no' && draft.day24 === 'no') && (
          <div className="rf__f">
            <label htmlFor="rsvp-guests">Number of guests, including you*</label>
            <input {...field('guests')} type="number" inputMode="numeric" min={1} max={maxGuests} required />
            {error('guests')}
          </div>
        )}
        {days.map((day) => (
          <div key={day}>
            {question(`day${day}`, `Can you join us on ${ordinal(day)} January?`)}
            {draft[`day${day}`] === 'yes' && (
              <fieldset className="rf__f" aria-describedby={errors[`events${day}`] ? `rsvp-events${day}-error` : undefined}>
                <legend>Which events will you attend on {ordinal(day)} January?*</legend>
                {wedding.events.filter((ev) => ev.day === day).map((ev) => {
                  const selected = draft.events.includes(ev.id)
                  return (
                    <label className={`rf__opt rf__opt--s ${selected ? 'is-on' : ''}`} key={ev.id}>
                      <input type="checkbox" name={`events${day}`} value={ev.id} checked={selected}
                        onChange={() => update({ events: selected ? draft.events.filter((id) => id !== ev.id) : [...draft.events, ev.id] })} />
                      <span>{ev.timeLabel}: {ev.name}</span>
                    </label>
                  )
                })}
                {error(`events${day}`)}
              </fieldset>
            )}
          </div>
        ))}
        {joining && (
          <>
            {question('accommodation', 'Will you need accommodation?')}
            {draft.accommodation === 'yes' && (
              <div className="rf__f">
                <label htmlFor="rsvp-accommodationGuests">How many guests need accommodation?*</label>
                <input {...field('accommodationGuests')} type="number" inputMode="numeric" min={1} max={draft.guests} required />
                {error('accommodationGuests')}
              </div>
            )}
            <div className="rf__f">
              <label htmlFor="rsvp-dietary">Dietary requirements or allergies <span className="rf__opt-t">({labels.optional})</span></label>
              <textarea {...field('dietary')} rows={2} maxLength={maxMessageLength} />
              {error('dietary')}
            </div>
          </>
        )}
        <div className="rf__f">
          <label htmlFor="rsvp-message">{labels.message} <span className="rf__opt-t">({labels.optional})</span></label>
          <textarea {...field('message')} rows={3} maxLength={maxMessageLength} />
          {error('message')}
        </div>
      </fieldset>
      {failure && <p className="rf__alert" role="alert" tabIndex={-1} ref={(node) => node?.focus()}>{failure}</p>}
      <button type="submit" className="rf__btn" disabled={sending}>{sending ? 'Sending…' : labels.submit}</button>
    </form>
  )
}
