import { useEffect, useRef, useState } from 'react'
import { BedDouble, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Download, Inbox, Mail, Phone, RefreshCw, Search, SlidersHorizontal, Trash2, Users, Utensils, X } from 'lucide-react'
import { attendance, beds, DeleteError, deleteResponse, events, formatDate, guestCount, type Guest } from './data'
import { Lotus } from '../components/Artwork'

const sum = (rows: Guest[], get: (g: Guest) => number) => rows.reduce((total, g) => total + get(g), 0)
const pageSize = 10

function AttendanceBadge({ guest }: { guest: Guest }) {
  const label = attendance(guest)
  const variant = label === 'Both days' ? 'both-days' : label === 'Declined' ? 'declined' : ''
  return <span className={`badge ${variant}`}>{label}</span>
}

function Summary({ rows }: { rows: Guest[] }) {
  const guests = sum(rows, guestCount)
  const declined = rows.filter(g => attendance(g) === 'Declined').length
  const staying = rows.filter(g => g.accommodation_required).length
  const metrics = [
    [Inbox, 'Responses', rows.length, `${declined} declined`],
    [Users, 'Guests attending', guests, `${rows.length - declined} accepted`],
    [BedDouble, 'Guests staying', sum(rows, beds), `${staying} accommodation ${staying === 1 ? 'request' : 'requests'}`],
    [Utensils, 'Dietary notes', rows.filter(g => g.dietary_requirements?.trim()).length, 'Responses with requests'],
  ] as const
  return <>
    <section aria-label="All responses" className="panel metrics">
      {metrics.map(([Icon, label, value, note]) => <div key={label}>
        <span><Icon />{label}</span><strong>{value}</strong><small>{note}</small>
      </div>)}
    </section>
    <section className="days" aria-label="Attendance by event">
      {(['23 Jan', '24 Jan'] as const).map(day => {
        const count = sum(rows.filter(g => day === '23 Jan' ? g.attending_23_jan : g.attending_24_jan), guestCount)
        return <div className="panel day" key={day}>
          <div className="bar"><h2>{day}uary</h2><span>{count} {count === 1 ? 'guest' : 'guests'}</span></div>
          {events.filter(e => e[2] === day).map(([field, title]) => {
            const n = sum(rows.filter(g => g[field]), guestCount)
            return <div className="event" key={field}>
              <span>{title}</span><b>{n}</b>
              <progress aria-label={title} aria-valuetext={`${n} of ${count} guests`} max={Math.max(count, 1)} value={n} />
            </div>
          })}
        </div>
      })}
    </section>
  </>
}

