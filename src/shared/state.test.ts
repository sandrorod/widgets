import { describe, expect, it } from 'vitest'
import { aplicar, barraNaTela, completar, estadoInicial, formatarRelogio, restante } from './state'

const T0 = 1_000_000

describe('lançamento do placar', () => {
  it('pontos, faltas e tempos não passam dos limites', () => {
    let s = estadoInicial(T0)
    s = aplicar(s, { t: 'pontos', lado: 'casa', n: 3 }, T0)
    s = aplicar(s, { t: 'pontos', lado: 'casa', n: -5 }, T0)
    expect(s.casa.pontos).toBe(0)
    for (let i = 0; i < 7; i++) s = aplicar(s, { t: 'faltas', lado: 'visitante', n: 1 }, T0)
    expect(s.visitante.faltas).toBe(5)
    s = aplicar(s, { t: 'tempos', lado: 'casa', n: -1 }, T0)
    expect(s.casa.tempos).toBe(0)
  })

  it('não muda o estado anterior', () => {
    const s = estadoInicial(T0)
    aplicar(s, { t: 'pontos', lado: 'casa', n: 2 }, T0)
    expect(s.casa.pontos).toBe(0)
  })

  it('relógio anda, pausa e volta de onde parou', () => {
    let s = estadoInicial(T0)
    s = aplicar(s, { t: 'relogio', rodar: true }, T0)
    expect(restante(s.relogio, T0 + 5000)).toBe(10 * 60_000 - 5000)
    s = aplicar(s, { t: 'relogio', rodar: false }, T0 + 5000)
    expect(restante(s.relogio, T0 + 60_000)).toBe(10 * 60_000 - 5000)
    s = aplicar(s, { t: 'relogioAjustar', ms: 10_000 }, T0 + 60_000)
    expect(restante(s.relogio, T0 + 61_000)).toBe(10 * 60_000 + 5000)
  })

  it('próximo período zera faltas e tempos e volta o relógio; prorrogação tem 5 min', () => {
    let s = estadoInicial(T0)
    s = aplicar(s, { t: 'faltas', lado: 'casa', n: 4 }, T0)
    s = aplicar(s, { t: 'tempos', lado: 'visitante', n: 2 }, T0)
    s = aplicar(s, { t: 'proximoPeriodo' }, T0)
    expect([s.periodo, s.casa.faltas, s.visitante.tempos, s.relogio.restanteMs]).toEqual([2, 0, 0, 10 * 60_000])
    s = { ...s, periodo: 4 }
    s = aplicar(s, { t: 'proximoPeriodo' }, T0)
    expect(s.relogio.restanteMs).toBe(5 * 60_000)
  })

  it('relógio: último minuto com décimos', () => {
    expect(formatarRelogio(10 * 60_000)).toBe('10:00')
    expect(formatarRelogio(61_000)).toBe('01:01')
    expect(formatarRelogio(9_450)).toBe('9.4')
    expect(formatarRelogio(0)).toBe('00:00')
  })

  it('mudar a formatação do comentário marca o disparo (a transmissão mostra a prévia)', () => {
    const s = aplicar(estadoInicial(T0), { t: 'definir', parte: 'comentario', valor: { cfg: { modelo: 'balao' } } }, T0 + 1)
    expect(s.comentario).toMatchObject({ modelo: 'balao', disparo: T0 + 1 })
  })

  it('arquivo salvo antigo ganha os campos novos e o relógio volta parado', () => {
    const salvo = { casa: { nome: 'Pinheiros', pontos: 40 }, relogio: { rodando: true, restanteMs: 60_000, desde: T0 } }
    const s = completar(salvo, T0 + 10_000)
    expect(s.casa).toMatchObject({ nome: 'Pinheiros', pontos: 40, faltas: 0 })
    expect(s.relogio).toMatchObject({ rodando: false, restanteMs: 50_000 })
    expect(s.pos.placar.visivel).toBe(true)
  })

  it('barra: desligada some; de tempos em tempos desce a cada N min por S s; Mostrar agora vale por S s', () => {
    const b = { ...estadoInicial(T0).barra, texto: 'FINAL', modo: 'intervalo' as const, aCadaMin: 2, duracaoSeg: 20, disparo: 0 }
    expect(barraNaTela(b, 120_000 * 10 + 5_000)).toBe(true)
    expect(barraNaTela(b, 120_000 * 10 + 25_000)).toBe(false)
    expect(barraNaTela({ ...b, disparo: 120_000 * 10 + 30_000 }, 120_000 * 10 + 45_000)).toBe(true)
    expect(barraNaTela({ ...b, modo: 'sempre' }, 120_000 * 10 + 25_000)).toBe(true)
    expect(barraNaTela({ ...b, modo: 'sempre', ativa: false }, 0)).toBe(false)
    expect(barraNaTela({ ...b, modo: 'sempre', texto: '  ' }, 0)).toBe(false)
  })
})
