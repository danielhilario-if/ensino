import React from 'react'
import { createRoot } from 'react-dom/client'
import Responder from './pages/Responder.jsx'
import Telao from './pages/Telao.jsx'
import Resultados from './pages/Resultados.jsx'
import Gerenciar from './pages/Gerenciar.jsx'
import Moldura, { useSessao } from './Moldura.jsx'
import '@fontsource-variable/inter' // fonte embutida: não depende da internet do local
import './styles.css'

// Quatro telas, sem precisar de biblioteca de rotas:
//   /            celular dos alunos
//   /telao       QR code + contador
//   /resultados  gráficos e nuvem de palavras ao vivo
//   /gerenciar   área do organizador (login, limpar e arquivar coletas)
// Quem está logado como organizador vê um menu para alternar entre elas.
const rota = window.location.pathname.replace(/\/+$/, '') || '/'
const ROTAS = { '/telao': Telao, '/resultados': Resultados, '/gerenciar': Gerenciar }
const Pagina = ROTAS[rota] ?? Responder
const PALCO = rota === '/telao' || rota === '/resultados' // telas de projeção: ocupam a área toda

function App() {
  const [sessao, setSessao] = useSessao()
  const pagina = <Pagina sessao={sessao} setSessao={setSessao} />
  const conteudo = PALCO ? <div className="palco">{pagina}</div> : pagina
  if (!sessao?.logado) return conteudo
  return (
    <Moldura rota={rota} usuario={sessao.usuario} aoSair={() => setSessao({ logado: false })}>
      {conteudo}
    </Moldura>
  )
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
