// Estado do Widget: o jogo (placar, relógio), a aparência (modelo do placar, barra, logo, like, comentário),
// as posições na tela da transmissão e o que vem do YouTube. Fica no servidor local (data/state.json) e é
// enviado inteiro ao painel e à página da transmissão a cada mudança.
import { DEFAULT_PLACAR_FONTES, PLACAR_MODELOS, type PlacarCores, type PlacarFontes, type PlacarModeloId } from '../lib/placarEstilo'
import { DEFAULT_PLACAR_LIKE, type PlacarLike } from '../lib/placarLike'
import { DEFAULT_COMENTARIO_CORES, DEFAULT_PLACAR_COMENTARIO, type ComentarioCores, type PlacarComentario } from '../lib/placarComentario'

export interface Time {
  nome: string
  /** Até 4 letras no placar */
  sigla: string
  cor: string
  logo: string | null
  pontos: number
  faltas: number
  tempos: number
}

export interface Relogio {
  /** Mostrar o relógio no placar (desligado: no Padrão aparece o logo do canal no lugar) */
  mostrar: boolean
  rodando: boolean
  /** Tempo que falta, em ms, no instante `desde` (hora do servidor) */
  restanteMs: number
  desde: number
  /** Duração de cada período, em minutos */
  periodoMin: number
}

export interface Barra {
  /** Desligada: não aparece, mesmo com texto */
  ativa: boolean
  texto: string
  corTexto: string
  corFundo: string
  alinhamento: 'esquerda' | 'centro' | 'direita'
  rolando: boolean
  /** px por segundo */
  velocidade: number
  /** sempre = fica na tela; intervalo = desce a cada `aCadaMin` e sobe depois de `duracaoSeg` */
  modo: 'sempre' | 'intervalo'
  aCadaMin: number
  duracaoSeg: number
  /** "Mostrar agora": aparece por `duracaoSeg` a partir desta hora (do servidor) */
  disparo: number
}

/** A barra está na tela agora? No modo intervalo conta pelo relógio do servidor (todas as telas juntas). */
export function barraNaTela(b: Barra, agora: number): boolean {
  if (!b.ativa || !b.texto.trim()) return false
  if (b.modo === 'sempre') return true
  const dur = b.duracaoSeg * 1000
  if (agora - b.disparo >= 0 && agora - b.disparo < dur) return true
  const periodo = b.aCadaMin * 60_000
  return agora % periodo < Math.min(dur, periodo)
}

export interface Canal {
  ativo: boolean
  /** null = logo padrão */
  url: string | null
  posicao: 'esquerda' | 'direita'
  fundo: string | null
  tamanho: number
}

/** Posição de um elemento na tela da transmissão (1920×1080): centro em x/y (%) e escala. */
export interface Posicao {
  visivel: boolean
  x: number
  y: number
  escala: number
}

export interface Comentario {
  id: string
  author: string
  avatar: string
  text: string
}

export interface Youtube {
  url: string
  conectado: boolean
  erro: string | null
  likes: number
  espectadores: number | null
  /** Comentário clicado: aparece por 20 s e depois volta o fixado (se houver) */
  destaque: (Comentario & { at: number }) | null
  fixado: Comentario | null
  voz: { ligada: boolean; nome: string; velocidade: number }
}

export interface Estado {
  casa: Time
  visitante: Time
  periodo: number
  relogio: Relogio
  modelo: PlacarModeloId
  cores: PlacarCores
  fontes: PlacarFontes
  barra: Barra
  canal: Canal
  like: PlacarLike
  comentario: PlacarComentario
  comentarioCores: ComentarioCores
  pos: { placar: Posicao; like: Posicao; comentario: Posicao }
  youtube: Youtube
}

export const SEGUNDOS_DESTAQUE = 20

const time = (nome: string, sigla: string, cor: string): Time => ({ nome, sigla, cor, logo: null, pontos: 0, faltas: 0, tempos: 0 })

