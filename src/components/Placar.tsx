// O placar inteiro: o desenho Padrão (o mesmo do placar público do StatCourt) ou um dos 4 modelos
// (PlacarLayouts), com a barra inferior colada embaixo. Serve para a transmissão e para as miniaturas do painel.
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import PlacarLayout from './PlacarLayouts'
import { extrasPadraoDoModelo, fontFamily, LAYOUT_META, PLACAR_ALTURA, PLACAR_LARGURA, type PlacarCores, type PlacarFontes, type PlacarModeloId } from '../lib/placarEstilo'
import { barraNaTela, formatarRelogio, restante, rotuloPeriodo, type Barra, type Canal, type Estado } from '../shared/state'

export const CANAL_PADRAO = '/MAISBASQUETE.jpg'

function FoulDots({ count, reverse = false, color }: { count: number; reverse?: boolean; color?: string }) {
  const prev = useRef(count)
  const [flash, setFlash] = useState<number | null>(null)
  useEffect(() => {
    if (count > prev.current) {
      setFlash(count - 1)
      const t = setTimeout(() => setFlash(null), 2000)
      prev.current = count
      return () => clearTimeout(t)
    }
    prev.current = count
  }, [count])
  return (
    <div className={`flex items-center gap-[3px]${reverse ? ' flex-row-reverse' : ''}`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className={i === flash ? 'rounded-full foul-dot-flash' : 'rounded-full'} style={{
          width: 10.37, height: 10.37,
          backgroundColor: color ?? '#94a3b8',
          opacity: i < count ? 1 : 0.25,
        }} />
      ))}
    </div>
  )
}

function TimeoutDashes({ count, reverse = false, color }: { count: number; reverse?: boolean; color?: string }) {
  return (
    <div className={`flex items-center gap-[3px]${reverse ? ' flex-row-reverse' : ''}`} style={{ minHeight: 3 }}>
      {Array.from({ length: count }).map((_, i) => <div key={i} className="rounded-full" style={{ width: 10.8, height: 3, backgroundColor: color ?? '#94a3b8' }} />)}
    </div>
  )
}

export interface DadosPlacar {
  modelo: PlacarModeloId
  cores: PlacarCores
  fontes: PlacarFontes
  canal: Canal
  barra: Barra
  /** A barra está descida agora (no modo intervalo ela sobe e desce) */
  barraVisivel: boolean
  relogio: string | null
  periodo: string
  casa: Estado['casa']
  visitante: Estado['visitante']
}

/** Dados do placar a partir do estado, com o relógio na hora `agora` (do servidor). */
export function dadosDoEstado(e: Estado, agora: number): DadosPlacar {
  return {
    modelo: e.modelo, cores: e.cores, fontes: e.fontes, canal: e.canal, barra: e.barra, barraVisivel: barraNaTela(e.barra, agora),
    relogio: e.relogio.mostrar ? formatarRelogio(restante(e.relogio, agora)) : null,
    periodo: rotuloPeriodo(e.periodo),
    casa: e.casa, visitante: e.visitante,
  }
}

