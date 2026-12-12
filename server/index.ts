// Servidor local do Widget. Serve o painel (/) e a página da transmissão (/overlay), guarda o estado em
// data/state.json e avisa todas as telas abertas a cada mudança (WebSocket em /ws).
//   npm run dev  → modo de desenvolvimento (recarrega sozinho ao editar o código)
//   npm start    → monta e serve a versão final
import express from 'express'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { WebSocketServer, type WebSocket } from 'ws'
import { aplicar, completar, DESFAZIVEIS, type Acao, type Estado } from '../src/shared/state'
import { Chaves, LeitorYoutube, type MensagemChat } from './youtube'

const PORTA = Number(process.env.PORT ?? 5180)
const RAIZ = resolve(import.meta.dirname, '..')
const DADOS = join(RAIZ, 'data')
const ENVIOS = join(DADOS, 'envios')
const ARQ_ESTADO = join(DADOS, 'state.json')
const producao = process.env.NODE_ENV === 'production'
/** Com PAINEL_SENHA definida (no servidor da internet), o painel pede senha; a /overlay continua aberta, só para ver. */
const SENHA = process.env.PAINEL_SENHA ?? ''
const COOKIE = 'widget_painel'
const tokenPainel = SENHA ? createHmac('sha256', SENHA).update('widget-painel').digest('hex') : ''

function igual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}
function lerCookie(cabecalho: string | undefined, nome: string): string {
  for (const parte of (cabecalho ?? '').split(';')) {
    const [k, ...v] = parte.trim().split('=')
    if (k === nome) return decodeURIComponent(v.join('='))
  }
  return ''
}
/** Quem pode mexer: sem senha configurada, todos; com senha, só quem entrou no painel (cookie). */
function liberado(cookie: string | undefined): boolean {
  return !SENHA || igual(lerCookie(cookie, COOKIE), tokenPainel)
}

await mkdir(ENVIOS, { recursive: true })

let estado: Estado = completar(existsSync(ARQ_ESTADO) ? JSON.parse(await readFile(ARQ_ESTADO, 'utf8')) : null)
/** Estados anteriores do jogo, para o Desfazer (só pontos, faltas, tempos, período) */
const historico: { estado: Estado; mexeuNoRelogio: boolean }[] = []
/** Últimas mensagens do chat, para quem abrir o painel depois */
let chat: MensagemChat[] = []

let gravando: Promise<void> = Promise.resolve()
let gravarDepois: ReturnType<typeof setTimeout> | null = null
function gravar(): void {
  if (gravarDepois) clearTimeout(gravarDepois)
  gravarDepois = setTimeout(() => {
    const texto = JSON.stringify(estado, null, 2)
    gravando = gravando.then(async () => {
      await writeFile(`${ARQ_ESTADO}.tmp`, texto)
      await rename(`${ARQ_ESTADO}.tmp`, ARQ_ESTADO)
    }).catch((e) => console.error('Não consegui gravar o estado:', e))
  }, 300)
}

const app = express()
const http = createServer(app)
const wss = new WebSocketServer({ noServer: true })

function enviar(ws: WebSocket, msg: unknown): void {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg))
}
function todos(msg: unknown): void {
  for (const ws of wss.clients) enviar(ws, msg)
}
const msgEstado = () => ({ t: 'estado', estado, agora: Date.now(), podeDesfazer: historico.length > 0 })
function mudou(): void {
  todos(msgEstado())
  gravar()
}

const chaves = new Chaves(join(DADOS, 'chaves.json'))
await chaves.carregar()
const youtube = new LeitorYoutube(chaves, {
  mensagens: (m) => {
    chat = [...chat, ...m].slice(-500)
    todos({ t: 'chat', novas: m })
  },
  estatisticas: ({ likes, espectadores }) => {
    estado = { ...estado, youtube: { ...estado.youtube, likes, espectadores } }
    mudou()
  },
  estado: ({ conectado, erro }) => {
    if (estado.youtube.conectado === conectado && estado.youtube.erro === erro) return
    estado = { ...estado, youtube: { ...estado.youtube, conectado, erro } }
    mudou()
  },
})

async function conectarYoutube(url: string): Promise<void> {
  chat = []
  todos({ t: 'chat', reset: true, novas: [] })
  estado = { ...estado, youtube: { ...estado.youtube, url, conectado: false, erro: null } }
  mudou()
  try {
    await youtube.conectar(url)
  } catch (e) {
    estado = { ...estado, youtube: { ...estado.youtube, conectado: false, erro: e instanceof Error ? e.message : String(e) } }
    mudou()
  }
}

