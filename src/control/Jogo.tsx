// Lançamento do placar: pontos, faltas, tempos, período e relógio. Atalhos de teclado (fora dos campos de texto):
// espaço = iniciar/pausar o relógio; Q/W/E = +1/+2/+3 casa; I/O/P = +1/+2/+3 visitante; ⌘Z/Ctrl+Z = desfazer.
import { useEffect, useState } from 'react'
import { formatarRelogio, restante, rotuloPeriodo, type Acao, type Estado, type Lado } from '../shared/state'
import { Cor, Imagem, Secao, Texto } from './ui'

function Contador({ rotulo, valor, max, onMais, onMenos }: { rotulo: string; valor: number; max: number; onMais: () => void; onMenos: () => void }) {
  return (
    <div className="flex items-center gap-1">
      <span className="rotulo w-12">{rotulo}</span>
      <button type="button" className="btn w-8" onClick={onMenos} disabled={valor <= 0} aria-label={`Menos ${rotulo.toLowerCase()}`}>−</button>
      <span className="w-6 text-center font-black tabular-nums">{valor}</span>
      <button type="button" className="btn w-8" onClick={onMais} disabled={valor >= max} aria-label={`Mais ${rotulo.toLowerCase()}`}>+</button>
    </div>
  )
}

function TimeCard({ e, lado, acao, atalhos }: { e: Estado; lado: Lado; acao: (a: Acao) => void; atalhos: string }) {
  const t = e[lado]
  return (
    <div className="card space-y-2" style={{ borderTop: `4px solid ${t.cor}` }}>
      <div className="flex items-center gap-2">
        {t.logo ? <img src={t.logo} alt="" className="w-8 h-8 rounded-full object-cover" /> : <span className="w-8 h-8 rounded-full" style={{ background: t.cor }} />}
        <div className="min-w-0 flex-1">
          <p className="font-black truncate">{t.nome}</p>
          <p className="rotulo">{lado === 'casa' ? 'Casa' : 'Visitante'}<span className="hidden sm:inline"> · teclas {atalhos}</span></p>
        </div>
        <span className="text-5xl font-black tabular-nums">{t.pontos}</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {[1, 2, 3].map((n) => <button key={n} type="button" className="btn btn-primary text-lg py-2" onClick={() => acao({ t: 'pontos', lado, n })}>+{n}</button>)}
        <button type="button" className="btn text-lg py-2" onClick={() => acao({ t: 'pontos', lado, n: -1 })} disabled={t.pontos <= 0}>−1</button>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        <Contador rotulo="Faltas" valor={t.faltas} max={5} onMais={() => acao({ t: 'faltas', lado, n: 1 })} onMenos={() => acao({ t: 'faltas', lado, n: -1 })} />
        <Contador rotulo="Tempos" valor={t.tempos} max={5} onMais={() => acao({ t: 'tempos', lado, n: 1 })} onMenos={() => acao({ t: 'tempos', lado, n: -1 })} />
      </div>
    </div>
  )
}

