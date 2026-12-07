import { useState } from 'react'
import { MapPin, Calendar, Search, UserRound } from 'lucide-react'
import { locations, categories } from '../data/cars.js'
import { todayStr, plusDays } from '../lib/dates.js'

export default function BookingForm({ onSearch }) {
  const today = todayStr()
  const [form, setForm] = useState({ location: locations[0], pickup: today, dropoff: '', type: 'All', driver: 'self' })
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  // Keep the return date on or after the pick-up date
  const setPickup = (e) => {
    const pickup = e.target.value
    setForm({ ...form, pickup, dropoff: form.dropoff && pickup && form.dropoff < pickup ? plusDays(pickup, 1) : form.dropoff })
  }

  const submit = (e) => {
    e.preventDefault()
    onSearch?.(form)
    document.getElementById('fleet')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <form onSubmit={submit} className="glass grid gap-4 rounded-2xl p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_auto] lg:items-end">
      <label className="text-xs text-slate-400 sm:col-span-2 lg:col-span-1">
        <span className="mb-1.5 flex items-center gap-1"><MapPin size={14} /> Pick-up location</span>
        <select className="field" value={form.location} onChange={set('location')}>
          {locations.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <label className="text-xs text-slate-400">
        <span className="mb-1.5 flex items-center gap-1"><Calendar size={14} /> Pick-up date</span>
        <input type="date" required min={today} className="field" value={form.pickup} onChange={setPickup} />
      </label>
      <label className="text-xs text-slate-400">
        <span className="mb-1.5 flex items-center gap-1"><Calendar size={14} /> Return date</span>
        <input type="date" required min={form.pickup || today} className="field" value={form.dropoff} onChange={set('dropoff')} />
      </label>
      <label className="text-xs text-slate-400">
        <span className="mb-1.5 block">Vehicle type</span>
        <select className="field" value={form.type} onChange={set('type')}>
          {categories.map((t) => <option key={t}>{t}</option>)}
        </select>
      </label>
      <label className="text-xs text-slate-400">
        <span className="mb-1.5 flex items-center gap-1"><UserRound size={14} /> Driver</span>
        <select className="field" value={form.driver} onChange={set('driver')}>
          <option value="self">Self-drive</option>
          <option value="driver">With driver</option>
        </select>
      </label>
      <button className="btn-primary sm:col-span-2 lg:col-span-1"><Search size={18} /> Search</button>
    </form>
  )
}
