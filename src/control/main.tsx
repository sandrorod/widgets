// Painel do Widget (/): tudo numa tela só. À esquerda o lançamento do jogo, no meio a prévia da transmissão e
// o chat do YouTube, à direita a aparência. A transmissão em si fica em /overlay (fonte "Web" do Prism).
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { useAgora, useSync, type Sync } from '../shared/useSync'
import Jogo from './Jogo'
import Youtube, { Chaves } from './Youtube'
import Aparencia from './Aparencia'

function Previa() {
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
      <div className="relative w-full rounded-lg overflow-hidden border border-court-dark-border" style={{ aspectRatio: '16 / 9', background: 'repeating-conic-gradient(#2a3446 0% 25%, #1f2737 0% 50%) 50% / 24px 24px' }}>
        <iframe src="/overlay" title="Prévia da transmissão" className="absolute inset-0 w-full h-full" style={{ border: 0, background: 'transparent', colorScheme: 'normal' }} />
      </div>
      <p className="rotulo">No Prism: adicione uma fonte <b>Web</b> com o link acima, 1920 × 1080. O quadriculado da prévia é o que fica transparente.</p>
    </div>
  )
}

function Painel({ sync }: { sync: Sync }) {
  const agora = useAgora(sync.desvio)
  const e = sync.estado
  if (!e) return <p className="p-6 text-court-muted">{sync.online ? 'Carregando…' : 'Ligando ao servidor do Widget… (rode "npm run dev" na pasta widget)'}</p>
  return (
    <div className="h-screen flex flex-col">
      <header className="flex items-center gap-3 px-4 py-2 border-b border-court-dark-border">
        <h1 className="font-black tracking-wide">WIDGET</h1>
        <span className={`text-[11px] ${sync.online ? 'text-green-400' : 'text-red-400'}`}>● {sync.online ? 'conectado' : 'sem conexão com o servidor — tentando de novo'}</span>
        {sync.erro && (
          <span className="ml-auto text-xs text-red-400 flex items-center gap-2">{sync.erro}<button type="button" className="btn text-[11px] px-2 py-0.5" onClick={sync.limparErro}>OK</button></span>
        )}
      </header>
      <main className="flex-1 min-h-0 grid gap-3 p-3" style={{ gridTemplateColumns: 'minmax(320px, 380px) minmax(420px, 1fr) minmax(320px, 400px)' }}>
        <section className="overflow-y-auto pr-1" aria-label="Lançamento do jogo"><Jogo e={e} agora={agora} acao={sync.acao} podeDesfazer={sync.podeDesfazer} /></section>
        <section className="min-h-0 flex flex-col gap-3" aria-label="Transmissão e YouTube">
          <Previa />
          <div className="flex-1 min-h-0 flex flex-col"><Youtube e={e} sync={sync} acao={sync.acao} agora={agora} /></div>
        </section>
        <section className="overflow-y-auto pr-1 space-y-3" aria-label="Aparência">
          <Aparencia e={e} acao={sync.acao} agora={agora} />
          <Chaves sync={sync} />
        </section>
      </main>
    </div>
  )
}

function App() {
  const sync = useSync()
  return <Painel sync={sync} />
}

createRoot(document.getElementById('root')!).render(<App />)
