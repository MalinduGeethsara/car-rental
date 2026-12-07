import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

// Set of car ids that are unavailable between two dates. Empty while loading, on error, or without a backend.
export function useBusyCars(from, to) {
  const [busy, setBusy] = useState(() => new Set())
  useEffect(() => {
    if (!supabase || !from || !to || to < from) { setBusy(new Set()); return }
    let stale = false
    supabase.rpc('busy_cars', { p_from: from, p_to: to }).then(({ data, error }) => {
      if (!stale) setBusy(new Set(error ? [] : data))
    })
    return () => { stale = true }
  }, [from, to])
  return busy
}
