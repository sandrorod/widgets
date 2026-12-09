// Os 5 estilos novos de "like" do placar público (o Padrão continua desenhado no próprio PlacarPublico).
// Cada vez que `tick` muda a animação recomeça (key no conteúdo): ~7 s de animação e depois fica só a
// contagem. Altura fixa de 44 px — os efeitos que sobem (corações, polegares) são absolutos e não empurram
// o resto da página (o comentário logo abaixo tem de continuar na primeira tela do OBS).
import type { CSSProperties } from 'react'
import type { LikeEstilo } from '../lib/placarLike'

const DUR = '7s'

/** A mesma mãozinha do Like padrão (emoji 👍), em todos os estilos. */
function Polegar({ size }: { size: number }) {
  return <span aria-hidden style={{ fontSize: Math.round(size * 0.85), lineHeight: 1, display: 'inline-block' }}>👍</span>
}

function Cursor() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.5))' }}>
      <path d="M4 2l15 9.5-6.6 1.3 3.9 7.4-2.7 1.4-3.9-7.4L4 18.6z" fill="#ffffff" stroke="#111111" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  )
}

export default function LikeWidget({ estilo, tick, likes, texto, cor, corTexto, escala = 1 }: {
  estilo: Exclude<LikeEstilo, 'padrao'>
  tick: number
  likes: number
  texto: string
  cor: string
  corTexto: string
  /** Para as miniaturas do editor */
  escala?: number
}) {
  const label = texto.trim() || 'DEIXE SEU LIKE'
  const count = likes.toLocaleString('pt-BR')
  const anim = (name: string, extra = ''): CSSProperties => ({ animation: `${name} ${DUR} ease ${extra} both` })
  const wrap: CSSProperties = { position: 'relative', height: 44, display: 'flex', alignItems: 'center', gap: 10, transform: escala !== 1 ? `scale(${escala})` : undefined, transformOrigin: 'right center' }
  const txt: CSSProperties = { fontSize: 18, fontWeight: 900, letterSpacing: 1, whiteSpace: 'nowrap', color: corTexto }

  if (estilo === 'coracao') {
    return (
      <div key={tick} style={wrap}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: cor, borderRadius: 999, padding: '6px 18px 6px 10px', boxShadow: `0 4px 18px ${cor}66` }}>
          <span style={{ fontSize: 26, lineHeight: 1, display: 'inline-block', animation: `lk-beat 1.2s ease 3` }}>❤️</span>
          <span style={{ ...txt, overflow: 'hidden', display: 'inline-block', ...anim('lk-open') }}>{label}</span>
          <span style={{ ...txt, fontSize: 22 }}>{count}</span>
        </div>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} style={{ position: 'absolute', left: 14 + i * 6, bottom: 22, fontSize: 14 + (i % 3) * 4, pointerEvents: 'none',
            ['--lk-dx' as string]: `${(i % 2 ? 1 : -1) * (8 + i * 5)}px`, animation: `lk-float 2.2s ease-out ${0.4 + i * 0.45}s both` } as CSSProperties}>❤️</span>
        ))}
      </div>
    )
  }

  if (estilo === 'polegar') {
    return (
      <div key={tick} style={wrap}>
        <span style={{ ...txt, background: cor, padding: '6px 16px', borderRadius: 6, ...anim('lk-reveal', '0.5s') }}>{label}</span>
        <div style={{ position: 'relative', width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `3px solid ${cor}`, animation: 'lk-ring 1s ease-out 0.25s both' }} />
          <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `2px solid ${cor}`, animation: 'lk-ring 1s ease-out 0.55s both' }} />
          <span style={{ display: 'inline-flex', animation: 'lk-pop 1s cubic-bezier(0.22,1,0.36,1) both' }}><Polegar size={40} /></span>
        </div>
        <span style={{ ...txt, fontSize: 28, textShadow: '0 2px 6px rgba(0,0,0,0.5)' }}>{count}</span>
      </div>
    )
  }

  if (estilo === 'clique') {
    return (
      <div key={tick} style={wrap}>
        <span style={{ ...txt, fontSize: 16, background: cor, padding: '6px 12px', borderRadius: 10, position: 'relative', ...anim('lk-bubble') }}>
          {label}
          <span style={{ position: 'absolute', right: -6, top: '50%', marginTop: -6, borderLeft: `7px solid ${cor}`, borderTop: '6px solid transparent', borderBottom: '6px solid transparent' }} />
        </span>
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, borderRadius: 999, padding: '7px 18px', background: '#272727',
            animation: `lk-press ${DUR} ease both` }}>
            {/* muda para a cor escolhida depois do clique (a partir de ~35% da animação) */}
            <span style={{ position: 'absolute', inset: 0, borderRadius: 999, background: cor, opacity: 0, animation: `lk-flicker-on ${DUR} step-end both` }} />
            <span style={{ position: 'relative', display: 'inline-flex' }}><Polegar size={24} /></span>
            <span style={{ ...txt, position: 'relative', fontSize: 22 }}>{count}</span>
          </div>
          <span style={{ position: 'absolute', right: 10, top: -4, ...txt, fontSize: 18, color: cor, textShadow: '0 1px 3px rgba(0,0,0,0.6)', animation: `lk-plus ${DUR} ease both` }}>+1</span>
          <span style={{ position: 'absolute', left: 18, top: 16, pointerEvents: 'none', animation: `lk-cursor ${DUR} ease both` }}><Cursor /></span>
        </div>
      </div>
    )
  }

  if (estilo === 'neon') {
    const glow = `0 0 4px #fff, 0 0 10px ${cor}, 0 0 20px ${cor}, 0 0 36px ${cor}`
    return (
      <div key={tick} style={wrap}>
        <span style={{ ...txt, fontSize: 22, letterSpacing: 3, textShadow: glow, padding: '4px 14px', border: `2px solid ${cor}`, borderRadius: 10,
          boxShadow: `0 0 12px ${cor}, inset 0 0 10px ${cor}`, animation: `lk-flicker ${DUR} linear both, lk-glow 1.4s ease-in-out 5` }}>{label}</span>
        <span style={{ display: 'inline-flex', filter: `drop-shadow(0 0 6px ${cor}) drop-shadow(0 0 12px ${cor})` }}><Polegar size={30} /></span>
        <span style={{ ...txt, fontSize: 28, textShadow: glow }}>{count}</span>
      </div>
    )
  }

  // chuva
  return (
    <div key={tick} style={wrap}>
      <div style={{ position: 'relative', overflow: 'hidden', padding: '0 6px' }}>
        <span style={{ ...txt, display: 'inline-block', background: cor, padding: '6px 22px', ...anim('lk-slide-skew') }}>
          <span style={{ display: 'inline-block', transform: 'skewX(12deg)' }}>{label}</span>
        </span>
      </div>
      <span style={{ display: 'inline-flex' }}><Polegar size={28} /></span>
      <span style={{ ...txt, fontSize: 28, textShadow: '0 2px 6px rgba(0,0,0,0.5)' }}>{count}</span>
      {Array.from({ length: 12 }).map((_, i) => (
        <span key={i} style={{ position: 'absolute', bottom: 0, left: `${(i * 37) % 100}%`, fontSize: 16 + (i % 4) * 5, pointerEvents: 'none',
          ['--lk-rot' as string]: `${(i % 2 ? 1 : -1) * (10 + i * 3)}deg`, animation: `lk-rise 2.4s ease-out ${0.3 + (i % 6) * 0.5 + Math.floor(i / 6) * 0.25}s both` } as CSSProperties}>👍</span>
      ))}
    </div>
  )
}
