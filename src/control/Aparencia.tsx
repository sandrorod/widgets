// Aparência da transmissão: modelo do placar (com cores e fontes), barra inferior, logo do canal, Like,
// Comentários e a posição/tamanho de cada elemento na tela. Tudo muda na transmissão na hora.
import { useEffect, useState, type ReactNode } from 'react'
import Placar, { dadosDoEstado } from '../components/Placar'
import LikeWidget from '../components/LikeWidget'
import ComentarioCard from '../components/ComentarioCard'
import { ESTILOS_FALTAS, FONTES, PLACAR_LARGURA, PLACAR_MODELOS, PLACAR_PARTES, TAM_MAX, TAM_MIN, type PlacarFontes } from '../lib/placarEstilo'
import { LIKE_ESTILOS } from '../lib/placarLike'
import { COMENTARIO_MODELOS, DEFAULT_COMENTARIO_CORES, DEFAULT_PLACAR_COMENTARIO, TAM_COMENTARIO_MAX, TAM_COMENTARIO_MIN, type ComentarioCores } from '../lib/placarComentario'
import { barraNaTela, type Acao, type Estado, type Posicao } from '../shared/state'
import { Cor, Deslizar, Escolha, Imagem, Secao, Texto } from './ui'

type Props = { e: Estado; acao: (a: Acao) => void; agora: number }

/** Miniatura do placar reduzida para caber no botão: usa a escala pedida, ou menos se a moldura for mais estreita (celular). */
function Mini({ children, largura, altura, escala }: { children: ReactNode; largura: number; altura: number; escala: number }) {
  const [caixa, setCaixa] = useState<HTMLDivElement | null>(null)
  const [disponivel, setDisponivel] = useState(Infinity)
  useEffect(() => {
    if (!caixa) return
    const ro = new ResizeObserver(([en]) => setDisponivel(en.contentRect.width))
    ro.observe(caixa)
    return () => ro.disconnect()
  }, [caixa])
  const k = Math.min(escala, disponivel / largura)
  return (
    <div ref={setCaixa} style={{ width: '100%', maxWidth: largura * escala }}>
      <div style={{ width: largura * k, height: altura * k, overflow: 'hidden' }}>
        <div style={{ width: largura, transform: `scale(${k})`, transformOrigin: 'top left', pointerEvents: 'none' }}>{children}</div>
      </div>
    </div>
  )
}

