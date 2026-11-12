import { motion } from 'motion/react'
import {
  IdCard, BookUser, CalendarClock, Wallet, UserRound, Fuel, ShieldCheck, Gauge, Ship,
  CalendarX, BedDouble, Clock, ChevronDown, Baby, Wifi, Navigation, UserPlus, Truck,
} from 'lucide-react'
import { extras, DRIVER_FEE, DRIVER_NIGHT, KM_PER_DAY, ONE_WAY_EXTRA, lkr } from '../data/cars.js'

const reveal = { initial: { opacity: 0, y: 30 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' } }

function Card({ icon: Icon, title, children, i = 0 }) {
  return (
    <motion.div {...reveal} transition={{ delay: i * 0.05 }} className="rounded-2xl border border-line bg-panel p-5">
      <Icon className="text-brand" size={24} />
      <h3 className="mt-3 font-semibold">{title}</h3>
      <div className="mt-1 text-sm text-slate-400">{children}</div>
    </motion.div>
  )
}

export function Requirements() {
  const self = [
    { icon: IdCard, title: 'Driving licence + IDP', text: 'Your home driving licence and an International Driving Permit. A foreign licence on its own is not accepted in Sri Lanka.' },
    { icon: BookUser, title: 'Sri Lankan recognition permit', text: 'A temporary permit from the Department of Motor Traffic, issued against your IDP, passport and visa. Send us copies before you arrive and we arrange it for you.' },
    { icon: CalendarClock, title: 'Age 21+', text: 'Main driver must be 21 or older and have held a licence for at least 1 year. Under 25 may pay a young-driver fee on SUVs.' },
    { icon: Wallet, title: 'Refundable deposit', text: 'Paid at pick-up in cash or by card, from Rs. 25,000 depending on the vehicle. It is also the most you pay if the car is damaged. Returned when the car comes back in good condition.' },
  ]
  return (
    <section id="requirements" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
      <motion.div {...reveal} className="max-w-2xl">
        <h2 className="text-3xl font-bold sm:text-4xl">What you need to rent</h2>
        <p className="mt-3 text-slate-400">Simple requirements, explained up front. Locals with a valid Sri Lankan licence only need their licence and NIC.</p>
      </motion.div>

      <h3 className="mt-10 text-sm font-semibold uppercase tracking-wider text-brand">Self-drive</h3>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {self.map((r, i) => <Card key={r.title} {...r} i={i}>{r.text}</Card>)}
      </div>

      <h3 className="mt-10 text-sm font-semibold uppercase tracking-wider text-brand">With driver</h3>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card icon={UserRound} title="No licence needed">Just your passport or NIC. Your driver handles the roads, parking and directions.</Card>
        <Card icon={BedDouble} title="Driver's room & meals" i={1}>The {lkr(DRIVER_FEE)}/day driver fee covers wages and meals. Most hotels give drivers a free room; if yours doesn't, it is {lkr(DRIVER_NIGHT)} per night.</Card>
        <Card icon={Clock} title="Up to 10 hours a day" i={2}>Drivers work around 10 hours a day. Longer days or late-night trips can be arranged for a small overtime fee.</Card>
        <Card icon={Gauge} title={`${KM_PER_DAY.driver} km per day`} i={3}>Plenty for a full island tour. Fuel, highway tolls and parking are paid as you go, so you only pay for what you use.</Card>
      </div>
    </section>
  )
}

const extraIcons = { cdw: ShieldCheck, child: Baby, driver2: UserPlus, wifi: Wifi, gps: Navigation, delivery: Truck }

export function Extras() {
  return (
    <section id="extras" className="border-y border-line bg-panel/50">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <motion.div {...reveal} className="max-w-2xl">
          <h2 className="text-3xl font-bold sm:text-4xl">Extras for a smoother trip</h2>
          <p className="mt-3 text-slate-400">Add any of these when you book. Prices are per day unless marked one-time.</p>
        </motion.div>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {extras.map((x, i) => {
            const Icon = extraIcons[x.id] ?? ShieldCheck
            return (
              <motion.div key={x.id} {...reveal} transition={{ delay: i * 0.05 }} className="flex items-start gap-4 rounded-2xl border border-line bg-ink p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand"><Icon size={22} /></span>
                <div className="min-w-0">
                  <h3 className="font-semibold">{x.label}</h3>
                  <p className="text-sm text-slate-400">{x.note}</p>
                  <p className="mt-1 text-sm font-semibold text-brand">{lkr(x.price)} <span className="font-normal text-slate-400">{x.per === 'day' ? '/ day' : 'one-time'}</span></p>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function Policies() {
  const items = [
    { icon: Fuel, title: 'Fuel: full-to-full', text: 'You receive the vehicle with a full tank and return it full. Missing fuel is charged per litre plus a refuelling service fee.' },
    { icon: Gauge, title: 'Mileage allowance', text: `${KM_PER_DAY.self} km/day self-drive, ${KM_PER_DAY.driver} km/day with driver, added up over the whole rental and counted from the pick-up point. Each car shows its extra-km rate.` },
    { icon: ShieldCheck, title: 'Insurance', text: 'Includes third-party cover, a collision damage waiver and theft waiver. You pay damage only up to the deposit amount, or nothing with the full insurance add-on. Personal belongings are not covered.' },
    { icon: CalendarX, title: 'Free cancellation', text: 'Cancel free up to 48 hours before pick-up. Later cancellations are charged one day of rental.' },
    { icon: Ship, title: 'Where you can drive', text: 'Anywhere on the island on proper roads. The car cannot leave Sri Lanka or go on ferries, and no off-road tracks inside national parks. Tell us in advance if you plan to drive in the Northern or Eastern provinces.' },
    { icon: UserRound, title: 'Named drivers only', text: 'Only drivers listed on the agreement may drive. Sub-letting or lending the vehicle voids the insurance.' },
  ]
  return (
    <section id="policies" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-6">
      <motion.h2 {...reveal} className="text-3xl font-bold sm:text-4xl">Rental policies</motion.h2>
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p, i) => <Card key={p.title} {...p} i={i}>{p.text}</Card>)}
      </div>
    </section>
  )
}

export function FAQ() {
  const faqs = [
    ['Can I drive in Sri Lanka with my foreign licence?', 'Not on its own. You need an International Driving Permit plus a temporary Sri Lankan permit from the Department of Motor Traffic, which is issued against your IDP, passport and visa. Send us copies before you arrive and we will arrange the permit, so it is ready when you collect the car.'],
    ['Is it better to self-drive or hire a driver?', 'Many visitors choose a driver: roads are busy, signs can be limited outside cities, and drivers know the best routes and stops. Self-drive suits confident drivers who want full flexibility, especially around Colombo and the south coast.'],
    ['How does the kilometre allowance work?', `Self-drive includes ${KM_PER_DAY.self} km per day and driver hire includes ${KM_PER_DAY.driver} km per day. The allowance is added up for the whole trip, so a short day and a long day balance out. Anything above that is charged at the vehicle's extra-km rate.`],
    ['Do you pick up from the airport?', 'Yes. Pick-up at Bandaranaike International Airport (BIA) is free at any hour. Your driver or our staff will meet you at arrivals with a name board.'],
    ['How do I pay?', 'Book now and pay at pick-up in LKR cash or by Visa/Mastercard. For long rentals we may ask for a small advance to hold the vehicle in peak season (December to April).'],
    ['When do I get my deposit back?', 'Cash deposits are returned at drop-off after a quick vehicle check. Card holds are released within 7 working days.'],
    ['What if the car breaks down?', 'Call our 24/7 line. We provide roadside help across the island and a replacement vehicle where needed.'],
    ['Can I do a one-way rental?', `Yes, for example pick up in Colombo and drop off in Galle or Kandy. One-way trips cost about ${ONE_WAY_EXTRA * 100}% more per km than a round trip, because the vehicle (and driver) must travel back empty.`],
    ['Does the driver need a room at my hotel?', `Most hotels in Sri Lanka provide free driver accommodation. If yours does not, the driver's room is ${lkr(DRIVER_NIGHT)} per night. Drivers work around 10 hours a day.`],
  ]
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 pb-20 sm:px-6">
      <motion.h2 {...reveal} className="text-center text-3xl font-bold sm:text-4xl">Frequently asked questions</motion.h2>
      <div className="mt-10 space-y-3">
        {faqs.map(([q, a]) => (
          <details key={q} className="group rounded-2xl border border-line bg-panel p-5 open:border-brand/50">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
              {q}
              <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">{a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
