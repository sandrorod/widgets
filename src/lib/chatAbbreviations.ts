// Expande abreviações comuns de chat (pt-BR) antes da leitura por voz do
// comentário do YouTube — sem isso o sintetizador soletra "hj", "vc", "tmj".
// Usado só na fala; o texto exibido no placar continua como foi escrito.

const ABBREVIATIONS: Record<string, string> = {
  hj: 'hoje',
  vc: 'você',
  vcs: 'vocês',
  voce: 'você',
  tb: 'também',
  tbm: 'também',
  tmb: 'também',
  q: 'que',
  pq: 'porque',
  pqp: 'nossa',
  oq: 'o que',
  n: 'não',
  ñ: 'não',
  nao: 'não',
  naum: 'não',
  s: 'sim',
  ss: 'sim sim',
  blz: 'beleza',
  vlw: 'valeu',
  vlws: 'valeu',
  obg: 'obrigado',
  obgd: 'obrigado',
  obgda: 'obrigada',
  msm: 'mesmo',
  mt: 'muito',
  mto: 'muito',
  mta: 'muita',
  mts: 'muitos',
  mtos: 'muitos',
  mtas: 'muitas',
  td: 'tudo',
  tds: 'todos',
  tdb: 'tudo bem',
  tmj: 'tamo junto',
  pfv: 'por favor',
  pfvr: 'por favor',
  pls: 'por favor',
  plz: 'por favor',
  qdo: 'quando',
  qnd: 'quando',
  qd: 'quando',
  qm: 'quem',
  qto: 'quanto',
  qnt: 'quanto',
  qts: 'quantos',
  cmg: 'comigo',
  ctg: 'contigo',
  dps: 'depois',
  dpois: 'depois',
  agr: 'agora',
  aq: 'aqui',
  aki: 'aqui',
  ae: 'aí',
  eh: 'é',
  ta: 'tá',
  to: 'tô',
  fds: 'fim de semana',
  sdd: 'saudade',
  sdds: 'saudades',
  bj: 'beijo',
  bjs: 'beijos',
  bjo: 'beijo',
  bjos: 'beijos',
  abs: 'abraço',
  abç: 'abraço',
  abçs: 'abraços',
  vdd: 'verdade',
  sla: 'sei lá',
  pdc: 'pode crer',
  tlg: 'tá ligado',
  tlgd: 'tá ligado',
  mds: 'meu Deus',
  ngm: 'ninguém',
  alg: 'alguém',
  cm: 'com',
  cmo: 'como',
  kd: 'cadê',
  cade: 'cadê',
  fzr: 'fazer',
  gnt: 'gente',
  ngc: 'negócio',
  sqn: 'só que não',
  dnv: 'de novo',
  fmz: 'firmeza',
  mlk: 'moleque',
  mn: 'mano',
  vms: 'vamos',
  p: 'pra',
  hr: 'hora',
  hrs: 'horas',
  min: 'minutos',
  seg: 'segundos',
  qlq: 'qualquer',
  qq: 'qualquer',
  vs: 'contra',
  x: 'contra',
  jg: 'jogo',
  jgs: 'jogos',
  tec: 'técnico',
  prof: 'professor',
  obs: 'observação',
  dms: 'demais',
  dmais: 'demais',
  rsrs: 'risos',
}

// "x" e "vs" só viram "contra" entre palavras (ex: "RM x Mogi"), não em
// placares como "10 x 8" — ali soa melhor "a".
const BETWEEN_NUMBERS = /(\d+)\s*[xX]\s*(\d+)/g

// "p/", "c/", "s/" → para, com, sem.
const SLASH_ABBR = /(?<![\p{L}\p{N}])([pcsPCS])\/(?![\p{L}\p{N}]*\/)/gu
const SLASH_WORDS: Record<string, string> = { p: 'para ', c: 'com ', s: 'sem ' }

// Risadas: kkkk, hahaha, hehe, rsrs, huahua…
const LAUGH = /^(k{2,}|(?:ha|ah){2,}h?|(?:he|eh){2,}h?|(?:rs){1,}|(?:hua|hue){2,}|(?:ks){2,})$/i

export function expandChatAbbreviations(text: string): string {
  return text
    .replace(SLASH_ABBR, (_m, l: string) => SLASH_WORDS[l.toLowerCase()])
    .replace(BETWEEN_NUMBERS, '$1 a $2')
    .replace(/[\p{L}\p{N}]+/gu, (word) => {
      if (LAUGH.test(word)) return 'risos'
      const expanded = ABBREVIATIONS[word.toLowerCase()]
      return expanded ?? word
    })
    .replace(/\brisos(\s+risos)+\b/g, 'risos')
    .replace(/\s{2,}/g, ' ')
}