function Detail({ guest: g, close, onDeleted }: { guest: Guest; close: () => void; onDeleted: Props['onDeleted'] }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<'detail' | 'confirm' | 'deleting' | 'failed'>('detail')
  const deleting = mode === 'deleting'
  const [deleteError, setDeleteError] = useState('')
  const removeButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  async function remove() {
    if (deleting) return
    setMode('deleting')
    try {
      await deleteResponse(g.id)
      ref.current?.close()
      onDeleted(g.id)
    } catch (error) {
      setDeleteError(error instanceof DeleteError ? error.message : 'Could not verify deletion. Check your connection and refresh the guest list before retrying.')
      setMode('failed')
    }
  }
  useEffect(() => {
    if (mode === 'confirm' || mode === 'failed') cancelButton.current?.focus()
  }, [mode])
  const count = guestCount(g)
  const selectedEvents = events.filter(([key]) => g[key])
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog className="response-detail" ref={ref} aria-labelledby="guest-name" onClose={close} onCancel={e => { if (deleting) e.preventDefault() }} onClick={e => {
    if (!deleting && e.target === e.currentTarget) ref.current?.close()
  }}>
    <div className="detail-heading">
      <div>
        <h2 id="guest-name" dir="auto">{g.full_name}</h2>
        <small>Received {formatDate(g)} IST</small>
      </div>
      <button aria-label="Close details" disabled={deleting} onClick={() => ref.current?.close()}><X /></button>
    </div>
    <div className="detail-body" tabIndex={0} hidden={mode !== 'detail'}>
      <div className="detail-status">
        <AttendanceBadge guest={g} />
        <span><Users /> {count} {count === 1 ? 'guest' : 'guests'}</span>
      </div>
      <section className="detail-message">
        <div className="bar"><h3>Guest message</h3><Lotus /></div>
        {g.message?.trim() ? <blockquote dir="auto">{g.message}</blockquote> : <p>No message included.</p>}
      </section>
      <dl>
        <div><dt><Phone />Phone</dt><dd>{g.phone ? <a href={`tel:${g.phone.replace(/[^+\d]/g, '')}`}>{g.phone}</a> : 'Not provided'}</dd></div>
        <div><dt><CalendarDays />Events</dt><dd>{selectedEvents.length ? selectedEvents.map(([key, name, day]) => (
          <div className="detail-event" key={key}><span>{day}</span>{name}</div>
        )) : 'None'}</dd></div>
        <div><dt><BedDouble />Accommodation</dt><dd>{g.accommodation_required ? `${beds(g)} staying` : 'Not required'}</dd></div>
        <div><dt><Utensils />Dietary preferences</dt><dd dir="auto">{g.dietary_requirements?.trim() || 'None provided'}</dd></div>
      </dl>
      <button ref={removeButton} className="delete-response" onClick={() => setMode('confirm')}><Trash2 />Delete response</button>
    </div>
    {mode !== 'detail' && <div className="detail-body confirm-delete">
      <h3>Delete this response?</h3>
      <p id="delete-warning">This permanently removes the RSVP and guest message from <strong dir="auto">{g.full_name}</strong>. This cannot be undone.</p>
      {mode === 'failed' && <p role="alert">{deleteError}</p>}
      <div>
        <button ref={cancelButton} disabled={deleting} onClick={() => {
          setMode('detail')
          requestAnimationFrame(() => removeButton.current?.focus())
        }}>Cancel</button>
        <button className="delete-response" aria-describedby="delete-warning" disabled={deleting} onClick={remove}>
          <Trash2 />{deleting ? 'Deleting…' : 'Delete permanently'}
        </button>
      </div>
    </div>}
  </dialog>
}

type Props = { rows: Guest[]; time: Date; loading: boolean; refresh: () => void; onDeleted: (id: string) => void }
const defaults = { query: '', day: '', event: '', needs: '' }

