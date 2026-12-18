import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { LockKeyhole, LogOut } from 'lucide-react'
import '@fontsource-variable/dm-sans'
import '@fontsource/cormorant-garamond/latin-600.css'
import { Lotus } from '../components/Artwork'
import './style.css'
import { AccessDenied, db, readResponses, storageKey, type Guest } from './data'
import { Dashboard } from './Dashboard'

document.title = 'Wedding admin | Saumya & Animesh'
const robots = document.createElement('meta')
robots.name = 'robots'
robots.content = 'noindex, nofollow'
document.head.append(robots)

function Brand() {
  return <div className="brand"><strong>S<span>&amp;</span>A</strong> Wedding admin</div>
}

function Login({ notice }: { notice: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!db || busy) return
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      const result = await db.auth.signInWithPassword({
        email: String(form.get('email')).trim(), password: String(form.get('password')),
      })
      if (result.error) setError(result.error.status === 429 ? 'Too many attempts. Please wait before trying again.'
        : 'Could not sign in. Check your email and password and try again.')
    } catch {
      setError('Sign-in is unavailable. Please check your connection.')
    } finally {
      setBusy(false)
    }
  }
  return <main className="center"><form className="login panel" onSubmit={login}>
    <Lotus />
    <h1>Saumya &amp; Animesh</h1><p>Sign in to manage wedding RSVPs.</p>
    <label>Email address<input required name="email" type="email" autoComplete="username" /></label>
    <label>Password<input required name="password" type="password" autoComplete="current-password" /></label>
    {(error || notice) && <p className="error" role="alert">{error || notice}</p>}
    <button className="primary" disabled={busy}><LockKeyhole />{busy ? 'Signing in…' : 'Sign in'}</button>
    <a href="/">Back to invitation</a>
  </form></main>
}

function Admin() {
  const [user, setUser] = useState<string | null>()
  const [notice, setNotice] = useState('')
  const [leaving, setLeaving] = useState(false)
  const [snapshot, setSnapshot] = useState<{ user: string; rows: Guest[]; time: Date }>()
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(false)
  const refresh = useRef(() => {})

  const logout = useCallback(async (message = '') => {
    setLeaving(true)
    setSnapshot(undefined)
    setNotice(message)
    try {
      const result = await db!.auth.signOut({ scope: 'local' })
      if (result.error) throw result.error
      setLeaving(false)
    } catch {
      sessionStorage.removeItem(storageKey)
      location.replace('/admin/login')
    }
  }, [])

  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((event, session) => {
      setUser(session?.user.id ?? null)
      if (!session) {
        setSnapshot(undefined)
        setFailed(false)
        history.replaceState(null, '', '/admin/login')
      } else if (event === 'TOKEN_REFRESHED') {
        refresh.current()
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!db || !user || leaving) return
    const client = db
    const owner = user
    let active = true
    let request: AbortController | undefined
    let queued = false
    let channel: ReturnType<typeof client.channel> | undefined
    async function sync() {
      if (!active || document.hidden) return
      if (request) { queued = true; return }
      setLoading(true)
      request = new AbortController()
      const timer = setTimeout(() => request?.abort(), 20000)
      try {
        const rows = await readResponses(request.signal)
        if (!active) return
        if (request.signal.aborted) throw new Error('Request timed out')
        setSnapshot({ user: owner, rows, time: new Date() })
        setFailed(false)
        history.replaceState(null, '', '/admin')
        if (!channel) {
          // Re-query through RPC and RLS rather than trusting realtime payloads.
          channel = client.channel('wedding-admin')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'wedding_rsvps' }, () => void sync())
            .subscribe()
        }
      } catch (err) {
        if (!active) return
        if (err instanceof AccessDenied) {
          active = false
          void logout('Administrator access is required. Please sign in again.')
        } else {
          setFailed(true)
        }
      } finally {
        clearTimeout(timer)
        request = undefined
        if (active) setLoading(false)
        if (queued && active) { queued = false; void sync() }
      }
    }
    refresh.current = sync
    void sync()
    const poll = setInterval(sync, 30000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      active = false
      request?.abort()
      clearInterval(poll)
      document.removeEventListener('visibilitychange', sync)
      if (channel) void client.removeChannel(channel)
    }
  }, [user, leaving, logout])

  if (!db) return <main className="center">Administrator sign-in is not configured.</main>
  if (leaving || user === undefined) return <main className="center" role="status">{leaving ? 'Signing out…' : 'Checking session…'}</main>
  if (!user) return <Login notice={notice} />
  return <>
    <header><div className="wrap bar"><Brand />
      <button onClick={() => void logout()}><LogOut />Sign out</button>
    </div></header>
    <main className="wrap">
      {failed && <div className="error bar" role="alert">Could not refresh RSVPs. {snapshot && 'Showing the last successful update.'}
        <button disabled={loading} onClick={() => refresh.current()}>Retry</button></div>}
      {snapshot?.user === user ? <Dashboard {...snapshot} loading={loading} refresh={() => refresh.current()}
        onDeleted={id => {
          setSnapshot(previous => previous?.user === user ? { ...previous, rows: previous.rows.filter(row => row.id !== id) } : previous)
          refresh.current()
        }} />
        : !failed && <p role="status">Checking access and loading responses…</p>}
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<Admin />)
