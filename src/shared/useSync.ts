// Ligação com o servidor local (WebSocket /ws): recebe o estado inteiro a cada mudança e manda as ações.
// Reconecta sozinho se o servidor cair ou reiniciar.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Acao, Estado } from './state'

export interface MensagemChat { id: string; author: string; avatar: string; text: string; publishedAt: string }

export interface Sync {
  estado: Estado | null
  /** Diferença entre o relógio do servidor e o deste navegador (ms), para o cronômetro bater */
  desvio: number
  online: boolean
  podeDesfazer: boolean
  chat: MensagemChat[]
  chaves: string[]
  erro: string | null
  acao: (a: Acao) => void
  enviar: (m: Record<string, unknown>) => void
  limparErro: () => void
}

export function useSync(): Sync {
  const [estado, setEstado] = useState<Estado | null>(null)
  const [desvio, setDesvio] = useState(0)
  const [online, setOnline] = useState(false)
  const [podeDesfazer, setPodeDesfazer] = useState(false)
  const [chat, setChat] = useState<MensagemChat[]>([])
  const [chaves, setChaves] = useState<string[]>([])
  const [erro, setErro] = useState<string | null>(null)
  const ws = useRef<WebSocket | null>(null)

  useEffect(() => {
    let fechado = false
    let espera: ReturnType<typeof setTimeout> | null = null
    const abrir = () => {
      const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`)
      ws.current = s
      s.onopen = () => setOnline(true)
      s.onclose = () => {
        setOnline(false)
        if (!fechado) espera = setTimeout(abrir, 1000)
      }
      s.onmessage = (ev) => {
        const m = JSON.parse(String(ev.data))
        if (m.t === 'estado') {
          setEstado(m.estado)
          setDesvio(m.agora - Date.now())
          setPodeDesfazer(Boolean(m.podeDesfazer))
        } else if (m.t === 'chat') {
          setChat((c) => (m.reset ? m.novas : [...c, ...m.novas].slice(-500)))
        } else if (m.t === 'chaves') {
          setChaves(m.chaves)
        } else if (m.t === 'erro') {
          setErro(m.texto)
        }
      }
    }
    abrir()
    return () => {
      fechado = true
      if (espera) clearTimeout(espera)
      ws.current?.close()
    }
  }, [])

  const enviar = useCallback((m: Record<string, unknown>) => {
    if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(m))
  }, [])
  const acao = useCallback((a: Acao) => enviar({ t: 'acao', acao: a }), [enviar])
  const limparErro = useCallback(() => setErro(null), [])

  return { estado, desvio, online, podeDesfazer, chat, chaves, erro, acao, enviar, limparErro }
}

/** Hora do servidor agora, atualizada a cada `ms` (para o cronômetro). */
export function useAgora(desvio: number, ms = 100): number {
  const [agora, setAgora] = useState(() => Date.now() + desvio)
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now() + desvio), ms)
    return () => clearInterval(t)
  }, [desvio, ms])
  return agora
}
