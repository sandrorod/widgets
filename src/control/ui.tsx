// Peças pequenas do painel: seção recolhível, campo de texto que não perde o cursor ao digitar, cor, deslizador.
import { useEffect, useRef, useState, type ReactNode } from 'react'

export function Secao({ titulo, children, aberta = false, extra }: { titulo: string; children: ReactNode; aberta?: boolean; extra?: ReactNode }) {
  const [open, setOpen] = useState(aberta)
  return (
    <div className="card">
      <div className="flex items-center gap-2">
        <button type="button" className="flex-1 flex items-center gap-2 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
          <span className="text-xs font-bold uppercase tracking-wider text-court-muted">{titulo}</span>
          <span className="ml-auto text-xs text-court-muted">{open ? '▲' : '▼'}</span>
        </button>
        {extra}
      </div>
      {open && <div className="mt-3 space-y-3">{children}</div>}
    </div>
  )
}

/** Texto que vai para o servidor 300 ms depois de parar de digitar (e não pula de volta enquanto se digita). */
export function Texto({ valor, onChange, placeholder, max, className = '', maiusculas }: { valor: string; onChange: (v: string) => void; placeholder?: string; max?: number; className?: string; maiusculas?: boolean }) {
  const [local, setLocal] = useState(valor)
  const editando = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => { if (!editando.current) setLocal(valor) }, [valor])
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  return (
    <input
      className={`campo ${maiusculas ? 'uppercase' : ''} ${className}`}
      value={local}
      maxLength={max}
      placeholder={placeholder}
      onFocus={() => { editando.current = true }}
      onBlur={() => { editando.current = false; if (timer.current) { clearTimeout(timer.current); timer.current = null } if (local !== valor) onChange(local) }}
      onChange={(e) => {
        const v = e.target.value
        setLocal(v)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => { timer.current = null; onChange(v) }, 300)
      }}
    />
  )
}

const hex6 = (v: string | null | undefined, padrao = '#000000') => {
  if (!v) return padrao
  if (/^#[0-9a-f]{6}$/i.test(v)) return v
  if (/^#[0-9a-f]{3}$/i.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
  return padrao
}

export function Cor({ rotulo, valor, onChange }: { rotulo: string; valor: string | null | undefined; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 rounded-md border border-court-dark-border px-2 py-1">
      <span className="rotulo">{rotulo}</span>
      <input type="color" value={hex6(valor)} onChange={(e) => onChange(e.target.value)} className="h-7 w-10 cursor-pointer bg-transparent shrink-0" />
    </label>
  )
}

export function Deslizar({ rotulo, valor, min, max, passo = 1, sufixo = '', onChange }: { rotulo: string; valor: number; min: number; max: number; passo?: number; sufixo?: string; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-2">
      <span className="rotulo w-20 shrink-0">{rotulo}</span>
      <input type="range" min={min} max={max} step={passo} value={valor} onChange={(e) => onChange(Number(e.target.value))} className="flex-1 accent-court-orange" />
      <span className="text-[11px] w-12 text-right tabular-nums">{Number.isInteger(valor) ? valor : valor.toFixed(2)}{sufixo}</span>
    </label>
  )
}

export function Escolha<T extends string>({ valor, opcoes, onChange }: { valor: T; opcoes: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1">
      {opcoes.map((o) => (
        <button key={o.id} type="button" className={`btn ${valor === o.id ? 'btn-on' : ''}`} aria-pressed={valor === o.id} onClick={() => onChange(o.id)}>{o.label}</button>
      ))}
    </div>
  )
}

/** Envia uma imagem ao servidor local e devolve o endereço dela. */
export async function enviarImagem(file: File): Promise<string> {
  const res = await fetch('/api/enviar', { method: 'POST', headers: { 'Content-Type': file.type }, body: file })
  const j = await res.json().catch(() => ({}))
  if (!res.ok || !j.url) throw new Error(j.erro ?? `Erro ${res.status} ao enviar a imagem.`)
  return j.url
}

export function Imagem({ rotulo, url, onChange }: { rotulo: string; url: string | null; onChange: (url: string | null) => void }) {
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  return (
    <div className="flex items-center gap-2">
      <div className="w-10 h-10 rounded-md border border-court-dark-border overflow-hidden flex items-center justify-center shrink-0" style={{ background: 'repeating-conic-gradient(#334155 0% 25%, #1e293b 0% 50%) 50% / 12px 12px' }}>
        {url && <img src={url} alt="" className="max-w-full max-h-full object-contain" />}
      </div>
      <label className="btn cursor-pointer">
        {enviando ? 'Enviando…' : rotulo}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          setErro(null)
          setEnviando(true)
          try { onChange(await enviarImagem(f)) } catch (err) { setErro(err instanceof Error ? err.message : String(err)) } finally { setEnviando(false) }
        }} />
      </label>
      {url && <button type="button" className="btn" onClick={() => onChange(null)}>Tirar</button>}
      {erro && <span className="text-[11px] text-red-400">{erro}</span>}
    </div>
  )
}
