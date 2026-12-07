import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const MesaVirtual = lazy(() => import('./map/MesaVirtual.tsx'))
const ehMapa = window.location.pathname.replace(/\/+$/, '') === '/map'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {ehMapa ? (
      <Suspense fallback={null}>
        <MesaVirtual />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
