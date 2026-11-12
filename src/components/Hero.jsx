import { useState } from 'react'
import { motion } from 'motion/react'
import { Star } from 'lucide-react'
import BookingForm from './BookingForm.jsx'
import { paint as carPaint } from '../lib/paint.js'

const paints = ['#f97316', '#ef4444', '#3b82f6', '#22c55e', '#e5e7eb', '#18181b']

export default function Hero({ onSearch }) {
  const [paint, setPaint] = useState(carPaint.color)
  const choose = (c) => { setPaint(c); carPaint.color = c }

  return (
    <section id="top" className="relative overflow-hidden pt-24">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-150 w-225 -translate-x-1/2 rounded-full bg-brand/20 blur-[120px]" />
      {/* soft shade behind the text so the 3D road lines don't reduce readability */}
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-3/5 bg-linear-to-r from-ink/80 via-ink/50 to-transparent lg:block" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-4 lg:py-10">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs text-slate-300">
            <Star size={14} className="fill-brand text-brand" /> Free pickup at Bandaranaike Airport (BIA)
          </span>
          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Explore Sri Lanka<br /><span className="text-brand">your way.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base text-slate-400 sm:text-lg">
            Self-drive or with a friendly local driver. From Colombo to Kandy, Ella and the southern beaches, with clear rupee prices and no hidden fees.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#book" className="btn-primary">Find a car</a>
            <a href="#fleet" className="btn-ghost">Browse fleet</a>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
            {[['150+', 'Vehicles'], ['9', 'Pickup points'], ['24/7', 'Support']].map(([n, l]) => (
              <div key={l}><dt className="text-2xl font-bold">{n}</dt><dd className="text-sm text-slate-400">{l}</dd></div>
            ))}
          </dl>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.9, delay: 0.2 }}
          className="relative h-80 sm:h-105 lg:h-130">
          {/* the 3D car is drawn by the page background (Background3D) so it sits on the same road */}
          <div className="glass absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full px-3 py-2">
            <span className="hidden text-xs text-slate-400 sm:inline">Paint:</span>
            {paints.map((c) => (
              <button key={c} onClick={() => choose(c)} aria-label={'Paint ' + c}
                className={`size-6 rounded-full border-2 transition ${paint === c ? 'scale-110 border-white' : 'border-transparent'}`}
                style={{ background: c }} />
            ))}
          </div>
        </motion.div>
      </div>

      <div id="book" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-16 pt-6 sm:px-6">
        <BookingForm onSearch={onSearch} />
      </div>
    </section>
  )
}