function Padrao({ d }: { d: DadosPlacar }) {
  const { cores, fontes } = d
  const extras = extrasPadraoDoModelo('padrao')
  const logoCanal = d.canal.ativo ? d.canal.url ?? CANAL_PADRAO : null
  const nomes = fontFamily(fontes.nomes) ? { fontFamily: fontFamily(fontes.nomes) } : {}
  const scoreDigital = fontes.numeros === 'padrao' || fontes.numeros === 'dseg'
  const scoreFont: CSSProperties = scoreDigital ? {} : { fontFamily: fontFamily(fontes.numeros), textShadow: 'none', letterSpacing: 'normal', fontWeight: 700 }
  const SLOT = '3.3ch'
  const logo = (t: Estado['casa']) => (
    <div className="flex-shrink-0 rounded-full overflow-hidden" style={{ width: 36.96, height: 36.96, backgroundColor: t.cor ?? '#888', border: `1.5px solid ${extras.borda_logo ?? '#000000'}` }}>
      {t.logo && <img src={t.logo} alt={t.nome} className="w-full h-full object-cover" />}
    </div>
  )
  const sigla = (t: Estado['casa'], cor: string) => (
    <span className="font-black leading-none uppercase" style={{ color: cor, fontSize: `${36.96 * fontes.tamNomes / 100}px`, letterSpacing: '0.08em', ...nomes }}>{t.sigla || t.nome.slice(0, 3).toUpperCase()}</span>
  )
  const pontos = (n: number) => (
    <div className="flex items-center justify-center font-score-digits" style={{ width: SLOT, fontSize: `${36.96 * fontes.tamNumeros / 100}px`, lineHeight: 1, ...scoreFont }}>
      <span key={n} className={`${scoreDigital ? 'font-score-digits-x ' : ''}tabular-nums leading-none score-enter`} style={{ color: cores.placar_central.text }}>{n}</span>
    </div>
  )
  return (
    <div className="flex items-stretch" style={{ height: 52.2 }}>
      <div className="flex-shrink-0" style={{
        width: 94.08, height: '100%',
        background: d.relogio === null && logoCanal && d.canal.fundo ? d.canal.fundo : cores.placar_cronometro.bg,
        borderRight: '1px solid rgba(0,0,0,0.08)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {d.relogio !== null ? (
          <span className="font-digital font-black tabular-nums" style={{ color: cores.placar_cronometro.text, fontSize: `${21.77 * fontes.tamNumeros / 100}px`, lineHeight: 1, ...(fontFamily(fontes.numeros) ? { fontFamily: fontFamily(fontes.numeros) } : {}) }}>{d.relogio}</span>
        ) : logoCanal && (
          <img src={logoCanal} alt="Logo do canal" style={{ width: 77.62, height: 51.68, objectFit: d.canal.url ? 'contain' : 'cover', transform: d.canal.tamanho !== 100 ? `scale(${d.canal.tamanho / 100})` : undefined }} />
        )}
      </div>
      <div className="flex items-center gap-3 px-4 py-[2.8px] flex-1 min-w-0" style={{ background: cores.placar_casa.bg }}>
        {logo(d.casa)}
        <div className="flex flex-col">{sigla(d.casa, cores.placar_casa.text)}</div>
        <div className="ml-auto flex flex-col items-end" style={{ gap: 7.8 }}>
          <FoulDots count={d.casa.faltas} reverse color={extras.faltas ?? undefined} />
          <TimeoutDashes count={d.casa.tempos} reverse color={extras.tempos ?? undefined} />
        </div>
      </div>
      <div className="flex flex-col items-center justify-center flex-shrink-0 py-[2.8px]" style={{ background: cores.placar_central.bg, minWidth: 130 }}>
        <div className="flex items-center justify-center w-full">
          {pontos(d.casa.pontos)}
          <div className="w-px self-stretch my-1" style={{ backgroundColor: extras.divisor ?? 'rgba(156,163,175,0.5)' }} />
          {pontos(d.visitante.pontos)}
        </div>
      </div>
      <div className="flex items-center justify-end gap-3 px-4 py-[2.8px] flex-1 min-w-0" style={{ background: cores.placar_visitante.bg }}>
        <div className="mr-auto flex flex-col items-start" style={{ gap: 7.8 }}>
          <FoulDots count={d.visitante.faltas} color={extras.faltas ?? undefined} />
          <TimeoutDashes count={d.visitante.tempos} color={extras.tempos ?? undefined} />
        </div>
        <div className="flex flex-col items-end">{sigla(d.visitante, cores.placar_visitante.text)}</div>
        {logo(d.visitante)}
      </div>
      <div className="flex flex-col items-center justify-center px-4 py-[2.8px] text-center min-w-[60px]" style={{ background: cores.placar_periodo.bg, borderLeft: '1px solid rgba(255,255,255,0.07)' }}>
        <span className="font-black leading-none" style={{ color: cores.placar_periodo.text, fontSize: `${16.8 * fontes.tamNomes / 100}px`, ...nomes }}>{d.periodo}</span>
      </div>
    </div>
  )
}

