// Lançamento do placar: pontos, faltas, tempos, período e relógio. Atalhos de teclado (fora dos campos de texto):
// espaço = iniciar/pausar o relógio; Q/W/E = +1/+2/+3 casa; I/O/P = +1/+2/+3 visitante; ⌘Z/Ctrl+Z = desfazer.
import { useEffect, useRef, useState } from 'react'
import { formatarRelogio, restante, rotuloPeriodo, type Acao, type Estado, type Lado } from '../shared/state'
import { Cor, enviarImagem, Imagem, Secao, Texto } from './ui'
import ClockEditPopup, { formatTime } from './ClockEditPopup'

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
  const parte = lado === 'casa' ? 'casaInfo' : 'visitanteInfo'
  const arquivo = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [nome, setNome] = useState<string | null>(null)
  const salvarNome = () => {
    if (nome !== null && nome.trim() && nome.trim() !== t.nome) acao({ t: 'definir', parte, valor: { nome: nome.trim() } })
    setNome(null)
  }
  return (
    <div className="card space-y-2" style={{ borderTop: `4px solid ${t.cor}` }}>
      <div className="flex items-center gap-2">
        {/* Dois cliques no logo: escolher a imagem do time */}
        <button type="button" className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 border border-court-dark-border touch-manipulation" style={{ background: t.cor }}
          title="Dois cliques para trocar o logo do time" aria-label={`Trocar o logo de ${t.nome}`} onDoubleClick={() => arquivo.current?.click()}>
          {t.logo && <img src={t.logo} alt="" className="w-full h-full object-cover" />}
          {enviando && <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10px]">…</span>}
        </button>
        <input ref={arquivo} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif" className="hidden" onChange={async (ev) => {
          const f = ev.target.files?.[0]
          ev.target.value = ''
          if (!f) return
          setErro(null)
          setEnviando(true)
          try { acao({ t: 'definir', parte, valor: { logo: await enviarImagem(f) } }) } catch (err) { setErro(err instanceof Error ? err.message : String(err)) } finally { setEnviando(false) }
        }} />
        <div className="min-w-0 flex-1">
          {/* Dois cliques no nome: renomear (Enter salva, Esc cancela) */}
          {nome !== null ? (
            <input className="campo font-black py-0.5" value={nome} autoFocus maxLength={40} aria-label="Nome do time"
              onChange={(ev) => setNome(ev.target.value)} onBlur={salvarNome}
              onKeyDown={(ev) => { if (ev.key === 'Enter') salvarNome(); else if (ev.key === 'Escape') setNome(null) }} />
          ) : (
            <p className="font-black truncate cursor-text select-none touch-manipulation" title="Dois cliques para mudar o nome" onDoubleClick={() => setNome(t.nome)}>{t.nome}</p>
          )}
          {erro && <p className="text-[11px] text-red-400">{erro}</p>}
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
  // Dois cliques no relógio: popup com minutos e segundos (MM:SS); null = fechado
  const [editando, setEditando] = useState<string | null>(null)
  const maxSecs = Math.max(r.periodoMin, 5) * 60
  const salvar = () => {
    if (editando === null) return
    const [m = '0', sec = '0'] = editando.split(':')
    const total = Math.min(maxSecs, (parseInt(m, 10) || 0) * 60 + Math.min(59, parseInt(sec, 10) || 0))
    acao({ t: 'relogioDefinir', ms: total * 1000 })
    setEditando(null)
  }
  return (
    <div className="card space-y-2">
      <div className="flex items-center gap-3 flex-wrap relative">
        <span className={`text-4xl sm:text-5xl font-black tabular-nums cursor-pointer select-none touch-manipulation ${r.rodando ? 'text-green-400' : ''}`} style={{ fontFamily: "'Orbitron', monospace" }}
          title="Dois cliques para editar o tempo" onDoubleClick={() => setEditando(formatTime(Math.ceil(ms / 1000)))}>{formatarRelogio(ms)}</span>
        <button type="button" className={`btn ${r.rodando ? '' : 'btn-primary'} flex-1 min-w-[130px] text-lg py-3`} onClick={() => acao({ t: 'relogio', rodar: !r.rodando })} disabled={!r.rodando && ms <= 0}>
          {r.rodando ? '⏸ Pausar' : '▶ Iniciar'} <span className="hidden sm:inline text-[11px] font-normal opacity-70">(espaço)</span>
        </button>
        {editando !== null && (
          <ClockEditPopup
            value={editando}
            onChange={(v) => setEditando((prev) => (typeof v === 'function' ? v(prev ?? '00:00') : v))}
            maxSecs={maxSecs}
            onConfirm={salvar}
            onCancel={() => setEditando(null)}
          />
        )}
      </div>
      <div className="grid grid-cols-4 gap-1">
        {[-10_000, -1000, 1000, 10_000].map((d) => <button key={d} type="button" className="btn" onClick={() => acao({ t: 'relogioAjustar', ms: d })}>{d > 0 ? '+' : '−'}{Math.abs(d) / 1000}s</button>)}
      </div>
      <div className="flex items-center gap-2">
        <span className="rotulo">Dois cliques no relógio para editar o tempo</span>
        <label className="ml-auto flex items-center gap-1.5 text-xs font-bold" title="Mostrar o relógio no placar da transmissão"><input type="checkbox" checked={r.mostrar} onChange={(ev) => acao({ t: 'definir', parte: 'relogioCfg', valor: { mostrar: ev.target.checked } })} /> Mostrar</label>
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <label className="flex items-center gap-1.5 text-xs whitespace-nowrap">Cada período tem
          <input type="number" min={1} max={60} style={{ width: 56 }} className="campo" value={r.periodoMin} onChange={(ev) => acao({ t: 'definir', parte: 'relogioCfg', valor: { periodoMin: Number(ev.target.value) || 10 } })} /> min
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
