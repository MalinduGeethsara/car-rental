import { motion } from 'motion/react'
import { BUSINESS, reviews, GOOGLE_REVIEWS_URL } from '../data/cars.js'
import { Search, CalendarCheck, KeyRound, ShieldCheck, UserRound, Plane, Headphones, Phone, Mail, MapPin, MessageCircle, Star, ExternalLink } from 'lucide-react'

const reveal = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
}

export function HowItWorks() {
  const steps = [
    { icon: Search, title: 'Choose', text: 'Pick a location, dates and the car that fits your trip.' },
    { icon: CalendarCheck, title: 'Book', text: 'Send your request on WhatsApp or email. We confirm within 30 minutes, and you pay at pick-up.' },
    { icon: KeyRound, title: 'Drive', text: 'Collect your keys, or meet your driver at the airport or hotel.' },
  ]
  return (
    <section id="how" className="scroll-mt-20 border-y border-line bg-panel/50">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-bold sm:text-4xl">Rent in 3 easy steps</h2>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <motion.div key={s.title} {...reveal} transition={{ delay: i * 0.15 }} className="relative rounded-2xl border border-line bg-ink p-6">
              <span className="absolute right-5 top-4 text-5xl font-black text-white/5">0{i + 1}</span>
              <s.icon className="text-brand" size={32} />
              <h3 className="mt-4 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-slate-400">{s.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Features() {
  const items = [
    { icon: ShieldCheck, title: 'Full insurance', text: 'Every vehicle has full insurance and valid revenue licence.' },
    { icon: UserRound, title: 'Experienced drivers', text: 'English-speaking local drivers who know every road on the island.' },
    { icon: Plane, title: 'Airport pickup', text: 'Meet & greet at Bandaranaike Airport, day or night.' },
    { icon: Headphones, title: '24/7 support', text: 'Help in Sinhala, Tamil and English, anywhere in Sri Lanka.' },
  ]
  return (
    <section id="features" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <motion.div {...reveal}>
          <h2 className="text-3xl font-bold sm:text-4xl">Why drivers choose <span className="text-brand">DriveNow</span></h2>
          <p className="mt-4 text-slate-400">Locals and tourists rent with us for well-kept vehicles, honest rupee prices and drivers who know Sri Lanka.</p>
        </motion.div>
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((f, i) => (
            <motion.div key={f.title} {...reveal} transition={{ delay: i * 0.1 }} className="glass rounded-2xl p-5">
              <f.icon className="text-brand" />
              <h3 className="mt-3 font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-400">{f.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

// Hidden until real reviews or a Google reviews link are added in cars.js
export function Reviews() {
  if (!reviews.length && !GOOGLE_REVIEWS_URL) return null
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null
  return (
    <section id="reviews" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">What our customers say</h2>
          {avg && (
            <p className="mt-2 flex items-center gap-2 text-slate-400">
              <Stars n={Math.round(avg)} /> {avg.toFixed(1)} from {reviews.length} review{reviews.length === 1 ? '' : 's'}
            </p>
          )}
        </div>
        {GOOGLE_REVIEWS_URL && (
          <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noreferrer" className="btn-ghost text-sm">
            Read all reviews on Google <ExternalLink size={16} />
          </a>
        )}
      </div>
      {reviews.length > 0 && (
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((r, i) => (
            <motion.figure key={r.name + i} {...reveal} transition={{ delay: (i % 3) * 0.1 }} className="glass flex flex-col rounded-2xl p-6">
              <Stars n={r.rating} />
              <blockquote className="mt-3 flex-1 text-slate-300">“{r.text}”</blockquote>
              <figcaption className="mt-4 text-sm">
                <span className="font-semibold">{r.name}</span>
                {r.from && <span className="text-slate-400"> · {r.from}</span>}
                {(r.car || r.date) && <span className="block text-xs text-slate-500">{[r.car, r.date].filter(Boolean).join(' · ')}</span>}
              </figcaption>
            </motion.figure>
          ))}
        </div>
      )}
    </section>
  )
}

function Stars({ n }) {
  return (
    <span className="flex gap-0.5" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} className={i <= n ? 'fill-brand text-brand' : 'text-slate-600'} />)}
    </span>
  )
}

export function Contact() {
  const input = 'field bg-white/15 border-white/20 placeholder:text-orange-100'
  return (
    <section id="contact" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-20 sm:px-6">
      <motion.div {...reveal} className="grid gap-8 overflow-hidden rounded-3xl bg-linear-to-br from-brand to-orange-700 p-6 sm:p-10 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold sm:text-4xl">Ready to hit the road?</h2>
          <p className="mt-3 text-orange-100">Send us a message and our team will confirm your booking within minutes.</p>
          <ul className="mt-6 space-y-3 text-orange-50">
            <li><a href={`tel:${BUSINESS.phone.replace(/\s/g, '')}`} className="flex items-center gap-3 hover:underline"><Phone size={18} /> {BUSINESS.phone}</a></li>
            <li><a href={`https://wa.me/${BUSINESS.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:underline"><MessageCircle size={18} /> WhatsApp: {BUSINESS.whatsappLabel}</a></li>
            <li><a href={`mailto:${BUSINESS.email}`} className="flex items-center gap-3 hover:underline"><Mail size={18} /> {BUSINESS.email}</a></li>
            <li className="flex items-center gap-3"><MapPin size={18} /> {BUSINESS.address}</li>
          </ul>
        </div>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); e.target.reset(); alert('Thanks! We will contact you shortly.') }}>
          <div className="grid gap-3 sm:grid-cols-2">
            <input required placeholder="Name" className={input} />
            <input required type="tel" placeholder="Phone" className={input} />
          </div>
          <input required type="email" placeholder="Email" className={input} />
          <textarea rows={4} placeholder="Which vehicle, dates and trip route? (e.g. Airport → Kandy → Ella)" className={input} />
          <button className="rounded-xl bg-ink px-5 py-3 font-semibold transition hover:bg-black">Send request</button>
        </form>
      </motion.div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
        <p>© {new Date().getFullYear()} DriveNow Car Rental, Sri Lanka. All rights reserved.</p>
        <div className="flex gap-6">
          <a href="#" className="hover:text-white">Terms</a>
          <a href="#" className="hover:text-white">Privacy</a>
          <a href="#contact" className="hover:text-white">Help</a>
        </div>
      </div>
    </footer>
  )
}
