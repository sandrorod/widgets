// Chat ao vivo e likes do YouTube, lidos pelo servidor (um só leitor, mesmo com o painel aberto em mais de uma
// janela). As chaves da YouTube Data API ficam em data/chaves.json e são usadas em rodízio: quando uma passa da
// cota (erro 403), tenta a próxima.
import { readFile, writeFile } from 'node:fs/promises'
import { extractVideoId } from '../src/lib/youtube'
import { replaceYoutubeEmojiCodes } from '../src/lib/youtubeEmoji'

export interface MensagemChat { id: string; author: string; avatar: string; text: string; publishedAt: string }

/** Explica em português os erros mais comuns que o Google devolve para uma chave. */
export function explicarErroChave(err: any): string {
  const motivo = String(err?.errors?.[0]?.reason ?? err?.status ?? '')
  const msg = String(err?.message ?? '')
  if (/keyInvalid|API_KEY_INVALID/i.test(motivo + msg) || /API key not valid/i.test(msg)) return 'O Google diz que essa chave não existe ou foi apagada. Confira se copiou a chave inteira.'
  if (/referer|referrer/i.test(msg)) return `A chave está restrita a sites (referenciadores HTTP) e o Google bloqueou o servidor do Widget. No Google Cloud › Credenciais, edite a chave e, em "Restrições de aplicativo", escolha "Nenhuma" (deixe só a restrição de API "YouTube Data API v3"). Detalhe: ${msg}`
  if (/ip address|IP/i.test(msg) && /block|not authorized|restrict/i.test(msg)) return `A chave está restrita a endereços IP e o IP do servidor não está na lista. No Google Cloud › Credenciais, ajuste as restrições de aplicativo. Detalhe: ${msg}`
  if (/accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(motivo + msg)) return 'A "YouTube Data API v3" não está ativada no projeto do Google Cloud dessa chave. Ative em APIs e serviços › Biblioteca › YouTube Data API v3.'
  if (/API_KEY_SERVICE_BLOCKED|blocked/i.test(motivo + msg)) return `A chave não tem permissão para a YouTube Data API (restrição de API). No Google Cloud › Credenciais, inclua "YouTube Data API v3" nas APIs permitidas da chave. Detalhe: ${msg}`
  return msg || 'O Google recusou a chave.'
}

/** Diz o que foi colado no lugar da chave, sem repetir o texto inteiro. */
function descreverTextoInvalido(t: string): string {
  const base = 'Isso não é uma chave de API do YouTube. A chave certa começa com "AIza" e tem 39 letras e números (Google Cloud › APIs e serviços › Credenciais › Chaves de API › Mostrar chave).'
  const recebido = `Recebi ${t.length} caracteres começando com "${t.slice(0, 6)}".`
  if (/[•*…]/.test(t)) return `${base} O texto colado está mascarado (tem • ou *): copie a chave completa no Google Cloud, não a versão cortada que aparece em outro painel. ${recebido}`
  if (/apps\.googleusercontent\.com/.test(t)) return `${base} O texto colado é um ID de cliente OAuth, não uma chave de API. ${recebido}`
  if (/^GOCSPX-/.test(t)) return `${base} O texto colado é a chave secreta de um cliente OAuth, não uma chave de API. ${recebido}`
  if (/^AIza/.test(t)) return `${base} Começa certo, mas tem ${t.length} caracteres em vez de 39: parece que a cópia pegou só um pedaço ou um caractere a mais.`
  const estranhos = [...new Set(t.replace(/[A-Za-z0-9_-]/g, ''))].slice(0, 5).join(' ')
  return `${base} ${recebido}${estranhos ? ` Tem caracteres que não existem numa chave: ${estranhos}` : ''}`
}

export class Chaves {
  private lista: string[] = []
  /** Endereço do painel, mandado como Referer nas chamadas ao Google (ajuda chaves restritas a sites). */
  referer = ''
  constructor(private arquivo: string) {}

