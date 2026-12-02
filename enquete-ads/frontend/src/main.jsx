import React from 'react'
import { createRoot } from 'react-dom/client'
import Responder from './pages/Responder.jsx'
import Telao from './pages/Telao.jsx'
import Resultados from './pages/Resultados.jsx'
import './styles.css'

// Três telas, sem precisar de biblioteca de rotas:
//   /            celular dos alunos
//   /telao       QR code + contador (slide 4)
//   /resultados  gráficos e nuvem de palavras ao vivo (slide 15)
const rota = window.location.pathname.replace(/\/+$/, '') || '/'
const Pagina = rota === '/telao' ? Telao : rota === '/resultados' ? Resultados : Responder

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Pagina />
  </React.StrictMode>,
)
