// Desenhos alternativos do placar público (os modelos de Configurações > Editar placar > Placar, menos o
// Padrão, que continua sendo o desenho original dentro do PlacarPublico). São componentes só de exibição:
// recebem os dados prontos e as cores/fontes escolhidas, e servem tanto para o placar de verdade quanto
// para as miniaturas do editor. Todos têm a mesma altura e largura do Padrão (PLACAR_ALTURA, largura toda).
import type { CSSProperties, ReactNode } from 'react'
import { fontFamily, PLACAR_ALTURA, type PlacarCores, type PlacarFontes, type LayoutAlternativo, type PlacarDados, type PlacarTime, type PlacarExtras, type EstiloFaltas } from '../lib/placarEstilo'

interface Props {
  layout: LayoutAlternativo
  dados: PlacarDados
  cores: PlacarCores
  fontes: PlacarFontes
  /** Cores dos detalhes; null = automático (ver EXTRAS_INFO) */
  extras: PlacarExtras
}

function Logo({ url, color, size, border }: { url?: string | null; color?: string | null; size: number; border?: string }) {
  return (
    <div className="flex-shrink-0 rounded-full overflow-hidden" style={{ width: size, height: size, backgroundColor: color ?? '#888', border }}>
      {url && <img src={url} alt="" className="w-full h-full object-cover" />}
    </div>
  )
}

/** Logo do canal (Configurações > Editar placar > Logo do canal), no espaço próprio de cada desenho. */
function Canal({ url, tam = 100, style }: { url: string; tam?: number; style?: CSSProperties }) {
  return (
    <div className="flex items-center justify-center flex-shrink-0 overflow-hidden" style={{ width: 78, height: '100%', ...style }}>
      <img src={url} alt="Logo do canal" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', transform: tam !== 100 ? `scale(${tam / 100})` : undefined }} />
    </div>
  )
}

/** Faltas do time no período, no estilo escolhido em Editar placar (as apagadas ficam fracas). */
function Faltas({ n, color, size = 8, reverse, estilo = 'bolinhas' }: { n: number; color: string; size?: number; reverse?: boolean; estilo?: EstiloFaltas }) {
  if (estilo === 'numero') {
    return (
      <span style={{ color, fontSize: size * 1.5, fontWeight: 800, lineHeight: 1, letterSpacing: '0.06em', whiteSpace: 'nowrap', fontFamily: "'Inter', sans-serif" }}>
        {n >= 5 ? 'BÔNUS ' : 'FALTAS '}{n}
      </span>
    )
  }
  return (
    <div className={`flex items-end gap-[3px]${reverse ? ' flex-row-reverse' : ''}`}>
      {Array.from({ length: 5 }).map((_, i) => {
        const on = i < n
        const st: CSSProperties =
          estilo === 'quadrados' ? { width: size, height: size, borderRadius: 1 }
          : estilo === 'barras' ? { width: size * 0.6, height: size * (0.6 + i * 0.25), borderRadius: 1 }
          : estilo === 'tracos' ? { width: size * 1.6, height: Math.max(2, size * 0.4), borderRadius: 2 }
          : { width: size, height: size, borderRadius: '50%' }
        return <div key={i} style={{ ...st, backgroundColor: color, opacity: on ? 1 : 0.22 }} />
      })}
    </div>
  )
}

function Tempos({ n, color, reverse }: { n: number; color: string; reverse?: boolean }) {
  return (
    <div className={`flex items-center gap-[3px]${reverse ? ' flex-row-reverse' : ''}`} style={{ minHeight: 3 }}>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="rounded-full" style={{ width: 10, height: 3, backgroundColor: color }} />
      ))}
    </div>
  )
}

