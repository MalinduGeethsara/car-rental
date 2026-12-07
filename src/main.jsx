import { StrictMode, Suspense, lazy, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { CurrencyProvider } from './lib/currency.jsx'

// Admin dashboard lives at /#/admin and is only downloaded when opened
const Admin = lazy(() => import('./admin/Admin.jsx'))
const isAdminRoute = () => window.location.hash.startsWith('#/admin')

function Root() {
  const [admin, setAdmin] = useState(isAdminRoute)
  useEffect(() => {
    const onHash = () => setAdmin(isAdminRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  if (admin) return <Suspense fallback={null}><Admin /></Suspense>
  return (
    <CurrencyProvider>
      <App />
    </CurrencyProvider>
  )
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
