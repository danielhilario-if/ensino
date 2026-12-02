import { useCallback, useEffect, useState } from 'react'
import { useResultados } from '../api.js'

// Paleta por posição no ranking: verde, azul e cinza, em tons que combinam
const PALETA = [
  { barra: '#2E9D41', texto: '#1F7A35' }, // verde IF Goiano
  { barra: '#2F7DE1', texto: '#1E5FB4' }, // azul
  { barra: '#72C17A', texto: '#2F7A3A' }, // verde claro
  { barra: '#7FB2EE', texto: '#2D6AB3' }, // azul claro
  { barra: '#8E8E93', texto: '#5E5E63' }, // cinza
  { barra: '#B7C3D3', texto: '#5B6675' }, // cinza azulado
]

function Barras({ titulo, itens, total, rotulo = (i) => i.rotulo, chave = (i) => i.chave }) {
  const maior = Math.max(1, ...itens.map((i) => i.n))
  const ordem = [...itens].sort((a, b) => b.n - a.n).map(chave)
  return (
    <section className="bloco">
      {titulo && <h2 className="bloco-titulo">{titulo}</h2>}
      <ul className="barras">
        {itens.map((i) => {
          const pct = total ? Math.round((i.n / total) * 100) : 0
          const cor = PALETA[Math.min(ordem.indexOf(chave(i)), PALETA.length - 1)]
          return (
            <li key={chave(i)} className="barra">
              <div className="barra-topo">
                <span className="barra-rot">{rotulo(i)}</span>
                <span className="barra-num" style={i.n > 0 ? { color: cor.texto, fontWeight: 600 } : undefined}>{pct}% · {i.n}</span>
              </div>
              <div className="barra-trilho">
                <div className="barra-cheia" style={{ width: `${(i.n / maior) * 100}%`, background: cor.barra }} />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Nuvem({ palavras }) {
  if (!palavras.length) {
    return <p className="vazio">As palavras aparecem aqui assim que chegarem.</p>
  }
  const max = palavras[0].n
  const min = palavras[palavras.length - 1].n
  // Escala pela tela: em notebook a nuvem encolhe para caber sem cortar
  const palco = document.querySelector('.palco')
  const [W, H] = palco ? [palco.clientWidth, palco.clientHeight] : [window.innerWidth, window.innerHeight]
  const escala = W < 760 ? Math.min(0.42, W / 1100) : 0.9 * Math.max(0.55, Math.min(1, H / 1000, W / 1700))
  const tamanho = (n) => escala * (max === min ? 64 : 32 + ((n - min) / (max - min)) * 88)
  // Embaralha de forma estável (pelo texto) para a nuvem não ficar em ordem de tamanho
  const chave = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7)
  const ordem = [...palavras].sort((a, b) => chave(a.texto) - chave(b.texto))
  return (
    <div className="nuvem" aria-label="Nuvem de palavras">
      {ordem.map((p, idx) => (
        <span
          key={p.texto}
          className={'palavra' + (p.n === max ? ' top' : ['', ' azul', ' suave'][idx % 3])}
          style={{ fontSize: `${tamanho(p.n)}px` }}
          title={`${p.n} ${p.n === 1 ? 'voto' : 'votos'}`}
        >
          {p.texto}
        </span>
      ))}
    </div>
  )
}

function Numero({ valor, rotulo }) {
  return (
    <div className="numero-grande">
      <span className="ng-valor">{valor}</span>
      <span className="ng-rotulo">{rotulo}</span>
    </div>
  )
}

/* ---------- As três páginas do telão ---------- */

function PaginaTurma({ d }) {
  return (
    <div className="res-grade">
      <div className="res-coluna">
        <Barras titulo="Quem está aqui" itens={d.perfil} total={d.total} />
        <Barras titulo="Já usou IA?" itens={d.uso_ia} total={d.total} />
      </div>
      <section className="bloco nuvem-bloco">
        <h2 className="bloco-titulo">O que vocês esperam do curso</h2>
        <Nuvem palavras={d.palavras} />
      </section>
    </div>
  )
}

function PaginaLocais({ d }) {
  const { locais } = d
  return (
    <div className="res-grade">
      <div className="res-coluna">
        <section className="bloco destaque">
          <Numero valor={locais.total_cidades} rotulo={locais.total_cidades === 1 ? 'cidade' : 'cidades'} />
          <Numero valor={locais.total_estados} rotulo={locais.total_estados === 1 ? 'estado' : 'estados'} />
        </section>
        <section className="bloco">
          <h2 className="bloco-titulo">Por estado</h2>
          {locais.estados.length ? (
            <div className="estados">
              {locais.estados.map((e, i) => (
                <span key={e.uf} className={'estado' + ([' top', ' azul', ' verde2'][i] ?? '')} title={e.nome}>
                  <b>{e.uf}</b> {e.n}
                </span>
              ))}
            </div>
          ) : (
            <p className="vazio pequeno">Ainda sem respostas.</p>
          )}
        </section>
      </div>
      {locais.cidades.length ? (
        <Barras
          titulo="Cidades com mais gente aqui"
          itens={locais.cidades}
          total={d.total}
          rotulo={(c) => `${c.cidade} · ${c.uf}`}
          chave={(c) => c.cidade + c.uf}
        />
      ) : (
        <section className="bloco"><p className="vazio">As cidades aparecem aqui assim que chegarem.</p></section>
      )}
    </div>
  )
}

function PaginaInteresses({ d }) {
  const sim = d.pesquisa.find((p) => p.chave === 'sim')?.n ?? 0
  const pct = d.total ? Math.round((sim / d.total) * 100) : 0
  return (
    <div className="res-grade tres">
      <Barras titulo="O que querem criar" itens={d.sistemas} total={d.total} />
      <Barras titulo="Onde querem trabalhar" itens={d.setor} total={d.total} />
      <section className="bloco destaque vertical">
        <h2 className="bloco-titulo">Pesquisa e extensão no 1º ano</h2>
        <Numero valor={sim} rotulo={sim === 1 ? 'pessoa quer participar' : 'pessoas querem participar'} />
        <p className="ng-pct">{pct}% da turma respondeu “Sim, quero!”</p>
        <ul className="mini">
          {d.pesquisa.filter((p) => p.chave !== 'sim').map((p) => (
            <li key={p.chave}><span>{p.rotulo}</span><b>{p.n}</b></li>
          ))}
        </ul>
      </section>
    </div>
  )
}

const PAGINAS = [
  { titulo: 'Quem é a turma', curto: 'Turma', Componente: PaginaTurma },
  { titulo: 'De onde vocês são', curto: 'Locais', Componente: PaginaLocais },
  { titulo: 'O que vocês querem construir', curto: 'Interesses', Componente: PaginaInteresses },
]

function paginaInicial() {
  const p = Number(new URLSearchParams(window.location.search).get('p'))
  return p >= 1 && p <= PAGINAS.length ? p - 1 : 0
}

const COLETA = new URLSearchParams(window.location.search).get('coleta')

export default function Resultados() {
  const { dados, erro } = useResultados(2000, COLETA)
  const [pagina, setPagina] = useState(paginaInicial)

  const ir = useCallback((n) => {
    setPagina((atual) => {
      const nova = Math.max(0, Math.min(PAGINAS.length - 1, typeof n === 'function' ? n(atual) : n))
      const url = new URL(window.location.href)
      url.searchParams.set('p', String(nova + 1))
      window.history.replaceState(null, '', url)
      setTimeout(() => window.dispatchEvent(new Event('paginaresultados')))
      return nova
    })
  }, [])

  // Teclado e passador de slides: setas, PageUp/PageDown, espaço
  useEffect(() => {
    function tecla(e) {
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); ir((p) => p + 1) }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); ir((p) => p - 1) }
      if (['1', '2', '3'].includes(e.key)) ir(Number(e.key) - 1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [ir])

  // Deslizar o dedo para os lados troca de página (celular e tablet)
  useEffect(() => {
    let x0 = null, y0 = null
    const ini = (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }
    const fim = (e) => {
      if (x0 === null) return
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) ir((p) => p + (dx < 0 ? 1 : -1))
      x0 = null
    }
    window.addEventListener('touchstart', ini, { passive: true })
    window.addEventListener('touchend', fim, { passive: true })
    return () => { window.removeEventListener('touchstart', ini); window.removeEventListener('touchend', fim) }
  }, [ir])

  if (!dados) {
    return (
      <main className="resultados">
        <p className="apoio grande">{erro || 'Carregando…'}</p>
        {erro && COLETA && <p className="apoio" style={{ marginTop: 16 }}><a href="/gerenciar">Entrar como organizador</a></p>}
      </main>
    )
  }

  const { titulo, Componente } = PAGINAS[pagina]

  return (
    <main className="resultados">
      <header className="res-cab">
        <div>
          <img className="logo" src="/logo-ifgoiano.png" alt="Instituto Federal Goiano, Campus Catalão" />
          <p className="eyebrow">
            {dados.coleta && !dados.coleta.ativa ? `Arquivada · ${dados.coleta.nome}` : 'Ao vivo'} · {pagina + 1} de {PAGINAS.length}
          </p>
          <h1 className="titulo-telao">{titulo}</h1>
        </div>
        <div className="contador pequeno">
          <span className="contador-num">{dados.total}</span>
          <span className="contador-rot">{dados.total === 1 ? 'resposta' : 'respostas'}</span>
        </div>
      </header>

      <div className="pagina" key={pagina}>
        <Componente d={dados} />
      </div>

      <nav className="segmentos" aria-label="Páginas de resultado">
        {PAGINAS.map((p, i) => (
          <button key={p.titulo} type="button" className={'segmento' + (i === pagina ? ' ativo' : '')}
                  aria-current={i === pagina} onClick={() => ir(i)}>{p.curto}</button>
        ))}
      </nav>

      <nav className="pontos" aria-label="Páginas de resultado">
        {PAGINAS.map((p, i) => (
          <button
            key={p.titulo}
            type="button"
            className={'ponto' + (i === pagina ? ' ativo' : '')}
            aria-label={p.titulo}
            aria-current={i === pagina}
            onClick={() => ir(i)}
          />
        ))}
      </nav>
    </main>
  )
}
