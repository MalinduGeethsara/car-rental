import { MessageCircle } from 'lucide-react'
import { BUSINESS } from '../data/cars.js'

// Always-visible chat button (sits under the modals, which use z-60)
export default function WhatsAppButton() {
  const text = encodeURIComponent('Hello DriveNow, I have a question about renting a vehicle.')
  return (
    <a href={`https://wa.me/${BUSINESS.whatsapp}?text=${text}`} target="_blank" rel="noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-[#25D366] p-3.5 font-semibold text-white shadow-lg shadow-black/40 transition hover:bg-[#1ebe5b] active:scale-95 sm:bottom-6 sm:right-6 sm:px-5">
      <MessageCircle size={22} />
      <span className="hidden sm:inline">Chat with us</span>
    </a>
  )
}
