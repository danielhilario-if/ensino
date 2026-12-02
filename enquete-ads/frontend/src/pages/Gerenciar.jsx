import { useCallback, useEffect, useState } from 'react'
import { gestao } from '../api.js'

const dataHora = (iso) =>
  iso
    ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : ''

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

function Logo() {
  return <img className="logo" src="/logo-ifgoiano.png" alt="Instituto Federal Goiano, Campus Catalão" />
}

/* ---------- Login ---------- */

function Entrar({ aoEntrar }) {
  const [usuario, setUsuario] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setEnviando(true)
    setErro('')
    try {
      const r = await gestao('entrar/', { metodo: 'POST', corpo: { usuario, senha } })
      aoEntrar(r.usuario)
    } catch (err) {
      setErro(err.message)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="gestao estreita">
      <Logo />
      <p className="eyebrow">Enquete ADS</p>
      <h1 className="titulo">Área do organizador</h1>
      <form className="cartao" onSubmit={enviar}>
        <label className="rotulo" htmlFor="usuario">Usuário</label>
        <input id="usuario" className="campo" autoComplete="username" autoCapitalize="none" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
        <label className="rotulo" htmlFor="senha">Senha</label>
        <input id="senha" className="campo" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="enviar" type="submit" disabled={!usuario || !senha || enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <p className="aviso"><a href="/">Voltar para a enquete</a></p>
    </main>
  )
}

/* ---------- Painel ---------- */

function Confirmacao({ texto, botao, perigo = false, campo, aoConfirmar, aoCancelar, ocupado }) {
  const [valor, setValor] = useState('')
  return (
    <div className={'confirmacao' + (perigo ? ' perigo' : '')}>
      <p>{texto}</p>
      {campo && (
        <input className="campo" placeholder={campo} value={valor} maxLength={80} onChange={(e) => setValor(e.target.value)} autoFocus />
      )}
      <div className="acoes">
        <button type="button" className={'botao ' + (perigo ? 'vermelho' : 'verde')} disabled={ocupado} onClick={() => aoConfirmar(valor)}>
          {ocupado ? 'Aguarde…' : botao}
        </button>
        <button type="button" className="botao neutro" disabled={ocupado} onClick={aoCancelar}>Cancelar</button>
      </div>
    </div>
  )
}

function Painel({ usuario, aoSair }) {
  const [dados, setDados] = useState(null)
  const [aberto, setAberto] = useState(null) // 'arquivar' | 'limpar' | 'renomear' | 'excluir-<id>'
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    try {
      setDados(await gestao('coletas/'))
    } catch (err) {
      if (err.status === 403) aoSair()
      else setErro(err.message)
    }
  }, [aoSair])

  useEffect(() => {
    carregar()
    const t = setInterval(carregar, 5000)
    return () => clearInterval(t)
  }, [carregar])

  async function executar(fn, mensagem) {
    setOcupado(true)
    setErro('')
    try {
      await fn()
      setAviso(mensagem)
      setAberto(null)
      await carregar()
      setTimeout(() => setAviso(''), 4000)
    } catch (err) {
      setErro(err.message)
    } finally {
      setOcupado(false)
    }
  }

  async function sair() {
    try { await gestao('sair/', { metodo: 'POST' }) } catch { /* já saiu */ }
    aoSair()
  }

  if (!dados) {
    return <main className="gestao"><Logo /><p className="apoio">{erro || 'Carregando…'}</p></main>
  }

  const { atual, arquivadas } = dados

  return (
    <main className="gestao">
      <header className="gestao-cab">
        <Logo />
        <div className="usuario">
          <span>{usuario}</span>
          <button type="button" className="botao neutro pequeno" onClick={sair}>Sair</button>
        </div>
      </header>
      <p className="eyebrow">Enquete ADS</p>
      <h1 className="titulo">Área do organizador</h1>

      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}

      <section className="cartao">
        <div className="coleta-topo">
          <div>
            <p className="rotulo verde">Coleta ativa, recebendo respostas</p>
            <h2 className="coleta-nome">{atual.nome}</h2>
            <p className="apoio">Aberta em {dataHora(atual.criada_em)}</p>
          </div>
          <div className="coleta-total">
            <span className="contador-num">{atual.total}</span>
            <span className="contador-rot">{atual.total === 1 ? 'resposta' : 'respostas'}</span>
          </div>
        </div>

        <div className="links">
          <a className="botao neutro" href="/telao" target="_blank" rel="noreferrer">Abrir telão</a>
          <a className="botao neutro" href="/resultados" target="_blank" rel="noreferrer">Abrir resultados</a>
          <a className="botao neutro" href={`/api/gestao/coletas/${atual.id}/csv/`}>Baixar CSV</a>
          <a className="botao neutro" href="/admin/poll/resposta/" target="_blank" rel="noreferrer">Moderar respostas</a>
          <button type="button" className="botao neutro" onClick={() => setAberto(aberto === 'renomear' ? null : 'renomear')}>Renomear</button>
        </div>

        {aberto === 'renomear' && (
          <Confirmacao
            texto="Novo nome para esta coleta:"
            campo={atual.nome}
            botao="Salvar nome"
            ocupado={ocupado}
            aoCancelar={() => setAberto(null)}
            aoConfirmar={(nome) =>
              executar(() => gestao(`coletas/${atual.id}/renomear/`, { metodo: 'POST', corpo: { nome } }), 'Nome atualizado.')
            }
          />
        )}

        <div className="acoes-principais">
          <button type="button" className="botao verde" onClick={() => setAberto(aberto === 'arquivar' ? null : 'arquivar')}>
            Arquivar e abrir nova coleta
          </button>
          <button type="button" className="botao vermelho-claro" onClick={() => setAberto(aberto === 'limpar' ? null : 'limpar')} disabled={atual.total === 0}>
            Limpar respostas
          </button>
        </div>

        {aberto === 'arquivar' && (
          <Confirmacao
            texto={`A coleta “${atual.nome}” será guardada com ${plural(atual.total, 'resposta', 'respostas')} e uma nova coleta, vazia, começa a receber as respostas. Nome da nova coleta (opcional):`}
            campo="Ex.: Aula inaugural, turma 2027/1"
            botao="Arquivar e abrir nova"
            ocupado={ocupado}
            aoCancelar={() => setAberto(null)}
            aoConfirmar={(nome) =>
              executar(() => gestao('coletas/arquivar/', { metodo: 'POST', corpo: { nome } }), 'Coleta arquivada. Uma nova coleta já está recebendo respostas.')
            }
          />
        )}

        {aberto === 'limpar' && (
          <Confirmacao
            perigo
            texto={`Isso apaga de vez as ${plural(atual.total, 'resposta', 'respostas')} da coleta “${atual.nome}”. Não dá para desfazer. Se quiser guardar os dados, use “Arquivar” ou baixe o CSV antes.`}
            botao={`Apagar ${plural(atual.total, 'resposta', 'respostas')}`}
            ocupado={ocupado}
            aoCancelar={() => setAberto(null)}
            aoConfirmar={() =>
              executar(() => gestao('coletas/limpar/', { metodo: 'POST', corpo: { confirmar: 'LIMPAR' } }), 'Respostas apagadas. A coleta está zerada.')
            }
          />
        )}
      </section>

      <h2 className="secao">Coletas arquivadas</h2>
      {arquivadas.length === 0 ? (
        <p className="apoio">Nenhuma coleta arquivada ainda.</p>
      ) : (
        <ul className="lista-coletas">
          {arquivadas.map((c) => (
            <li key={c.id} className="cartao">
              <div className="coleta-linha">
                <div>
                  <h3 className="coleta-nome pequeno">{c.nome}</h3>
                  <p className="apoio">
                    {plural(c.total, 'resposta', 'respostas')} · de {dataHora(c.criada_em)} a {dataHora(c.arquivada_em)}
                  </p>
                </div>
                <div className="links">
                  <a className="botao neutro" href={`/resultados?coleta=${c.id}`} target="_blank" rel="noreferrer">Ver resultados</a>
                  <a className="botao neutro" href={`/api/gestao/coletas/${c.id}/csv/`}>CSV</a>
                  <button type="button" className="botao vermelho-claro" onClick={() => setAberto(aberto === `excluir-${c.id}` ? null : `excluir-${c.id}`)}>Excluir</button>
                </div>
              </div>
              {aberto === `excluir-${c.id}` && (
                <Confirmacao
                  perigo
                  texto={`Excluir de vez a coleta “${c.nome}” e as ${plural(c.total, 'resposta', 'respostas')} dela? Não dá para desfazer.`}
                  botao="Excluir coleta"
                  ocupado={ocupado}
                  aoCancelar={() => setAberto(null)}
                  aoConfirmar={() =>
                    executar(() => gestao(`coletas/${c.id}/excluir/`, { metodo: 'POST', corpo: { confirmar: 'EXCLUIR' } }), 'Coleta excluída.')
                  }
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default function Gerenciar() {
  const [sessao, setSessao] = useState(null)

  useEffect(() => {
    gestao('sessao/')
      .then((s) => setSessao(s))
      .catch(() => setSessao({ logado: false }))
  }, [])

  const sair = useCallback(() => setSessao({ logado: false }), [])

  if (!sessao) return <main className="gestao estreita"><Logo /><p className="apoio">Carregando…</p></main>
  if (!sessao.logado) return <Entrar aoEntrar={(usuario) => setSessao({ logado: true, usuario })} />
  return <Painel usuario={sessao.usuario} aoSair={sair} />
}
