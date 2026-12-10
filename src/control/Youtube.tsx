// Chat ao vivo do YouTube: conectar pelo link da live, clicar numa mensagem para mostrar na transmissão
// (20 s) ou fixar (fica até desafixar), e a leitura por voz. Também as chaves da YouTube Data API.
import { useEffect, useRef, useState } from 'react'
import type { Acao, Comentario, Estado } from '../shared/state'
import type { MensagemChat, Sync } from '../shared/useSync'
import { DEFAULT_TTS_RATE, DEFAULT_TTS_VOICE, findLucianaVoice, listPtVoices } from '../lib/ttsVoices'
import { Secao } from './ui'

const VELOCIDADES = [0.75, 1, 1.25, 1.5, 2]

function tempoAtras(iso: string, agora: number) {
  const s = Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 1000))
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}min` : `${Math.floor(s / 3600)}h`
}

const paraComentario = (m: MensagemChat): Comentario => ({ id: m.id, author: m.author, avatar: m.avatar, text: m.text })

export function Chaves({ sync }: { sync: Sync }) {
  const [nova, setNova] = useState('')
  const [testando, setTestando] = useState(false)
  const qtd = sync.chaves.length
  // Chave aceita: a lista cresce → limpa o campo. Recusada: chega um erro → mantém o texto para corrigir.
  const qtdAntes = useRef(qtd)
  useEffect(() => {
    if (qtd > qtdAntes.current && testando) { setNova(''); setTestando(false) }
    qtdAntes.current = qtd
  }, [qtd, testando])
  useEffect(() => { if (sync.erro) setTestando(false) }, [sync.erro])
  useEffect(() => { if (!testando) return; const t = setTimeout(() => setTestando(false), 20_000); return () => clearTimeout(t) }, [testando])
  const adicionar = () => { sync.limparErro(); setTestando(true); sync.enviar({ t: 'chave-add', chave: nova.trim() }) }
  return (
    <Secao titulo={`Chaves do YouTube (${sync.chaves.length})`}>
      <p className="rotulo">A leitura do chat usa a YouTube Data API. Com mais de uma chave, quando a cota diária de uma acaba, passa para a próxima.</p>
      {sync.chaves.map((k, i) => (
        <div key={i} className="flex items-center justify-between rounded-md border border-court-dark-border px-2 py-1 text-xs">
          <span className="font-mono">{k}</span>
          <button type="button" className="btn" onClick={() => sync.enviar({ t: 'chave-del', i })}>Remover</button>
        </div>
      ))}
      <div className="flex gap-2">
        <input className="campo font-mono" placeholder="Cole uma chave (AIza…)" value={nova} onChange={(e) => setNova(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && nova.trim() && !testando) adicionar() }} />
        <button type="button" className="btn btn-primary whitespace-nowrap" disabled={!nova.trim() || testando} onClick={adicionar}>{testando ? 'Testando…' : 'Adicionar'}</button>
      </div>
      {sync.erro && <p className="text-xs text-red-400">{sync.erro}</p>}
    </Secao>
  )
}

export default function Youtube({ e, sync, acao, agora }: { e: Estado; sync: Sync; acao: (a: Acao) => void; agora: number }) {
  const yt = e.youtube
  const [url, setUrl] = useState(yt.url)
  const [usados, setUsados] = useState<Set<string>>(() => new Set())
  const [vozes, setVozes] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => { setUrl(yt.url) }, [yt.url])
  useEffect(() => {
    if (!window.speechSynthesis) return
    const ler = () => setVozes(listPtVoices())
    ler()
    window.speechSynthesis.onvoiceschanged = ler
  }, [])

  const destaqueAtivo = yt.destaque && agora - yt.destaque.at < 20_000 ? yt.destaque : null
  const destacar = (m: MensagemChat) => {
    setUsados((u) => new Set(u).add(m.id))
    acao({ t: 'destacar', comentario: paraComentario(m) })
  }
  const ligarVoz = () => {
    if (!yt.voz.ligada && !yt.voz.nome) acao({ t: 'definir', parte: 'voz', valor: { ligada: true, nome: findLucianaVoice()?.name ?? DEFAULT_TTS_VOICE, velocidade: DEFAULT_TTS_RATE } })
    else acao({ t: 'definir', parte: 'voz', valor: { ligada: !yt.voz.ligada } })
  }

  return (
    <div className="card space-y-2 flex flex-col min-h-0">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-court-muted">Chat ao vivo — YouTube</span>
        {yt.conectado && !yt.erro && <span className="w-2 h-2 rounded-full bg-green-400" />}
        {yt.conectado && <span className="ml-auto text-xs text-court-muted">👍 {yt.likes.toLocaleString('pt-BR')}{yt.espectadores != null ? ` · 👤 ${yt.espectadores.toLocaleString('pt-BR')}` : ''} · 💬 {sync.chat.length}</span>}
      </div>
      <div className="flex gap-2">
        <input className="campo" placeholder="Cole o link da live do YouTube…" value={url} onChange={(ev) => setUrl(ev.target.value)} onKeyDown={(ev) => { if (ev.key === 'Enter' && url.trim()) sync.enviar({ t: 'yt-conectar', url }) }} />
        <button type="button" className="btn btn-primary" disabled={!url.trim()} onClick={() => sync.enviar({ t: 'yt-conectar', url })}>Conectar</button>
        {yt.url && <button type="button" className="btn" onClick={() => sync.enviar({ t: 'yt-desconectar' })}>✕</button>}
      </div>
      {yt.erro && <p className="text-xs text-red-400">{yt.erro}</p>}
      <div className="flex items-center gap-2 flex-wrap">
        <button type="button" className={`btn ${yt.voz.ligada ? 'btn-on' : ''}`} onClick={ligarVoz} title="Lê em voz alta, na transmissão, o comentário que você mostrar">{yt.voz.ligada ? '🔊 Voz ligada' : '🔇 Voz desligada'}</button>
        {yt.voz.ligada && (
          <>
            <select className="campo w-auto" value={yt.voz.velocidade} onChange={(ev) => acao({ t: 'definir', parte: 'voz', valor: { velocidade: Number(ev.target.value) } })}>
              {VELOCIDADES.map((v) => <option key={v} value={v}>{v}x</option>)}
            </select>
            <select className="campo flex-1 min-w-0" value={yt.voz.nome} onChange={(ev) => acao({ t: 'definir', parte: 'voz', valor: { nome: ev.target.value } })}>
              <option value="">Padrão do navegador</option>
              {yt.voz.nome && !vozes.some((v) => v.name === yt.voz.nome) && <option value={yt.voz.nome}>{yt.voz.nome}</option>}
              {vozes.map((v) => <option key={v.name} value={v.name}>{v.name}</option>)}
            </select>
          </>
        )}
      </div>
      {(yt.fixado || destaqueAtivo) && (
        <div className="space-y-1">
          {destaqueAtivo && (
            <div className="flex items-center gap-2 rounded-lg border border-yellow-400/70 bg-yellow-500/15 px-2 py-1.5 text-[11px]">
              <span className="flex-1 truncate"><b className="text-yellow-300">Na tela ({Math.ceil((20_000 - (agora - destaqueAtivo.at)) / 1000)} s):</b> {destaqueAtivo.author} — {destaqueAtivo.text}</span>
              <button type="button" className="btn" onClick={() => acao({ t: 'destacar', comentario: null })}>Tirar</button>
            </div>
          )}
          {yt.fixado && (
            <div className="flex items-center gap-2 rounded-lg border border-sky-400/60 bg-sky-500/10 px-2 py-1.5 text-[11px]">
              <span className="flex-1 truncate"><b className="text-sky-300">📌 Fixado:</b> {yt.fixado.author} — {yt.fixado.text}</span>
              <button type="button" className="btn" onClick={() => acao({ t: 'fixar', comentario: null })}>Desafixar</button>
            </div>
          )}
        </div>
      )}
      <p className="rotulo">Clique numa mensagem para mostrar na transmissão por 20 s · 📌 fixa até desafixar</p>
      <div className="space-y-1.5 overflow-y-auto pr-1 flex-1 min-h-[160px]">
        {sync.chat.length === 0 && <p className="rotulo py-6 text-center">{yt.conectado ? 'Aguardando mensagens…' : 'Conecte uma live para ver o chat aqui.'}</p>}
        {[...sync.chat].reverse().map((m) => (
          <div key={m.id} className="flex items-stretch gap-1">
            <button type="button" onClick={() => destacar(m)} className={`flex-1 min-w-0 flex gap-2.5 rounded-xl p-2 text-left border transition-colors ${
              destaqueAtivo?.id === m.id ? 'bg-yellow-500/30 border-yellow-400'
                : yt.fixado?.id === m.id ? 'bg-sky-500/15 border-sky-400/60'
                : usados.has(m.id) ? 'bg-yellow-500/10 border-yellow-500/40'
                : 'bg-court-dark border-transparent hover:border-court-dark-border'}`}>
              <img src={m.avatar} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2"><b className="text-xs text-court-orange truncate">{m.author}</b><span className="rotulo">{tempoAtras(m.publishedAt, agora)}</span></span>
                <span className="block text-xs leading-relaxed">{m.text}</span>
              </span>
            </button>
            <button type="button" title={yt.fixado?.id === m.id ? 'Desafixar' : 'Fixar na transmissão'} className={`btn w-9 ${yt.fixado?.id === m.id ? 'btn-on' : ''}`} onClick={() => acao({ t: 'fixar', comentario: yt.fixado?.id === m.id ? null : paraComentario(m) })}>📌</button>
          </div>
        ))}
      </div>
    </div>
  )
}
