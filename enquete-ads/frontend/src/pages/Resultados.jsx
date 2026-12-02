import { useCallback, useEffect, useState } from 'react'
import { useResultados } from '../api.js'

function Barras({ titulo, itens, total, rotulo = (i) => i.rotulo, chave = (i) => i.chave }) {
  const maior = Math.max(1, ...itens.map((i) => i.n))
  return (
    <section className="bloco">
      {titulo && <h2 className="bloco-titulo">{titulo}</h2>}
      <ul className="barras">
        {itens.map((i) => {
          const pct = total ? Math.round((i.n / total) * 100) : 0
          const lider = i.n === maior && i.n > 0
          return (
            <li key={chave(i)} className={'barra' + (lider ? ' lider' : '')}>
              <div className="barra-topo">
                <span className="barra-rot">{rotulo(i)}</span>
                <span className="barra-num">{pct}% · {i.n}</span>
              </div>
              <div className="barra-trilho">
                <div className="barra-cheia" style={{ width: `${(i.n / maior) * 100}%` }} />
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
  const tamanho = (n) => (max === min ? 64 : 32 + ((n - min) / (max - min)) * 88)
  // Embaralha de forma estável (pelo texto) para a nuvem não ficar em ordem de tamanho
  const chave = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7)
  const ordem = [...palavras].sort((a, b) => chave(a.texto) - chave(b.texto))
  return (
    <div className="nuvem" aria-label="Nuvem de palavras">
      {ordem.map((p, idx) => (
        <span
          key={p.texto}
          className={'palavra' + (p.n === max ? ' top' : idx % 2 ? ' suave' : '')}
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
                <span key={e.uf} className={'estado' + (i === 0 ? ' top' : '')} title={e.nome}>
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
  { titulo: 'Quem é a turma', Componente: PaginaTurma },
  { titulo: 'De onde vocês são', Componente: PaginaLocais },
  { titulo: 'O que vocês querem construir', Componente: PaginaInteresses },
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
