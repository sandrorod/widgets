// Estilo do placar público (a faixa do placar no topo da página): cores de cada parte, fontes e os modelos
// prontos. As cores ficam nas mesmas chaves que o placar já usava em games.placar_colors (placar_casa etc.);
// as fontes em placar_colors._placarFontes. Editado em Configurações > Editar placar > Placar.

export const PLACAR_PARTES = [
  { key: 'placar_cronometro', label: 'Cronômetro' },
  { key: 'placar_casa', label: 'Time da casa' },
  { key: 'placar_central', label: 'Pontuação' },
  { key: 'placar_visitante', label: 'Time visitante' },
  { key: 'placar_periodo', label: 'Período' },
] as const

export type PlacarParte = (typeof PLACAR_PARTES)[number]['key']
export type CorParte = { bg: string; text: string }
export type PlacarCores = Record<PlacarParte, CorParte>

export interface PlacarFontes {
  /** Siglas dos times e período */
  nomes: string
  /** Pontos e cronômetro */
  numeros: string
  /** Tamanho dos nomes em % do tamanho do modelo (100 = normal) */
  tamNomes: number
  /** Tamanho dos números em % do tamanho do modelo (100 = normal) */
  tamNumeros: number
  /** Como as faltas do time aparecem */
  estiloFaltas: EstiloFaltas
}

export type EstiloFaltas = 'bolinhas' | 'quadrados' | 'barras' | 'tracos' | 'numero'
export const ESTILOS_FALTAS: { id: EstiloFaltas; label: string }[] = [
  { id: 'bolinhas', label: 'Bolinhas' },
  { id: 'quadrados', label: 'Quadrados' },
  { id: 'barras', label: 'Barras crescentes' },
  { id: 'tracos', label: 'Traços' },
  { id: 'numero', label: 'Número' },
]

export const TAM_MIN = 60
export const TAM_MAX = 160

/** Fontes oferecidas. family vazio = a fonte original de cada lugar (o placar como sempre foi). */
export const FONTES: { id: string; label: string; family: string }[] = [
  { id: 'padrao', label: 'Original', family: '' },
  { id: 'inter', label: 'Inter', family: "'Inter', sans-serif" },
  { id: 'oswald', label: 'Oswald', family: "'Oswald', sans-serif" },
  { id: 'bebas', label: 'Bebas Neue', family: "'Bebas Neue', sans-serif" },
  { id: 'teko', label: 'Teko', family: "'Teko', sans-serif" },
  { id: 'orbitron', label: 'Orbitron', family: "'Orbitron', monospace" },
  { id: 'dseg', label: 'Digital (DSEG)', family: "'DSEG14-Classic', monospace" },
]

export function fontFamily(id: string): string {
  return FONTES.find((f) => f.id === id)?.family ?? ''
}

export interface PlacarModelo {
  id: 'padrao' | 'arena' | 'neon' | 'claro' | 'vermelho'
  label: string
  /** Como é o desenho, para a lista do editor. */
  descricao: string
  cores: PlacarCores
  fontes: PlacarFontes
}

/**
 * O primeiro é o placar que já está no ar (padrão de todo jogo sem nada salvo) e usa o desenho original.
 * Os outros têm desenho próprio (components/ui/PlacarLayouts.tsx); cores e fontes daqui são o ponto de partida.
 */
