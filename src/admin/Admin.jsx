import { useCallback, useEffect, useState } from 'react'
import { Car, LogOut, RefreshCw, Check, X, RotateCcw, MessageCircle, Trash2, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { cars, extras, lkr } from '../data/cars.js'
import { todayStr } from '../lib/dates.js'

const carName = (id) => cars.find((c) => c.id === id)?.name ?? `Car #${id}`
const extraLabel = (id) => extras.find((x) => x.id === id)?.label ?? id
const waNumber = (phone) => phone.replace(/[^\d]/g, '')

export default function Admin() {
  const [session, setSession] = useState(undefined)
  const [isAdmin, setIsAdmin] = useState(null)
  const [checkError, setCheckError] = useState('')

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) { setIsAdmin(null); return }
    supabase.from('admins').select('user_id').eq('user_id', session.user.id).maybeSingle()
      .then(({ data, error }) => { setCheckError(error?.message ?? ''); setIsAdmin(!!data) })
  }, [session])

  if (!supabase) {
    return <Shell><Card><h1 className="text-xl font-bold">Backend not set up</h1>
      <p className="mt-2 text-slate-400">Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code> (see <code>.env.example</code>), then restart the dev server.</p></Card></Shell>
  }
  if (session === undefined || (session && isAdmin === null)) return <Shell><Loader2 className="mx-auto mt-20 animate-spin" /></Shell>
  if (!session) return <Shell><Login /></Shell>
  if (checkError) {
    return <Shell><Card><h1 className="text-xl font-bold">Could not check admin access</h1>
      <p className="mt-2 text-sm text-slate-400">The database refused the request. Re-run <code>supabase/schema.sql</code> in the Supabase SQL editor.</p>
      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-lg bg-ink p-3 text-xs text-red-300">{checkError}</pre>
      <button onClick={() => supabase.auth.signOut()} className="btn-ghost mt-4 text-sm"><LogOut size={16} /> Sign out</button></Card></Shell>
  }
  if (!isAdmin) {
    return <Shell><Card><h1 className="text-xl font-bold">No admin access</h1>
      <p className="mt-2 text-sm text-slate-400">Signed in as {session.user.email}. To give this account access, run in the Supabase SQL editor:</p>
      <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-3 text-xs">insert into public.admins (user_id) values ('{session.user.id}');</pre>
      <button onClick={() => supabase.auth.signOut()} className="btn-ghost mt-4 text-sm"><LogOut size={16} /> Sign out</button></Card></Shell>
  }
  return <Dashboard email={session.user.email} />
}

function Shell({ children }) {
  return <div className="min-h-dvh px-4 py-10">{children}</div>
}
function Card({ children }) {
  return <div className="mx-auto max-w-md rounded-2xl border border-line bg-panel p-6">{children}</div>
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setError(error.message)
  }
  return (
    <Card>
      <h1 className="flex items-center gap-2 text-xl font-bold"><Car className="text-brand" /> DriveNow admin</h1>
      <form onSubmit={submit} className="mt-5 grid gap-3">
        <input required type="email" autoComplete="username" placeholder="Email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input required type="password" autoComplete="current-password" placeholder="Password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button disabled={busy} className="btn-primary">{busy && <Loader2 size={18} className="animate-spin" />} Sign in</button>
      </form>
    </Card>
  )
}

