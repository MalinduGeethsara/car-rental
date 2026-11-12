import { lazy, Suspense, useState } from 'react'
import { AnimatePresence } from 'motion/react'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import Fleet from './components/Fleet.jsx'
import BookingModal from './components/BookingModal.jsx'
import { HowItWorks, Features, Contact, Footer } from './components/Sections.jsx'
import { Requirements, Extras, Policies, FAQ } from './components/RentalInfo.jsx'

// Scroll-driven 3D background, loaded after the page so text shows first
const Background3D = lazy(() => import('./components/Background3D.jsx'))

export default function App() {
  const [filter, setFilter] = useState('All')
  const [booking, setBooking] = useState(null)
  const [rentCar, setRentCar] = useState(null)

  const onSearch = (form) => {
    setBooking(form)
    setFilter(form.type)
  }

  return (
    <>
      <Suspense fallback={null}>
        <Background3D />
      </Suspense>
      <Navbar />
      <main>
        <Hero onSearch={onSearch} />
        <Fleet filter={filter} setFilter={setFilter} booking={booking} onRent={setRentCar} />
        <HowItWorks />
        <Requirements />
        <Extras />
        <Policies />
        <Features />
        <FAQ />
        <Contact />
      </main>
      <Footer />
      <AnimatePresence>
        {rentCar && <BookingModal key={rentCar.id} car={rentCar} booking={booking} onClose={() => setRentCar(null)} />}
      </AnimatePresence>
    </>
  )
}
