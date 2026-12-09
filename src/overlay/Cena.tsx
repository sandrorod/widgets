// O que vai para a transmissão: placar, like e comentário, cada um na posição escolhida no painel, numa tela
// de 1920×1080 que se ajusta ao tamanho da fonte "Web" do Prism. Sem fundo nenhum: o que não é desenho fica
// transparente.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Placar, { dadosDoEstado } from '../components/Placar'
import LikeWidget from '../components/LikeWidget'
import ComentarioCard, { type ComentarioDados } from '../components/ComentarioCard'
import { SEGUNDOS_DESTAQUE, type Estado, type Posicao } from '../shared/state'
import { expandChatAbbreviations } from '../lib/chatAbbreviations'
import { findVoiceByName, listPtVoices, stripEmojis } from '../lib/ttsVoices'

export const LARGURA = 1920
export const ALTURA = 1080
const PASSO_MS = 220
const EXEMPLO: ComentarioDados = { author: 'Torcedor', avatar: '', text: 'Assim fica o comentário na transmissão' }

function Elemento({ pos, children }: { pos: Posicao; children: ReactNode }) {
  if (!pos.visivel) return null
  const st: CSSProperties = { position: 'absolute', left: `${pos.x}%`, top: `${pos.y}%`, transform: `translate(-50%, -50%) scale(${pos.escala})` }
  return <div style={st}>{children}</div>
}

/** Like: o chamado aparece sozinho a cada ~67 s (como no StatCourt) e na hora com "Mostrar agora". */
function Like({ e }: { e: Estado }) {
  const [tick, setTick] = useState(0)
  const disparo = useRef(e.like.disparo)
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 67_400)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (e.like.disparo !== disparo.current) setTick((n) => n + 1)
    disparo.current = e.like.disparo
  }, [e.like.disparo])
  const { like } = e
  const texto = like.texto || 'DEIXE SEU LIKE'
  if (like.estilo !== 'padrao') return <LikeWidget estilo={like.estilo} tick={tick} likes={e.youtube.likes} texto={texto} cor={like.cor} corTexto={like.corTexto} />
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 44, fontFamily: "'Inter', sans-serif" }}>
      <span key={`${tick}_bar`} className="like-bar-enter" style={{ fontSize: 18, fontWeight: 900, color: like.corTexto, letterSpacing: 1, background: like.cor, borderRadius: 6, padding: '4px 16px', display: 'inline-block' }}>{texto}</span>
      <p style={{ fontSize: 28, fontWeight: 900, color: '#ffffff', margin: 0, textShadow: '0 2px 6px rgba(0,0,0,0.6)' }}>
        <span key={tick} className="like-emoji-click">👍</span> {e.youtube.likes.toLocaleString('pt-BR')}
      </p>
    </div>
  )
}

/** Voz da transmissão: lê o comentário destacado (se ligada no painel). */
function falar(e: Estado, c: ComentarioDados): void {
  if (!e.youtube.voz.ligada || !window.speechSynthesis) return
  const texto = expandChatAbbreviations(stripEmojis(c.text))
  window.speechSynthesis.cancel()
  if (!texto) return
  const u = new SpeechSynthesisUtterance(`${stripEmojis(c.author)} disse: ${texto}`)
  u.lang = 'pt-BR'
  u.rate = e.youtube.voz.velocidade
  const voz = findVoiceByName(e.youtube.voz.nome) ?? listPtVoices().find((v) => v.lang === 'pt-BR') ?? null
  if (voz) u.voice = voz
  window.speechSynthesis.speak(u)
}

/**
 * Comentário: o clicado aparece por 20 s e depois volta o fixado (se houver). Entra em 3 etapas (foto, nome,
 * texto) e sai pelas mesmas. Mudou a formatação no painel: mostra por 10 s para ver como ficou.
 */
function Comentario({ e, agora }: { e: Estado; agora: number }) {
  const { destaque, fixado } = e.youtube
  const ativo: ComentarioDados | null = destaque && agora - destaque.at < SEGUNDOS_DESTAQUE * 1000 ? destaque : fixado
  const chaveAtivo = ativo ? `${ativo.author}|${ativo.text}|${destaque && ativo === destaque ? destaque.at : 'fixo'}` : null
  const [mostrado, setMostrado] = useState<ComentarioDados | null>(null)
  const [etapa, setEtapa] = useState(0)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const chaveAnterior = useRef<string | null | undefined>(undefined)
  const [previa, setPrevia] = useState(false)
  const disparo = useRef(e.comentario.disparo)

  useEffect(() => {
    const primeira = chaveAnterior.current === undefined
    if (chaveAtivo === chaveAnterior.current) return
    chaveAnterior.current = chaveAtivo
    timers.current.forEach(clearTimeout)
    timers.current = []
    const passo = (n: number, f: () => void) => timers.current.push(setTimeout(f, n * PASSO_MS))
    const entrar = (c: ComentarioDados) => {
      setMostrado(c)
      setEtapa(1)
      passo(1, () => setEtapa(2))
      passo(2, () => setEtapa(3))
      if (!primeira) falar(e, c)
    }
    if (ativo) {
      // Já havia um na tela: sai e o novo entra
      if (mostrado) {
        setEtapa(2)
        passo(1, () => setEtapa(1))
        passo(2, () => { setEtapa(0); entrar(ativo) })
      } else entrar(ativo)
    } else if (mostrado) {
      setEtapa(2)
      passo(1, () => setEtapa(1))
      passo(2, () => { setEtapa(0); setMostrado(null) })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveAtivo])

  useEffect(() => {
    if (e.comentario.disparo === disparo.current) return
    disparo.current = e.comentario.disparo
    setPrevia(true)
    const t = setTimeout(() => setPrevia(false), 10_000)
    return () => clearTimeout(t)
  }, [e.comentario.disparo])

  const c = mostrado ?? (previa ? EXEMPLO : null)
  if (!c) return null
  return (
    <div style={{ width: 760 }}>
      <ComentarioCard comentario={c} stage={mostrado ? etapa : 3} stepMs={PASSO_MS} cfg={e.comentario} cores={e.comentarioCores} />
    </div>
  )
}

export default function Cena({ e, agora }: { e: Estado; agora: number }) {
  return (
    <div style={{ position: 'relative', width: LARGURA, height: ALTURA, overflow: 'hidden' }}>
      <Elemento pos={e.pos.placar}><Placar d={dadosDoEstado(e, agora)} /></Elemento>
      <Elemento pos={e.pos.like}><Like e={e} /></Elemento>
      <Elemento pos={e.pos.comentario}><Comentario e={e} agora={agora} /></Elemento>
    </div>
  )
}
