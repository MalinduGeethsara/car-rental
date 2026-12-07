import { useState } from 'react'
import { motion } from 'motion/react'
import { X, Search, Loader2, MessageCircle, Clock, CheckCircle2, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase.js'
import { useModal } from '../lib/useModal.js'
import { extras, BUSINESS, lkr } from '../data/cars.js'

const statusInfo = {
  pending: { icon: Clock, label: 'Waiting for confirmation', text: 'We have your request and will confirm on WhatsApp or by phone soon.', cls: 'border-amber-500/40 bg-amber-500/10 text-amber-200' },
  confirmed: { icon: CheckCircle2, label: 'Confirmed', text: 'Your vehicle is reserved. See you at pick-up!', cls: 'border-green-500/40 bg-green-500/10 text-green-200' },
  cancelled: { icon: XCircle, label: 'Cancelled', text: 'This booking was cancelled. Message us if you think this is a mistake.', cls: 'border-slate-500/40 bg-slate-500/10 text-slate-300' },
}

export default function CheckBooking({ onClose }) {
  useModal(onClose)
  const [ref, setRef] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null) // null = not searched, false = not found, object = booking
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    const { data, error } = await supabase.rpc('lookup_booking', { p_ref: ref, p_phone: phone })
    setBusy(false)
    if (error) setError('Could not check right now. Please try again or message us on WhatsApp.')
    else setResult(data?.[0] ?? false)
  }

  const b = result || null
  const s = b && statusInfo[b.status]
  const wa = b && `https://wa.me/${BUSINESS.whatsapp}?text=${encodeURIComponent(`Hello DriveNow, about my booking ${b.ref} (${b.car_name}, ${b.pickup} to ${b.dropoff}): `)}`

  return (
    <div className="fixed inset-0 z-60 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label="Check my booking"
        initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-panel p-5 sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Check my booking</h2>
            <p className="text-sm text-slate-400">Enter the reference you got when booking and the phone number you used.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 hover:bg-white/10"><X /></button>
        </div>

        <form onSubmit={submit} className="mt-5 grid gap-3">
          <label className="text-xs text-slate-400">Booking reference
            <input required placeholder="DN-3F9A1C" autoCapitalize="characters" className="field mt-1 font-mono uppercase"
              value={ref} onChange={(e) => { setRef(e.target.value); setResult(null) }} />
          </label>
          <label className="text-xs text-slate-400">Phone number
            <input required type="tel" autoComplete="tel" placeholder="+44 7700 900000" className="field mt-1"
              value={phone} onChange={(e) => { setPhone(e.target.value); setResult(null) }} />
          </label>
          <button disabled={busy} className="btn-primary">
            {busy ? <Loader2 size={18} className="animate-spin" /> : <Search size={18} />} Check status
          </button>
        </form>

        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
        {result === false && (
          <p role="alert" className="mt-4 rounded-xl border border-line p-3 text-sm text-slate-300">
            No booking found with that reference and phone number. Check both and try again, or{' '}
            <a className="text-brand hover:underline" target="_blank" rel="noreferrer" href={`https://wa.me/${BUSINESS.whatsapp}`}>message us on WhatsApp</a>.
          </p>
        )}

        {b && (
          <div className="mt-5" aria-live="polite">
            <div className={`flex gap-3 rounded-xl border p-4 ${s.cls}`}>
              <s.icon size={22} className="shrink-0" />
              <div>
                <p className="font-semibold">{s.label}</p>
                <p className="text-sm opacity-90">{s.text}</p>
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-slate-400">Reference</dt><dd className="font-mono text-brand">{b.ref}</dd>
              <dt className="text-slate-400">Vehicle</dt><dd>{b.car_name} · {b.driver === 'driver' ? 'with driver' : 'self-drive'}</dd>
              <dt className="text-slate-400">Dates</dt><dd>{b.pickup} → {b.dropoff}</dd>
              <dt className="text-slate-400">Pick-up</dt><dd>{b.location}</dd>
              {b.return_location !== b.location && <><dt className="text-slate-400">Return</dt><dd>{b.return_location}</dd></>}
              {b.extras.length > 0 && <><dt className="text-slate-400">Extras</dt><dd>{b.extras.map((id) => extras.find((x) => x.id === id)?.label ?? id).join(', ')}</dd></>}
              <dt className="text-slate-400">Estimate</dt><dd>{lkr(b.estimate)}</dd>
            </dl>
            <a className="btn-ghost mt-5 w-full" target="_blank" rel="noreferrer" href={wa}>
              <MessageCircle size={18} /> Change or cancel on WhatsApp
            </a>
          </div>
        )}
      </motion.div>
    </div>
  )
}
