import { useEffect, useState } from 'react'
import { buscarColetaAtual, enviarResposta, jaRespondeu, marcarRespondido } from '../api.js'

const PROXIMOS = [
  ['GO', 'Goiás'], ['MG', 'Minas Gerais'], ['DF', 'Distrito Federal'],
]
const UFS = [
  ['AC', 'Acre'], ['AL', 'Alagoas'], ['AP', 'Amapá'], ['AM', 'Amazonas'], ['BA', 'Bahia'],
  ['CE', 'Ceará'], ['DF', 'Distrito Federal'], ['ES', 'Espírito Santo'], ['GO', 'Goiás'],
  ['MA', 'Maranhão'], ['MT', 'Mato Grosso'], ['MS', 'Mato Grosso do Sul'], ['MG', 'Minas Gerais'],
  ['PA', 'Pará'], ['PB', 'Paraíba'], ['PR', 'Paraná'], ['PE', 'Pernambuco'], ['PI', 'Piauí'],
  ['RJ', 'Rio de Janeiro'], ['RN', 'Rio Grande do Norte'], ['RS', 'Rio Grande do Sul'],
  ['RO', 'Rondônia'], ['RR', 'Roraima'], ['SC', 'Santa Catarina'], ['SP', 'São Paulo'],
  ['SE', 'Sergipe'], ['TO', 'Tocantins'],
]

const PERFIS = [
  { chave: 'iniciante', rotulo: 'Começando agora' },
  { chave: 'trabalha', rotulo: 'Já trabalho na área' },
]
const USOS = [
  { chave: 'frequente', rotulo: 'Uso com frequência' },
  { chave: 'experimentou', rotulo: 'Já experimentei' },
  { chave: 'nunca', rotulo: 'Nunca usei' },
]
const SISTEMAS = [
  { chave: 'web', rotulo: 'Sites e sistemas web' },
  { chave: 'mobile', rotulo: 'Aplicativos para celular' },
  { chave: 'dados_ia', rotulo: 'Dados e inteligência artificial' },
  { chave: 'jogos', rotulo: 'Jogos' },
  { chave: 'seguranca', rotulo: 'Segurança da informação' },
  { chave: 'automacao', rotulo: 'Automação e robôs' },
]
const SETORES = [
  { chave: 'saude', rotulo: 'Saúde' },
  { chave: 'agro', rotulo: 'Agronegócio' },
  { chave: 'industria', rotulo: 'Indústria e mineração' },
  { chave: 'educacao', rotulo: 'Educação' },
  { chave: 'publico', rotulo: 'Serviço público' },
  { chave: 'proprio', rotulo: 'Negócio próprio' },
]
const PESQUISA = [
  { chave: 'sim', rotulo: 'Sim, quero!' },
  { chave: 'talvez', rotulo: 'Talvez' },
  { chave: 'nao', rotulo: 'Ainda não' },
]
const MAX_SISTEMAS = 2

