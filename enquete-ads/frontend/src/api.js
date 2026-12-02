import { useEffect, useState } from 'react'

const CHAVE_ID = 'enquete-ads:voter-id'
const CHAVE_OK = 'enquete-ads:respondeu'

function novoId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID()
  // Navegadores antigos ou página sem HTTPS
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

function lerStorage(chave) {
  try { return localStorage.getItem(chave) } catch { return null }
}
function gravarStorage(chave, valor) {
  try { localStorage.setItem(chave, valor) } catch { /* modo anônimo */ }
}

export function voterId() {
  let id = lerStorage(CHAVE_ID)
  if (!id) {
    id = novoId()
    gravarStorage(CHAVE_ID, id)
  }
  return id
}

export const jaRespondeu = () => lerStorage(CHAVE_OK) === '1'
export const marcarRespondido = () => gravarStorage(CHAVE_OK, '1')

export async function enviarResposta({ perfil, uso_ia, palavra }) {
  const resp = await fetch('/api/responder/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ voter_id: voterId(), perfil, uso_ia, palavra }),
  })
  const dados = await resp.json().catch(() => ({}))
  return { status: resp.status, ...dados }
}

// Busca os resultados a cada `intervalo` ms enquanto a tela estiver aberta.
export function useResultados(intervalo = 2000) {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let ativo = true
    async function buscar() {
      try {
        const r = await fetch('/api/resultados/', { cache: 'no-store' })
        if (!r.ok) throw new Error()
        const json = await r.json()
        if (ativo) { setDados(json); setErro(false) }
      } catch {
        if (ativo) setErro(true)
      }
    }
    buscar()
    const t = setInterval(buscar, intervalo)
    return () => { ativo = false; clearInterval(t) }
  }, [intervalo])

  return { dados, erro }
}
