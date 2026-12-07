import { createContext, useContext, useEffect, useState } from 'react'
import { CURRENCIES } from '../data/cars.js'

const CurrencyContext = createContext({ currency: 'LKR', setCurrency: () => {} })

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState(() => {
    const saved = typeof localStorage !== 'undefined' && localStorage.getItem('currency')
    return saved && CURRENCIES[saved] ? saved : 'LKR'
  })
  useEffect(() => { localStorage.setItem('currency', currency) }, [currency])
  return <CurrencyContext.Provider value={{ currency, setCurrency }}>{children}</CurrencyContext.Provider>
}

export const useCurrency = () => useContext(CurrencyContext)

// "≈ US$30" next to a rupee amount, or nothing when LKR is selected
export function Approx({ lkr, className = 'text-xs text-slate-500' }) {
  const { currency } = useCurrency()
  if (currency === 'LKR') return null
  const { label, rate } = CURRENCIES[currency]
  return <span className={className}>≈ {label}{Math.round(lkr / rate).toLocaleString('en-US')}</span>
}

export function CurrencySelect({ className = '' }) {
  const { currency, setCurrency } = useCurrency()
  return (
    <select aria-label="Show prices in" value={currency} onChange={(e) => setCurrency(e.target.value)}
      className={`rounded-lg border border-white/15 bg-ink/60 px-2 py-1.5 text-sm text-slate-200 outline-none [color-scheme:dark] focus:border-brand ${className}`}>
      {Object.entries(CURRENCIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
    </select>
  )
}
