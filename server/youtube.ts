// Chat ao vivo e likes do YouTube, lidos pelo servidor (um só leitor, mesmo com o painel aberto em mais de uma
// janela). As chaves da YouTube Data API ficam em data/chaves.json e são usadas em rodízio: quando uma passa da
// cota (erro 403), tenta a próxima.
import { readFile, writeFile } from 'node:fs/promises'
import { extractVideoId } from '../src/lib/youtube'
import { replaceYoutubeEmojiCodes } from '../src/lib/youtubeEmoji'

export interface MensagemChat { id: string; author: string; avatar: string; text: string; publishedAt: string }

export class Chaves {
  private lista: string[] = []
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

  async adicionar(k: string): Promise<void> {
    const key = k.trim()
    if (!/^[A-Za-z0-9_-]{20,60}$/.test(key) || this.lista.includes(key)) throw new Error('Chave inválida ou já cadastrada.')
    this.lista.push(key)
    await this.salvar()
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
      const res = await fetch(montar(key), { signal: AbortSignal.timeout(15_000) })
      const data = (await res.json()) as any
      if (data.error?.code === 403) {
        motivo = data.error.message
        // Esta passou da cota: vai para o fim da fila
        this.lista = [...this.lista.filter((k) => k !== key), key]
        continue
      }
      if (data.error) throw new Error(data.error.message)
      return data
    }
    throw new Error(`Todas as ${this.lista.length} chave(s) falharam (provavelmente a cota diária acabou). ${motivo}`)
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
