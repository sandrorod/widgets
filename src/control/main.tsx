// Painel do Widget (/): tudo numa tela só, em três colunas que ele pode reordenar arrastando pela alça ⠿:
// o lançamento do jogo, a prévia da transmissão com o chat do YouTube e a aparência. A transmissão em si fica em /overlay (fonte "Web" do Prism).
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { useAgora, useSync, type Sync } from '../shared/useSync'
import Jogo from './Jogo'
import Youtube, { Chaves } from './Youtube'
import Aparencia from './Aparencia'

/** Copia o link; fora de https (ex.: IP da rede) o navegador não deixa, então mostra o link para copiar à mão. */
async function copiarLink(link: string): Promise<boolean> {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('sem clipboard')
    await navigator.clipboard.writeText(link)
    return true
  } catch {
    window.prompt('Copie o link:', link)
    return false
  }
}

/** Chave que vai nos links do /placar e /configuracoes: abre sem pedir a senha (vazia quando o painel não tem senha). */
let chaveLink: Promise<string> | null = null
function useChaveLink(): string {
  const [chave, setChave] = useState('')
  useEffect(() => {
    chaveLink ??= fetch('/api/chave-link').then((r) => (r.ok ? r.json() : { chave: '' })).then((d: { chave?: string }) => d.chave ?? '', () => '')
    void chaveLink.then(setChave)
  }, [])
  return chave
}

/** Botões só com ícone: copiar o link e abrir em outra aba. Com `chave`, o link entra sem pedir a senha. */
function BotoesLink({ caminho, nome, comChave = false }: { caminho: string; nome: string; comChave?: boolean }) {
  const chave = useChaveLink()
  const destino = comChave && chave ? `${caminho}?chave=${chave}` : caminho
  const link = `${location.origin}${destino}`
  const [copiado, setCopiado] = useState(false)
  const icone = 'btn text-sm leading-none w-8 h-7 p-0 flex items-center justify-center shrink-0'
  return (
    <>
      <button type="button" className={icone} title={copiado ? 'Copiado!' : `Copiar link — ${nome}\n${link}`} aria-label={`Copiar link — ${nome}`}
        onClick={() => void copiarLink(link).then((ok) => { if (ok) { setCopiado(true); setTimeout(() => setCopiado(false), 2000) } })}>
        {copiado ? '✓' : '🔗'}
      </button>
      <a className={icone} href={destino} target="_blank" rel="noreferrer" title={`Abrir em outra aba — ${nome}`} aria-label={`Abrir — ${nome}`}>↗</a>
    </>
  )
}

