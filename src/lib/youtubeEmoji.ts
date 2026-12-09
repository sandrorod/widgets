import emojiData from 'unicode-emoji-json/data-by-emoji.json'

// A YouTube Data API devolve em snippet.displayMessage os emojis escolhidos
// pelo seletor do chat como shortcodes (":face-with-tears-of-joy:",
// ":red-heart:"), não como o caractere Unicode — o placar exibia o código cru.
// Os nomes seguem o nome CLDR do emoji com hífens, então montamos o mapa a
// partir do slug do unicode-emoji-json (underscore → hífen).
let emojiMap: Map<string, string> | null = null

// Emotes próprios do YouTube (sem equivalente Unicode) — mapeados para o
// emoji mais próximo para não sumirem da mensagem.
const YT_EMOTES: Record<string, string> = {
  'yt': '▶️',
  'oops': '😬',
  'buffering': '⏳',
  'stayhome': '🏠',
  'dothefive': '🖐️',
  'elbowbump': '💪',
  'goodvibes': '✨',
  'thanksdoc': '🩺',
  'videocall': '📹',
  'virtualhug': '🤗',
  'yougotthis': '💪',
  'sanitizer': '🧴',
  'takeout': '🥡',
  'hydrate': '💧',
  'chillwcat': '🐱',
  'chillwdog': '🐶',
  'elbowcough': '🤧',
  'learning': '📚',
  'washhands': '🧼',
  'socialdist': '↔️',
  'shelterin': '🏠',
  'hand-pink-waving': '👋',
  'face-blue-smiling': '😊',
  'face-red-heart-shape': '😍',
  'face-purple-crying': '😢',
  'face-blue-wide-eyes': '😮',
  'face-orange-frowning': '☹️',
  'face-fuchsia-wide-eyes': '😲',
  'face-green-smiling': '😄',
  'face-purple-wide-eyes': '😯',
  'face-blue-star-eyes': '🤩',
  'text-green-game-over': '🎮',
  'person-turqouise-waving': '👋',
  'hands-yellow-heart-red': '🫶',
}

function getEmojiMap() {
  if (!emojiMap) {
    emojiMap = new Map()
    for (const [emoji, info] of Object.entries(emojiData as Record<string, { slug: string }>)) {
      emojiMap.set(info.slug.replace(/_/g, '-'), emoji)
    }
    for (const [code, emoji] of Object.entries(YT_EMOTES)) emojiMap.set(code, emoji)
  }
  return emojiMap
}

// Troca ":shortcode:" pelo emoji. Shortcodes desconhecidos (emotes de membros
// do canal, que são imagens sem equivalente) são removidos em vez de aparecer
// como texto. Exige ao menos uma letra para não mexer em "10:20:30".
export function replaceYoutubeEmojiCodes(text: string): string {
  if (!text || !text.includes(':')) return text
  const map = getEmojiMap()
  return text
    .replace(/:([a-z0-9_-]*[a-z][a-z0-9_-]*):/gi, (_m, code: string) => {
      const key = code.toLowerCase().replace(/_/g, '-')
      return map.get(key) ?? ''
    })
    .replace(/ {2,}/g, ' ')
    .trim()
}