export function estadoInicial(agora = Date.now()): Estado {
  const m = PLACAR_MODELOS[0]
  return {
    casa: time('Casa', 'CAS', '#1d4ed8'),
    visitante: time('Visitante', 'VIS', '#c8102e'),
    periodo: 1,
    relogio: { mostrar: true, rodando: false, restanteMs: 10 * 60_000, desde: agora, periodoMin: 10 },
    modelo: 'padrao',
    cores: structuredClone(m.cores),
    fontes: { ...DEFAULT_PLACAR_FONTES },
    barra: { ativa: true, texto: '', corTexto: '#ffffff', corFundo: '#c8102e', alinhamento: 'centro', rolando: false, velocidade: 40, modo: 'sempre', aCadaMin: 2, duracaoSeg: 20, disparo: 0 },
    canal: { ativo: true, url: null, posicao: 'esquerda', fundo: null, tamanho: 100 },
    like: { ...DEFAULT_PLACAR_LIKE },
    comentario: { ...DEFAULT_PLACAR_COMENTARIO },
    comentarioCores: { ...DEFAULT_COMENTARIO_CORES },
    pos: {
      placar: { visivel: true, x: 50, y: 4.5, escala: 1 },
      like: { visivel: true, x: 84, y: 14, escala: 1 },
      comentario: { visivel: true, x: 22, y: 86, escala: 1 },
    },
    youtube: { url: '', conectado: false, erro: null, likes: 0, espectadores: null, destaque: null, fixado: null, voz: { ligada: false, nome: '', velocidade: 1.25 } },
  }
}

/** Tempo que falta agora (ms), contando o relógio andando. */
export function restante(r: Relogio, agora: number): number {
  return Math.max(0, r.rodando ? r.restanteMs - (agora - r.desde) : r.restanteMs)
}

