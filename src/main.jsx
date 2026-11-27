import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { FavoritesProvider } from './context/FavoritesContext'
import { CartProvider } from './context/CartContext'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import LoginPage from './pages/LoginPage'
import AdminDashboard from './pages/AdminDashboard'

const VISTA = 'width=device-width, initial-scale=1.0'

function ResetAlNavegar() {
  const location = useLocation()
  useEffect(() => {
    const activo = document.activeElement
    if (activo instanceof HTMLElement && activo !== document.body) activo.blur()
    const meta = document.querySelector('meta[name="viewport"]')
    if (meta) {
      meta.setAttribute('content', `${VISTA}, maximum-scale=1.0`)
      window.requestAnimationFrame(() => meta.setAttribute('content', VISTA))
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [location.pathname, location.key])
  return null
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FavoritesProvider>
      <CartProvider>
        <BrowserRouter>
          <ResetAlNavegar />
          <Routes>
            <Route path="/" element={<App />}>
              <Route index element={null} />
              <Route path="productos" element={null} />
              <Route path="producto/:id" element={null} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </FavoritesProvider>
  </StrictMode>,
)
