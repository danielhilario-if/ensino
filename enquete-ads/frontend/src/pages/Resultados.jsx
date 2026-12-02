import { useResultados } from '../api.js'

function Barras({ titulo, itens, total }) {
  const maior = Math.max(1, ...itens.map((i) => i.n))
  return (
    <section className="bloco">
      <h2 className="bloco-titulo">{titulo}</h2>
      <ul className="barras">
        {itens.map((i) => {
          const pct = total ? Math.round((i.n / total) * 100) : 0
          const lider = i.n === maior && i.n > 0
          return (
            <li key={i.chave} className={'barra' + (lider ? ' lider' : '')}>
              <div className="barra-topo">
                <span className="barra-rot">{i.rotulo}</span>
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

export default function Resultados() {
  const { dados, erro } = useResultados(2000)

  if (!dados) {
    return (
      <main className="resultados">
        <p className="apoio grande">{erro ? 'Sem conexão com o servidor…' : 'Carregando…'}</p>
      </main>
    )
  }

  return (
    <main className="resultados">
      <header className="res-cab">
        <div>
          <img className="logo" src="/logo-ifgoiano.png" alt="Instituto Federal Goiano, Campus Catalão" />
          <p className="eyebrow">Ao vivo</p>
          <h1 className="titulo-telao">O resultado da enquete</h1>
        </div>
        <div className="contador pequeno">
          <span className="contador-num">{dados.total}</span>
          <span className="contador-rot">{dados.total === 1 ? 'resposta' : 'respostas'}</span>
        </div>
      </header>

      <div className="res-grade">
        <div className="res-coluna">
          <Barras titulo="Quem está aqui" itens={dados.perfil} total={dados.total} />
          <Barras titulo="Já usou IA?" itens={dados.uso_ia} total={dados.total} />
        </div>
        <section className="bloco nuvem-bloco">
          <h2 className="bloco-titulo">O que vocês esperam do curso</h2>
          <Nuvem palavras={dados.palavras} />
        </section>
      </div>
    </main>
  )
}
