import { useMemo, useState } from 'react'
import { useModal } from '../lib/useModal.js'
import { Approx } from '../lib/currency.jsx'
import { motion } from 'motion/react'
import { X, MessageCircle, Mail, Info, Send, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react'
import { locations, extras, DRIVER_FEE, DRIVER_NIGHT, KM_PER_DAY, ONE_WAY_EXTRA, BUSINESS, lkr } from '../data/cars.js'
import { todayStr, plusDays, daysBetween } from '../lib/dates.js'
import { supabase, bookingError } from '../lib/supabase.js'
import { useBusyCars } from '../lib/useAvailability.js'

const waLink = (text) => `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(text)}`

export default function BookingModal({ car, booking, onClose }) {
  const today = todayStr()
  const [form, setForm] = useState(() => {
    const pickup = booking?.pickup && booking.pickup >= today ? booking.pickup : today
    const dropoff = booking?.dropoff && booking.dropoff >= pickup ? booking.dropoff : plusDays(pickup, 3)
    const location = booking?.location ?? locations[0]
    return { location, returnLocation: location, pickup, dropoff, driver: booking?.driver ?? 'self', extras: [] }
  })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  // Keep the return date on or after the pick-up date
  const setPickup = (e) => {
    const pickup = e.target.value
    if (!pickup) return
    setForm({ ...form, pickup, dropoff: form.dropoff < pickup ? plusDays(pickup, 1) : form.dropoff })
  }
  // Return location follows pick-up until the user picks a different one
  const setLocation = (e) => {
    const location = e.target.value
    setForm({ ...form, location, returnLocation: form.returnLocation === form.location ? location : form.returnLocation })
  }
  const toggle = (id) =>
    setForm({ ...form, extras: form.extras.includes(id) ? form.extras.filter((x) => x !== id) : [...form.extras, id] })

  useModal(onClose)

  const withDriver = form.driver === 'driver'
  const available = extras.filter((x) => !(withDriver && x.selfOnly))
  const chosen = available.filter((x) => form.extras.includes(x.id))

  const q = useMemo(() => {
    const days = daysBetween(form.pickup, form.dropoff)
    const rental = car.price * days
    const driver = withDriver ? DRIVER_FEE * days : 0
    const extrasTotal = chosen.reduce((s, x) => s + (x.per === 'day' ? x.price * days : x.price), 0)
    // Driver's room: only on nights the hotel does not provide one, so shown as a maximum
    const driverNightsMax = withDriver ? DRIVER_NIGHT * days : 0
    return { days, rental, driver, extrasTotal, driverNightsMax, total: rental + driver + extrasTotal, km: (withDriver ? KM_PER_DAY.driver : KM_PER_DAY.self) * days }
  }, [form, car, withDriver, chosen])

  const oneWay = form.returnLocation !== form.location

  const message = [
    `Hello DriveNow, I would like to book:`,
    `Vehicle: ${car.name}`,
    `Pick-up: ${form.location}`,
    `Return: ${form.returnLocation}${oneWay ? ' (one-way)' : ''}`,
    `Dates: ${form.pickup} to ${form.dropoff} (${q.days} days)`,
    `Option: ${withDriver ? 'With driver' : 'Self-drive'}`,
    chosen.length ? `Extras: ${chosen.map((x) => x.label).join(', ')}` : null,
    `Estimated total: ${lkr(q.total)}${oneWay ? ' + one-way fee' : ''}${withDriver ? ' + driver rooms if needed' : ''}`,
  ].filter(Boolean).join('\n')

  const [contact, setContact] = useState({ name: '', phone: '', email: '', notes: '' })
  const setC = (k) => (e) => setContact({ ...contact, [k]: e.target.value })
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [ref, setRef] = useState(null)
  const unavailable = useBusyCars(form.pickup, form.dropoff).has(car.id)

  const submit = async (e) => {
    e.preventDefault()
    setSending(true)
    setSendError('')
    const { data, error } = await supabase.rpc('create_booking', {
      b: {
        car_id: car.id, car_name: car.name, pickup: form.pickup, dropoff: form.dropoff,
        location: form.location, return_location: form.returnLocation, driver: form.driver,
        extras: chosen.map((x) => x.id), ...contact, estimate: q.total,
      },
    })
    setSending(false)
    if (error) setSendError(bookingError(error))
    else setRef(data)
  }

  if (ref) {
    return (
      <div className="fixed inset-0 z-60 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
        <motion.div role="dialog" aria-modal="true" aria-label="Booking request sent"
          initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-t-3xl border border-line bg-panel p-6 text-center sm:rounded-3xl sm:p-8">
          <CheckCircle2 size={48} className="mx-auto text-green-400" />
          <h2 className="mt-4 text-2xl font-bold">Request sent!</h2>
          <p className="mt-2 text-slate-400">Your booking reference</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-brand">{ref}</p>
          <p className="mt-4 text-sm text-slate-400">
            {car.name} · {form.pickup} to {form.dropoff}. We will check availability and confirm on WhatsApp or by phone within 30 minutes. No payment is taken now.
          </p>
          <p className="mt-2 text-xs text-slate-500">Save this reference. You can check its status any time under <span className="text-slate-300">My booking</span> at the top of the page.</p>
          <div className="mt-6 grid gap-3">
            <a className="btn-ghost" target="_blank" rel="noreferrer" href={waLink(`Hello DriveNow, my booking reference is ${ref} (${car.name}, ${form.pickup} to ${form.dropoff}).`)}>
              <MessageCircle size={18} /> Message us about {ref}
            </a>
            <button onClick={onClose} className="btn-primary">Done</button>
          </div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-60 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={`Book ${car.name}`}
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-line bg-panel p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-brand">{car.category}</p>
            <h2 className="text-2xl font-bold">{car.name}</h2>
            <p className="text-sm text-slate-400">{lkr(car.price)} / day · {car.seats} seats · {car.transmission}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-white/10"><X /></button>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-slate-400">Pick-up location
            <select className="field mt-1" value={form.location} onChange={setLocation}>
              {locations.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-400">Return location
            <select className="field mt-1" value={form.returnLocation} onChange={set('returnLocation')}>
              {locations.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-400">Pick-up date
            <input type="date" min={today} className="field mt-1" value={form.pickup} onChange={setPickup} />
          </label>
          <label className="text-xs text-slate-400">Return date
            <input type="date" min={form.pickup} className="field mt-1" value={form.dropoff} onChange={set('dropoff')} />
          </label>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-ink p-1">
          {[['self', 'Self-drive'], ['driver', 'With driver']].map(([v, l]) => (
            <button key={v} onClick={() => setForm({ ...form, driver: v })}
              className={`rounded-lg py-2 text-sm font-medium transition ${form.driver === v ? 'bg-brand text-white' : 'text-slate-400 hover:text-white'}`}>
              {l}
            </button>
          ))}
        </div>

        <h3 className="mt-6 font-semibold">Extras</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {available.map((x) => (
            <label key={x.id} className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition ${form.extras.includes(x.id) ? 'border-brand bg-brand/10' : 'border-line hover:border-slate-500'}`}>
              <input type="checkbox" className="mt-1 accent-brand" checked={form.extras.includes(x.id)} onChange={() => toggle(x.id)} />
              <span className="text-sm">
                <span className="block font-medium">{x.label}</span>
                <span className="block text-xs text-slate-400">{lkr(x.price)} {x.per === 'day' ? '/ day' : 'one-time'} · {x.note}</span>
              </span>
            </label>
          ))}
        </div>

        <dl className="mt-6 space-y-2 rounded-2xl bg-ink p-4 text-sm">
          <div className="flex justify-between"><dt className="text-slate-400">Rental ({q.days} days × {lkr(car.price)})</dt><dd>{lkr(q.rental)}</dd></div>
          {withDriver && <div className="flex justify-between"><dt className="text-slate-400">Driver ({q.days} days × {lkr(DRIVER_FEE)})</dt><dd>{lkr(q.driver)}</dd></div>}
          {q.extrasTotal > 0 && <div className="flex justify-between"><dt className="text-slate-400">Extras</dt><dd>{lkr(q.extrasTotal)}</dd></div>}
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Estimated total</dt><dd className="text-right text-brand">{lkr(q.total)}<Approx lkr={q.total} className="block text-xs font-normal text-slate-400" /></dd></div>
          {withDriver && <div className="flex justify-between text-xs"><dt className="text-slate-400">+ Driver room, only if your hotel has none (up to {q.days} nights × {lkr(DRIVER_NIGHT)})</dt><dd className="text-slate-300">up to {lkr(q.driverNightsMax)}</dd></div>}
          {oneWay && <div className="flex justify-between text-xs"><dt className="text-slate-400">+ One-way fee ({form.location} → {form.returnLocation})</dt><dd className="text-slate-300">confirmed by us</dd></div>}
        </dl>

        <ul className="mt-4 space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2"><Info size={14} className="mt-0.5 shrink-0 text-brand" /> Includes {q.km.toLocaleString()} km ({withDriver ? KM_PER_DAY.driver : KM_PER_DAY.self} km/day, shared across the trip). Extra km: {lkr(withDriver ? car.extraKm.driver : car.extraKm.self)}/km. One-way trips cost about {ONE_WAY_EXTRA * 100}% more per km.</li>
          {withDriver
            ? <li className="flex gap-2"><Info size={14} className="mt-0.5 shrink-0 text-brand" /> Fuel, highway tolls and parking are paid separately. Driver's meals are included. Most hotels give drivers a free room; if not, {lkr(DRIVER_NIGHT)} per night.</li>
            : <li className="flex gap-2"><Info size={14} className="mt-0.5 shrink-0 text-brand" /> Refundable deposit of {lkr(car.deposit)} at pick-up. Full-to-full fuel. Bring your licence, IDP, passport and visa.</li>}
        </ul>

        {unavailable && (
          <p role="alert" className="mt-6 flex gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            <AlertTriangle size={18} className="shrink-0" /> This vehicle is already booked for some of these dates. Try other dates or another vehicle.
          </p>
        )}

        {supabase ? (
          <form onSubmit={submit} className="mt-6">
            <h3 className="font-semibold">Your details</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-slate-400">Full name
                <input required minLength={2} maxLength={100} autoComplete="name" className="field mt-1" value={contact.name} onChange={setC('name')} />
              </label>
              <label className="text-xs text-slate-400">WhatsApp / phone (with country code)
                <input required type="tel" minLength={6} maxLength={30} autoComplete="tel" placeholder="+44 7700 900000" className="field mt-1" value={contact.phone} onChange={setC('phone')} />
              </label>
              <label className="text-xs text-slate-400 sm:col-span-2">Email (optional)
                <input type="email" maxLength={200} autoComplete="email" className="field mt-1" value={contact.email} onChange={setC('email')} />
              </label>
              <label className="text-xs text-slate-400 sm:col-span-2">Notes (optional)
                <textarea rows={2} maxLength={1000} placeholder="Flight number, hotel, trip route…" className="field mt-1" value={contact.notes} onChange={setC('notes')} />
              </label>
            </div>
            {sendError && <p role="alert" className="mt-3 text-sm text-red-300">{sendError}</p>}
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <button disabled={sending || unavailable} className="btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} Send booking request
              </button>
              <a className="btn-ghost" target="_blank" rel="noreferrer" href={waLink(message)}>
                <MessageCircle size={18} /> WhatsApp instead
              </a>
            </div>
          </form>
        ) : (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <a className="btn-primary bg-[#25D366] hover:bg-[#1ebe5b]" target="_blank" rel="noreferrer" href={waLink(message)}>
              <MessageCircle size={18} /> Book on WhatsApp
            </a>
            <a className="btn-ghost" href={`mailto:${BUSINESS.email}?subject=${encodeURIComponent('Booking: ' + car.name)}&body=${encodeURIComponent(message)}`}>
              <Mail size={18} /> Send by email
            </a>
          </div>
        )}
        <p className="mt-3 text-center text-xs text-slate-500">No payment now. We confirm availability within 30 minutes.</p>
      </motion.div>
    </div>
  )
}
