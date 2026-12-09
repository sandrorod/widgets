// Popup "Editar tempo" do relógio (copiado do StatCourt): minutos e segundos com setas (segurar repete).
// Abre com dois cliques no relógio do painel, abaixo dele.
import { useEffect, useRef, type Dispatch, type ReactNode, type Ref, type SetStateAction } from 'react'
import { ChevronDown, ChevronUp, Timer, X } from 'lucide-react'

/** Segundos → "MM:SS" */
export function formatTime(s: number): string {
  const v = Math.max(0, Math.round(s))
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`
}

// Botão que repete enquanto é segurado: 1 passo no toque, depois de 0,4 s repete a cada 0,08 s
function RepeatButton({ onStep, className, title, children }: { onStep: () => void; className?: string; title?: string; children: ReactNode }) {
  const timers = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({})
  const stepRef = useRef(onStep)
  useEffect(() => { stepRef.current = onStep }, [onStep])
  const stop = () => {
    if (timers.current.t) clearTimeout(timers.current.t)
    if (timers.current.i) clearInterval(timers.current.i)
    timers.current = {}
  }
  useEffect(() => stop, [])
  return (
    <button
      type="button"
      title={title}
      className={className}
      onPointerDown={(e) => {
        e.preventDefault()
        stop()
        stepRef.current()
        timers.current.t = setTimeout(() => { timers.current.i = setInterval(() => stepRef.current(), 80) }, 400)
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

export default function ClockEditPopup({ value, onChange, maxSecs, onConfirm, onCancel, inputRef }: {
  /** Tempo em "MM:SS" */
  value: string
  onChange: Dispatch<SetStateAction<string>>
  /** Maior tempo aceito, em segundos (a duração do período) */
  maxSecs: number
  onConfirm: () => void
  onCancel: () => void
  inputRef?: Ref<HTMLInputElement>
}) {
    // Minutos e segundos separados, cada um com setas (segurar repete). O texto MM:SS é o valor que o Salvar grava.
    const [mmRaw = '', ssRaw = ''] = value.split(':')
    // Atualização pelo valor anterior: segurando a seta, cada repetição parte do resultado da anterior
    const bump = (delta: number) => onChange((prev) => {
      const [m = '0', sec = '0'] = prev.split(':')
      const base = (parseInt(m) || 0) * 60 + (parseInt(sec) || 0)
      return formatTime(Math.min(maxSecs, Math.max(0, base + delta)))
    })
    // Cores direto do tema (var(--…)) e não pelas classes text-court-*: com o relógio parado o cabeçalho fica
    // vermelho e troca essas classes por branco em tudo que está dentro dele — o popup ficaria ilegível.
    const muted = { color: 'var(--text-muted)' }
    const caixa = 'flex flex-col items-center rounded-xl border overflow-hidden'
    const seta = 'w-full h-9 flex items-center justify-center transition-colors select-none touch-none hover:bg-court-orange/15 active:bg-court-orange/25'
    const coluna = (label: string, valor: string, passo: number, onType: (v: string) => void, ref?: Ref<HTMLInputElement>) => (
      <div className="flex flex-col items-center gap-1.5">
        <div className={caixa} style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--bg-border)', width: '5.4rem' }}>
          <RepeatButton className={seta} onStep={() => bump(passo)} title={`Mais 1 ${label}`}>
            <ChevronUp size={22} style={{ color: '#F97316' }} />
          </RepeatButton>
          <input
            ref={ref}
            value={valor}
            inputMode="numeric"
            onChange={(e) => onType(e.target.value.replace(/\D/g, '').slice(0, 2))}
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onConfirm()
              if (e.key === 'Escape') onCancel()
              if (e.key === 'ArrowUp') { e.preventDefault(); bump(passo) }
              if (e.key === 'ArrowDown') { e.preventDefault(); bump(-passo) }
            }}
            className="w-full text-center text-[2.4rem] leading-none font-mono font-bold bg-transparent py-1.5 focus:outline-none border-y"
            style={{ color: 'var(--text)', borderColor: 'var(--bg-border)' }}
            aria-label={label}
          />
          <RepeatButton className={seta} onStep={() => bump(-passo)} title={`Menos 1 ${label}`}>
            <ChevronDown size={22} style={{ color: '#F97316' }} />
          </RepeatButton>
        </div>
        <span className="text-[0.7rem] font-semibold uppercase tracking-widest" style={muted}>{label === 'min' ? 'Minutos' : 'Segundos'}</span>
      </div>
    )
    return (
      <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-20 w-[22rem] max-w-[calc(100vw-1rem)] rounded-xl border shadow-2xl p-6 space-y-5"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--bg-border)' }}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: 'rgba(249,115,22,0.15)' }}>
            <Timer size={22} style={{ color: '#F97316' }} />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-[1.05rem] leading-tight" style={{ color: 'var(--text)' }}>Editar tempo</h2>
            <p className="text-[0.8rem]" style={muted}>Tempo restante do período</p>
          </div>
          <button type="button" onClick={() => onCancel()} className="p-1.5 rounded-lg transition-colors hover:bg-black/10" style={muted} title="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="flex items-start justify-center gap-3">
          {coluna('min', mmRaw, 60, (v) => onChange(`${v}:${ssRaw}`), inputRef)}
          <span className="text-[2.4rem] font-mono font-bold leading-none mt-[3.6rem]" style={{ color: 'var(--text)' }}>:</span>
          {coluna('seg', ssRaw, 1, (v) => onChange(`${mmRaw}:${v}`))}
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => onCancel()} className="btn flex-1 py-2.5 text-[1.05rem]">Cancelar</button>
          <button type="button" onClick={onConfirm} className="btn btn-primary flex-1 py-2.5 text-[1.05rem]">Salvar</button>
        </div>
      </div>
    )
}
