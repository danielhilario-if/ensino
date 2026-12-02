import { useState } from 'react'
import { enviarResposta, jaRespondeu, marcarRespondido } from '../api.js'

const PERFIS = [
  { chave: 'iniciante', rotulo: 'Começando agora' },
  { chave: 'trabalha', rotulo: 'Já trabalho na área' },
]

const USOS = [
  { chave: 'frequente', rotulo: 'Uso com frequência' },
  { chave: 'experimentou', rotulo: 'Já experimentei' },
  { chave: 'nunca', rotulo: 'Nunca usei' },
]

function Opcoes({ opcoes, valor, onChange, nome }) {
  return (
    <div className="opcoes" role="radiogroup" aria-label={nome}>
      {opcoes.map((o) => (
        <button
          key={o.chave}
          type="button"
          role="radio"
          aria-checked={valor === o.chave}
          className={'opcao' + (valor === o.chave ? ' marcada' : '')}
          onClick={() => onChange(o.chave)}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

export default function Responder() {
  const [perfil, setPerfil] = useState(null)
  const [uso, setUso] = useState(null)
  const [palavra, setPalavra] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [feito, setFeito] = useState(jaRespondeu())

  const completo = perfil && uso && palavra.trim().length > 0

  async function enviar(e) {
    e.preventDefault()
    if (!completo || enviando) return
    setEnviando(true)
    setErro('')
    try {
      const r = await enviarResposta({ perfil, uso_ia: uso, palavra })
      if (r.status === 201 || r.status === 409) {
        marcarRespondido()
        setFeito(true)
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
        <div className="obrigado">
          <p className="eyebrow">Resposta enviada</p>
          <h1 className="titulo">Valeu! Agora olhe para o telão.</h1>
          <p className="apoio">Daqui a pouco vocês vão ver o resultado de todo mundo.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="celular">
      <p className="eyebrow">Aula inaugural · ADS</p>
      <h1 className="titulo">Responda em 30 segundos</h1>

      <form onSubmit={enviar}>
        <section className="pergunta">
          <p className="numero">01</p>
          <h2>Você está começando agora ou já trabalha na área?</h2>
          <Opcoes nome="Perfil" opcoes={PERFIS} valor={perfil} onChange={setPerfil} />
        </section>

        <section className="pergunta">
          <p className="numero">02</p>
          <h2>Você já usou IA para estudar, trabalhar ou programar?</h2>
          <Opcoes nome="Uso de IA" opcoes={USOS} valor={uso} onChange={setUso} />
        </section>

        <section className="pergunta">
          <p className="numero">03</p>
          <h2>Em uma palavra: o que você espera do curso?</h2>
          <input
            className="campo"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="none"
            maxLength={30}
            placeholder="Digite uma palavra"
            value={palavra}
            onChange={(e) => setPalavra(e.target.value.replace(/\s+/g, ' ').trimStart())}
          />
        </section>

        {erro && <p className="erro" role="alert">{erro}</p>}

        <button className="enviar" type="submit" disabled={!completo || enviando}>
          {enviando ? 'Enviando…' : 'Enviar resposta'}
        </button>
        <p className="aviso">Anônimo. Nenhum dado pessoal é coletado.</p>
      </form>
    </main>
  )
}