export const PLACAR_MODELOS: PlacarModelo[] = [
  {
    id: 'padrao',
    label: 'Padrão',
    descricao: 'O placar atual do site',
    cores: {
      placar_cronometro: { bg: '#ffffff', text: '#111111' },
      placar_casa: { bg: '#111827', text: '#ffffff' },
      placar_central: { bg: '#f0ede6', text: '#111111' },
      placar_visitante: { bg: '#111827', text: '#ffffff' },
      placar_periodo: { bg: '#1a1f35', text: '#ffffff' },
    },
    fontes: { nomes: 'padrao', numeros: 'padrao', tamNomes: 100, tamNumeros: 100, estiloFaltas: 'bolinhas' },
  },
  {
    id: 'arena',
    label: 'Arena',
    descricao: 'Degradê na cor de cada time, placar em caixas e relógio no centro',
    cores: {
      placar_cronometro: { bg: '#0b1120', text: '#facc15' },
      placar_casa: { bg: '#0b1120', text: '#ffffff' },
      placar_central: { bg: '#ffffff', text: '#0b1120' },
      placar_visitante: { bg: '#0b1120', text: '#ffffff' },
      placar_periodo: { bg: '#facc15', text: '#0b1120' },
    },
    fontes: { nomes: 'oswald', numeros: 'oswald', tamNomes: 100, tamNumeros: 100, estiloFaltas: 'quadrados' },
  },
  {
    id: 'neon',
    label: 'Neon',
    descricao: 'Blocos inclinados com brilho, relógio no meio',
    cores: {
      placar_cronometro: { bg: '#05050a', text: '#ffe600' },
      placar_casa: { bg: '#05050a', text: '#00e5ff' },
      placar_central: { bg: '#05050a', text: '#39ff14' },
      placar_visitante: { bg: '#05050a', text: '#ff2bd6' },
      placar_periodo: { bg: '#05050a', text: '#39ff14' },
    },
    fontes: { nomes: 'orbitron', numeros: 'dseg', tamNomes: 100, tamNumeros: 100, estiloFaltas: 'bolinhas' },
  },
  {
    id: 'claro',
    label: 'Claro',
    descricao: 'Três cartões separados',
    cores: {
      placar_cronometro: { bg: '#f97316', text: '#ffffff' },
      placar_casa: { bg: '#ffffff', text: '#111827' },
      placar_central: { bg: '#111827', text: '#ffffff' },
      placar_visitante: { bg: '#ffffff', text: '#111827' },
      placar_periodo: { bg: '#ffffff', text: '#f97316' },
    },
    fontes: { nomes: 'bebas', numeros: 'bebas', tamNomes: 100, tamNumeros: 100, estiloFaltas: 'bolinhas' },
  },
  {
    id: 'vermelho',
    label: 'Vermelho e Preto',
    descricao: 'Faixa larga com cortes em diagonal',
    cores: {
      placar_cronometro: { bg: '#ffffff', text: '#111111' },
      placar_casa: { bg: '#111111', text: '#ffffff' },
      placar_central: { bg: '#c8102e', text: '#ffffff' },
      placar_visitante: { bg: '#111111', text: '#ffffff' },
      placar_periodo: { bg: '#c8102e', text: '#ffffff' },
    },
    fontes: { nomes: 'teko', numeros: 'teko', tamNomes: 100, tamNumeros: 100, estiloFaltas: 'bolinhas' },
  },
]

export type PlacarModeloId = PlacarModelo['id']

/** Modelo salvo em placar_colors._placarModelo (sem nada = Padrão). */
export function parsePlacarModelo(raw: unknown): PlacarModeloId {
  // 'tv' (TV Clássico) foi substituído pelo Arena
  if (raw === 'tv') return 'arena'
  return PLACAR_MODELOS.find((m) => m.id === raw)?.id ?? 'padrao'
}

export const DEFAULT_PLACAR_FONTES: PlacarFontes = PLACAR_MODELOS[0].fontes

const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v)
const isFont = (v: unknown): v is string => typeof v === 'string' && FONTES.some((f) => f.id === v)

function tam(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.min(TAM_MAX, Math.max(TAM_MIN, Math.round(n))) : 100
}

export function parsePlacarFontes(raw: unknown): PlacarFontes {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    nomes: isFont(r.nomes) ? r.nomes : DEFAULT_PLACAR_FONTES.nomes,
    numeros: isFont(r.numeros) ? r.numeros : DEFAULT_PLACAR_FONTES.numeros,
    tamNomes: tam(r.tamNomes),
    tamNumeros: tam(r.tamNumeros),
    estiloFaltas: ESTILOS_FALTAS.some((e) => e.id === r.estiloFaltas) ? (r.estiloFaltas as EstiloFaltas) : 'bolinhas',
  }
}

/** Cores do placar a partir de placar_colors inteiro (o que faltar vem do modelo padrão). */
export function parsePlacarCores(colors: Record<string, unknown> | null | undefined): PlacarCores {
  const out = { ...PLACAR_MODELOS[0].cores }
  for (const { key } of PLACAR_PARTES) {
    const c = colors?.[key] as Partial<CorParte> | undefined
    out[key] = {
      bg: isColor(c?.bg) ? c.bg : out[key].bg,
      text: isColor(c?.text) ? c.text : out[key].text,
    }
  }
  return out
}

/** As cores e fontes atuais são as do próprio modelo (sem nenhuma mudança)? */
export function igualAoModelo(id: PlacarModeloId, cores: PlacarCores, fontes: PlacarFontes): boolean {
  const m = PLACAR_MODELOS.find((x) => x.id === id)
  if (!m) return false
  return m.fontes.nomes === fontes.nomes && m.fontes.numeros === fontes.numeros &&
    fontes.tamNomes === 100 && fontes.tamNumeros === 100 && fontes.estiloFaltas === m.fontes.estiloFaltas &&
    PLACAR_PARTES.every(({ key }) => m.cores[key].bg.toLowerCase() === cores[key].bg.toLowerCase() && m.cores[key].text.toLowerCase() === cores[key].text.toLowerCase())
}

// ── Desenhos alternativos (components/ui/PlacarLayouts.tsx) ──

export type LayoutAlternativo = 'arena' | 'neon' | 'claro' | 'vermelho'

export interface PlacarTime {
  abbr: string
  logoUrl?: string | null
  /** Cor do cadastro do time (usada como detalhe de destaque em alguns desenhos). */
  color?: string | null
  score: number
  fouls: number
  timeouts: number
}