function Dashboard({ email }) {
  const [tab, setTab] = useState('bookings')
  const tabs = [['bookings', 'Bookings'], ['blocks', 'Blocked dates'], ['stock', 'Fleet stock']]
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-xl font-bold"><Car className="text-brand" /> DriveNow admin</h1>
        <div className="flex items-center gap-3 text-sm text-slate-400">
          {email}
          <a href="#" className="btn-ghost px-3 py-1.5 text-sm">View site</a>
          <button onClick={() => supabase.auth.signOut()} className="btn-ghost px-3 py-1.5 text-sm"><LogOut size={16} /> Sign out</button>
        </div>
      </header>
      <nav className="mt-6 flex gap-2 border-b border-line">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === k ? 'border-brand text-white' : 'border-transparent text-slate-400 hover:text-white'}`}>{l}</button>
        ))}
      </nav>
      <div className="mt-6">
        {tab === 'bookings' && <Bookings />}
        {tab === 'blocks' && <Blocks />}
        {tab === 'stock' && <Stock />}
      </div>
    </div>
  )
}

const statusStyle = {
  pending: 'bg-amber-500/15 text-amber-300',
  confirmed: 'bg-green-500/15 text-green-300',
  cancelled: 'bg-slate-500/15 text-slate-400',
}

function Bookings() {
  const [status, setStatus] = useState('pending')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setRows(null)
    let q = supabase.from('bookings').select('*').order('created_at', { ascending: false }).limit(200)
    if (status !== 'all') q = q.eq('status', status)
    const { data, error } = await q
    setError(error?.message ?? '')
    setRows(data ?? [])
  }, [status])
  useEffect(() => { load() }, [load])

  const setRowStatus = async (b, next) => {
    if (next === 'confirmed') {
      const { data } = await supabase.rpc('busy_cars', { p_from: b.pickup, p_to: b.dropoff })
      if (data?.includes(b.car_id) && !confirm(`${b.car_name} looks fully booked or blocked for ${b.pickup} to ${b.dropoff}. Confirm anyway?\n\nPress OK to confirm the booking.`)) return
    }
    if (next === 'cancelled' && !confirm(`Cancel booking ${b.ref} for ${b.name}?\n\nPress OK to cancel the booking.\nPress Cancel to keep it.`)) return
    const { error } = await supabase.from('bookings').update({ status: next }).eq('id', b.id)
    if (error) alert(error.message)
    else load()
  }

  return (
    <section>
      <div className="flex flex-wrap items-center gap-2">
        {['pending', 'confirmed', 'cancelled', 'all'].map((s) => (
          <button key={s} onClick={() => setStatus(s)} aria-pressed={status === s}
            className={`rounded-full px-4 py-1.5 text-sm capitalize ${status === s ? 'bg-brand text-white' : 'glass text-slate-300'}`}>{s}</button>
        ))}
        <button onClick={load} className="ml-auto flex items-center gap-1 text-sm text-slate-400 hover:text-white"><RefreshCw size={14} /> Refresh</button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
      {!rows ? <Loader2 className="mx-auto mt-10 animate-spin" />
        : rows.length === 0 ? <p className="mt-10 text-center text-slate-400">No {status === 'all' ? '' : status} bookings.</p>
          : (
            <div className="mt-4 grid gap-3">
              {rows.map((b) => {
                const msg = `Hello ${b.name}, your DriveNow booking ${b.ref} for the ${b.car_name} from ${b.pickup} to ${b.dropoff} is confirmed. Pick-up: ${b.location}. See you soon!`
                return (
                  <article key={b.id} className="rounded-xl border border-line bg-panel p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-sm text-brand">{b.ref}</p>
                        <h3 className="text-lg font-semibold">{b.car_name}</h3>
                        <p className="text-sm text-slate-300">{b.pickup} → {b.dropoff} · {b.driver === 'driver' ? 'With driver' : 'Self-drive'}</p>
                        <p className="text-sm text-slate-400">{b.location}{b.return_location !== b.location && <> → {b.return_location} <span className="text-amber-300">(one-way)</span></>}</p>
                      </div>
                      <div className="text-right">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs capitalize ${statusStyle[b.status]}`}>{b.status}</span>
                        <p className="mt-1 font-semibold">{lkr(b.estimate)}</p>
                        <p className="text-xs text-slate-500">received {new Date(b.created_at).toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                      <p><span className="text-slate-500">Customer:</span> {b.name}</p>
                      <p><span className="text-slate-500">Phone:</span> <a className="hover:underline" href={`tel:${b.phone}`}>{b.phone}</a></p>
                      {b.email && <p><span className="text-slate-500">Email:</span> <a className="hover:underline" href={`mailto:${b.email}`}>{b.email}</a></p>}
                      {b.extras.length > 0 && <p><span className="text-slate-500">Extras:</span> {b.extras.map(extraLabel).join(', ')}</p>}
                      {b.notes && <p className="sm:col-span-2"><span className="text-slate-500">Notes:</span> {b.notes}</p>}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {b.status !== 'confirmed' && <button onClick={() => setRowStatus(b, 'confirmed')} className="btn-primary px-3 py-1.5 text-sm"><Check size={16} /> Confirm</button>}
                      {b.status !== 'cancelled' && <button onClick={() => setRowStatus(b, 'cancelled')} className="btn-ghost px-3 py-1.5 text-sm"><X size={16} /> Cancel booking</button>}
                      {b.status !== 'pending' && <button onClick={() => setRowStatus(b, 'pending')} className="btn-ghost px-3 py-1.5 text-sm"><RotateCcw size={16} /> Back to pending</button>}
                      <a target="_blank" rel="noreferrer" href={`https://wa.me/${waNumber(b.phone)}?text=${encodeURIComponent(msg)}`}
                        className="btn-ghost px-3 py-1.5 text-sm"><MessageCircle size={16} /> WhatsApp confirmation</a>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
    </section>
  )
}