export function Dashboard({ rows, time, loading, refresh, onDeleted }: Props) {
  const [filters, setFilters] = useState(defaults)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const activeFilters = [filters.day, filters.event, filters.needs].filter(Boolean).length
  const [messages, setMessages] = useState(false)
  const [exportState, setExportState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [page, setPage] = useState(1)
  const [selected, select] = useState<Guest['id'] | null>(null)
  const current = rows.find(g => g.id === selected)
  function change(patch: Partial<typeof defaults>) {
    setFilters({ ...filters, ...patch })
    setPage(1)
  }
  const q = filters.query.trim().toLowerCase()
  const event = events.find(e => e[0] === filters.event)
  const matches = rows.filter(g => {
    if (q && ![g.full_name, g.phone, g.dietary_requirements, g.message].some(s => s?.toLowerCase().includes(q))) return false
    if (event && !g[event[0]]) return false
    if (filters.day === 'yes' && !guestCount(g)) return false
    if (filters.day === 'no' && attendance(g) !== 'Declined') return false
    if (filters.day === '23' && !g.attending_23_jan) return false
    if (filters.day === '24' && !g.attending_24_jan) return false
    if (filters.day === 'both' && !(g.attending_23_jan && g.attending_24_jan)) return false
    if (filters.needs === 'stay' && !g.accommodation_required) return false
    if (filters.needs === 'diet' && !g.dietary_requirements?.trim()) return false
    if (messages && !g.message?.trim()) return false
    return true
  })
  const pages = Math.max(1, Math.ceil(matches.length / pageSize))
  const index = Math.min(page, pages)
  const start = (index - 1) * pageSize
  const visible = matches.slice(start, start + pageSize)
  async function download() {
    setExportState('busy')
    try {
      const { exportPdf } = await import('./pdf')
      exportPdf(matches, messages)
      setExportState('idle')
    } catch {
      setExportState('failed')
    }
  }
  return <>
    <div className="bar heading">
      <div><h1>Saumya &amp; Animesh</h1><p>RSVP overview · 23–24 January 2027</p></div>
      <button onClick={refresh} disabled={loading} title="Refresh responses"><RefreshCw />{loading ? 'Refreshing…' : `Updated ${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}</button>
    </div>
    <Summary rows={rows} />
    <section className="panel responses">
      <div className="bar"><div className="views" role="group" aria-label="Response view">
        <button aria-pressed={!messages} onClick={() => { setMessages(false); setPage(1) }}><Users />Guests <span>{rows.length}</span></button>
        <button aria-pressed={messages} onClick={() => { setMessages(true); setPage(1) }}><Mail />Messages <span>{rows.filter(g => g.message?.trim()).length}</span></button>
      </div>
        <button className="primary" title="Download all matching responses" disabled={!matches.length || exportState === 'busy'} onClick={download}>
          <Download />{exportState === 'busy' ? 'Preparing PDF…' : 'Export PDF'}
        </button>
      </div>
      {exportState === 'failed' && <p className="error" role="alert">Could not create the PDF. Please try again.</p>}
      <div className="filters">
        <label className="search"><Search /><input type="search" aria-label="Search responses" placeholder="Search guests or messages" value={filters.query} onChange={e => change({ query: e.target.value })} /></label>
        <button className="filter-toggle" aria-controls="response-filters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
          <SlidersHorizontal />Filters{activeFilters > 0 && ` (${activeFilters})`}
        </button>
        <div id="response-filters" className={filtersOpen ? 'choices expanded' : 'choices'}>
        <label><select aria-label="Attendance" value={filters.day} onChange={e => change({ day: e.target.value })}>
          <option value="">All attendance</option><option value="yes">Attending</option><option value="no">Declined</option>
          <option value="23">23 January</option><option value="24">24 January</option><option value="both">Both days</option>
        </select><ChevronDown /></label>
        <label><select aria-label="Event" value={filters.event} onChange={e => change({ event: e.target.value })}>
          <option value="">All events</option>{events.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select><ChevronDown /></label>
        <label><select aria-label="Requests and notes" value={filters.needs} onChange={e => change({ needs: e.target.value })}>
          <option value="">All requests</option><option value="stay">Accommodation</option><option value="diet">Dietary notes</option>
        </select><ChevronDown /></label>
        <button disabled={!activeFilters && !filters.query} onClick={() => change(defaults)}>Reset</button>
        </div>
      </div>
      {!matches.length ? <p className="empty">{rows.length ? `No ${messages ? 'messages' : 'responses'} match your filters.` : 'No RSVPs have been received yet.'}</p>
        : messages ? <div className="letters">{visible.map(g => (
          <article key={g.id}>
            <div className="bar"><button className="name" onClick={() => select(g.id)}>{g.full_name}<ChevronRight /></button><Lotus /></div>
            <small>{formatDate(g)} IST</small>
            <blockquote dir="auto">{g.message}</blockquote>
          </article>
        ))}</div> : <table>
        <thead><tr><th>Guest</th><th>Attendance</th><th>Guests</th><th>Staying</th><th>Guest message</th><th>Received · IST</th><th aria-label="Details" /></tr></thead>
        <tbody>{visible.map(g => (
          <tr key={g.id} onClick={() => select(g.id)}>
            <td><button className="name">{g.full_name}</button><small>{g.phone}</small>{g.dietary_requirements && <small><Utensils /> Dietary note</small>}</td>
            <td><AttendanceBadge guest={g} /></td>
            <td data-label="Guests">{guestCount(g)}</td><td data-label="Staying">{beds(g)}</td>
            <td className="note">{g.message?.trim() ? <span dir="auto">{g.message}</span> : <small>No message</small>}</td>
            <td>{formatDate(g)}</td><td><ChevronRight /></td>
          </tr>
        ))}</tbody>
      </table>}
      <div className="bar pagination"><span>{matches.length ? `${start + 1}–${Math.min(start + pageSize, matches.length)} of ${matches.length}` : '0 responses'} · {sum(matches, guestCount)} guests</span>
        <div><button aria-label="Previous page" disabled={index === 1} onClick={() => setPage(index - 1)}><ChevronLeft /></button>
          {index} / {pages}<button aria-label="Next page" disabled={index === pages} onClick={() => setPage(index + 1)}><ChevronRight /></button></div>
      </div>
    </section>
    {current && <Detail guest={current} close={() => select(null)} onDeleted={id => {
      select(null)
      onDeleted(id)
    }} />}
  </>
}