wss.on('connection', (ws, req: import('node:http').IncomingMessage) => {
  const podeMexer = liberado(req.headers.cookie)
  if (podeMexer && req.headers.host && !chaves.referer) {
    const proto = String(req.headers['x-forwarded-proto'] ?? '').split(',')[0] || 'http'
    chaves.referer = `${proto}://${req.headers.host}/`
  }
  enviar(ws, msgEstado())
  enviar(ws, { t: 'chat', reset: true, novas: chat })
  enviar(ws, { t: 'chaves', chaves: chaves.mascaradas() })
  ws.on('message', async (raw) => {
    let m: any
    try { m = JSON.parse(String(raw)) } catch { return }
    if (!podeMexer) {
      enviar(ws, { t: 'erro', texto: 'Sem permissão para mexer: recarregue o painel e entre com a senha.' })
      return
    }
    try {
      if (m.t === 'acao') {
        const a = m.acao as Acao
        if (a.t === 'desfazer') {
          const ultimo = historico.pop()
          if (!ultimo) return
          const antes = ultimo.estado
          // Desfaz só o jogo: aparência e YouTube ficam como estão agora; o relógio só volta se a ação mexeu nele
          estado = { ...estado, casa: antes.casa, visitante: antes.visitante, periodo: antes.periodo, ...(ultimo.mexeuNoRelogio ? { relogio: antes.relogio } : {}) }
        } else {
          if (DESFAZIVEIS.has(a.t)) historico.push({ estado, mexeuNoRelogio: a.t === 'proximoPeriodo' || a.t === 'zerarJogo' })
          if (historico.length > 100) historico.shift()
          estado = aplicar(estado, a, Date.now())
        }
        mudou()
      } else if (m.t === 'yt-conectar' && typeof m.url === 'string') {
        await conectarYoutube(m.url.trim())
      } else if (m.t === 'yt-desconectar') {
        youtube.desconectar()
        chat = []
        todos({ t: 'chat', reset: true, novas: [] })
        estado = { ...estado, youtube: { ...estado.youtube, url: '', conectado: false, erro: null, destaque: null, fixado: null } }
        mudou()
      } else if (m.t === 'chave-add' && typeof m.chave === 'string') {
        const aviso = await chaves.adicionar(m.chave)
        todos({ t: 'chaves', chaves: chaves.mascaradas() })
        if (aviso) enviar(ws, { t: 'erro', texto: aviso })
      } else if (m.t === 'chave-del' && Number.isInteger(m.i)) {
        await chaves.remover(m.i)
        todos({ t: 'chaves', chaves: chaves.mascaradas() })
      }
    } catch (e) {
      enviar(ws, { t: 'erro', texto: e instanceof Error ? e.message : String(e) })
    }
  })
})

// Relógio chegou a zero: para sozinho (o painel mostra "Iniciar" de novo)
setInterval(() => {
  const r = estado.relogio
  if (r.rodando && r.restanteMs - (Date.now() - r.desde) <= 0) {
    estado = { ...estado, relogio: { ...r, rodando: false, restanteMs: 0, desde: Date.now() } }
    mudou()
  }
}, 100)

http.on('upgrade', (req, socket, head) => {
  if (req.url !== '/ws') return
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req))
})

