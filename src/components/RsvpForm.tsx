import { useRef, useState, type FormEvent } from 'react'
import { wedding } from '../data/wedding'
import { submitRsvp, validateRsvp, type RsvpErrors, type RsvpResult } from '../lib/rsvp'

/** The original's embedded RSVP form, rebuilt as a real accessible form with the existing validation and adapter. */
export function RsvpForm(_: { width: number; height: number }) {
  const L = wedding.rsvp.labels
  const [name, setName] = useState('')
  const [attending, setAttending] = useState<boolean | null>(null)
  const [plusOne, setPlusOne] = useState<boolean | null>(null)
  const [plusOneName, setPlusOneName] = useState('')
  const [dietary, setDietary] = useState('')
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<RsvpErrors & { plusOne?: string }>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const [result, setResult] = useState<RsvpResult | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const done = useRef<HTMLDivElement>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    const errs: RsvpErrors & { plusOne?: string } = validateRsvp({ name, attending, plusOne: !!plusOne, plusOneName, message })
    if (attending && wedding.rsvp.allowPlusOne && plusOne === null) errs.plusOne = 'Please tell us whether you will bring a guest.'
    setErrors(errs)
    const first = (['name', 'attending', 'plusOne', 'plusOneName', 'message'] as const).find((k) => errs[k])
    if (first) {
      form.current?.querySelector<HTMLElement>(first === 'attending' ? 'input[name="attending"]' : first === 'plusOne' ? 'input[name="plusOne"]' : `[name="${first}"]`)?.focus()
      return
    }
    setStatus('sending')
    const guest = !!(attending && plusOne)
    const res = await submitRsvp({ name: name.trim(), attending: attending === true, plusOne: guest, plusOneName: guest ? plusOneName.trim() : '', dietary: attending ? dietary.trim() : '', message: message.trim(), submittedAt: new Date().toISOString() })
    setResult(res)
    if (res.status === 'failed') { setStatus('idle'); return }
    setStatus('done')
    window.setTimeout(() => done.current?.focus(), 0)
  }

  const list = Object.values(errors).filter(Boolean) as string[]
  const err = (k: string, msg?: string) => msg ? <p className="rf__err" id={`rsvp-${k}-error`}>{msg}</p> : null

  if (status === 'done' && result && result.status !== 'failed') {
    return (
      <div className="rf rf--done" role="status" tabIndex={-1} ref={done} data-result={result.status}>
        {result.status === 'dev-only' ? (
          <>
            <h3 className="rf__h">Reply captured in development mode</h3>
            <p>This site has no RSVP destination configured, so your reply was <strong>not delivered</strong> to the couple. Set an endpoint in <code>src/data/wedding.ts</code> to collect real replies.</p>
          </>
        ) : (
          <>
            <h3 className="rf__h">Thank you, {name.trim().split(' ')[0]}</h3>
            <p>{attending ? wedding.rsvp.thanksAccepted : wedding.rsvp.thanksDeclined}</p>
          </>
        )}
        <button type="button" className="rf__btn" onClick={() => { setStatus('idle'); setResult(null) }}>Change my reply</button>
      </div>
    )
  }

  return (
    <form className="rf" ref={form} onSubmit={onSubmit} noValidate>
      {result?.status === 'failed' && <p className="rf__alert" role="alert">We could not send your reply. {result.reason} Please try again.</p>}
      {list.length > 0 && (
        <div className="rf__alert" role="alert" id="rsvp-summary"><p>Please check the following:</p><ul>{list.map((m) => <li key={m}>{m}</li>)}</ul></div>
      )}
      <div className="rf__f">
        <label htmlFor="rsvp-name">{L.name}*</label>
        <input id="rsvp-name" name="name" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={errors.name ? true : undefined} aria-describedby={errors.name ? 'rsvp-name-error' : undefined} required />
        {err('name', errors.name)}
      </div>
      <fieldset className="rf__f">
        <legend>{L.attending.replace('joining us', 'attending our wedding')}*</legend>
        {[[true, "Absolutely, I'll be there to celebrate with you!"], [false, "Unfortunately, I won't be able to attend."]].map(([v, t]) => (
          <label className={`rf__opt ${attending === v ? 'is-on' : ''}`} key={String(v)}>
            <input type="radio" name="attending" checked={attending === v} onChange={() => { setAttending(v as boolean); if (!v) setPlusOne(null) }} />
            <span>{t as string}</span>
          </label>
        ))}
        {err('attending', errors.attending)}
      </fieldset>
      {attending && wedding.rsvp.allowPlusOne && (
        <fieldset className="rf__f">
          <legend>Will you bring a guest?*</legend>
          {[[true, 'Yes'], [false, 'No']].map(([v, t]) => (
            <label className={`rf__opt ${plusOne === v ? 'is-on' : ''}`} key={String(v)}>
              <input type="radio" name="plusOne" checked={plusOne === v} onChange={() => setPlusOne(v as boolean)} />
              <span>{t as string}</span>
            </label>
          ))}
          {err('plusOne', errors.plusOne)}
        </fieldset>
      )}
      {attending && plusOne && (
        <div className="rf__f">
          <label htmlFor="rsvp-plusOneName">Guest(s) Name*</label>
          <input id="rsvp-plusOneName" name="plusOneName" type="text" autoComplete="off" value={plusOneName} onChange={(e) => setPlusOneName(e.target.value)} aria-invalid={errors.plusOneName ? true : undefined} aria-describedby={errors.plusOneName ? 'rsvp-plusOneName-error' : undefined} required />
          {err('plusOneName', errors.plusOneName)}
        </div>
      )}
      {attending && (
        <div className="rf__f">
          <label htmlFor="rsvp-dietary">Do you or anyone in your party have any dietary restrictions or allergies?</label>
          <textarea id="rsvp-dietary" name="dietary" rows={3} value={dietary} onChange={(e) => setDietary(e.target.value)} />
        </div>
      )}
      <div className="rf__f">
        <label htmlFor="rsvp-message">{L.message} <span className="rf__opt-t">({L.optional})</span></label>
        <textarea id="rsvp-message" name="message" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} aria-invalid={errors.message ? true : undefined} aria-describedby={errors.message ? 'rsvp-message-error' : undefined} />
        {err('message', errors.message)}
      </div>
      <button type="submit" className="rf__btn" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Submit RSVP'}</button>
      {!wedding.rsvp.endpoint && <p className="rf__note" data-testid="dev-note">Development mode: no RSVP destination is configured, so replies are not delivered.</p>}
    </form>
  )
}
