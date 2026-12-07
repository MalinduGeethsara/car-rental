export const categories = ['All', 'Economy', 'Sedan', 'SUV', 'Van', 'Electric']

// All amounts in LKR. US$/€ figures from Sri Lankan rental market converted at ~Rs. 300 = US$1, ~Rs. 330 = €1.
// price: per day · deposit: refundable security deposit (self-drive only)
// extraKm.self: per km over the allowance when self-driving (market ≈ US$0.70/km for cars)
// extraKm.driver: per km over the allowance with driver (market ≈ US$0.35 car, 0.45 small van, 0.85 large van)
export const cars = [
  { id: 1, name: 'Suzuki Wagon R', image: '/cars/wagon-r.jpg', category: 'Economy', price: 6500, deposit: 25000, extraKm: { self: 210, driver: 105 }, seats: 4, bags: 2, transmission: 'Automatic', fuel: 'Hybrid', ac: true, color: '#93c5fd' },
  { id: 2, name: 'Toyota Axio', image: '/cars/axio.jpg', category: 'Sedan', price: 9000, deposit: 30000, extraKm: { self: 210, driver: 105 }, seats: 5, bags: 3, transmission: 'Automatic', fuel: 'Hybrid', ac: true, color: '#e2e8f0' },
  { id: 3, name: 'Toyota Prius', image: '/cars/prius.jpg', category: 'Sedan', price: 11000, deposit: 40000, extraKm: { self: 210, driver: 105 }, seats: 5, bags: 3, transmission: 'Automatic', fuel: 'Hybrid', ac: true, color: '#cbd5e1' },
  { id: 4, name: 'Toyota Premio', image: '/cars/premio.jpg', category: 'Sedan', price: 12000, deposit: 40000, extraKm: { self: 210, driver: 105 }, seats: 5, bags: 3, transmission: 'Automatic', fuel: 'Petrol', ac: true, color: '#a5b4fc' },
  { id: 5, name: 'Honda Vezel', image: '/cars/vezel.jpg', category: 'SUV', price: 13500, deposit: 50000, extraKm: { self: 240, driver: 135 }, seats: 5, bags: 3, transmission: 'Automatic', fuel: 'Hybrid', ac: true, color: '#86efac' },
  { id: 6, name: 'Toyota Land Cruiser Prado', image: '/cars/prado.jpg', category: 'SUV', price: 35000, deposit: 100000, extraKm: { self: 300, driver: 255 }, seats: 7, bags: 5, transmission: 'Automatic', fuel: 'Diesel', ac: true, color: '#fca5a5' },
  { id: 7, name: 'Toyota KDH Van', image: '/cars/kdh.jpg', category: 'Van', price: 18000, deposit: 60000, extraKm: { self: 255, driver: 255 }, seats: 14, bags: 10, transmission: 'Manual', fuel: 'Diesel', ac: true, color: '#fde68a' },
  { id: 8, name: 'Nissan Leaf', image: '/cars/leaf.jpg', category: 'Electric', price: 9500, deposit: 40000, extraKm: { self: 210, driver: 105 }, seats: 5, bags: 2, transmission: 'Automatic', fuel: 'Electric', ac: true, color: '#f9a8d4' },
]

export const locations = [
  'Airport (BIA), Katunayake',
  'Colombo City',
  'Negombo',
  'Kandy',
  'Galle',
  'Ella',
  'Nuwara Eliya',
  'Trincomalee',
  'Jaffna',
]

// Driver charge per day (driver's wages and meals)
export const DRIVER_FEE = 5000
// Paid only on nights when the hotel does not provide free driver accommodation (market ≈ US$15)
export const DRIVER_NIGHT = 4500

// Free kilometres per day, added up over the whole rental and counted from the pick-up point
export const KM_PER_DAY = { self: 80, driver: 150 }

// One-way rentals cost about 60% more per km than a round trip
export const ONE_WAY_EXTRA = 0.6

// Optional extras. per: 'day' = charged each day, 'trip' = charged once
export const extras = [
  { id: 'cdw', label: 'Full insurance (zero excess)', price: 2500, per: 'day', note: 'Reduces your damage liability to Rs. 0', selfOnly: true },
  { id: 'child', label: 'Child / baby seat', price: 1500, per: 'day', note: 'Recommended for children under 12 or under 135 cm' },
  { id: 'driver2', label: 'Additional driver', price: 1500, per: 'day', note: 'Must also hold an IDP and Sri Lankan permit', selfOnly: true },
  { id: 'wifi', label: 'Pocket WiFi (4G, unlimited)', price: 1200, per: 'day', note: 'Stay online across the island' },
  { id: 'gps', label: 'GPS navigation', price: 1500, per: 'day', note: 'Offline maps with English directions', selfOnly: true },
  { id: 'delivery', label: 'Hotel delivery & collection', price: 4000, per: 'trip', note: 'Within Colombo, Negombo & Galle areas' },
]

export const BUSINESS = {
  phone: '+94 11 000 0000',
  whatsapp: '94770000000', // international format without + (used for wa.me links)
  whatsappLabel: '+94 77 000 0000',
  email: 'hello@drivenow.example',
  address: 'Galle Road, Colombo 03, Sri Lanka',
}

export const lkr = (n) => 'Rs. ' + n.toLocaleString('en-US')

// Approximate exchange rates for showing prices to tourists (LKR per 1 unit). Bookings stay in LKR.
export const CURRENCIES = {
  LKR: { label: 'LKR', rate: 1 },
  USD: { label: 'US$', rate: 300 },
  EUR: { label: '€', rate: 330 },
}

// Link to your Google Business reviews page, e.g. 'https://g.page/r/XXXX/review'. Leave '' to hide the link.
export const GOOGLE_REVIEWS_URL = ''

// Real customer reviews only (copy them from Google / TripAdvisor with permission).
// The reviews section stays hidden until there is at least one review or a Google link.
// Example: { name: 'Anna K.', from: 'Germany', rating: 5, text: '...', car: 'Toyota Axio', date: '2026-11' }
export const reviews = []
