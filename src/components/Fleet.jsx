import { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Users, Fuel, Settings2, Briefcase, Snowflake, SlidersHorizontal, X } from 'lucide-react'
import { cars, categories, DRIVER_FEE, KM_PER_DAY, lkr } from '../data/cars.js'
import { daysBetween } from '../lib/dates.js'
import { Approx } from '../lib/currency.jsx'
import { useBusyCars } from '../lib/useAvailability.js'

const sorts = {
  recommended: { label: 'Recommended', fn: (a, b) => a.id - b.id },
  priceAsc: { label: 'Price: low to high', fn: (a, b) => a.price - b.price },
  priceDesc: { label: 'Price: high to low', fn: (a, b) => b.price - a.price },
  seats: { label: 'Most seats', fn: (a, b) => b.seats - a.seats || a.price - b.price },
}
const seatOptions = [[0, 'Any seats'], [5, '5+ seats'], [7, '7+ seats'], [10, '10+ seats']]
const transmissions = [...new Set(cars.map((c) => c.transmission))]
const fuels = [...new Set(cars.map((c) => c.fuel))]
const noFilters = { sort: 'recommended', seats: 0, transmission: '', fuel: '' }

export default function Fleet({ filter, setFilter, booking, onRent, onDetails }) {
  const [f, setF] = useState(noFilters)
  const set = (k) => (e) => setF({ ...f, [k]: k === 'seats' ? Number(e.target.value) : e.target.value })
  const active = f.seats || f.transmission || f.fuel
  const clearAll = () => { setF({ ...noFilters, sort: f.sort }); setFilter('All') }

  const list = useMemo(() => cars
    .filter((c) => filter === 'All' || c.category === filter)
    .filter((c) => c.seats >= f.seats)
    .filter((c) => !f.transmission || c.transmission === f.transmission)
    .filter((c) => !f.fuel || c.fuel === f.fuel)
    .sort(sorts[f.sort].fn), [filter, f])

  const days = booking?.dropoff ? daysBetween(booking.pickup, booking.dropoff) : null
  const withDriver = booking?.driver === 'driver'
  const daily = (car) => car.price + (withDriver ? DRIVER_FEE : 0)
  const busy = useBusyCars(booking?.pickup, booking?.dropoff)

  return (
    <section id="fleet" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">Choose your ride</h2>
          <p className="mt-2 text-slate-400">
            {days
              ? `${days} day${days > 1 ? 's' : ''} from ${booking.location} · ${withDriver ? 'with driver' : 'self-drive'}`
              : 'Well-maintained cars, vans and SUVs for every trip around the island.'}
          </p>
        </div>
        {/* horizontally scrollable chips on small screens */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          {categories.map((c) => (
            <button key={c} onClick={() => setFilter(c)} aria-pressed={filter === c}
              className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${filter === c ? 'bg-brand text-white' : 'glass text-slate-300 hover:bg-white/10'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <SlidersHorizontal size={16} className="text-slate-500" />
        <select aria-label="Sort by" className="field w-auto" value={f.sort} onChange={set('sort')}>
          {Object.entries(sorts).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
        </select>
        <select aria-label="Seats" className="field w-auto" value={f.seats} onChange={set('seats')}>
          {seatOptions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Transmission" className="field w-auto" value={f.transmission} onChange={set('transmission')}>
          <option value="">Any gearbox</option>
          {transmissions.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Fuel" className="field w-auto" value={f.fuel} onChange={set('fuel')}>
          <option value="">Any fuel</option>
          {fuels.map((t) => <option key={t}>{t}</option>)}
        </select>
        {active ? (
          <button onClick={() => setF({ ...noFilters, sort: f.sort })} className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-slate-400 hover:text-white">
            <X size={14} /> Clear filters
          </button>
        ) : null}
        <span className="ml-auto text-sm text-slate-500">{list.length} vehicle{list.length === 1 ? '' : 's'}</span>
      </div>

      {list.length === 0 && (
        <div className="mt-10 rounded-2xl border border-dashed border-line p-10 text-center text-slate-400">
          No vehicles match these filters.
          <button onClick={clearAll} className="ml-2 text-brand hover:underline">Show all vehicles</button>
        </div>
      )}

      <motion.div layout className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((car) => (
            <motion.article key={car.id} layout
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              whileHover={{ y: -6 }}
              className={`group flex flex-col rounded-2xl border border-line bg-panel p-5 ${busy.has(car.id) ? 'opacity-60' : ''}`}>
              <button onClick={() => onDetails(car)} aria-label={`View details of ${car.name}`}
                className="relative grid h-36 place-items-center overflow-hidden rounded-xl"
                style={{ background: `radial-gradient(circle at 50% 70%, ${car.color}55, transparent 70%)` }}>
                <img src={car.image} alt={car.name} loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                <span className="absolute left-2 top-2 rounded-md bg-ink/70 px-2 py-0.5 text-xs">{car.category}</span>
                {busy.has(car.id) && <span className="absolute right-2 top-2 rounded-md bg-red-600/90 px-2 py-0.5 text-xs font-medium">Booked for your dates</span>}
              </button>
              <h3 className="mt-4 text-lg font-semibold">
                <button onClick={() => onDetails(car)} className="text-left hover:text-brand">{car.name}</button>
              </h3>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-400">
                <li className="flex items-center gap-1"><Users size={14} /> {car.seats}</li>
                <li className="flex items-center gap-1"><Settings2 size={14} /> {car.transmission}</li>
                <li className="flex items-center gap-1"><Fuel size={14} /> {car.fuel}</li>
                <li className="flex items-center gap-1"><Briefcase size={14} /> {car.bags} bags</li>
                {car.ac && <li className="flex items-center gap-1"><Snowflake size={14} /> A/C</li>}
              </ul>
              <p className="mt-3 rounded-lg bg-ink/60 px-3 py-2 text-xs text-slate-400">
                {withDriver ? KM_PER_DAY.driver : KM_PER_DAY.self} km/day free · {lkr(withDriver ? car.extraKm.driver : car.extraKm.self)}/extra km
                {!withDriver && <> · Deposit {lkr(car.deposit)}</>}
              </p>
              <div className="mt-auto flex items-end justify-between pt-5">
                <p>
                  <span className="text-xl font-bold">{lkr(daily(car))}</span>
                  <span className="text-sm text-slate-400">/day</span>
                  <Approx lkr={daily(car)} className="block text-xs text-slate-500" />
                  {days && <span className="block text-xs text-slate-500">{lkr(daily(car) * days)} total</span>}
                </p>
                <div className="flex gap-2">
                  <button onClick={() => onDetails(car)} className="btn-ghost px-3 py-2 text-sm">Details</button>
                  <button onClick={() => onRent(car)} disabled={busy.has(car.id)} className="btn-primary px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50">Rent</button>
                </div>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  )
}