export function formatarRelogio(ms: number): string {
  // Último minuto com décimos, como nos placares de ginásio
  if (ms > 0 && ms < 60_000) return `${Math.floor(ms / 1000)}.${Math.floor((ms % 1000) / 100)}`
  const s = Math.ceil(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export const rotuloPeriodo = (p: number) => (p <= 4 ? `${p}Q` : `P${p - 4}`)

export type Lado = 'casa' | 'visitante'

/** O que o painel pode pedir. As partes de aparência são trocadas inteiras (`definir`). */
export type Acao =
  | { t: 'pontos'; lado: Lado; n: number }
  | { t: 'faltas'; lado: Lado; n: number }
  | { t: 'tempos'; lado: Lado; n: number }
  | { t: 'periodo'; n: number }
  | { t: 'proximoPeriodo' }
  | { t: 'relogio'; rodar: boolean }
  | { t: 'relogioDefinir'; ms: number }
  | { t: 'relogioAjustar'; ms: number }
  | { t: 'zerarJogo' }
  | { t: 'definir'; parte: 'casaInfo' | 'visitanteInfo'; valor: Partial<Pick<Time, 'nome' | 'sigla' | 'cor' | 'logo'>> }
  | { t: 'definir'; parte: 'relogioCfg'; valor: Partial<Pick<Relogio, 'mostrar' | 'periodoMin'>> }
  | { t: 'definir'; parte: 'estilo'; valor: { modelo?: PlacarModeloId; cores?: PlacarCores; fontes?: PlacarFontes } }
  | { t: 'definir'; parte: 'barra'; valor: Partial<Barra> }
  | { t: 'definir'; parte: 'canal'; valor: Partial<Canal> }
  | { t: 'definir'; parte: 'like'; valor: Partial<PlacarLike> }
  | { t: 'definir'; parte: 'comentario'; valor: { cfg?: Partial<PlacarComentario>; cores?: Partial<ComentarioCores> } }
  | { t: 'definir'; parte: 'pos'; valor: { elemento: keyof Estado['pos']; pos: Partial<Posicao> } }
  | { t: 'definir'; parte: 'voz'; valor: Partial<Youtube['voz']> }
  | { t: 'destacar'; comentario: Comentario | null }
  | { t: 'fixar'; comentario: Comentario | null }
  | { t: 'desfazer' }

const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Ações que mexem no jogo e podem ser desfeitas. */
export const DESFAZIVEIS = new Set<Acao['t']>(['pontos', 'faltas', 'tempos', 'periodo', 'proximoPeriodo', 'zerarJogo'])

/** Aplica uma ação. Devolve um estado novo (não muda o anterior). */
export function aplicar(e: Estado, a: Acao, agora: number): Estado {
  const s = structuredClone(e)
  switch (a.t) {
    case 'pontos': s[a.lado].pontos = limitar(s[a.lado].pontos + a.n, 0, 999); break
    case 'faltas': s[a.lado].faltas = limitar(s[a.lado].faltas + a.n, 0, 5); break
    case 'tempos': s[a.lado].tempos = limitar(s[a.lado].tempos + a.n, 0, 5); break
    case 'periodo': s.periodo = limitar(s.periodo + a.n, 1, 9); break
    case 'proximoPeriodo':
      s.periodo = limitar(s.periodo + 1, 1, 9)
      for (const l of ['casa', 'visitante'] as const) { s[l].faltas = 0; s[l].tempos = 0 }
      // Prorrogação (5º período em diante) tem 5 minutos
      s.relogio = { ...s.relogio, rodando: false, restanteMs: (s.periodo > 4 ? 5 : s.relogio.periodoMin) * 60_000, desde: agora }
      break
    case 'relogio': {
      const r = restante(s.relogio, agora)
      s.relogio = { ...s.relogio, rodando: a.rodar && r > 0, restanteMs: r, desde: agora }
      break
    }
    case 'relogioDefinir': s.relogio = { ...s.relogio, restanteMs: limitar(a.ms, 0, 99 * 60_000), desde: agora }; break
    case 'relogioAjustar': s.relogio = { ...s.relogio, restanteMs: limitar(restante(s.relogio, agora) + a.ms, 0, 99 * 60_000), desde: agora }; break
    case 'zerarJogo':
      for (const l of ['casa', 'visitante'] as const) Object.assign(s[l], { pontos: 0, faltas: 0, tempos: 0 })
      s.periodo = 1
      s.relogio = { ...s.relogio, rodando: false, restanteMs: s.relogio.periodoMin * 60_000, desde: agora }
      break
    case 'definir':
      switch (a.parte) {
        case 'casaInfo': Object.assign(s.casa, a.valor); s.casa.sigla = s.casa.sigla.slice(0, 4).toUpperCase(); break
        case 'visitanteInfo': Object.assign(s.visitante, a.valor); s.visitante.sigla = s.visitante.sigla.slice(0, 4).toUpperCase(); break
        case 'relogioCfg': Object.assign(s.relogio, a.valor); s.relogio.periodoMin = limitar(s.relogio.periodoMin, 1, 60); break
        case 'estilo':
          if (a.valor.modelo) s.modelo = a.valor.modelo
          if (a.valor.cores) s.cores = a.valor.cores
          if (a.valor.fontes) s.fontes = a.valor.fontes
          break
        case 'barra':
          Object.assign(s.barra, a.valor)
          s.barra.aCadaMin = limitar(Number(s.barra.aCadaMin) || 2, 0.5, 120)
          s.barra.duracaoSeg = limitar(Number(s.barra.duracaoSeg) || 20, 3, 3600)
          break
        case 'canal': Object.assign(s.canal, a.valor); break
        case 'like': Object.assign(s.like, a.valor); break
        case 'comentario':
          // Cada mudança faz a transmissão mostrar o comentário por 10 s, para ver como ficou
          Object.assign(s.comentario, a.valor.cfg ?? {}, { disparo: agora })
          Object.assign(s.comentarioCores, a.valor.cores ?? {})
          break
        case 'pos': Object.assign(s.pos[a.valor.elemento], a.valor.pos); break
        case 'voz': Object.assign(s.youtube.voz, a.valor); break
      }
      break
    case 'destacar': s.youtube.destaque = a.comentario ? { ...a.comentario, at: agora } : null; break
    case 'fixar': s.youtube.fixado = a.comentario; s.youtube.destaque = null; break
    case 'desfazer': break
  }
  return s
}

/** Junta o que foi salvo com o padrão (campos novos de versões futuras não quebram o arquivo antigo). */
export function completar(salvo: unknown, agora = Date.now()): Estado {
  const base = estadoInicial(agora)
  if (!salvo || typeof salvo !== 'object') return base
  const merge = (a: unknown, b: unknown): unknown => {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return b === undefined ? a : b
    if (!b || typeof b !== 'object' || Array.isArray(b)) return a
    const out: Record<string, unknown> = { ...(a as Record<string, unknown>) }
    for (const [k, v] of Object.entries(b as Record<string, unknown>)) out[k] = k in out ? merge(out[k], v) : v
    return out
  }
  const s = merge(base, salvo) as Estado
  // O relógio nunca volta andando depois de reabrir o programa
  s.relogio = { ...s.relogio, rodando: false, restanteMs: restante(s.relogio, agora), desde: agora }
  s.youtube = { ...s.youtube, conectado: false, erro: null }
  return s
}
