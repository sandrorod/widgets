// Painel do Widget (/): tudo numa tela só. À esquerda o lançamento do jogo, no meio a prévia da transmissão e
// o chat do YouTube, à direita a aparência. A transmissão em si fica em /overlay (fonte "Web" do Prism).
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { useAgora, useSync, type Sync } from '../shared/useSync'
import Jogo from './Jogo'
import Youtube, { Chaves } from './Youtube'
import Aparencia from './Aparencia'

function Previa({ altura }: { altura: number }) {
  const link = `${location.origin}/overlay`
  const [copiado, setCopiado] = useState(false)
  return (
    <div className="card space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-bold uppercase tracking-wider text-court-muted">Transmissão</span>
        <code className="text-[11px] bg-court-dark rounded px-1.5 py-0.5 select-all">{link}</code>
        <button type="button" className="btn text-[11px] px-2 py-0.5" onClick={() => { void navigator.clipboard?.writeText(link); setCopiado(true); setTimeout(() => setCopiado(false), 1500) }}>{copiado ? 'Copiado' : 'Copiar'}</button>
        <a className="btn text-[11px] px-2 py-0.5" href="/overlay" target="_blank" rel="noreferrer">Abrir ↗</a>
      </div>
      {/* Quadriculado = transparente: é o que fica sem fundo no Prism */}
      <div className="relative rounded-lg overflow-hidden border border-court-dark-border mx-auto" style={{ aspectRatio: '16 / 9', width: `min(100%, ${Math.round(altura * 16 / 9)}px)`, background: 'repeating-conic-gradient(#2a3446 0% 25%, #1f2737 0% 50%) 50% / 24px 24px' }}>
        <iframe src="/overlay" title="Prévia da transmissão" className="absolute inset-0 w-full h-full" style={{ border: 0, background: 'transparent', colorScheme: 'normal' }} />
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

/** Botões "Copiar link" e "Abrir ↗" da página só desta área. */
function LinkArea({ area }: { area: Area }) {
  const link = `${location.origin}/${area}`
  const [copiado, setCopiado] = useState(false)
  const copiar = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(link)
      else throw new Error('sem clipboard')
    } catch {
      // Fora de https (ex.: IP da rede) o navegador não deixa copiar: mostra o link para copiar à mão
      window.prompt('Copie o link:', link)
      return
    }
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }
  return (
    <div className="flex items-center gap-1.5 mb-2">
      <span className="text-xs font-bold uppercase tracking-wider text-court-muted mr-auto">{AREAS[area]}</span>
      <button type="button" className="btn text-[11px] px-2 py-0.5" title={link} onClick={() => void copiar()}>{copiado ? '✓ Copiado' : '🔗 Copiar link'}</button>
      <a className="btn text-[11px] px-2 py-0.5" href={`/${area}`} target="_blank" rel="noreferrer">Abrir ↗</a>
    </div>
  )
}

/** Tamanhos das áreas (arrastando as divisórias), guardados neste navegador. */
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
      <h1 className="font-black tracking-wide">WIDGET{area && <span className="text-court-muted font-bold"> · {AREAS[area]}</span>}</h1>
      <span className={`text-[11px] ${sync.online ? 'text-green-400' : 'text-red-400'}`}>● {sync.online ? 'conectado' : 'sem conexão — tentando de novo'}</span>
      {sync.erro && (
        <span className="ml-auto text-xs text-red-400 flex items-center gap-2 min-w-0"><span className="truncate">{sync.erro}</span><button type="button" className="btn text-[11px] px-2 py-0.5" onClick={sync.limparErro}>OK</button></span>
      )}
    </header>
  )
  const jogo = <Jogo e={e} agora={agora} acao={sync.acao} podeDesfazer={sync.podeDesfazer} />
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
        {cabecalho}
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
  return (
    <div className="h-screen flex flex-col">
      {cabecalho}
      <main className="flex-1 min-h-0 flex p-3">
        <section className="overflow-y-auto pr-1 shrink-0" style={{ width: tam.esquerda }} aria-label="Lançamento do jogo"><LinkArea area="placar" />{jogo}</section>
        <Divisoria direcao="coluna" rotulo="Largura da coluna do jogo" onArrastar={(d) => arrastar('esquerda', d, 260, largura - tam.direita - 360)} onSoltar={soltar} onOriginal={() => original('esquerda')} />
        <section className="min-h-0 min-w-0 flex-1 flex flex-col" aria-label="Transmissão e YouTube">
          <Previa altura={tam.previa} />
          <Divisoria direcao="linha" rotulo="Altura da prévia" onArrastar={(d) => arrastar('previa', d, 80, window.innerHeight - 260)} onSoltar={soltar} onOriginal={() => original('previa')} />
          <div className="flex-1 min-h-0 flex flex-col">{chat}</div>
        </section>
        <Divisoria direcao="coluna" rotulo="Largura da coluna da aparência" onArrastar={(d) => arrastar('direita', -d, 260, largura - tam.esquerda - 360)} onSoltar={soltar} onOriginal={() => original('direita')} />
        <section className="overflow-y-auto pr-1 space-y-3 shrink-0" style={{ width: tam.direita }} aria-label="Aparência"><LinkArea area="configuracoes" />{aparencia}</section>
      </main>
    </div>
  )
}

function App() {
  const sync = useSync()
  return <Painel sync={sync} />
}

createRoot(document.getElementById('root')!).render(<App />)