function Blocks() {
  const [rows, setRows] = useState(null)
  const today = todayStr()
  const [form, setForm] = useState({ car_id: cars[0].id, from_date: today, to_date: today, note: '' })
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('blocks').select('*').gte('to_date', today).order('from_date')
    if (error) alert(error.message)
    setRows(data ?? [])
  }, [today])
  useEffect(() => { load() }, [load])

  const add = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('blocks').insert({ ...form, car_id: Number(form.car_id), note: form.note || null })
    if (error) alert(error.message)
    else { setForm({ ...form, note: '' }); load() }
  }
  const remove = async (id) => {
    if (!confirm('Remove this block?\n\nPress OK to remove it.')) return
    const { error } = await supabase.from('blocks').delete().eq('id', id)
    if (error) alert(error.message)
    else load()
  }

  return (
    <section>
      <p className="text-sm text-slate-400">Blocked dates hide a model from online booking, e.g. for servicing or bookings taken by phone.</p>
      <form onSubmit={add} className="mt-4 grid gap-3 rounded-xl border border-line bg-panel p-4 sm:grid-cols-[2fr_1fr_1fr_2fr_auto] sm:items-end">
        <label className="text-xs text-slate-400">Vehicle
          <select className="field mt-1" value={form.car_id} onChange={(e) => setForm({ ...form, car_id: e.target.value })}>
            {cars.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="text-xs text-slate-400">From
          <input required type="date" className="field mt-1" value={form.from_date}
            onChange={(e) => setForm({ ...form, from_date: e.target.value, to_date: form.to_date < e.target.value ? e.target.value : form.to_date })} />
        </label>
        <label className="text-xs text-slate-400">To
          <input required type="date" min={form.from_date} className="field mt-1" value={form.to_date} onChange={(e) => setForm({ ...form, to_date: e.target.value })} />
        </label>
        <label className="text-xs text-slate-400">Note
          <input className="field mt-1" placeholder="Service, phone booking…" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </label>
        <button className="btn-primary py-2.5 text-sm">Block</button>
      </form>
      {!rows ? <Loader2 className="mx-auto mt-10 animate-spin" />
        : rows.length === 0 ? <p className="mt-8 text-center text-slate-400">No upcoming blocked dates.</p>
          : (
            <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
              {rows.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                  <span><span className="font-medium">{carName(b.car_id)}</span> · {b.from_date} → {b.to_date}{b.note && <span className="text-slate-400"> · {b.note}</span>}</span>
                  <button onClick={() => remove(b.id)} aria-label="Remove block" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-red-300"><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          )}
    </section>
  )
}

function Stock() {
  const [units, setUnits] = useState(null)
  const [saved, setSaved] = useState('')
  useEffect(() => {
    supabase.from('fleet_stock').select('*').then(({ data, error }) => {
      if (error) alert(error.message)
      setUnits(Object.fromEntries(cars.map((c) => [c.id, data?.find((r) => r.car_id === c.id)?.units ?? 1])))
    })
  }, [])
  const save = async () => {
    const { error } = await supabase.from('fleet_stock').upsert(Object.entries(units).map(([car_id, u]) => ({ car_id: Number(car_id), units: Number(u) || 0 })))
    setSaved(error ? error.message : 'Saved')
    setTimeout(() => setSaved(''), 2500)
  }
  if (!units) return <Loader2 className="mx-auto mt-10 animate-spin" />
  return (
    <section className="max-w-xl">
      <p className="text-sm text-slate-400">How many of each model you own. A model shows as booked once confirmed bookings for the same dates reach this number. Set 0 to stop online bookings for it.</p>
      <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
        {cars.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <label htmlFor={`units-${c.id}`}>{c.name}</label>
            <input id={`units-${c.id}`} type="number" min={0} max={999} className="field w-24" value={units[c.id]}
              onChange={(e) => setUnits({ ...units, [c.id]: e.target.value })} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-3">
        <button onClick={save} className="btn-primary text-sm">Save</button>
        {saved && <span className="text-sm text-slate-400">{saved}</span>}
      </div>
    </section>
  )
}