/** Alça para arrastar a coluna para outra posição. */
function Alca({ arrastar }: { arrastar?: Arrastar }) {
  if (!arrastar) return null
  return (
    <span draggable title="Arraste para mudar a coluna de lugar" aria-label="Mudar a coluna de lugar"
      className="cursor-grab active:cursor-grabbing select-none text-court-muted hover:text-court-orange text-base leading-none px-0.5"
      onDragStart={(ev) => { ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', arrastar.coluna); arrastar.inicio() }}
      onDragEnd={arrastar.fim}>⠿</span>
  )
}

function Previa({ altura, arrastar, arrastando }: { altura: number; arrastar?: Arrastar; arrastando?: boolean }) {
  const link = `${location.origin}/overlay`
  return (
    <div className="card space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <Alca arrastar={arrastar} />
        <span className="text-xs font-bold uppercase tracking-wider text-court-muted">Transmissão</span>
        <code className="text-[11px] bg-court-dark rounded px-1.5 py-0.5 select-all">{link}</code>
        <BotoesLink caminho="/overlay" nome="Transmissão" />
      </div>
      {/* Quadriculado = transparente: é o que fica sem fundo no Prism */}
      <div className="relative rounded-lg overflow-hidden border border-court-dark-border mx-auto" style={{ aspectRatio: '16 / 9', width: `min(100%, ${Math.round(altura * 16 / 9)}px)`, background: 'repeating-conic-gradient(#2a3446 0% 25%, #1f2737 0% 50%) 50% / 24px 24px' }}>
        <iframe src="/overlay" title="Prévia da transmissão" className="absolute inset-0 w-full h-full" style={{ border: 0, background: 'transparent', colorScheme: 'normal', pointerEvents: arrastando ? 'none' : undefined }} />
      </div>
      <p className="rotulo">No Prism: adicione uma fonte <b>Web</b> com o link acima, 1920 × 1080. O quadriculado da prévia é o que fica transparente.</p>
    </div>
  )
}

/** Áreas do painel que abrem sozinhas num endereço próprio (para copiar o link e abrir em outro aparelho). */
type Area = 'placar' | 'configuracoes'
const AREAS: Record<Area, string> = { placar: 'Lançamento do placar', configuracoes: 'Configurações' }
const areaDoEndereco = (): Area | null => {
  const a = location.pathname.replace(/^\/+|\/+$/g, '')
  return a === 'placar' || a === 'configuracoes' ? a : null
}

/** Cabeçalho de uma área: alça de arrastar, nome e os botões do link da página só desta área. */
function LinkArea({ area, arrastar }: { area: Area; arrastar?: Arrastar }) {
  return (
    <div className="flex items-center gap-1.5 mb-2">
      <Alca arrastar={arrastar} />
      <span className="text-xs font-bold uppercase tracking-wider text-court-muted mr-auto">{AREAS[area]}</span>
      <BotoesLink caminho={`/${area}`} nome={AREAS[area]} comChave />
    </div>
  )
}

/** Colunas do painel no computador, na ordem que ele arrumar (arrastando pela alça ⠿). */
type Coluna = 'placar' | 'meio' | 'configuracoes'
interface Arrastar { coluna: Coluna; inicio: () => void; fim: () => void }
const ORDEM_PADRAO: Coluna[] = ['placar', 'meio', 'configuracoes']
const ORDEM_CHAVE = 'widget-ordem'
const lerOrdem = (): Coluna[] => {
  try {
    const o = JSON.parse(localStorage.getItem(ORDEM_CHAVE) ?? 'null')
    if (Array.isArray(o) && o.length === 3 && ORDEM_PADRAO.every((c) => o.includes(c))) return o
  } catch { /* sem armazenamento */ }
  return [...ORDEM_PADRAO]
}

/** Tamanhos das áreas (arrastando as divisórias), guardados neste navegador. esquerda = largura da coluna
 *  do placar e direita = das configurações (nomes antigos, mantidos para não perder o que já estava salvo). */
interface Tamanhos { esquerda: number; direita: number; previa: number }
const TAM_PADRAO: Tamanhos = { esquerda: 370, direita: 390, previa: 300 }
const TAM_CHAVE = 'widget-tamanhos'
const lerTamanhos = (): Tamanhos => {
  try { return { ...TAM_PADRAO, ...JSON.parse(localStorage.getItem(TAM_CHAVE) ?? '{}') } } catch { return { ...TAM_PADRAO } }
}

/** Celular (ou janela estreita): uma coluna com abas, sem a prévia da transmissão. */
function useCelular(): boolean {
  const consulta = '(max-width: 900px)'
  const [celular, setCelular] = useState(() => window.matchMedia(consulta).matches)
  useEffect(() => {
    const m = window.matchMedia(consulta)
    const mudou = () => setCelular(m.matches)
    m.addEventListener('change', mudou)
    return () => m.removeEventListener('change', mudou)
  }, [])
  return celular
}

/** Divisória arrastável: entrega quanto o mouse andou desde que começou a arrastar. */
function Divisoria({ direcao, onArrastar, onSoltar, onOriginal, rotulo }: { direcao: 'coluna' | 'linha'; onArrastar: (delta: number) => void; onSoltar: () => void; onOriginal: () => void; rotulo: string }) {
  const inicio = useRef<number | null>(null)
  const vertical = direcao === 'coluna'
  const pos = (e: RPointerEvent) => (vertical ? e.clientX : e.clientY)
  return (
    <div
      role="separator"
      aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-label={rotulo}
      title={`${rotulo} (arraste; dois cliques voltam ao tamanho original)`}
      className={`group flex items-center justify-center shrink-0 touch-none ${vertical ? 'w-3 cursor-col-resize' : 'h-3 cursor-row-resize'}`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); inicio.current = pos(e) }}
      onPointerMove={(e) => { if (inicio.current !== null) onArrastar(pos(e) - inicio.current) }}
      onPointerUp={() => { inicio.current = null; onSoltar() }}
      onPointerCancel={() => { inicio.current = null; onSoltar() }}
      onDoubleClick={onOriginal}
    >
      <span className={`rounded-full bg-court-dark-border group-hover:bg-court-orange ${vertical ? 'w-1 h-10' : 'h-1 w-10'}`} />
    </div>
  )
}