// Lista oficial de municípios do IBGE para o estado escolhido.
// Se a API do IBGE não responder, o campo aceita a cidade digitada livremente.
const cacheMunicipios = {}
function useMunicipios(uf) {
  const [estado, setEstado] = useState({ lista: [], carregando: false })
  useEffect(() => {
    if (!uf) { setEstado({ lista: [], carregando: false }); return }
    if (cacheMunicipios[uf]) { setEstado({ lista: cacheMunicipios[uf], carregando: false }); return }
    let ativo = true
    setEstado({ lista: [], carregando: true })
    fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`)
      .then((r) => (r.ok ? r.json() : []))
      .then((dados) => {
        const nomes = dados.map((m) => m.nome)
        if (nomes.length) cacheMunicipios[uf] = nomes
        if (ativo) setEstado({ lista: nomes, carregando: false })
      })
      .catch(() => ativo && setEstado({ lista: [], carregando: false }))
    return () => { ativo = false }
  }, [uf])
  return estado
}

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

function buscar(lista, texto, max = 8) {
  const q = semAcento(texto)
  if (!q) return lista.slice(0, max)
  const comeca = [], contem = []
  for (const nome of lista) {
    const n = semAcento(nome)
    if (n.startsWith(q)) comeca.push(nome)
    else if (n.includes(q)) contem.push(nome)
    if (comeca.length >= max) break
  }
  return [...comeca, ...contem].slice(0, max)
}

// Campo de cidade com sugestões da lista do IBGE (funciona igual no iPhone e no Android)
function CidadeIBGE({ uf, valor, onChange, municipios, carregando }) {
  const [aberto, setAberto] = useState(false)
  const valida = municipios.some((m) => semAcento(m) === semAcento(valor))
  const sugestoes = aberto && municipios.length ? buscar(municipios, valida ? '' : valor) : []
  return (
    <div className="cidade-busca">
      <input
        className={'campo' + (valida ? ' ok' : '')}
        type="text"
        aria-label="Cidade"
        role="combobox"
        aria-expanded={sugestoes.length > 0}
        aria-autocomplete="list"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={60}
        placeholder={!uf ? 'Escolha o estado primeiro' : carregando ? 'Carregando cidades do IBGE…' : 'Digite e escolha sua cidade'}
        disabled={!uf}
        value={valor}
        onFocus={() => setAberto(true)}
        onBlur={() => setTimeout(() => setAberto(false), 150)}
        onChange={(e) => { onChange(e.target.value); setAberto(true) }}
      />
      {valida && <span className="cidade-ok" aria-hidden="true">✓</span>}
      {sugestoes.length > 0 && (
        <ul className="sugestoes" role="listbox">
          {sugestoes.map((m) => (
            <li key={m} role="option" aria-selected={m === valor}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(m); setAberto(false) }}>
                {m}<span>{uf}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {uf && !carregando && municipios.length > 0 && valor.trim() && !valida && !aberto && (
        <p className="dica-cidade">Escolha a cidade na lista</p>
      )}
    </div>
  )
}

function Opcoes({ opcoes, valor, onChange, nome, multiplo = false, max = 1 }) {
  const marcados = multiplo ? valor : [valor]
  function alternar(chave) {
    if (!multiplo) return onChange(chave)
    if (valor.includes(chave)) return onChange(valor.filter((v) => v !== chave))
    if (valor.length < max) return onChange([...valor, chave])
  }
  return (
    <div className="opcoes" role={multiplo ? 'group' : 'radiogroup'} aria-label={nome}>
      {opcoes.map((o) => {
        const marcado = marcados.includes(o.chave)
        const bloqueado = multiplo && !marcado && valor.length >= max
        return (
          <button
            key={o.chave}
            type="button"
            role={multiplo ? 'checkbox' : 'radio'}
            aria-checked={marcado}
            disabled={bloqueado}
            className={'opcao' + (marcado ? ' marcada' : '')}
            onClick={() => alternar(o.chave)}
          >
            {o.rotulo}
          </button>
        )
      })}
    </div>
  )
}

function LinkOrganizador() {
  return (
    <a className="link-organizador" href="/gerenciar">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
      Área do organizador
    </a>
  )
}

function Pergunta({ numero, titulo, dica, children }) {
  return (
    <section className="pergunta">
      <p className="numero">{numero}</p>
      <h2>{titulo}</h2>
      {dica && <p className="dica">{dica}</p>}
      {children}
    </section>
  )
}

export default function Responder() {
  const [uf, setUf] = useState('')
  const [cidade, setCidade] = useState('')
  const [perfil, setPerfil] = useState(null)
  const [uso, setUso] = useState(null)
  const [sistemas, setSistemas] = useState([])
  const [setor, setSetor] = useState(null)
  const [pesquisa, setPesquisa] = useState(null)
  const [palavra, setPalavra] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [coletaId, setColetaId] = useState(null)
  const [feito, setFeito] = useState(false)
  const { lista: municipios, carregando: carregandoCidades } = useMunicipios(uf)
  const cidadeOk = !!cidade.trim() && (municipios.length === 0 || municipios.some((m) => semAcento(m) === semAcento(cidade)))

  // Descobre a coleta aberta para saber se este celular já respondeu nela
  useEffect(() => {
    buscarColetaAtual()
      .then((c) => { setColetaId(c.id); setFeito(jaRespondeu(c.id)) })
      .catch(() => {})
  }, [])

  const completo =
    uf && cidadeOk && perfil && uso && sistemas.length > 0 && setor && pesquisa && palavra.trim()

  async function enviar(e) {
    e.preventDefault()
    if (!completo || enviando) return
    setEnviando(true)
    setErro('')
    try {
      const r = await enviarResposta({ uf, cidade, perfil, uso_ia: uso, sistemas, setor, pesquisa, palavra })
      if (r.status === 201 || r.status === 409) {
        marcarRespondido(coletaId)
        setFeito(true)
        window.scrollTo(0, 0)
      } else {
        setErro(r.erro || 'Não deu certo. Tente de novo.')
      }
    } catch {
      setErro('Sem conexão. Confira a internet e tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  if (feito) {
    return (
      <main className="celular">
        <img className="logo" src="/logo-ifgoiano.png" alt="Instituto Federal Goiano, Campus Catalão" />
        <div className="obrigado">
          <div className="check" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </div>
          <p className="eyebrow">Resposta enviada</p>
          <h1 className="titulo">Valeu! Agora olhe para o telão.</h1>
          <p className="apoio">Daqui a pouco vocês vão ver o resultado de todo mundo.</p>
        </div>
        <LinkOrganizador />
      </main>
    )
  }

  return (
    <main className="celular">
      <img className="logo" src="/logo-ifgoiano.png" alt="Instituto Federal Goiano, Campus Catalão" />
      <p className="eyebrow">Aula inaugural · ADS</p>
      <h1 className="titulo">Responda em 1 minuto</h1>

      <form onSubmit={enviar}>
        <Pergunta numero="01" titulo="De onde você é?">
          <div className="local">
            <select
              className="campo seletor"
              aria-label="Estado"
              required
              value={uf}
              onChange={(e) => { setUf(e.target.value); setCidade('') }}
            >
              <option value="" disabled>Estado</option>
              <optgroup label="Mais próximos">
                {PROXIMOS.map(([s, n]) => <option key={'p' + s} value={s}>{n}</option>)}
              </optgroup>
              <optgroup label="Todos os estados">
                {UFS.map(([s, n]) => <option key={s} value={s}>{n}</option>)}
              </optgroup>
            </select>
            <CidadeIBGE uf={uf} valor={cidade} onChange={setCidade} municipios={municipios} carregando={carregandoCidades} />
          </div>
        </Pergunta>

        <Pergunta numero="02" titulo="Você está começando agora ou já trabalha na área?">
          <Opcoes nome="Perfil" opcoes={PERFIS} valor={perfil} onChange={setPerfil} />
        </Pergunta>

        <Pergunta numero="03" titulo="Você já usou IA para estudar, trabalhar ou programar?">
          <Opcoes nome="Uso de IA" opcoes={USOS} valor={uso} onChange={setUso} />
        </Pergunta>

        <Pergunta numero="04" titulo="Que tipo de sistema você mais gostaria de criar?" dica="Escolha até 2">
          <Opcoes nome="Tipos de sistema" opcoes={SISTEMAS} valor={sistemas} onChange={setSistemas} multiplo max={MAX_SISTEMAS} />
        </Pergunta>

        <Pergunta numero="05" titulo="Em que setor você gostaria de trabalhar?">
          <Opcoes nome="Setor" opcoes={SETORES} valor={setor} onChange={setSetor} />
        </Pergunta>

        <Pergunta numero="06" titulo="Você toparia participar de um projeto de pesquisa ou extensão já no primeiro ano?">
          <Opcoes nome="Pesquisa e extensão" opcoes={PESQUISA} valor={pesquisa} onChange={setPesquisa} />
        </Pergunta>

        <Pergunta numero="07" titulo="Em uma palavra: o que você espera do curso?">
          <input
            className="campo"
            type="text"
            autoComplete="off"
            autoCapitalize="none"
            maxLength={30}
            placeholder="Digite uma palavra"
            value={palavra}
            onChange={(e) => setPalavra(e.target.value.replace(/\s+/g, ' ').trimStart())}
          />
        </Pergunta>

        {erro && <p className="erro" role="alert">{erro}</p>}

        <button className="enviar" type="submit" disabled={!completo || enviando}>
          {enviando ? 'Enviando…' : 'Enviar resposta'}
        </button>
        <p className="aviso">Anônimo. Nenhum dado pessoal é coletado.</p>
      </form>
      <LinkOrganizador />
    </main>
  )
}
