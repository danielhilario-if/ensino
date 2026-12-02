import { useEffect, useState } from 'react'

const CHAVE_ID = 'enquete-ads:voter-id'
const PREFIXO_OK = 'enquete-ads:respondeu:'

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

// "Já respondeu" vale por coleta: quando o organizador abre uma coleta nova,
// o mesmo celular pode responder de novo.
export const jaRespondeu = (coletaId) => coletaId != null && lerStorage(PREFIXO_OK + coletaId) === '1'
export const marcarRespondido = (coletaId) => coletaId != null && gravarStorage(PREFIXO_OK + coletaId, '1')

export async function buscarColetaAtual() {
  const r = await fetch('/api/coleta-atual/', { cache: 'no-store' })
  if (!r.ok) throw new Error('coleta')
  return r.json()
}

export async function enviarResposta(resposta) {
  const resp = await fetch('/api/responder/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ voter_id: voterId(), ...resposta }),
  })
  const dados = await resp.json().catch(() => ({}))
  return { status: resp.status, ...dados }
}

// Busca os resultados a cada `intervalo` ms enquanto a tela estiver aberta.
// Com `coletaId`, mostra uma coleta arquivada (só para o organizador logado).
export function useResultados(intervalo = 2000, coletaId = null) {
  const [dados, setDados] = useState(null)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    let ativo = true
    const url = '/api/resultados/' + (coletaId ? `?coleta=${encodeURIComponent(coletaId)}` : '')
    async function buscar() {
      try {
        const r = await fetch(url, { cache: 'no-store', credentials: 'same-origin' })
        const json = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(json.erro || 'Sem conexão com o servidor…')
        if (ativo) { setDados(json); setErro(null) }
      } catch (e) {
        if (ativo) setErro(e.message)
      }
    }
    buscar()
    const t = setInterval(buscar, intervalo)
    return () => { ativo = false; clearInterval(t) }
  }, [intervalo, coletaId])

  return { dados, erro }
}

/* ---------- Área do organizador ---------- */

function cookie(nome) {
  return document.cookie.split('; ').find((c) => c.startsWith(nome + '='))?.split('=')[1] ?? ''
}

export async function gestao(caminho, { metodo = 'GET', corpo } = {}) {
  const resp = await fetch('/api/gestao/' + caminho, {
    method: metodo,
    credentials: 'same-origin',
    headers: metodo === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-CSRFToken': cookie('csrftoken') },
    body: metodo === 'GET' ? undefined : JSON.stringify(corpo ?? {}),
  })
  const dados = await resp.json().catch(() => ({}))
  if (!resp.ok) {
    const erro = new Error(dados.erro || 'Algo deu errado. Tente de novo.')
    erro.status = resp.status
    throw erro
  }
  return dados
}
