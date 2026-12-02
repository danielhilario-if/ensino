import React from 'react'
import { createRoot } from 'react-dom/client'
import Responder from './pages/Responder.jsx'
import Telao from './pages/Telao.jsx'
import Resultados from './pages/Resultados.jsx'
import Gerenciar from './pages/Gerenciar.jsx'
import './styles.css'

// Três telas, sem precisar de biblioteca de rotas:
//   /            celular dos alunos
//   /telao       QR code + contador (slide 4)
//   /resultados  gráficos e nuvem de palavras ao vivo (slide 15)
//   /gerenciar   área do organizador (login, limpar e arquivar coletas)
const rota = window.location.pathname.replace(/\/+$/, '') || '/'
const ROTAS = { '/telao': Telao, '/resultados': Resultados, '/gerenciar': Gerenciar }
const Pagina = ROTAS[rota] ?? Responder

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Pagina />
  </React.StrictMode>,
)
