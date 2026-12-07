import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
// Publishable key (sb_publishable_…); the legacy anon key name still works
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY

// null when no backend is configured: the site then falls back to WhatsApp / email booking
export const supabase = url && key ? createClient(url, key) : null

// Readable messages for errors raised in supabase/schema.sql
export const bookingError = (err) => {
  const m = err?.message ?? ''
  if (m.includes('not_available')) return 'Sorry, this vehicle was just booked for these dates. Please choose other dates or another vehicle.'
  if (m.includes('invalid_dates')) return 'Please check your pick-up and return dates.'
  if (m.includes('too_many_requests')) return 'Too many requests from this phone number. Please try again later or message us on WhatsApp.'
  return 'We could not send your request. Please try again, or book on WhatsApp instead.'
}