// Login do painel: tela própria com usuário e senha (a janela de senha do navegador não aparece dentro de apps como
// o Estúdio ao Vivo). Entrou: grava um cookie, que também libera o WebSocket. Ficam abertos só a página da
// transmissão e o que ela carrega (scripts, imagens, logos enviados).
/** Com PAINEL_USUARIO definido, o usuário também precisa bater; sem ele, vale qualquer usuário. */
const USUARIO = process.env.PAINEL_USUARIO ?? ''
const escapar = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
/** Volta só para um caminho do próprio site (nada de mandar para outro endereço depois do login). */
const destinoSeguro = (v: unknown) => (typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/entrar') ? v : '/')
function telaLogin(volta: string, erro = ''): string {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Widget · Entrar</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0f17;color:#e5e7eb;font:15px system-ui,-apple-system,sans-serif}
form{width:min(340px,90vw);background:#141a26;border:1px solid #263042;border-radius:12px;padding:24px;display:flex;flex-direction:column;gap:12px}
h1{margin:0 0 4px;font-size:18px}label{display:flex;flex-direction:column;gap:6px;font-size:13px;color:#9ca3af}
input{background:#0b0f17;border:1px solid #263042;border-radius:8px;padding:10px 12px;color:#e5e7eb;font-size:15px}input:focus{outline:none;border-color:#f97316}
button{margin-top:4px;background:#f97316;color:#111;border:0;border-radius:8px;padding:11px;font-weight:700;font-size:15px;cursor:pointer}
.erro{background:#3b1414;border:1px solid #7f1d1d;color:#fca5a5;border-radius:8px;padding:8px 10px;font-size:13px}
</style></head><body>
<form method="post" action="/entrar">
<h1>Widget · Entrar</h1>
${erro ? `<div class="erro" role="alert">${escapar(erro)}</div>` : ''}
<label>Usuário<input name="usuario" autocomplete="username" required autofocus></label>
<label>Senha<input name="senha" type="password" autocomplete="current-password" required></label>
<input type="hidden" name="volta" value="${escapar(volta)}">
<button type="submit">Entrar</button>
</form></body></html>`
}
const gravarCookie = (req: express.Request, res: express.Response) => {
  const seguro = req.secure || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE}=${tokenPainel}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000${seguro}`)
}
app.post('/entrar', express.urlencoded({ extended: false, limit: '10kb' }), (req, res) => {
  const { usuario = '', senha = '', volta } = (req.body ?? {}) as Record<string, string>
  const destino = destinoSeguro(volta)
  if (!SENHA) return res.redirect(303, destino)
  const usuarioOk = !USUARIO || igual(String(usuario).trim(), USUARIO)
  if (senha && igual(String(senha), SENHA) && usuarioOk) {
    gravarCookie(req, res)
    return res.redirect(303, destino)
  }
  res.status(401).type('html').send(telaLogin(destino, 'Usuário ou senha incorretos.'))
})
app.use((req, res, next) => {
  if (!SENHA) return next()
  const aberto = req.path === '/overlay' || req.path === '/overlay.html' || req.path.startsWith('/assets/') || req.path.startsWith('/envios/') || /\.(png|jpe?g|webp|svg|gif|ico|woff2?)$/i.test(req.path)
  if (aberto && req.method === 'GET') return next()
  if (liberado(req.headers.cookie)) return next()
  // Quem já usava usuário/senha do navegador (ex.: um atalho com eles no endereço) continua entrando.
  const [tipo, valor] = (req.headers.authorization ?? '').split(' ')
  const [u, ...resto] = tipo === 'Basic' && valor ? Buffer.from(valor, 'base64').toString().split(':') : ['']
  const senha = resto.join(':')
  if (senha && igual(senha, SENHA) && (!USUARIO || igual(u, USUARIO))) {
    gravarCookie(req, res)
    return next()
  }
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    res.status(401).type('html').send(telaLogin(destinoSeguro(req.originalUrl)))
    return
  }
  res.status(401).json({ erro: 'Entre no painel com usuário e senha.' })
})

// Imagens enviadas pelo painel (logos dos times e do canal)
const TIPOS: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'image/gif': 'gif' }
app.post('/api/enviar', express.raw({ type: Object.keys(TIPOS), limit: '8mb' }), async (req, res) => {
  const ext = TIPOS[req.headers['content-type'] ?? '']
  if (!ext || !Buffer.isBuffer(req.body) || req.body.length === 0) {
    res.status(400).json({ erro: 'Use uma imagem PNG, JPG, WEBP, SVG ou GIF (até 8 MB).' })
    return
  }
  const nome = `${randomUUID()}.${ext}`
  await writeFile(join(ENVIOS, nome), req.body)
  res.json({ url: `/envios/${nome}` })
})
app.use('/envios', express.static(ENVIOS, { maxAge: '30d', immutable: true }))

if (producao) {
  const dist = join(RAIZ, 'dist')
  app.get('/overlay', (_req, res) => res.sendFile(join(dist, 'overlay.html')))
  // Páginas de uma área só do painel (link copiado no painel): o mesmo index.html, que lê o caminho
  app.get(['/placar', '/configuracoes'], (_req, res) => res.sendFile(join(dist, 'index.html')))
  app.use(express.static(dist))
} else {
  const { createServer: viteServer } = await import('vite')
  const vite = await viteServer({ root: RAIZ, server: { middlewareMode: true, hmr: { server: http } }, appType: 'mpa' })
  app.use((req, _res, next) => {
    if (req.url === '/overlay' || req.url.startsWith('/overlay?')) req.url = req.url.replace('/overlay', '/overlay.html')
    else if (/^\/(placar|configuracoes)(\?|$)/.test(req.url)) req.url = req.url.replace(/^\/(placar|configuracoes)/, '/')
    next()
  })
  app.use(vite.middlewares)
}

http.listen(PORTA, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i!.address)
  console.log(`\nWidget no ar:`)
  console.log(`  Painel:         http://localhost:${PORTA}`)
  console.log(`  Transmissão:    http://localhost:${PORTA}/overlay   (fonte "Web" do Prism, 1920×1080)`)
  for (const ip of ips) console.log(`  Na rede:        http://${ip}:${PORTA}  ·  http://${ip}:${PORTA}/overlay`)
  console.log('')
  if (estado.youtube.url) void conectarYoutube(estado.youtube.url)
})
