import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const MesaVirtual = lazy(() => import('./map/MesaVirtual.tsx'))
const Fichas = lazy(() => import('./fichas/Fichas.tsx'))
const rota = window.location.pathname.replace(/\/+$/, '')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {rota === '/map' || rota === '/fichas' ? (
      <Suspense fallback={null}>{rota === '/map' ? <MesaVirtual /> : <Fichas />}</Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
