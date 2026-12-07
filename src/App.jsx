import { lazy, Suspense, useCallback, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import Fleet from './components/Fleet.jsx'
import BookingModal from './components/BookingModal.jsx'
import CarDetails from './components/CarDetails.jsx'
import WhatsAppButton from './components/WhatsAppButton.jsx'
import CheckBooking from './components/CheckBooking.jsx'
import { HowItWorks, Features, Reviews, Contact, Footer } from './components/Sections.jsx'
import { Requirements, Extras, Policies, FAQ } from './components/RentalInfo.jsx'

// Scroll-driven 3D background, loaded after the page so text shows first
const Background3D = lazy(() => import('./components/Background3D.jsx'))

export default function App() {
  const [filter, setFilter] = useState('All')
  const [booking, setBooking] = useState(null)
  const [rentCar, setRentCar] = useState(null)
  const [detailCar, setDetailCar] = useState(null)
  const closeRent = useCallback(() => setRentCar(null), [])
  const closeDetails = useCallback(() => setDetailCar(null), [])
  const rentFromDetails = (car) => { setDetailCar(null); setRentCar(car) }
  const [checkOpen, setCheckOpen] = useState(false)
  const openCheck = useCallback(() => setCheckOpen(true), [])
  const closeCheck = useCallback(() => setCheckOpen(false), [])

  const onSearch = (form) => {
    setBooking(form)
    setFilter(form.type)
  }

  return (
    <>
      <Suspense fallback={null}>
        <Background3D />
      </Suspense>
      <Navbar onCheckBooking={openCheck} />
      <main>
        <Hero onSearch={onSearch} />
        <Fleet filter={filter} setFilter={setFilter} booking={booking} onRent={setRentCar} onDetails={setDetailCar} />
        <HowItWorks />
        <Requirements />
        <Extras />
        <Policies />
        <Features />
        <Reviews />
        <FAQ />
        <Contact />
      </main>
      <Footer />
      <AnimatePresence>
        {detailCar && <CarDetails key={'d' + detailCar.id} car={detailCar} onClose={closeDetails} onRent={rentFromDetails} onSelect={setDetailCar} />}
        {rentCar && <BookingModal key={rentCar.id} car={rentCar} booking={booking} onClose={closeRent} />}
        {checkOpen && <CheckBooking key="check" onClose={closeCheck} />}
      </AnimatePresence>
      <WhatsAppButton />
    </>
  )
}
