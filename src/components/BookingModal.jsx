import { useEffect, useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { X, MessageCircle, Mail, Info } from 'lucide-react'
import { locations, extras, DRIVER_FEE, DRIVER_NIGHT, KM_PER_DAY, ONE_WAY_EXTRA, BUSINESS, lkr } from '../data/cars.js'

const today = new Date().toISOString().slice(0, 10)
const plusDays = (d, n) => new Date(new Date(d).getTime() + n * 86400000).toISOString().slice(0, 10)

export default function BookingModal({ car, booking, onClose }) {
  const [form, setForm] = useState(() => ({
    location: booking?.location ?? locations[0],
    pickup: booking?.pickup ?? today,
    dropoff: booking?.dropoff || plusDays(booking?.pickup ?? today, 3),
    driver: booking?.driver ?? 'self',
    extras: [],
  }))
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const toggle = (id) =>
    setForm({ ...form, extras: form.extras.includes(id) ? form.extras.filter((x) => x !== id) : [...form.extras, id] })

  // Close with Escape and stop the page behind from scrolling
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [onClose])

  const withDriver = form.driver === 'driver'
  const available = extras.filter((x) => !(withDriver && x.selfOnly))
  const chosen = available.filter((x) => form.extras.includes(x.id))

  const q = useMemo(() => {
    const days = Math.max(1, Math.round((new Date(form.dropoff) - new Date(form.pickup)) / 86400000) || 1)
    const rental = car.price * days
    const driver = withDriver ? DRIVER_FEE * days : 0
    const extrasTotal = chosen.reduce((s, x) => s + (x.per === 'day' ? x.price * days : x.price), 0)
    return { days, rental, driver, extrasTotal, total: rental + driver + extrasTotal, km: (withDriver ? KM_PER_DAY.driver : KM_PER_DAY.self) * days }
  }, [form, car, withDriver, chosen])

  const message = [
    `Hello DriveNow, I would like to book:`,
    `Vehicle: ${car.name}`,
    `Pick-up: ${form.location}`,
    `Dates: ${form.pickup} to ${form.dropoff} (${q.days} days)`,
    `Option: ${withDriver ? 'With driver' : 'Self-drive'}`,
    chosen.length ? `Extras: ${chosen.map((x) => x.label).join(', ')}` : null,
    `Estimated total: ${lkr(q.total)}`,
  ].filter(Boolean).join('\n')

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
          <label className="text-xs text-slate-400 sm:col-span-2">Pick-up location
            <select className="field mt-1" value={form.location} onChange={set('location')}>
              {locations.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label className="text-xs text-slate-400">Pick-up date
            <input type="date" min={today} className="field mt-1" value={form.pickup} onChange={set('pickup')} />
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
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Estimated total</dt><dd className="text-brand">{lkr(q.total)}</dd></div>
        </dl>

        <ul className="mt-4 space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2"><Info size={14} className="mt-0.5 shrink-0 text-brand" /> Includes {q.km.toLocaleString()} km ({withDriver ? KM_PER_DAY.driver : KM_PER_DAY.self} km/day, shared across the trip). Extra km: {lkr(withDriver ? car.extraKm.driver : car.extraKm.self)}/km. One-way trips cost about {ONE_WAY_EXTRA * 100}% more per km.</li>
          {withDriver
            ? <li className="flex gap-2"><Info size={14} className="mt-0.5 shrink-0 text-brand" /> Fuel, highway tolls and parking are paid separately. Driver's meals are included. Most hotels give drivers a free room; if not, {lkr(DRIVER_NIGHT)} per night.</li>
            : <li className="flex gap-2"><Info size={14} className="mt-0.5 shrink-0 text-brand" /> Refundable deposit of {lkr(car.deposit)} at pick-up. Full-to-full fuel. Bring your licence, IDP, passport and visa.</li>}
        </ul>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <a className="btn-primary bg-[#25D366] hover:bg-[#1ebe5b]" target="_blank" rel="noreferrer"
            href={`https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(message)}`}>
            <MessageCircle size={18} /> Book on WhatsApp
          </a>
          <a className="btn-ghost" href={`mailto:${BUSINESS.email}?subject=${encodeURIComponent('Booking: ' + car.name)}&body=${encodeURIComponent(message)}`}>
            <Mail size={18} /> Send by email
          </a>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">No payment now. We confirm availability within 30 minutes.</p>
      </motion.div>
    </div>
  )
}
