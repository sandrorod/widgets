// Lista as vozes de português (pt-BR/pt-PT) que o navegador expõe via Web
// Speech API — em Chrome/Edge isso normalmente inclui vozes neurais/online
// como "Google português do Brasil", bem mais naturais que a voz padrão.
export function listPtVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !window.speechSynthesis) return []
  return window.speechSynthesis.getVoices().filter(v => v.lang?.toLowerCase().startsWith('pt'))
}

export function findVoiceByName(name: string | null | undefined): SpeechSynthesisVoice | null {
  if (!name) return null
  return listPtVoices().find(v => v.name === name) ?? null
}

// Voz e velocidade padrão da leitura de comentários ao ativar o som.
// "Luciana" é a voz pt-BR da Apple (macOS/iOS; às vezes "Luciana (Enhanced)").
export const DEFAULT_TTS_VOICE = 'Luciana'
export const DEFAULT_TTS_RATE = 1.25

export function findLucianaVoice(): SpeechSynthesisVoice | null {
  return listPtVoices().find(v => /luciana/i.test(v.name)) ?? null
}

// Remove emojis do texto antes de ler em voz alta — senão o sintetizador
// lê o nome de cada emoji ("rosto chorando de rir") no meio do comentário.
export function stripEmojis(text: string): string {
  return text
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}
