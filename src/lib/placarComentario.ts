// Comentário destaque do placar público: modelo, fontes e tamanhos. Guardado por jogo em
// games.placar_colors._comentario e editado em Configurações > Editar placar > Comentários.
// As cores ficam nas chaves que a página do placar sempre usou (comentario_borda, comentario_autor_bg,
// comentario_autor_texto e comentario_destaque), as mesmas que o clique no comentário da página troca.
import { FONTES } from './placarEstilo'

export type ComentarioModelo = 'padrao' | 'balao' | 'cartao' | 'faixa' | 'citacao'

export const COMENTARIO_MODELOS: { id: ComentarioModelo; label: string; descricao: string }[] = [
  { id: 'padrao', label: 'Padrão', descricao: 'Avatar e duas faixas que abrem para a direita' },
  { id: 'balao', label: 'Balão', descricao: 'Balão de conversa ao lado do avatar' },
  { id: 'cartao', label: 'Cartão', descricao: 'Cartão com o nome no topo, sobe de baixo' },
  { id: 'faixa', label: 'Faixa TV', descricao: 'Faixas inclinadas de TV entrando pela esquerda' },
  { id: 'citacao', label: 'Citação', descricao: 'Aspas grandes e o nome embaixo' },
]

export const TAM_COMENTARIO_MIN = 60
export const TAM_COMENTARIO_MAX = 160

export interface PlacarComentario {
  modelo: ComentarioModelo
  /** Id de FONTES ('padrao' = a fonte original, Inter) */
  fonteAutor: string
  fonteTexto: string
  /** Tamanho em % do original */
  tamAutor: number
  tamTexto: number
  /** Marca da última mudança no editor: quando muda, o placar mostra o comentário por alguns segundos */
  disparo: number
}

export const DEFAULT_PLACAR_COMENTARIO: PlacarComentario = {
  modelo: 'padrao',
  fonteAutor: 'padrao',
  fonteTexto: 'padrao',
  tamAutor: 100,
  tamTexto: 100,
  disparo: 0,
}

export interface ComentarioCores {
  /** Borda do avatar */
  borda: string
  /** Faixa do autor: fundo e fonte */
  autorBg: string
  autorTexto: string
  /** Caixa do texto: fundo e fonte */
  caixaBg: string
  caixaTexto: string
}

/** Cores originais da página do placar. */
export const DEFAULT_COMENTARIO_CORES: ComentarioCores = {
  borda: '#f5a623',
  autorBg: '#f5a623',
  autorTexto: '#111111',
  caixaBg: '#1a1a1a',
  caixaTexto: '#ffffff',
}

const fonteOk = (v: unknown): v is string => typeof v === 'string' && FONTES.some((f) => f.id === v)
const tam = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(TAM_COMENTARIO_MAX, Math.max(TAM_COMENTARIO_MIN, Math.round(v))) : 100)

export function parsePlacarComentario(raw: unknown): PlacarComentario {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PLACAR_COMENTARIO }
  const r = raw as Record<string, unknown>
  return {
    modelo: COMENTARIO_MODELOS.some((m) => m.id === r.modelo) ? (r.modelo as ComentarioModelo) : 'padrao',
    fonteAutor: fonteOk(r.fonteAutor) ? r.fonteAutor : 'padrao',
    fonteTexto: fonteOk(r.fonteTexto) ? r.fonteTexto : 'padrao',
    tamAutor: tam(r.tamAutor),
    tamTexto: tam(r.tamTexto),
    disparo: typeof r.disparo === 'number' ? r.disparo : 0,
  }
}