export interface PlacarDados {
  /** Texto do relógio; null = cronômetro desligado (mostra só o período). */
  clock: string | null
  /** Logo do canal (null = desligado em Editar placar > Logo do canal) */
  canal?: string | null
  /** Ponta do espaço do logo do canal (padrão: esquerda) */
  canalPos?: 'esquerda' | 'direita'
  /** Fundo do espaço do logo (null/ausente = cor do cronômetro) */
  canalFundo?: string | null
  /** Tamanho do logo no espaço, em % (padrão 100) */
  canalTam?: number
  period: string
  home: PlacarTime
  away: PlacarTime
}

/** Largura e acabamento de cada desenho (a barra inferior acompanha a largura). */
/** Altura do placar Padrão: todos os desenhos usam a mesma, e a mesma largura (a do Padrão, até 1392). */
export const PLACAR_ALTURA = 52.2
/** Widget: 835 (40% menor que o do StatCourt) + 15% = 960, a pedido */
export const PLACAR_LARGURA = 960

export const LAYOUT_META: Record<LayoutAlternativo, { width: number; height: number; radius: number; shadow: boolean; gapBarra: number }> = {
  arena: { width: PLACAR_LARGURA, height: PLACAR_ALTURA, radius: 0, shadow: true, gapBarra: 0 },
  neon: { width: PLACAR_LARGURA, height: PLACAR_ALTURA, radius: 0, shadow: false, gapBarra: 0 },
  claro: { width: PLACAR_LARGURA, height: PLACAR_ALTURA, radius: 12, shadow: false, gapBarra: 0 },
  vermelho: { width: PLACAR_LARGURA, height: PLACAR_ALTURA, radius: 0, shadow: true, gapBarra: 0 },
}


// ── Cores dos detalhes (além do fundo/texto das 5 partes) ──
// Guardadas em placar_colors._placarExtras. null = automático (o que o desenho faz sozinho: cor do time,
// cor do texto daquela parte etc.), explicado em EXTRAS_INFO[k].auto.

export type ExtraKey = 'faltas' | 'tempos' | 'divisor' | 'borda_logo' | 'destaque_casa' | 'destaque_visitante' | 'contorno'
export type PlacarExtras = Record<ExtraKey, string | null>

export const EXTRAS_INFO: Record<ExtraKey, { label: string; auto: string }> = {
  faltas: { label: 'Bolinhas de falta', auto: 'Cor do texto do time' },
  tempos: { label: 'Traços de tempo pedido', auto: 'Cor do texto do time' },
  divisor: { label: 'Linha divisória', auto: 'Original' },
  borda_logo: { label: 'Borda dos logos', auto: 'Cor do texto do time' },
  destaque_casa: { label: 'Faixa do time da casa', auto: 'Cor do cadastro do time' },
  destaque_visitante: { label: 'Faixa do time visitante', auto: 'Cor do cadastro do time' },
  contorno: { label: 'Contorno e brilho', auto: 'Cor do texto de cada parte' },
}

const SEM_EXTRAS: PlacarExtras = { faltas: null, tempos: null, divisor: null, borda_logo: null, destaque_casa: null, destaque_visitante: null, contorno: null }

/** Detalhes que cada modelo desenha (só esses aparecem no editor) e o valor de partida de cada um. */
export const EXTRAS_DO_MODELO: Record<PlacarModeloId, Partial<PlacarExtras>> = {
  padrao: { faltas: '#94a3b8', tempos: '#94a3b8', divisor: '#a9a8a6', borda_logo: '#000000' },
  arena: { faltas: null, tempos: null, borda_logo: null, destaque_casa: null, destaque_visitante: null },
  neon: { faltas: null, tempos: null, borda_logo: null, contorno: null },
  claro: { faltas: null, tempos: null, destaque_casa: null, destaque_visitante: null },
  vermelho: { faltas: null, tempos: null, borda_logo: '#ffffff', destaque_casa: null, destaque_visitante: null },
}

export function extrasPadraoDoModelo(id: PlacarModeloId): PlacarExtras {
  return { ...SEM_EXTRAS, ...EXTRAS_DO_MODELO[id] }
}

export function parsePlacarExtras(raw: unknown, modelo: PlacarModeloId): PlacarExtras {
  const out = extrasPadraoDoModelo(modelo)
  if (!raw || typeof raw !== 'object') return out
  const r = raw as Record<string, unknown>
  for (const k of Object.keys(SEM_EXTRAS) as ExtraKey[]) {
    if (r[k] === null) out[k] = null
    else if (isColor(r[k])) out[k] = r[k] as string
  }
  return out
}

export function extrasIguaisAoModelo(id: PlacarModeloId, extras: PlacarExtras): boolean {
  const d = extrasPadraoDoModelo(id)
  return (Object.keys(EXTRAS_DO_MODELO[id]) as ExtraKey[]).every((k) => (d[k] ?? '').toLowerCase() === (extras[k] ?? '').toLowerCase())
}
