import { useEffect, useState } from 'react'
import { Car, Menu, X, Ticket } from 'lucide-react'
import { CurrencySelect } from '../lib/currency.jsx'
import { supabase } from '../lib/supabase.js'
import { reviews, GOOGLE_REVIEWS_URL } from '../data/cars.js'

const links = [
  { href: '#fleet', label: 'Fleet' },
  ...(reviews.length || GOOGLE_REVIEWS_URL ? [{ href: '#reviews', label: 'Reviews' }] : []),
  { href: '#requirements', label: 'Requirements' },
  { href: '#extras', label: 'Extras' },
  { href: '#policies', label: 'Policies' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'Contact' },
]

export default function Navbar({ onCheckBooking }) {
  // "My booking" needs the backend; hidden when it isn't configured
  const canCheck = supabase && onCheckBooking
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition ${scrolled || open ? 'bg-ink/80 backdrop-blur-xl border-b border-white/10' : ''}`}>
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <a href="#top" className="flex items-center gap-2 text-lg font-bold">
          <span className="grid size-9 place-items-center rounded-lg bg-brand"><Car size={20} /></span>
          <span>Drive<span className="text-brand">Now</span></span>
        </a>

        <ul className="hidden items-center gap-7 lg:flex">
          {links.map((l) => (
            <li key={l.href}><a href={l.href} className="text-sm text-slate-300 hover:text-white">{l.label}</a></li>
          ))}
        </ul>
        <div className="flex items-center gap-2 lg:gap-3">
          {canCheck && (
            <button onClick={onCheckBooking} className="hidden items-center gap-1.5 text-sm text-slate-300 hover:text-white sm:flex">
              <Ticket size={16} /> My booking
            </button>
          )}
          <CurrencySelect />
          <a href="#book" className="btn-primary hidden py-2 text-sm lg:inline-flex">Book now</a>
          <button className="p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {open && (
        <ul className="flex flex-col gap-1 px-4 pb-4 lg:hidden">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 hover:bg-white/5">{l.label}</a>
            </li>
          ))}
          {canCheck && (
            <li>
              <button onClick={() => { setOpen(false); onCheckBooking() }} className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left hover:bg-white/5">
                <Ticket size={16} /> My booking
              </button>
            </li>
          )}
          <li><a href="#book" onClick={() => setOpen(false)} className="btn-primary mt-2 w-full">Book now</a></li>
        </ul>
      )}
    </header>
  )
}