function Relogio({ e, agora, acao }: { e: Estado; agora: number; acao: (a: Acao) => void }) {
  const r = e.relogio
  const ms = restante(r, agora)
  const [texto, setTexto] = useState('')
  const definir = () => {
    const m = /^(\d{1,2})(?::(\d{1,2}))?$/.exec(texto.trim())
    if (!m) return
    acao({ t: 'relogioDefinir', ms: (Number(m[1]) * 60 + Number(m[2] ?? 0)) * 1000 })
    setTexto('')
  }
  return (
    <div className="card space-y-2">
      <div className="flex items-center gap-3 flex-wrap">
        <span className={`text-4xl sm:text-5xl font-black tabular-nums ${r.rodando ? 'text-green-400' : ''}`} style={{ fontFamily: "'Orbitron', monospace" }}>{formatarRelogio(ms)}</span>
        <button type="button" className={`btn ${r.rodando ? '' : 'btn-primary'} flex-1 min-w-[130px] text-lg py-3`} onClick={() => acao({ t: 'relogio', rodar: !r.rodando })} disabled={!r.rodando && ms <= 0}>
          {r.rodando ? '⏸ Pausar' : '▶ Iniciar'} <span className="hidden sm:inline text-[11px] font-normal opacity-70">(espaço)</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {[-10_000, -1000, 1000, 10_000].map((d) => <button key={d} type="button" className="btn" onClick={() => acao({ t: 'relogioAjustar', ms: d })}>{d > 0 ? '+' : '−'}{Math.abs(d) / 1000}s</button>)}
        <input className="campo w-20" placeholder="mm:ss" value={texto} onChange={(ev) => setTexto(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter') definir() }} />
        <button type="button" className="btn" onClick={definir} disabled={!texto.trim()}>Definir</button>
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <label className="flex items-center gap-1.5 text-xs"><input type="checkbox" checked={r.mostrar} onChange={(ev) => acao({ t: 'definir', parte: 'relogioCfg', valor: { mostrar: ev.target.checked } })} /> Mostrar relógio no placar</label>
        <label className="flex items-center gap-1.5 text-xs">Período de
          <input type="number" min={1} max={60} className="campo w-14" value={r.periodoMin} onChange={(ev) => acao({ t: 'definir', parte: 'relogioCfg', valor: { periodoMin: Number(ev.target.value) || 10 } })} /> min
        </label>
      </div>
      {!r.mostrar && <p className="rotulo">Desligado: no modelo Padrão aparece o logo do canal no lugar do relógio.</p>}
    </div>
  )
}

export default function Jogo({ e, agora, acao, podeDesfazer }: { e: Estado; agora: number; acao: (a: Acao) => void; podeDesfazer: boolean }) {
  const [confirmarZerar, setConfirmarZerar] = useState(false)

  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      const alvo = ev.target as HTMLElement
      if (alvo.closest('input, textarea, select')) return
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') { ev.preventDefault(); acao({ t: 'desfazer' }); return }
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return
      const k = ev.key.toLowerCase()
      const mapa: Record<string, [Lado, number]> = { q: ['casa', 1], w: ['casa', 2], e: ['casa', 3], i: ['visitante', 1], o: ['visitante', 2], p: ['visitante', 3] }
      if (ev.key === ' ') {
        if (alvo.closest('button')) return
        ev.preventDefault()
        acao({ t: 'relogio', rodar: !e.relogio.rodando })
      } else if (mapa[k]) acao({ t: 'pontos', lado: mapa[k][0], n: mapa[k][1] })
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [acao, e.relogio.rodando])

  return (
    <div className="space-y-3">
      <Relogio e={e} agora={agora} acao={acao} />
      <TimeCard e={e} lado="casa" acao={acao} atalhos="Q W E" />
      <TimeCard e={e} lado="visitante" acao={acao} atalhos="I O P" />
      <div className="card flex items-center gap-2 flex-wrap">
        <span className="rotulo">Período</span>
        <button type="button" className="btn w-8" onClick={() => acao({ t: 'periodo', n: -1 })} disabled={e.periodo <= 1}>−</button>
        <span className="text-2xl font-black w-12 text-center">{rotuloPeriodo(e.periodo)}</span>
        <button type="button" className="btn w-8" onClick={() => acao({ t: 'periodo', n: 1 })}>+</button>
        <button type="button" className="btn btn-primary" onClick={() => acao({ t: 'proximoPeriodo' })} title="Zera faltas e tempos e volta o relógio para o tempo do período">Próximo período</button>
      </div>
      <div className="flex gap-2">
        <button type="button" className="btn flex-1" onClick={() => acao({ t: 'desfazer' })} disabled={!podeDesfazer}>↶ Desfazer<span className="hidden sm:inline"> (⌘Z)</span></button>
        {confirmarZerar ? (
          <>
            <button type="button" className="btn flex-1" style={{ borderColor: '#ef4444', color: '#fca5a5' }} onClick={() => { acao({ t: 'zerarJogo' }); setConfirmarZerar(false) }}>Zerar mesmo</button>
            <button type="button" className="btn" onClick={() => setConfirmarZerar(false)}>Cancelar</button>
          </>
        ) : <button type="button" className="btn flex-1" onClick={() => setConfirmarZerar(true)}>Zerar jogo</button>}
      </div>
      <Secao titulo="Times">
        {(['casa', 'visitante'] as const).map((lado) => {
          const t = e[lado]
          const definir = (valor: Partial<Pick<typeof t, 'nome' | 'sigla' | 'cor' | 'logo'>>) => acao({ t: 'definir', parte: lado === 'casa' ? 'casaInfo' : 'visitanteInfo', valor })
          return (
            <div key={lado} className="space-y-1.5 border-b border-court-dark-border pb-3 last:border-0">
              <p className="text-xs font-bold">{lado === 'casa' ? 'Casa' : 'Visitante'}</p>
              <div className="grid grid-cols-[1fr_80px] gap-2">
                <Texto valor={t.nome} onChange={(nome) => definir({ nome })} placeholder="Nome do time" max={40} />
                <Texto valor={t.sigla} onChange={(sigla) => definir({ sigla })} placeholder="Sigla" max={4} maiusculas />
              </div>
              <Cor rotulo="Cor do time" valor={t.cor} onChange={(cor) => definir({ cor })} />
              <Imagem rotulo="Enviar logo" url={t.logo} onChange={(logo) => definir({ logo })} />
            </div>
          )
        })}
      </Secao>
    </div>
  )
}
