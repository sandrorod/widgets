// Estilo do "like" do placar público (o chamado "DEIXE SEU LIKE" com a contagem do YouTube). Guardado por jogo
// em games.placar_colors._like e editado em Configurações > Editar placar > Like. O Padrão é a barra que já
// existia no placar e continua igual.

export type LikeEstilo = 'padrao' | 'coracao' | 'polegar' | 'clique' | 'neon' | 'chuva'

export const LIKE_ESTILOS: { id: LikeEstilo; label: string; descricao: string }[] = [
  { id: 'padrao', label: 'Padrão', descricao: 'A barra atual do site' },
  { id: 'coracao', label: 'Coração', descricao: 'Coração bate, abre o texto e solta coraçõezinhos' },
  { id: 'polegar', label: 'Polegar', descricao: 'Polegar gigante salta com onda e revela o texto' },
  { id: 'clique', label: 'Clique', descricao: 'Cursor clica no botão de like e sobe "+1"' },
  { id: 'neon', label: 'Neon', descricao: 'Letreiro de neon que acende piscando' },
  { id: 'chuva', label: 'Chuva', descricao: 'Faixa inclinada entra e sobe uma chuva de 👍' },
]

export interface PlacarLike {
  estilo: LikeEstilo
  /** Texto do chamado (vazio = "DEIXE SEU LIKE") */
  texto: string
  /** Cor principal dos estilos novos */
  cor: string
  /** Cor do texto dos estilos novos */
  corTexto: string
  /** Marca de "mostrar agora": quando muda, o placar dispara a animação na hora */
  disparo: number
}

export const DEFAULT_PLACAR_LIKE: PlacarLike = {
  estilo: 'padrao',
  texto: 'DEIXE SEU LIKE',
  cor: '#e11d48',
  corTexto: '#ffffff',
  disparo: 0,
}

const isColor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v)

export function parsePlacarLike(raw: unknown): PlacarLike {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PLACAR_LIKE }
  const r = raw as Record<string, unknown>
  return {
    estilo: LIKE_ESTILOS.some((e) => e.id === r.estilo) ? (r.estilo as LikeEstilo) : 'padrao',
    texto: typeof r.texto === 'string' ? r.texto : DEFAULT_PLACAR_LIKE.texto,
    cor: isColor(r.cor) ? r.cor : DEFAULT_PLACAR_LIKE.cor,
    corTexto: isColor(r.corTexto) ? r.corTexto : DEFAULT_PLACAR_LIKE.corTexto,
    disparo: typeof r.disparo === 'number' ? r.disparo : 0,
  }
}
