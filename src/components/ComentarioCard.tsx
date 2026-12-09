// Desenho do comentário destaque do placar público nos 5 modelos (Configurações > Editar placar > Comentários).
// A entrada é feita em 3 estágios (1 = avatar, 2 = nome, 3 = texto) e a saída volta pelos mesmos estágios;
// o editor mostra as prévias paradas no estágio 3.
import type { CSSProperties, MouseEvent } from 'react'
import { fontFamily } from '../lib/placarEstilo'
import type { ComentarioCores, PlacarComentario } from '../lib/placarComentario'

export interface ComentarioDados { author: string; avatar: string; text: string }

const INTER = "'Inter', sans-serif"

export default function ComentarioCard({ comentario, stage, stepMs, cores, cfg, onClick }: {
  comentario: ComentarioDados
  stage: number
  stepMs: number
  cores: ComentarioCores
  cfg: PlacarComentario
  onClick?: (e: MouseEvent<HTMLDivElement>) => void
}) {
  const fAutor = fontFamily(cfg.fonteAutor) || INTER
  const fTexto = fontFamily(cfg.fonteTexto) || INTER
  const kA = cfg.tamAutor / 100
  const kT = cfg.tamTexto / 100
  const autor: CSSProperties = { fontFamily: fAutor, fontWeight: 900, fontSize: Math.round(14 * kA), color: cores.autorTexto, letterSpacing: 0.5, whiteSpace: 'nowrap' }
  const texto: CSSProperties = { fontFamily: fTexto, fontWeight: 700, fontSize: Math.round(16 * kT), color: cores.caixaTexto, lineHeight: 1.3, wordBreak: 'break-word', whiteSpace: 'pre-wrap' }
  const t = (props: string) => props.split(',').map((p) => `${p.trim()} ${stepMs}ms ease`).join(', ')
  const avatar = (size: number, extra: CSSProperties = {}) => (
    <div style={{
      flexShrink: 0, width: size, height: size, borderRadius: '50%', border: `3px solid ${cores.borda}`, overflow: 'hidden', zIndex: 2,
      boxShadow: '0 2px 8px rgba(0,0,0,0.4)', opacity: stage >= 1 ? 1 : 0, transform: stage >= 1 ? 'scale(1)' : 'scale(0.6)', transition: t('opacity, transform'), ...extra,
    }}>
      {comentario.avatar
        ? <img src={comentario.avatar} alt={comentario.author} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        : <div style={{ width: '100%', height: '100%', background: cores.autorBg }} />}
    </div>
  )
  const root: CSSProperties = { display: 'flex', alignItems: 'center', cursor: onClick ? 'pointer' : undefined }

  if (cfg.modelo === 'balao') {
    return (
      <div onClick={onClick} style={{ ...root, alignItems: 'flex-end', gap: 12 }}>
        {avatar(60)}
        <div style={{
          position: 'relative', maxWidth: 'calc(100% - 72px)', background: cores.caixaBg, borderRadius: '18px 18px 18px 4px', padding: '10px 16px',
          boxShadow: '0 4px 18px rgba(0,0,0,0.35)', transformOrigin: 'left bottom',
          opacity: stage >= 2 ? 1 : 0, transform: stage >= 2 ? 'scale(1)' : 'scale(0.3)', transition: t('opacity, transform'),
        }}>
          <span style={{ position: 'absolute', left: -8, bottom: 0, width: 0, height: 0, borderRight: `10px solid ${cores.caixaBg}`, borderTop: '12px solid transparent' }} />
          <div style={{ ...autor, color: cores.autorBg }}>{comentario.author}</div>
          <div style={{ ...texto, marginTop: 2, opacity: stage >= 3 ? 1 : 0, transition: t('opacity') }}>{comentario.text}</div>
        </div>
      </div>
    )
  }

  if (cfg.modelo === 'cartao') {
    return (
      <div onClick={onClick} style={{ ...root, display: 'block', width: 'fit-content', maxWidth: '100%' }}>
        <div style={{
          borderRadius: 12, overflow: 'hidden', background: cores.caixaBg, boxShadow: '0 6px 24px rgba(0,0,0,0.45)', minWidth: 220,
          opacity: stage >= 1 ? 1 : 0, transform: stage >= 1 ? 'translateY(0)' : 'translateY(24px)', transition: t('opacity, transform'),
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: cores.autorBg, padding: '8px 14px' }}>
            {avatar(36, { border: `2px solid ${cores.borda}` })}
            <span style={{ ...autor, opacity: stage >= 2 ? 1 : 0, transition: t('opacity') }}>{comentario.author}</span>
          </div>
          <div style={{
            padding: '10px 14px 12px', overflow: 'hidden', maxHeight: stage >= 3 ? 400 : 0, transition: t('max-height'),
          }}>
            <span style={texto}>{comentario.text}</span>
          </div>
        </div>
      </div>
    )
  }

  if (cfg.modelo === 'faixa') {
    return (
      <div onClick={onClick} style={{ ...root, gap: 0 }}>
        {avatar(66)}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginLeft: -14, maxWidth: 'calc(100% - 52px)', zIndex: 1 }}>
          <div style={{
            alignSelf: 'flex-start', background: cores.autorBg, padding: '4px 18px 4px 24px', transform: stage >= 2 ? 'skewX(-12deg) translateX(0)' : 'skewX(-12deg) translateX(-30px)',
            opacity: stage >= 2 ? 1 : 0, transition: t('opacity, transform'),
          }}>
            <span style={{ ...autor, display: 'inline-block', transform: 'skewX(12deg)', textTransform: 'uppercase' }}>{comentario.author}</span>
          </div>
          <div style={{
            background: cores.caixaBg, borderLeft: `6px solid ${cores.borda}`, padding: '7px 16px 7px 20px', boxShadow: '0 4px 18px rgba(0,0,0,0.4)',
            transform: stage >= 3 ? 'skewX(-12deg) translateX(0)' : 'skewX(-12deg) translateX(-40px)', opacity: stage >= 3 ? 1 : 0, transition: t('opacity, transform'),
          }}>
            <span style={{ ...texto, display: 'inline-block', transform: 'skewX(12deg)' }}>{comentario.text}</span>
          </div>
        </div>
      </div>
    )
  }

  if (cfg.modelo === 'citacao') {
    return (
      <div onClick={onClick} style={{ ...root, display: 'block', width: 'fit-content', maxWidth: '100%' }}>
        <div style={{
          position: 'relative', background: cores.caixaBg, borderRadius: 14, padding: '16px 22px 14px 52px', boxShadow: '0 6px 24px rgba(0,0,0,0.4)',
          opacity: stage >= 1 ? 1 : 0, transform: stage >= 1 ? 'scale(1)' : 'scale(0.9)', transition: t('opacity, transform'),
        }}>
          <span aria-hidden style={{ position: 'absolute', left: 12, top: -6, fontFamily: 'Georgia, serif', fontSize: 72, lineHeight: 1, fontWeight: 900, color: cores.borda }}>“</span>
          <div style={{ ...texto, fontSize: Math.round(18 * kT), fontStyle: 'italic', opacity: stage >= 3 ? 1 : 0, transition: t('opacity') }}>{comentario.text}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, opacity: stage >= 2 ? 1 : 0, transition: t('opacity') }}>
            {avatar(30, { border: `2px solid ${cores.borda}` })}
            <span style={{ ...autor, background: cores.autorBg, borderRadius: 999, padding: '2px 10px' }}>— {comentario.author}</span>
          </div>
        </div>
      </div>
    )
  }

  // Padrão: o desenho de sempre (avatar + faixa do nome + caixa do texto, abrindo da esquerda)
  return (
    <div onClick={onClick} style={{ ...root, gap: 0 }}>
      {avatar(72)}
      <div style={{
        width: 'fit-content', maxWidth: 'calc(100% - 36px)', display: 'flex', flexDirection: 'column', justifyContent: 'center', borderRadius: 8, overflow: 'hidden', marginLeft: -36, zIndex: 1, minHeight: 70,
        boxShadow: stage >= 2 ? '0 4px 24px rgba(0,0,0,0.4)' : 'none', transition: t('box-shadow'),
      }}>
        <div style={{ background: cores.autorBg, padding: '5px 14px 5px 44px', transform: stage >= 2 ? 'scaleX(1)' : 'scaleX(0)', transformOrigin: 'left', transition: t('transform') }}>
          <span style={autor}>{comentario.author}</span>
        </div>
        <div style={{ background: cores.caixaBg, padding: '7px 14px 7px 44px', flex: 1, display: 'flex', alignItems: 'center', transform: stage >= 3 ? 'scaleX(1)' : 'scaleX(0)', transformOrigin: 'left', transition: t('transform') }}>
          <span style={texto}>{comentario.text}</span>
        </div>
      </div>
    </div>
  )
}
