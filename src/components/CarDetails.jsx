import { useState } from 'react'
import { motion } from 'motion/react'
import { X, Users, Briefcase, Settings2, Fuel, Snowflake, Gauge, Wallet, UserRound } from 'lucide-react'
import { cars, DRIVER_FEE, KM_PER_DAY, lkr } from '../data/cars.js'
import { useModal } from '../lib/useModal.js'
import { Approx } from '../lib/currency.jsx'

// Same category first, then the closest in price
const similarTo = (car) => cars
  .filter((c) => c.id !== car.id)
  .sort((a, b) => (b.category === car.category) - (a.category === car.category) || Math.abs(a.price - car.price) - Math.abs(b.price - car.price))
  .slice(0, 3)

export default function CarDetails({ car, onClose, onRent, onSelect }) {
  useModal(onClose)
  // Add more photos per car with an `images: [...]` array in cars.js
  const images = car.images?.length ? car.images : [car.image]
  const [shown, setShown] = useState(0)

  const specs = [
    [Users, 'Seats', car.seats],
    [Briefcase, 'Luggage', `${car.bags} bags`],
    [Settings2, 'Gearbox', car.transmission],
    [Fuel, 'Fuel', car.fuel],
    [Snowflake, 'Air conditioning', car.ac ? 'Yes' : 'No'],
    [Wallet, 'Deposit (self-drive)', lkr(car.deposit)],
  ]

  return (
    <div className="fixed inset-0 z-60 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={`${car.name} details`}
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl border border-line bg-panel p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-brand">{car.category}</p>
            <h2 className="text-2xl font-bold">{car.name}</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-white/10"><X /></button>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl" style={{ background: `radial-gradient(circle at 50% 70%, ${car.color}55, transparent 70%)` }}>
          <img src={images[shown]} alt={car.name} className="aspect-video w-full object-cover" />
        </div>
        {images.length > 1 && (
          <div className="mt-2 flex gap-2 overflow-x-auto">
            {images.map((src, i) => (
              <button key={src} onClick={() => setShown(i)} aria-label={`Photo ${i + 1}`}
                className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${i === shown ? 'border-brand' : 'border-transparent opacity-70'}`}>
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {specs.map(([Icon, label, value]) => (
            <div key={label} className="rounded-xl bg-ink p-3">
              <dt className="flex items-center gap-1.5 text-xs text-slate-400"><Icon size={14} /> {label}</dt>
              <dd className="mt-1 font-semibold">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            ['Self-drive', car.price, KM_PER_DAY.self, car.extraKm.self, Gauge],
            ['With driver', car.price + DRIVER_FEE, KM_PER_DAY.driver, car.extraKm.driver, UserRound],
          ].map(([label, perDay, km, extra, Icon]) => (
            <div key={label} className="rounded-xl border border-line p-4">
              <p className="flex items-center gap-1.5 text-sm text-slate-400"><Icon size={14} /> {label}</p>
              <p className="mt-1 text-xl font-bold">{lkr(perDay)}<span className="text-sm font-normal text-slate-400">/day</span></p>
              <Approx lkr={perDay} />
              <p className="mt-1 text-xs text-slate-400">{km} km/day free · {lkr(extra)} per extra km</p>
            </div>
          ))}
        </div>

        <button onClick={() => onRent(car)} className="btn-primary mt-5 w-full">Book this {car.category === 'Van' ? 'van' : 'car'}</button>

        <h3 className="mt-8 font-semibold">Similar vehicles</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {similarTo(car).map((c) => (
            <button key={c.id} onClick={() => { setShown(0); onSelect(c) }}
              className="flex items-center gap-3 rounded-xl border border-line p-2 text-left transition hover:border-slate-500 sm:flex-col sm:items-stretch">
              <img src={c.image} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded-lg object-cover sm:h-24 sm:w-full" />
              <span className="text-sm">
                <span className="block font-medium">{c.name}</span>
                <span className="text-xs text-slate-400">{lkr(c.price)}/day · {c.seats} seats</span>
              </span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