type Aba = 'jogo' | 'chat' | 'aparencia'
const ABAS: { id: Aba; label: string; icone: string }[] = [
  { id: 'jogo', label: 'Jogo', icone: '🏀' },
  { id: 'chat', label: 'Chat', icone: '💬' },
  { id: 'aparencia', label: 'Aparência', icone: '🎨' },
]

function Painel({ sync }: { sync: Sync }) {
  const agora = useAgora(sync.desvio)
  const celular = useCelular()
  const [area] = useState(areaDoEndereco)
  const [ordem, setOrdem] = useState<Coluna[]>(lerOrdem)
  const [arrastando, setArrastando] = useState<Coluna | null>(null)
  const [alvo, setAlvo] = useState<Coluna | null>(null)
  const [tam, setTam] = useState<Tamanhos>(lerTamanhos)
  const base = useRef<Tamanhos>(tam)
  // A aba também fica no endereço (#jogo, #chat, #aparencia): dá para salvar o atalho no celular já na aba certa
  const [aba, setAbaEstado] = useState<Aba>(() => (ABAS.find((x) => `#${x.id}` === location.hash)?.id ?? 'jogo'))
  const setAba = (a: Aba) => { setAbaEstado(a); history.replaceState(null, '', `#${a}`) }
  const e = sync.estado
  if (!e) return <p className="p-6 text-court-muted">{sync.online ? 'Carregando…' : 'Ligando ao servidor do Widget… (rode "npm run dev" na pasta widget)'}</p>

  const arrastar = (campo: keyof Tamanhos, delta: number, min: number, max: number) => {
    setTam((t) => ({ ...t, [campo]: Math.min(max, Math.max(min, base.current[campo] + delta)) }))
  }
  const original = (campo: keyof Tamanhos) => {
    setTam((t) => ({ ...t, [campo]: TAM_PADRAO[campo] }))
    soltar()
  }
  const soltar = () => setTam((t) => {
    base.current = t
    try { localStorage.setItem(TAM_CHAVE, JSON.stringify(t)) } catch { /* sem armazenamento */ }
    return t
  })

  const cabecalho = (
    <header className="flex items-center gap-3 px-4 py-2 border-b border-court-dark-border">
      <h1 className="font-black tracking-wide">WIDGET{area === 'configuracoes' && <span className="text-court-muted font-bold"> · {AREAS[area]}</span>}</h1>
      <span className={`inline-block w-2.5 h-2.5 rounded-full ${sync.online ? 'bg-green-400' : 'bg-red-400'}`} role="status"
        title={sync.online ? 'Conectado' : 'Sem conexão — tentando de novo'} aria-label={sync.online ? 'Conectado' : 'Sem conexão'} />
      {sync.erro && (
        <span className="ml-auto text-xs text-red-400 flex items-center gap-2 min-w-0"><span className="truncate">{sync.erro}</span><button type="button" className="btn text-[11px] px-2 py-0.5" onClick={sync.limparErro}>OK</button></span>
      )}
    </header>
  )
  const jogo = <Jogo e={e} agora={agora} acao={sync.acao} podeDesfazer={sync.podeDesfazer} compacto={area === 'placar'} online={sync.online} />
  const chat = <Youtube e={e} sync={sync} acao={sync.acao} agora={agora} />
  const aparencia = (
    <>
      <Aparencia e={e} acao={sync.acao} agora={agora} />
      <Chaves sync={sync} />
    </>
  )

  // Página de uma área só (/placar ou /configuracoes)
  if (area) {
    return (
      <div className="h-[100dvh] flex flex-col">
        {/* /placar sem cabeçalho (a bolinha vai para o relógio); só aparece se houver erro */}
        {area === 'placar' ? sync.erro && (
          <div className="text-xs text-red-400 flex items-center gap-2 px-3 py-1.5 border-b border-court-dark-border"><span className="truncate flex-1">{sync.erro}</span><button type="button" className="btn text-[11px] px-2 py-0.5" onClick={sync.limparErro}>OK</button></div>
        ) : cabecalho}
        <main className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-2 sm:p-3">
          <div className="max-w-[520px] mx-auto space-y-3">{area === 'placar' ? jogo : aparencia}</div>
        </main>
      </div>
    )
  }

  if (celular) {
    return (
      <div className="h-[100dvh] flex flex-col">
        {cabecalho}
        <main className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden p-2">
          {aba === 'jogo' && <><LinkArea area="placar" />{jogo}</>}
          {aba === 'chat' && <div className="h-full flex flex-col">{chat}</div>}
          {aba === 'aparencia' && <div className="space-y-3"><LinkArea area="configuracoes" />{aparencia}</div>}
        </main>
        <nav className="grid grid-cols-3 border-t border-court-dark-border bg-court-dark-card" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {ABAS.map((a) => (
            <button key={a.id} type="button" onClick={() => setAba(a.id)} aria-pressed={aba === a.id}
              className={`py-2.5 flex flex-col items-center text-xs font-bold ${aba === a.id ? 'text-court-orange' : 'text-court-muted'}`}>
              <span className="text-lg leading-none">{a.icone}</span>{a.label}
            </button>
          ))}
        </nav>
      </div>
    )
  }

  const largura = window.innerWidth
  const campoDe = (c: Coluna): keyof Tamanhos | null => (c === 'placar' ? 'esquerda' : c === 'configuracoes' ? 'direita' : null)
  const arrastarDe = (c: Coluna): Arrastar => ({ coluna: c, inicio: () => setArrastando(c), fim: () => { setArrastando(null); setAlvo(null) } })
  const soltarEm = (destino: Coluna) => {
    if (!arrastando || arrastando === destino) return
    const nova = [...ordem]
    const de = nova.indexOf(arrastando), para = nova.indexOf(destino)
    nova.splice(de, 1)
    nova.splice(para, 0, arrastando)
    setOrdem(nova)
    try { localStorage.setItem(ORDEM_CHAVE, JSON.stringify(nova)) } catch { /* sem armazenamento */ }
  }
  const conteudo = (c: Coluna) => {
    if (c === 'placar') return <><LinkArea area="placar" arrastar={arrastarDe(c)} />{jogo}</>
    if (c === 'configuracoes') return <><LinkArea area="configuracoes" arrastar={arrastarDe(c)} />{aparencia}</>
    return (
      <>
        <Previa altura={tam.previa} arrastar={arrastarDe(c)} arrastando={!!arrastando} />
        <Divisoria direcao="linha" rotulo="Altura da prévia" onArrastar={(d) => arrastar('previa', d, 80, window.innerHeight - 260)} onSoltar={soltar} onOriginal={() => original('previa')} />
        <div className="flex-1 min-h-0 flex flex-col">{chat}</div>
      </>
    )
  }
  const ROTULOS: Record<Coluna, string> = { placar: 'Lançamento do jogo', meio: 'Transmissão e YouTube', configuracoes: 'Configurações' }
  return (
    <div className="h-screen flex flex-col">
      {cabecalho}
      <main className="flex-1 min-h-0 flex p-3">
        {ordem.map((c, i) => {
          const campo = campoDe(c)
          const destacado = arrastando && alvo === c && arrastando !== c
          const coluna = (
            <section key={c} aria-label={ROTULOS[c]}
              className={`rounded-xl transition-shadow ${campo ? 'overflow-y-auto pr-1 space-y-3 shrink-0' : 'min-h-0 min-w-0 flex-1 flex flex-col'} ${destacado ? 'ring-2 ring-court-orange' : ''} ${arrastando === c ? 'opacity-50' : ''}`}
              style={campo ? { width: tam[campo] } : undefined}
              onDragOver={(ev) => { if (!arrastando) return; ev.preventDefault(); ev.dataTransfer.dropEffect = 'move'; if (alvo !== c) setAlvo(c) }}
              onDrop={(ev) => { ev.preventDefault(); soltarEm(c); setArrastando(null); setAlvo(null) }}>
              {conteudo(c)}
            </section>
          )
          if (i === ordem.length - 1) return coluna
          // A divisória muda a largura da coluna fixa ao lado (a do meio se ajusta sozinha)
          const prox = ordem[i + 1]
          const fixaEsq = campoDe(c)
          const fixa = fixaEsq ?? campoDe(prox)!
          const outra = fixa === 'esquerda' ? 'direita' : 'esquerda'
          return [
            coluna,
            <Divisoria key={`div-${c}`} direcao="coluna" rotulo={`Largura da coluna ${fixa === 'esquerda' ? 'do placar' : 'das configurações'}`}
              onArrastar={(d) => arrastar(fixa, fixaEsq ? d : -d, 260, largura - tam[outra] - 360)} onSoltar={soltar} onOriginal={() => original(fixa)} />,
          ]
        })}
      </main>
    </div>
  )
}

function App() {
  const sync = useSync()
  return <Painel sync={sync} />
}

createRoot(document.getElementById('root')!).render(<App />)
