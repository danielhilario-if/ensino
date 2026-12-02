import { useEffect, useState } from 'react'
import { gestao } from './api.js'

// Menu do organizador: barra lateral no computador, menu no celular.
// Só aparece para quem está logado na área do organizador.

const RESULTADOS = ['Quem é a turma', 'De onde vocês são', 'O que vocês querem construir']

const Ico = {
  painel: <path d="M4 5h16v14H4zM4 10h16M10 10v9" />,
  telao: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  resultados: <path d="M5 20V11M12 20V5M19 20v-6M3 20h18" />,
  enquete: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18h2" /></>,
  sair: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4" />,
  recolher: <path d="M15 6l-6 6 6 6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  fechar: <path d="M6 6l12 12M18 6L6 18" />,
}
const Icone = ({ nome }) => (
  <svg className="adm-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{Ico[nome]}</svg>
)

const lerPref = () => { try { return localStorage.getItem('enquete-ads:menu-recolhido') === '1' } catch { return false } }
const gravarPref = (v) => { try { localStorage.setItem('enquete-ads:menu-recolhido', v ? '1' : '0') } catch { /* sem storage */ } }
const paginaAtual = () => Number(new URLSearchParams(window.location.search).get('p')) || 1

export function useSessao() {
  const [sessao, setSessao] = useState(null)
  useEffect(() => {
    gestao('sessao/').then(setSessao).catch(() => setSessao({ logado: false }))
  }, [])
  return [sessao, setSessao]
}

function Itens({ rota, pagina, aoNavegar }) {
  const item = (href, nome, rotulo, ativo) => (
    <a href={href} className={'adm-item' + (ativo ? ' ativo' : '')} aria-current={ativo ? 'page' : undefined} onClick={aoNavegar}>
      <Icone nome={nome} /><span>{rotulo}</span>
    </a>
  )
  return (
    <nav className="adm-nav" aria-label="Menu do organizador">
      {item('/gerenciar', 'painel', 'Painel', rota === '/gerenciar')}
      {item('/telao', 'telao', 'Telão', rota === '/telao')}
      {item('/resultados', 'resultados', 'Resultados', rota === '/resultados' && false)}
      <div className="adm-sub">
        {RESULTADOS.map((t, i) => (
          <a key={t} href={`/resultados?p=${i + 1}`} onClick={aoNavegar}
             className={'adm-subitem' + (rota === '/resultados' && pagina === i + 1 ? ' ativo' : '')}>
            <span className="adm-num">{i + 1}</span>{t}
          </a>
        ))}
      </div>
      {item('/', 'enquete', 'Enquete do aluno', rota === '/')}
    </nav>
  )
}

export default function Moldura({ rota, usuario, aoSair, children }) {
  const [recolhido, setRecolhido] = useState(lerPref)
  const [aberto, setAberto] = useState(false) // menu do celular
  const [pagina, setPagina] = useState(paginaAtual)

  useEffect(() => {
    const atualizar = () => setPagina(paginaAtual())
    window.addEventListener('paginaresultados', atualizar)
    return () => window.removeEventListener('paginaresultados', atualizar)
  }, [])

  // Tecla M recolhe ou mostra a barra (útil para projetar em tela cheia)
  useEffect(() => {
    function tecla(e) {
      if (e.target.closest?.('input, textarea, select')) return
      if (e.key === 'm' || e.key === 'M') alternar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  })

  function alternar() { setRecolhido((v) => { gravarPref(!v); return !v }) }

  async function sair() {
    try { await gestao('sair/', { metodo: 'POST' }) } catch { /* já saiu */ }
    aoSair()
    if (rota !== '/gerenciar') window.location.href = '/gerenciar'
  }

  return (
    <div className={'adm' + (recolhido ? ' recolhido' : '')}>
      {/* Computador: barra lateral */}
      <aside className="adm-lado">
        <img className="adm-logo" src="/logo-ifgoiano.png" alt="Instituto Federal Goiano, Campus Catalão" />
        <p className="adm-marca">Enquete ADS</p>
        <Itens rota={rota} pagina={pagina} />
        <div className="adm-rodape">
          <button type="button" className="adm-item" onClick={alternar} title="Atalho: tecla M">
            <Icone nome="recolher" /><span>Recolher menu</span>
          </button>
          <div className="adm-usuario">
            <span className="adm-avatar">{(usuario || '?').slice(0, 1).toUpperCase()}</span>
            <span className="adm-nome">{usuario}</span>
            <button type="button" className="adm-sair" onClick={sair} aria-label="Sair" title="Sair"><Icone nome="sair" /></button>
          </div>
        </div>
      </aside>
      {recolhido && (
        <button type="button" className="adm-abrir" onClick={alternar} aria-label="Mostrar menu" title="Mostrar menu (tecla M)"><Icone nome="menu" /></button>
      )}

      {/* Celular: barra no topo com menu */}
      <header className="adm-topo">
        <img className="adm-logo" src="/logo-ifgoiano.png" alt="Instituto Federal Goiano, Campus Catalão" />
        <button type="button" className="adm-botao-menu" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}>
          <Icone nome={aberto ? 'fechar' : 'menu'} />
        </button>
      </header>
      {aberto && (
        <div className="adm-gaveta" onClick={() => setAberto(false)}>
          <div className="adm-folha" onClick={(e) => e.stopPropagation()}>
            <Itens rota={rota} pagina={pagina} aoNavegar={() => setAberto(false)} />
            <div className="adm-usuario">
              <span className="adm-avatar">{(usuario || '?').slice(0, 1).toUpperCase()}</span>
              <span className="adm-nome">{usuario}</span>
              <button type="button" className="botao neutro pequeno" onClick={sair}>Sair</button>
            </div>
          </div>
        </div>
      )}

      <div className="adm-conteudo">{children}</div>
    </div>
  )
}