  async carregar(): Promise<void> {
    try {
      const v = JSON.parse(await readFile(this.arquivo, 'utf8')) as unknown
      this.lista = Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string' && k.length > 10) : []
    } catch {
      this.lista = []
    }
  }

  private async salvar(): Promise<void> {
    await writeFile(this.arquivo, JSON.stringify(this.lista, null, 2))
  }

  /** Só o final de cada chave, para mostrar na tela. */
  mascaradas(): string[] {
    return this.lista.map((k) => `••••${k.slice(-4)}`)
  }

  private cabecalhos(): Record<string, string> {
    return this.referer ? { Referer: this.referer } : {}
  }

  /** Confere a chave no Google antes de guardar. Devolve um aviso quando ela vale mas está sem cota hoje. */
  async adicionar(k: string): Promise<string | null> {
    // Tira espaços, quebras de linha e caracteres invisíveis (comuns ao copiar pelo celular) e aspas em volta
    const texto = k.replace(/[\s\u200B-\u200D\u2060\uFEFF\u00AD]+/g, '').replace(/^["'`]+|["'`]+$/g, '')
    // Aceita a chave colada no meio de outro texto (ex.: "key=AIza…" ou um trecho de JSON)
    const key = texto.match(/AIza[0-9A-Za-z_-]{35}/)?.[0] ?? texto
    if (!/^[A-Za-z0-9_-]{30,60}$/.test(key)) throw new Error(descreverTextoInvalido(texto))
    if (this.lista.includes(key)) throw new Error(`Essa chave (final ${key.slice(-4)}) já está cadastrada.`)
    let aviso: string | null = null
    let data: any
    try {
      const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=id&id=jNQXAC9IVRw&key=${encodeURIComponent(key)}`, { headers: this.cabecalhos(), signal: AbortSignal.timeout(15_000) })
      data = await res.json()
    } catch (e) {
      throw new Error(`Não consegui falar com o Google para testar a chave (${e instanceof Error ? e.message : e}). Tente de novo.`)
    }
    if (data?.error) {
      const motivo = String(data.error.errors?.[0]?.reason ?? '')
      if (/quotaExceeded|dailyLimitExceeded|rateLimitExceeded/i.test(motivo)) aviso = `Chave final ${key.slice(-4)} adicionada, mas a cota dela de hoje já acabou: volta a funcionar amanhã.`
      else throw new Error(explicarErroChave(data.error))
    }
    this.lista.push(key)
    await this.salvar()
    return aviso
  }

  async remover(i: number): Promise<void> {
    this.lista.splice(i, 1)
    await this.salvar()
  }

  /** Chama a API tentando cada chave; a que funcionou vai para o começo da fila. */
  async buscar(montar: (key: string) => string): Promise<any> {
    if (this.lista.length === 0) throw new Error('Nenhuma chave do YouTube cadastrada. Adicione uma em "Chaves do YouTube".')
    let motivo = ''
    for (const key of [...this.lista]) {
      const res = await fetch(montar(key), { headers: this.cabecalhos(), signal: AbortSignal.timeout(15_000) })
      const data = (await res.json()) as any
      if (data.error?.code === 403) {
        motivo = explicarErroChave(data.error)
        // Esta passou da cota: vai para o fim da fila
        this.lista = [...this.lista.filter((k) => k !== key), key]
        continue
      }
      if (data.error) throw new Error(data.error.code === 400 ? explicarErroChave(data.error) : data.error.message)
      return data
    }
    throw new Error(`Todas as ${this.lista.length} chave(s) falharam. ${motivo}`)
  }
}

export interface EventosYoutube {
  mensagens: (m: MensagemChat[]) => void
  estatisticas: (s: { likes: number; espectadores: number | null }) => void
  estado: (s: { conectado: boolean; erro: string | null }) => void
}

export class LeitorYoutube {
  private chatId: string | null = null
  private videoId: string | null = null
  private pagina: string | null = null
  private vistos = new Set<string>()
  private timerChat: ReturnType<typeof setTimeout> | null = null
  private timerStats: ReturnType<typeof setInterval> | null = null
  /** Muda a cada conectar/desconectar: leituras antigas em andamento são descartadas */
  private vez = 0

  constructor(private chaves: Chaves, private ev: EventosYoutube) {}

  get ativo(): boolean { return this.chatId !== null }

  async conectar(url: string): Promise<void> {
    this.desconectar()
    const vez = ++this.vez
    const vid = extractVideoId(url)
    if (!vid) throw new Error('Link do YouTube inválido.')
    const data = await this.chaves.buscar((key) => `https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({ part: 'liveStreamingDetails,statistics', id: vid, key })}`)
    if (vez !== this.vez) return
    const item = data.items?.[0]
    const chatId = item?.liveStreamingDetails?.activeLiveChatId
    if (!chatId) throw new Error('Nenhum chat ao vivo encontrado. Verifique se a live está no ar.')
    this.chatId = chatId
    this.videoId = vid
    this.statsDe(item)
    this.ev.estado({ conectado: true, erro: null })
    void this.lerChat(vez)
    this.timerStats = setInterval(() => void this.lerStats(vez), 30_000)
  }

  desconectar(): void {
    this.vez++
    this.chatId = null
    this.videoId = null
    this.pagina = null
    this.vistos = new Set()
    if (this.timerChat) clearTimeout(this.timerChat)
    if (this.timerStats) clearInterval(this.timerStats)
    this.timerChat = null
    this.timerStats = null
  }

  private statsDe(item: any): void {
    const st = item?.statistics
    const v = item?.liveStreamingDetails?.concurrentViewers
    if (st) this.ev.estatisticas({ likes: parseInt(st.likeCount ?? '0', 10), espectadores: v != null ? parseInt(v, 10) : null })
  }

  private async lerStats(vez: number): Promise<void> {
    if (!this.videoId) return
    try {
      const vid = this.videoId
      const data = await this.chaves.buscar((key) => `https://www.googleapis.com/youtube/v3/videos?${new URLSearchParams({ part: 'liveStreamingDetails,statistics', id: vid, key })}`)
      if (vez === this.vez) this.statsDe(data.items?.[0])
    } catch { /* tenta de novo em 30 s */ }
  }

  private async lerChat(vez: number): Promise<void> {
    if (!this.chatId || vez !== this.vez) return
    let espera = 15_000
    try {
      const chatId = this.chatId
      const pagina = this.pagina
      const data = await this.chaves.buscar((key) => {
        const p = new URLSearchParams({ part: 'snippet,authorDetails', liveChatId: chatId, maxResults: '200', key })
        if (pagina) p.set('pageToken', pagina)
        return `https://www.googleapis.com/youtube/v3/liveChat/messages?${p}`
      })
      if (vez !== this.vez) return
      const novas: MensagemChat[] = (data.items ?? [])
        .filter((it: any) => !this.vistos.has(it.id))
        .map((it: any) => {
          this.vistos.add(it.id)
          return {
            id: it.id,
            author: it.authorDetails?.displayName ?? '',
            avatar: it.authorDetails?.profileImageUrl ?? '',
            text: replaceYoutubeEmojiCodes(it.snippet?.displayMessage ?? ''),
            publishedAt: it.snippet?.publishedAt ?? new Date().toISOString(),
          }
        })
      if (novas.length) this.ev.mensagens(novas)
      this.pagina = data.nextPageToken ?? null
      // O dobro do que a API sugere, no mínimo 15 s: poupa a cota diária das chaves
      espera = Math.max((data.pollingIntervalMillis ?? 5000) * 2, 15_000)
      this.ev.estado({ conectado: true, erro: null })
    } catch (e) {
      if (vez !== this.vez) return
      this.ev.estado({ conectado: true, erro: e instanceof Error ? e.message : String(e) })
      espera = 30_000
    }
    if (vez === this.vez) this.timerChat = setTimeout(() => void this.lerChat(vez), espera)
  }
}
