// Extrai o ID de 11 caracteres de qualquer formato de link do YouTube
// (watch?v=, youtu.be/, live/, embed/, shorts/, m./music.) ou do ID puro.
// Compartilhado entre AoVivo (chat) e PlacarPublico (likes/espectadores) —
// antes o placar tinha uma regex própria que não aceitava youtube.com/live/,
// o formato padrão de link de transmissão, e os likes ficavam sempre em 0.
export function extractVideoId(input: string): string | null {
  const patterns = [
    /(?:m\.|music\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|live\/|shorts\/|v\/)([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ]
  for (const p of patterns) {
    const m = input.trim().match(p)
    if (m) return m[1]
  }
  return null
}