function EstiloPlacar({ e, acao, agora }: Props) {
  const base = dadosDoEstado(e, agora)
  const definirFontes = (f: Partial<PlacarFontes>) => acao({ t: 'definir', parte: 'estilo', valor: { fontes: { ...e.fontes, ...f } } })
  return (
    <Secao titulo="Placar — modelo, cores e fontes" aberta>
      <div className="space-y-1.5">
        {PLACAR_MODELOS.map((m) => {
          const ativo = e.modelo === m.id
          return (
            <button key={m.id} type="button" className={`w-full text-left rounded-lg border p-1.5 ${ativo ? 'border-court-orange bg-court-orange/10' : 'border-court-dark-border hover:border-court-orange/50'}`}
              onClick={() => acao({ t: 'definir', parte: 'estilo', valor: { modelo: m.id, cores: structuredClone(m.cores), fontes: { ...m.fontes } } })}>
              <Mini largura={PLACAR_LARGURA} altura={base.barra.ativa && base.barra.texto.trim() ? 77 : 53} escala={0.34}>
                <Placar d={{ ...base, barraVisivel: base.barra.ativa && Boolean(base.barra.texto.trim()), modelo: m.id, cores: ativo ? e.cores : m.cores, fontes: ativo ? e.fontes : m.fontes }} />
              </Mini>
              <p className={`text-xs font-bold mt-1 ${ativo ? 'text-court-orange' : ''}`}>{m.label} <span className="font-normal text-court-muted">· {m.descricao}</span></p>
            </button>
          )
        })}
      </div>
      <p className="text-xs font-semibold">Cores</p>
      <div className="grid grid-cols-2 gap-1.5">
        {PLACAR_PARTES.map(({ key, label }) => (['bg', 'text'] as const).map((campo) => (
          <Cor key={`${key}${campo}`} rotulo={`${label} — ${campo === 'bg' ? 'fundo' : 'texto'}`} valor={e.cores[key][campo]}
            onChange={(v) => acao({ t: 'definir', parte: 'estilo', valor: { cores: { ...e.cores, [key]: { ...e.cores[key], [campo]: v } } } })} />
        )))}
      </div>
      <p className="text-xs font-semibold">Fontes</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1"><span className="rotulo">Siglas e período</span>
          <select className="campo" value={e.fontes.nomes} onChange={(ev) => definirFontes({ nomes: ev.target.value })}>{FONTES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
        </label>
        <label className="space-y-1"><span className="rotulo">Pontos e relógio</span>
          <select className="campo" value={e.fontes.numeros} onChange={(ev) => definirFontes({ numeros: ev.target.value })}>{FONTES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select>
        </label>
      </div>
      <Deslizar rotulo="Tam. nomes" valor={e.fontes.tamNomes} min={TAM_MIN} max={TAM_MAX} passo={5} sufixo="%" onChange={(tamNomes) => definirFontes({ tamNomes })} />
      <Deslizar rotulo="Tam. números" valor={e.fontes.tamNumeros} min={TAM_MIN} max={TAM_MAX} passo={5} sufixo="%" onChange={(tamNumeros) => definirFontes({ tamNumeros })} />
      {e.modelo !== 'padrao' && (
        <>
          <span className="rotulo">Faltas</span>
          <Escolha valor={e.fontes.estiloFaltas} opcoes={ESTILOS_FALTAS} onChange={(estiloFaltas) => definirFontes({ estiloFaltas })} />
        </>
      )}
    </Secao>
  )
}

/** Número digitado: vale ao sair do campo ou com Enter (o campo vazio no meio da digitação não vai). */
function Numero({ valor, min, max, passo = 1, onChange }: { valor: number; min: number; max: number; passo?: number; onChange: (v: number) => void }) {
  const [texto, setTexto] = useState(String(valor))
  useEffect(() => { setTexto(String(valor)) }, [valor])
  const aplicar = () => {
    const n = Number(texto.replace(',', '.'))
    if (Number.isFinite(n) && texto.trim()) onChange(Math.min(max, Math.max(min, n)))
    else setTexto(String(valor))
  }
  return <input type="number" inputMode="decimal" className="campo w-20" min={min} max={max} step={passo} value={texto} onChange={(ev) => setTexto(ev.target.value)} onBlur={aplicar} onKeyDown={(ev) => { if (ev.key === 'Enter') aplicar() }} />
}

function BarraEditor({ e, acao, agora }: Props) {
  const b = e.barra
  const def = (valor: Partial<typeof b>) => acao({ t: 'definir', parte: 'barra', valor })
  const naTela = barraNaTela(b, agora)
  return (
    <Secao titulo="Barra embaixo do placar" extra={
      <label className="flex items-center gap-1.5 text-xs font-bold" title="Liga ou desliga a barra (o texto e as cores ficam guardados)">
        <input type="checkbox" checked={b.ativa} onChange={(ev) => def({ ativa: ev.target.checked })} /> {b.ativa ? 'Ligada' : 'Desligada'}
      </label>
    }>
      <Texto valor={b.texto} onChange={(texto) => def({ texto })} placeholder="Texto (vazio = sem barra)" max={160} maiusculas />
      <div className="grid grid-cols-2 gap-1.5">
        <Cor rotulo="Fundo" valor={b.corFundo} onChange={(corFundo) => def({ corFundo })} />
        <Cor rotulo="Texto" valor={b.corTexto} onChange={(corTexto) => def({ corTexto })} />
      </div>
      <Escolha valor={b.alinhamento} opcoes={[{ id: 'esquerda', label: 'Esquerda' }, { id: 'centro', label: 'Centro' }, { id: 'direita', label: 'Direita' }]} onChange={(alinhamento) => def({ alinhamento })} />
      <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={b.rolando} onChange={(ev) => def({ rolando: ev.target.checked })} /> Texto correndo</label>
      {b.rolando && <Deslizar rotulo="Velocidade" valor={b.velocidade} min={10} max={200} passo={5} onChange={(velocidade) => def({ velocidade })} />}
      <span className="rotulo">Quando aparece</span>
      <Escolha valor={b.modo} opcoes={[{ id: 'sempre', label: 'Sempre na tela' }, { id: 'intervalo', label: 'De tempos em tempos' }]} onChange={(modo) => def({ modo })} />
      {b.modo === 'intervalo' && (
        <>
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span>Desce a cada</span>
            <Numero valor={b.aCadaMin} min={0.5} max={120} passo={0.5} onChange={(aCadaMin) => def({ aCadaMin })} />
            <span>min e fica</span>
            <Numero valor={b.duracaoSeg} min={3} max={3600} onChange={(duracaoSeg) => def({ duracaoSeg })} />
            <span>s na tela</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-primary" disabled={!b.ativa || !b.texto.trim()} onClick={() => def({ disparo: agora })}>▶ Mostrar agora</button>
            <span className="rotulo">{!b.ativa || !b.texto.trim() ? 'Ligue a barra e escreva um texto.' : naTela ? '● Na tela agora' : 'Recolhida agora'}</span>
          </div>
        </>
      )}
    </Secao>
  )
}

function CanalEditor({ e, acao }: Props) {
  const c = e.canal
  const def = (valor: Partial<typeof c>) => acao({ t: 'definir', parte: 'canal', valor })
  return (
    <Secao titulo="Logo do canal">
      <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={c.ativo} onChange={(ev) => def({ ativo: ev.target.checked })} /> Mostrar logo do canal</label>
      <Imagem rotulo="Enviar logo" url={c.url} onChange={(url) => def({ url })} />
      <p className="rotulo">Sem imagem enviada, usa o logo Mais Basquete. No modelo Padrão o logo aparece no lugar do relógio (com o relógio desligado); nos outros, num espaço próprio.</p>
      <Escolha valor={c.posicao} opcoes={[{ id: 'esquerda', label: 'Ponta esquerda' }, { id: 'direita', label: 'Ponta direita' }]} onChange={(posicao) => def({ posicao })} />
      <div className="flex items-center gap-2">
        <Cor rotulo="Fundo do espaço" valor={c.fundo ?? '#ffffff'} onChange={(fundo) => def({ fundo })} />
        {c.fundo && <button type="button" className="btn" onClick={() => def({ fundo: null })}>Automático</button>}
      </div>
      <Deslizar rotulo="Tamanho" valor={c.tamanho} min={50} max={150} passo={5} sufixo="%" onChange={(tamanho) => def({ tamanho })} />
    </Secao>
  )
}

function LikeEditor({ e, acao }: Props) {
  const l = e.like
  const def = (valor: Partial<typeof l>) => acao({ t: 'definir', parte: 'like', valor })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 8000)
    return () => clearInterval(t)
  }, [])
  return (
    <Secao titulo="Like">
      <div className="grid grid-cols-2 gap-1.5">
        {LIKE_ESTILOS.map((s) => {
          const ativo = l.estilo === s.id
          return (
            <button key={s.id} type="button" className={`text-left rounded-lg border p-1.5 ${ativo ? 'border-court-orange bg-court-orange/10' : 'border-court-dark-border hover:border-court-orange/50'}`} onClick={() => def({ estilo: s.id })}>
              <div className="h-12 rounded-md overflow-hidden flex items-center justify-end pr-1" style={{ background: '#0b1220' }}>
                {s.id === 'padrao' ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, transform: 'scale(0.55)', transformOrigin: 'right center' }}>
                    <span style={{ fontSize: 18, fontWeight: 900, color: l.corTexto, background: l.cor, borderRadius: 6, padding: '4px 16px', whiteSpace: 'nowrap' }}>{l.texto || 'DEIXE SEU LIKE'}</span>
                    <span style={{ fontSize: 28, fontWeight: 900, color: '#fff' }}>👍 128</span>
                  </div>
                ) : <LikeWidget estilo={s.id} tick={tick} likes={128} texto={l.texto} cor={l.cor} corTexto={l.corTexto} escala={0.55} />}
              </div>
              <p className={`text-xs font-bold mt-1 ${ativo ? 'text-court-orange' : ''}`}>{s.label}</p>
            </button>
          )
        })}
      </div>
      <Texto valor={l.texto} onChange={(texto) => def({ texto })} placeholder="DEIXE SEU LIKE" max={40} maiusculas />
      <div className="grid grid-cols-2 gap-1.5">
        <Cor rotulo="Cor principal" valor={l.cor} onChange={(cor) => def({ cor })} />
        <Cor rotulo="Cor do texto" valor={l.corTexto} onChange={(corTexto) => def({ corTexto })} />
      </div>
      <button type="button" className="btn btn-primary w-full" onClick={() => def({ disparo: Date.now() })}>▶ Mostrar agora na transmissão</button>
      <p className="rotulo">Sem clicar, aparece sozinho a cada pouco mais de 1 minuto. A contagem é a de likes da live conectada.</p>
    </Secao>
  )
}