const JUSTIFY = { esquerda: 'flex-start', centro: 'center', direita: 'flex-end' } as const

const BARRA_ALTURA = 24

/** Barra colada embaixo do placar: desce ao aparecer e sobe ao recolher. */
function BarraInferior({ barra, visivel }: { barra: Barra; visivel: boolean }) {
  if (!barra.ativa || !barra.texto.trim()) return null
  const texto: CSSProperties = { color: barra.corTexto, fontSize: 14, letterSpacing: '0.12em' }
  // Uma volta: a barra inteira mais o próprio texto (~9 px por letra), na velocidade escolhida
  const volta = (PLACAR_LARGURA + barra.texto.length * 9) / Math.max(10, barra.velocidade)
  return (
    <div style={{ height: visivel ? BARRA_ALTURA : 0, overflow: 'hidden', transition: 'height 600ms ease' }}>
      <div className="flex items-center px-4" style={{
        background: barra.corFundo, height: BARRA_ALTURA, justifyContent: JUSTIFY[barra.alinhamento],
        transform: visivel ? 'translateY(0)' : 'translateY(-100%)', transition: 'transform 600ms ease',
      }}>
        {barra.rolando ? (
          <div style={{ overflow: 'hidden', width: '100%' }}>
            <span className="font-black uppercase leading-none whitespace-nowrap inline-block" style={{ ...texto, paddingLeft: '100%', animation: `placar-barra-rolar ${volta}s linear infinite`, animationPlayState: visivel ? 'running' : 'paused' }}>{barra.texto}</span>
          </div>
        ) : (
          <span className="font-black uppercase leading-none whitespace-nowrap" style={texto}>{barra.texto}</span>
        )}
      </div>
    </div>
  )
}

export default function Placar({ d }: { d: DadosPlacar }) {
  const padrao = d.modelo === 'padrao'
  const meta = padrao ? null : LAYOUT_META[d.modelo as Exclude<PlacarModeloId, 'padrao'>]
  const logoCanal = d.canal.ativo ? d.canal.url ?? CANAL_PADRAO : null
  return (
    // Guarda sempre o lugar da barra: o placar não sobe nem desce na tela quando ela aparece e some
    <div style={{ width: PLACAR_LARGURA, fontFamily: "'Inter', sans-serif", height: PLACAR_ALTURA + (d.barra.ativa && d.barra.texto.trim() ? BARRA_ALTURA : 0) }}>
      <div className={padrao || meta?.shadow ? 'shadow-2xl' : ''} style={padrao
        ? { position: 'relative', overflow: 'hidden', borderRadius: '0 0 12px 12px' }
        : { position: 'relative', overflow: meta!.radius ? 'hidden' : 'visible', borderRadius: meta!.radius }}>
        {padrao ? <Padrao d={d} /> : (
          <PlacarLayout
            layout={d.modelo as Exclude<PlacarModeloId, 'padrao'>}
            cores={d.cores}
            fontes={d.fontes}
            extras={extrasPadraoDoModelo(d.modelo)}
            dados={{
              canal: logoCanal, canalPos: d.canal.posicao, canalFundo: d.canal.fundo, canalTam: d.canal.tamanho,
              clock: d.relogio, period: d.periodo,
              home: { abbr: d.casa.sigla, logoUrl: d.casa.logo, color: d.casa.cor, score: d.casa.pontos, fouls: d.casa.faltas, timeouts: d.casa.tempos },
              away: { abbr: d.visitante.sigla, logoUrl: d.visitante.logo, color: d.visitante.cor, score: d.visitante.pontos, fouls: d.visitante.faltas, timeouts: d.visitante.tempos },
            }}
          />
        )}
        <BarraInferior barra={d.barra} visivel={d.barraVisivel} />
      </div>
    </div>
  )
}
