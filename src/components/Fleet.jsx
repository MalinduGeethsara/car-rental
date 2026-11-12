import { motion, AnimatePresence } from 'motion/react'
import { Users, Fuel, Settings2, CarFront, Briefcase, Snowflake } from 'lucide-react'
import { cars, categories, DRIVER_FEE, KM_PER_DAY, lkr } from '../data/cars.js'

export default function Fleet({ filter, setFilter, booking, onRent }) {
  const list = filter === 'All' ? cars : cars.filter((c) => c.category === filter)
  const days = booking?.dropoff
    ? Math.max(1, Math.round((new Date(booking.dropoff) - new Date(booking.pickup)) / 86400000))
    : null
  const withDriver = booking?.driver === 'driver'
  const daily = (car) => car.price + (withDriver ? DRIVER_FEE : 0)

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
            <button key={c} onClick={() => setFilter(c)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${filter === c ? 'bg-brand text-white' : 'glass text-slate-300 hover:bg-white/10'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <motion.div layout className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((car) => (
            <motion.article key={car.id} layout
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              whileHover={{ y: -6 }}
              className="group flex flex-col rounded-2xl border border-line bg-panel p-5">
              <div className="relative grid h-36 place-items-center overflow-hidden rounded-xl"
                style={{ background: `radial-gradient(circle at 50% 70%, ${car.color}55, transparent 70%)` }}>
                <CarFront size={88} strokeWidth={1.2} className="transition duration-500 group-hover:scale-110" style={{ color: car.color }} />
                <span className="absolute left-2 top-2 rounded-md bg-ink/70 px-2 py-0.5 text-xs">{car.category}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold">{car.name}</h3>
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
                  {days && <span className="block text-xs text-slate-500">{lkr(daily(car) * days)} total</span>}
                </p>
                <button onClick={() => onRent(car)} className="btn-primary px-4 py-2 text-sm">Rent</button>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>
    </section>
  )
}