const EXEMPLO = { author: 'Torcedor', avatar: '', text: 'Que cesta! Vamos time!' }
const CAMPOS_COR: { key: keyof ComentarioCores; label: string }[] = [
  { key: 'borda', label: 'Borda / destaque' },
  { key: 'autorBg', label: 'Nome — fundo' },
  { key: 'autorTexto', label: 'Nome — fonte' },
  { key: 'caixaBg', label: 'Texto — fundo' },
  { key: 'caixaTexto', label: 'Texto — fonte' },
]

function ComentariosEditor({ e, acao }: Props) {
  const c = e.comentario
  const def = (cfg: Partial<typeof c>) => acao({ t: 'definir', parte: 'comentario', valor: { cfg } })
  return (
    <Secao titulo="Comentários">
      <p className="rotulo">Como aparece na transmissão o comentário que você clica ou fixa no chat. A cada mudança aqui, a transmissão mostra o comentário por 10 s para você ver.</p>
      <div className="grid grid-cols-2 gap-1.5">
        {COMENTARIO_MODELOS.map((m) => {
          const ativo = c.modelo === m.id
          return (
            <button key={m.id} type="button" className={`text-left rounded-lg border p-1.5 ${ativo ? 'border-court-orange bg-court-orange/10' : 'border-court-dark-border hover:border-court-orange/50'}`} onClick={() => def({ modelo: m.id })}>
              <div className="h-16 rounded-md overflow-hidden flex items-center pl-1" style={{ background: '#0b1220' }}>
                <Mini largura={420} altura={110} escala={0.4}>
                  <ComentarioCard comentario={EXEMPLO} stage={3} stepMs={0} cores={e.comentarioCores} cfg={{ ...c, modelo: m.id }} />
                </Mini>
              </div>
              <p className={`text-xs font-bold mt-1 ${ativo ? 'text-court-orange' : ''}`}>{m.label}</p>
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {CAMPOS_COR.map(({ key, label }) => <Cor key={key} rotulo={label} valor={e.comentarioCores[key]} onChange={(v) => acao({ t: 'definir', parte: 'comentario', valor: { cores: { [key]: v } } })} />)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1"><span className="rotulo">Fonte do nome</span>
          <select className="campo" value={c.fonteAutor} onChange={(ev) => def({ fonteAutor: ev.target.value })}>{FONTES.map((f) => <option key={f.id} value={f.id}>{f.id === 'padrao' ? 'Original (Inter)' : f.label}</option>)}</select>
        </label>
        <label className="space-y-1"><span className="rotulo">Fonte do texto</span>
          <select className="campo" value={c.fonteTexto} onChange={(ev) => def({ fonteTexto: ev.target.value })}>{FONTES.map((f) => <option key={f.id} value={f.id}>{f.id === 'padrao' ? 'Original (Inter)' : f.label}</option>)}</select>
        </label>
      </div>
      <Deslizar rotulo="Tam. nome" valor={c.tamAutor} min={TAM_COMENTARIO_MIN} max={TAM_COMENTARIO_MAX} passo={5} sufixo="%" onChange={(tamAutor) => def({ tamAutor })} />
      <Deslizar rotulo="Tam. texto" valor={c.tamTexto} min={TAM_COMENTARIO_MIN} max={TAM_COMENTARIO_MAX} passo={5} sufixo="%" onChange={(tamTexto) => def({ tamTexto })} />
      <button type="button" className="btn w-full" onClick={() => acao({ t: 'definir', parte: 'comentario', valor: { cfg: { ...DEFAULT_PLACAR_COMENTARIO }, cores: { ...DEFAULT_COMENTARIO_CORES } } })}>Voltar ao original</button>
    </Secao>
  )
}

const ELEMENTOS: { id: keyof Estado['pos']; label: string }[] = [
  { id: 'placar', label: 'Placar' },
  { id: 'like', label: 'Like' },
  { id: 'comentario', label: 'Comentário' },
]

/** Posições prontas (centro do elemento, em % da tela). */
const ATALHOS: Record<keyof Estado['pos'], { label: string; x: number; y: number }[]> = {
  placar: [{ label: 'Topo', x: 50, y: 4.5 }, { label: 'Embaixo', x: 50, y: 94 }],
  like: [{ label: 'Alto à direita', x: 84, y: 14 }, { label: 'Baixo à direita', x: 84, y: 86 }, { label: 'Alto à esquerda', x: 16, y: 14 }],
  comentario: [{ label: 'Baixo à esquerda', x: 22, y: 86 }, { label: 'Baixo à direita', x: 78, y: 86 }, { label: 'Alto à esquerda', x: 22, y: 16 }],
}

function Posicoes({ e, acao }: Props) {
  return (
    <Secao titulo="Posição na tela da transmissão">
      {ELEMENTOS.map(({ id, label }) => {
        const p = e.pos[id]
        const def = (pos: Partial<Posicao>) => acao({ t: 'definir', parte: 'pos', valor: { elemento: id, pos } })
        return (
          <div key={id} className="space-y-1.5 border-b border-court-dark-border pb-3 last:border-0">
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 text-xs font-bold"><input type="checkbox" checked={p.visivel} onChange={(ev) => def({ visivel: ev.target.checked })} /> {label}</label>
              <div className="ml-auto flex flex-wrap gap-1 justify-end">
                {ATALHOS[id].map((a) => <button key={a.label} type="button" className="btn text-[11px] px-2 py-0.5" onClick={() => def({ x: a.x, y: a.y })}>{a.label}</button>)}
              </div>
            </div>
            <Deslizar rotulo="Horizontal" valor={p.x} min={0} max={100} passo={0.5} sufixo="%" onChange={(x) => def({ x })} />
            <Deslizar rotulo="Vertical" valor={p.y} min={0} max={100} passo={0.5} sufixo="%" onChange={(y) => def({ y })} />
            <Deslizar rotulo="Tamanho" valor={p.escala} min={0.3} max={2} passo={0.05} onChange={(escala) => def({ escala })} />
          </div>
        )
      })}
    </Secao>
  )
}

export default function Aparencia(p: Props) {
  return (
    <div className="space-y-3">
      <EstiloPlacar {...p} />
      <ComentariosEditor {...p} />
      <LikeEditor {...p} />
      <Posicoes {...p} />
      <BarraEditor {...p} />
      <CanalEditor {...p} />
    </div>
  )
}