export default function PlacarLayout({ layout, dados, cores, fontes, extras }: Props) {
  const h = PLACAR_ALTURA
  const nomesFF = fontFamily(fontes.nomes) || "'Inter', sans-serif"
  const numerosFF = fontFamily(fontes.numeros) || "'Orbitron', monospace"
  const kN = fontes.tamNomes / 100
  const kD = fontes.tamNumeros / 100
  const base = (color: string, size: number, family: string, extra: CSSProperties = {}): CSSProperties => ({
    color, fontSize: size, fontFamily: family, fontWeight: 800, lineHeight: 1, whiteSpace: 'nowrap', ...extra,
  })
  /** Texto de nome (siglas, período): tamanho × escala dos nomes */
  const nome = (color: string, size: number, extra: CSSProperties = {}) => base(color, size * kN, nomesFF, extra)
  /** Texto de número (pontos, relógio): tamanho × escala dos números */
  const num = (color: string, size: number, extra: CSSProperties = {}) => base(color, size * kD, numerosFF, extra)
  const clockText = dados.clock ?? '--:--'
  // Logo do canal: ponta, fundo e tamanho escolhidos em Editar placar > Logo do canal
  const canalDir = dados.canalPos === 'direita'
  const canalFundo = dados.canalFundo ?? cores.placar_cronometro.bg
  const canalTam = dados.canalTam ?? 100
  /** Coloca o espaço do logo na ponta escolhida (só renderiza na ponta certa) */
  const naPonta = (ponta: 'esquerda' | 'direita', el: ReactNode) => (dados.canal && (ponta === 'direita') === canalDir ? el : null)
  // Detalhes: cor escolhida ou, em automático, a cor que o desenho usaria
  const corFaltas = (parte: 'placar_casa' | 'placar_visitante') => extras.faltas ?? cores[parte].text
  const corTempos = (parte: 'placar_casa' | 'placar_visitante') => extras.tempos ?? cores[parte].text
  const corDestaque = (t: PlacarTime, parte: 'placar_casa' | 'placar_visitante') =>
    (parte === 'placar_casa' ? extras.destaque_casa : extras.destaque_visitante) ?? t.color ?? cores.placar_periodo.bg

  if (layout === 'arena') {
    // Faixa escura com a cor de cada time em degradê vindo das pontas; o logo do time num anel, a pontuação em
    // caixas com um filete na cor do time e, no centro, o relógio sobre uma etiqueta do período. Um brilho
    // suave em cima dá acabamento de TV.
    const time = (t: PlacarTime, parte: 'placar_casa' | 'placar_visitante', lado: 'esq' | 'dir') => {
      const cor = corDestaque(t, parte)
      return (
        <div className={`flex items-center gap-3 flex-1 min-w-0 px-4 ${lado === 'dir' ? 'flex-row-reverse' : ''}`}
          style={{ background: `linear-gradient(${lado === 'esq' ? '90deg' : '270deg'}, ${cor} 0%, ${cor}99 18%, ${cores[parte].bg} 60%)` }}>
          <div className="flex-shrink-0 rounded-full p-[3px]" style={{ background: extras.borda_logo ?? cores[parte].text }}>
            <Logo url={t.logoUrl} color={t.color} size={36} />
          </div>
          <span style={nome(cores[parte].text, 30, { letterSpacing: '0.06em', textShadow: '0 2px 6px rgba(0,0,0,0.45)' })}>{t.abbr}</span>
          <div className={`flex flex-col gap-[6px] ${lado === 'esq' ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
            <Faltas n={t.fouls} estilo={fontes.estiloFaltas} color={corFaltas(parte)} size={7} reverse={lado === 'esq'} />
            <Tempos n={t.timeouts} color={corTempos(parte)} reverse={lado === 'esq'} />
          </div>
        </div>
      )
    }
    const pontos = (t: PlacarTime, parte: 'placar_casa' | 'placar_visitante') => (
      <div className="relative flex items-center justify-center flex-shrink-0" style={{ width: 104, background: cores.placar_central.bg }}>
        <div className="absolute left-0 right-0 bottom-0" style={{ height: 4, background: corDestaque(t, parte) }} />
        <span className="tabular-nums" style={num(cores.placar_central.text, 34)}>{t.score}</span>
      </div>
    )
    return (
      <div className="relative flex items-stretch w-full" style={{ height: h, background: cores.placar_casa.bg }}>
        {naPonta('esquerda', <Canal url={dados.canal!} tam={canalTam} style={{ background: canalFundo, borderRight: '1px solid rgba(255,255,255,0.12)' }} />)}
        {time(dados.home, 'placar_casa', 'esq')}
        {pontos(dados.home, 'placar_casa')}
        <div className="flex flex-col items-center justify-center flex-shrink-0" style={{ width: 150, background: cores.placar_cronometro.bg, gap: 3 }}>
          <span className="tabular-nums" style={num(cores.placar_cronometro.text, 23)}>{clockText}</span>
          <span style={nome(cores.placar_periodo.text, 11, { letterSpacing: '0.14em', background: cores.placar_periodo.bg, borderRadius: 999, padding: '2px 10px' })}>{dados.period}</span>
        </div>
        {pontos(dados.away, 'placar_visitante')}
        {time(dados.away, 'placar_visitante', 'dir')}
        {naPonta('direita', <Canal url={dados.canal!} tam={canalTam} style={{ background: canalFundo, borderLeft: '1px solid rgba(255,255,255,0.12)' }} />)}
        <div className="absolute inset-x-0 top-0 pointer-events-none" style={{ height: '50%', background: 'linear-gradient(rgba(255,255,255,0.14), rgba(255,255,255,0))' }} />
      </div>
    )
  }

  if (layout === 'neon') {
    // Blocos inclinados soltos, com contorno e brilho na cor do texto de cada parte; relógio no meio.
    const skew = 'skewX(-14deg)'
    // width 'flex' = ocupa o que sobrar (os blocos dos times)
    const bloco = (parte: keyof PlacarCores, children: ReactNode, width: number | 'flex', glow = false, fundo?: string) => (
      <div className={`flex items-center justify-center ${width === 'flex' ? 'flex-1 min-w-0' : 'flex-shrink-0'}`} style={{
        transform: skew, ...(width === 'flex' ? {} : { width }), height: '100%', background: fundo ?? cores[parte].bg,
        border: `2px solid ${extras.contorno ?? cores[parte].text}`,
        boxShadow: glow ? `0 0 12px ${extras.contorno ?? cores[parte].text}, inset 0 0 8px ${extras.contorno ?? cores[parte].text}55` : `0 0 7px ${extras.contorno ?? cores[parte].text}66`,
      }}>
        <div style={{ transform: 'skewX(14deg)' }} className="flex items-center gap-3">{children}</div>
      </div>
    )
    const glow = (c: string) => ({ textShadow: `0 0 8px ${c}, 0 0 14px ${c}` })
    const logoNeon = dados.canal ? bloco('placar_cronometro', <img src={dados.canal} alt="Logo do canal" style={{ maxHeight: 42, maxWidth: 64, objectFit: 'contain', transform: canalTam !== 100 ? `scale(${canalTam / 100})` : undefined }} />, 84, false, canalFundo) : null
    const time = (t: PlacarTime, parte: 'placar_casa' | 'placar_visitante', lado: 'esq' | 'dir') => bloco(parte, (
      <div className={`flex items-center gap-3 ${lado === 'dir' ? 'flex-row-reverse' : ''}`}>
        <Logo url={t.logoUrl} color={t.color} size={32} border={`2px solid ${extras.borda_logo ?? cores[parte].text}`} />
        <div className={`flex flex-col gap-1 ${lado === 'dir' ? 'items-end' : 'items-start'}`}>
          <span style={nome(cores[parte].text, 24, { letterSpacing: '0.12em', ...glow(cores[parte].text) })}>{t.abbr}</span>
          <div className={`flex items-center gap-2 ${lado === 'dir' ? 'flex-row-reverse' : ''}`}>
            <Faltas n={t.fouls} estilo={fontes.estiloFaltas} color={corFaltas(parte)} size={5} reverse={lado === 'dir'} />
            <Tempos n={t.timeouts} color={corTempos(parte)} reverse={lado === 'dir'} />
          </div>
        </div>
      </div>
    ), 'flex')
    return (
      <div className="flex items-stretch justify-center w-full" style={{ height: h, gap: 8, padding: '0 10px' }}>
        {naPonta('esquerda', logoNeon)}
        {time(dados.home, 'placar_casa', 'esq')}
        {bloco('placar_central', <span className="tabular-nums" style={num(cores.placar_central.text, 32, glow(cores.placar_central.text))}>{dados.home.score}</span>, 110, true)}
        <div className="flex flex-col flex-shrink-0" style={{ width: 130, gap: 3 }}>
          <div className="flex-[3] min-h-0">{bloco('placar_cronometro', <span className="tabular-nums" style={num(cores.placar_cronometro.text, 18, glow(cores.placar_cronometro.text))}>{clockText}</span>, 130)}</div>
          <div className="flex-[2] min-h-0">{bloco('placar_periodo', <span style={nome(cores.placar_periodo.text, 11, { letterSpacing: '0.15em' })}>{dados.period}</span>, 130)}</div>
        </div>
        {bloco('placar_central', <span className="tabular-nums" style={num(cores.placar_central.text, 32, glow(cores.placar_central.text))}>{dados.away.score}</span>, 110, true)}
        {time(dados.away, 'placar_visitante', 'dir')}
        {naPonta('direita', logoNeon)}
      </div>
    )
  }

  if (layout === 'claro') {
    // Três cartões separados: casa, relógio/período e visitante. A pontuação fica dentro do cartão do time.
    // Só os cantos de cima arredondados: embaixo os cartões assentam reto sobre a barra inferior (canto arredondado ali
    // abria recortes no topo dela)
    const card: CSSProperties = { borderRadius: '12px 12px 0 0', boxShadow: '0 6px 18px rgba(0,0,0,0.25)', overflow: 'hidden' }
    const time = (t: PlacarTime, parte: 'placar_casa' | 'placar_visitante', lado: 'esq' | 'dir') => (
      <div className={`flex items-stretch flex-1 min-w-0 ${lado === 'dir' ? 'flex-row-reverse' : ''}`} style={{ ...card, background: cores[parte].bg }}>
        <div style={{ width: 6, background: corDestaque(t, parte) }} />
        <div className={`flex items-center gap-3 px-4 flex-1 min-w-0 ${lado === 'dir' ? 'flex-row-reverse' : ''}`}>
          <Logo url={t.logoUrl} color={t.color} size={36} />
          <div className={`flex flex-col gap-1 ${lado === 'dir' ? 'items-end' : 'items-start'}`}>
            <span style={nome(cores[parte].text, 26, { letterSpacing: '0.04em' })}>{t.abbr}</span>
            <div className={`flex items-center gap-2 ${lado === 'dir' ? 'flex-row-reverse' : ''}`}>
              <Faltas n={t.fouls} estilo={fontes.estiloFaltas} color={corFaltas(parte)} size={6} reverse={lado === 'dir'} />
              <Tempos n={t.timeouts} color={corTempos(parte)} reverse={lado === 'dir'} />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-center" style={{ width: 96, background: cores.placar_central.bg }}>
          <span className="tabular-nums" style={num(cores.placar_central.text, 34)}>{t.score}</span>
        </div>
      </div>
    )
    return (
      <div className="flex items-stretch w-full" style={{ height: h, gap: 8 }}>
        {naPonta('esquerda', <Canal url={dados.canal!} tam={canalTam} style={{ ...card, background: canalFundo, padding: 4 }} />)}
        {time(dados.home, 'placar_casa', 'esq')}
        <div className="flex flex-col flex-shrink-0" style={{ ...card, width: 140 }}>
          <div className="flex items-center justify-center flex-[3]" style={{ background: cores.placar_cronometro.bg }}>
            <span className="tabular-nums" style={num(cores.placar_cronometro.text, 22)}>{clockText}</span>
          </div>
          <div className="flex items-center justify-center flex-[2]" style={{ background: cores.placar_periodo.bg }}>
            <span style={nome(cores.placar_periodo.text, 12, { letterSpacing: '0.12em' })}>{dados.period}</span>
          </div>
        </div>
        {time(dados.away, 'placar_visitante', 'dir')}
        {naPonta('direita', <Canal url={dados.canal!} tam={canalTam} style={{ ...card, background: canalFundo, padding: 4 }} />)}
      </div>
    )
  }

  // vermelho: faixa larga com cortes em diagonal; pontuação em blocos inclinados colados no centro e o
  // relógio num bloco central, com o período embaixo dele.
  const time = (t: PlacarTime, parte: 'placar_casa' | 'placar_visitante', lado: 'esq' | 'dir') => (
    <div className={`relative flex items-center gap-4 flex-1 min-w-0 px-6 ${lado === 'dir' ? 'flex-row-reverse' : ''}`}
      style={{ background: cores[parte].bg, height: h }}>
      {/* faixa diagonal na cor do time, na ponta de fora */}
      <div className="absolute top-0 bottom-0" style={{
        [lado === 'esq' ? 'left' : 'right']: 0, width: 30, background: corDestaque(t, parte),
        clipPath: lado === 'esq' ? 'polygon(0 0, 100% 0, 45% 100%, 0 100%)' : 'polygon(0 0, 100% 0, 100% 100%, 55% 100%)',
      }} />
      <div style={{ width: 18 }} />
      <Logo url={t.logoUrl} color={t.color} size={34} border={`2px solid ${extras.borda_logo ?? cores[parte].text}`} />
      <span style={nome(cores[parte].text, 30, { letterSpacing: '0.05em' })}>{t.abbr}</span>
      <div className={`flex flex-col gap-1 ${lado === 'esq' ? 'ml-auto items-end' : 'mr-auto items-start'}`}>
        <Faltas n={t.fouls} estilo={fontes.estiloFaltas} color={corFaltas(parte)} size={7} reverse={lado === 'esq'} />
        <Tempos n={t.timeouts} color={corTempos(parte)} reverse={lado === 'esq'} />
      </div>
    </div>
  )
  const placar = (n: number, lado: 'esq' | 'dir') => (
    <div className="flex items-center justify-center flex-shrink-0" style={{
      width: 110, height: h, background: cores.placar_central.bg,
      clipPath: lado === 'esq' ? 'polygon(14% 0, 100% 0, 100% 100%, 0 100%)' : 'polygon(0 0, 86% 0, 100% 100%, 0 100%)',
    }}>
      <span className="tabular-nums" style={num(cores.placar_central.text, 34)}>{n}</span>
    </div>
  )
  return (
    <div className="flex items-stretch w-full" style={{ height: h, background: cores.placar_casa.bg }}>
      {naPonta('esquerda', <Canal url={dados.canal!} tam={canalTam} style={{ width: 92, paddingRight: 14, background: canalFundo, clipPath: 'polygon(0 0, 100% 0, 84% 100%, 0 100%)' }} />)}
      {time(dados.home, 'placar_casa', 'esq')}
      {placar(dados.home.score, 'esq')}
      <div className="flex flex-col flex-shrink-0" style={{ width: 140, height: h, background: cores.placar_casa.bg }}>
        <div className="flex items-center justify-center flex-[3]" style={{ background: cores.placar_cronometro.bg }}>
          <span className="tabular-nums" style={num(cores.placar_cronometro.text, 21)}>{clockText}</span>
        </div>
        <div className="flex items-center justify-center flex-[2]" style={{ background: cores.placar_periodo.bg, clipPath: 'polygon(0 0, 100% 0, 88% 100%, 12% 100%)' }}>
          <span style={nome(cores.placar_periodo.text, 12, { letterSpacing: '0.15em' })}>{dados.period}</span>
        </div>
      </div>
      {placar(dados.away.score, 'dir')}
      {time(dados.away, 'placar_visitante', 'dir')}
      {naPonta('direita', <Canal url={dados.canal!} tam={canalTam} style={{ width: 92, paddingLeft: 14, background: canalFundo, clipPath: 'polygon(16% 0, 100% 0, 100% 100%, 0 100%)' }} />)}
    </div>
  )
}
