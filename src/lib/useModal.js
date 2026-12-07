import { useEffect } from 'react'

// How many modals are open. A closing modal can unmount after the next one has opened
// (AnimatePresence exit), so only unlock scrolling when the last one closes.
let open = 0

// Close with Escape and stop the page behind from scrolling while a modal is open
export function useModal(onClose) {
  useEffect(() => {
    open++
    document.body.style.overflow = 'hidden'
    return () => {
      open--
      if (open === 0) document.body.style.overflow = ''
    }
  }, [])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
}
