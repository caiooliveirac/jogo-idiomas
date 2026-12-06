import { describe, expect, it } from 'vitest'
import { ELO_INTERVALOS, ELO_PISO, chavePalavra, diasEntre, eloDe, flagDeElo, normalizeEloHero, pontosDemonstrados, pontosDoElo, proximoElo, somarAoElo, type EloHero } from './elos.ts'
import { choose, has, newGame, openDialogNode, sayFree, step, visibleChoices } from './game.ts'
import { activeInterior, enterInterior, executeInteriorAction, interiorNpcPosition, nearbyInteriorAction } from './interiores.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { emptyLangProfile, migrate, saveV } from './pedagogia.ts'
import { normalizeHero } from './rpg.ts'
import { renderCadernoHtml } from '../ui/ficha.ts'

describe('elos e medalhas (specs/elos-e-conquistas.md)', () => {
  it('elo por pontos de evidência, do Ferro ao Desafiante, com o próximo marco', () => {
    expect(eloDe(0)).toBe('ferro')
    expect(eloDe(ELO_PISO.prata)).toBe('prata')
    expect(eloDe(ELO_PISO.desafiante + 50)).toBe('desafiante')
    expect(proximoElo(9)).toEqual({ elo: 'ouro', faltam: 6 })
    expect(proximoElo(500)).toBeNull()
  })

  it('flags virtuais: elo acumulado por idioma e medalha na coleção', () => {
    const profile = { de: { ...emptyLangProfile(), leitura: { demonstrado: 5, exposicao: 9, ultimo: 0 }, fala: { demonstrado: 4, exposicao: 4, ultimo: 0 } } }
    const hero = { collection: ['medalha-du', 'elo-de-bronze'] }
    // Confirmado (troféu) manda nas flags de tier; a evidência a mais vira `pronto` (há prova esperando).
    expect(flagDeElo({ profile, hero }, 'elo:de:bronze')).toBe(true)
    expect(flagDeElo({ profile, hero }, 'elo:de:prata')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'elo:de:pronto')).toBe(true)
    expect(flagDeElo({ profile, hero: { collection: ['elo-de-bronze', 'elo-de-prata'] } }, 'elo:de:pronto')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'elo:fr:bronze')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'medalha:du')).toBe(true)
    expect(flagDeElo({ profile, hero }, 'medalha:rhein')).toBe(false)
    expect(flagDeElo({ profile, hero }, 'pao:boato')).toBeUndefined()
  })

  it('medalha chega de surpresa quando o feito acontece, e o caderno mostra elo e medalhas', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.flags.push('joris:abschied', 'ana:c1', 'ana:weg')
    const ana = freiburg.npcs.find(n => n.id === 'ana')!
    g.state.player = { x: ana.at.x + 1, z: ana.at.z }
    for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
    expect(g.state.node).toBe('ana_c2')
    expect(g.state.hero.collection).not.toContain('medalha-gastgeber')
    choose(g, visibleChoices(g).find(c => c.de.startsWith('Wer ins Bächle'))!)
    expect(g.state.hero.collection).toContain('medalha-gastgeber')
    expect(g.state.events.some(e => e.kind === 'collect' && e.text.includes('Gastgeber'))).toBe(true)
    const html = renderCadernoHtml(g)
    expect(html).toContain('Elo de alemão: Ferro')
    expect(html).toContain('Gastgeber')
    expect(html).not.toContain('Das Du') // medalha ainda não ganha nunca aparece
  })

  it('o elo sobe só com evidência própria e avisa quando muda', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.profile.de = { ...emptyLangProfile(), leitura: { demonstrado: 2.95, exposicao: 3, ultimo: 0 } }
    const hug = freiburg.npcs.find(n => n.id === 'hug')!
    g.state.player = { x: hug.at.x + 1, z: hug.at.z }
    for (let i = 0; i < 5 && !g.state.node; i++) step(g, 1 / 30)
    const antes = eloDe(2.95)
    expect(g.state.node).toBe('hug_oi') // cena com desafio: só ela gera evidência
    sayFree(g, 'Ich möchte eine Brezel.', 'escrita')
    const depois = eloDe(Object.values(g.state.profile.de).reduce((a, s) => a + s.demonstrado, 0))
    expect(antes).toBe('ferro')
    expect(depois).toBe('bronze') // dizer o pedido com as próprias palavras, sem ajuda, é evidência demonstrada
    // A evidência chegou a Bronze; a confirmação é uma cena com a Frau Hug.
    expect(g.state.events.some(e => e.kind === 'level' && e.text === 'Seu alemão chegou a Bronze: prova com Frau Hug, no balcão da padaria.')).toBe(true)
    expect(has(g.state, 'elo:de:bronze')).toBe(false)
    expect(has(g.state, 'elo:de:pronto')).toBe(true)
  })

  it('elogio dos moradores acompanha o elo: a Hug fala de acordo com o elo atual', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.profile.de = { ...emptyLangProfile(), leitura: { demonstrado: 9, exposicao: 9, ultimo: 0 } }
    g.state.hero.collection.push('elo-de-bronze', 'elo-de-prata')
    const falas = freiburg.dialog.A2.hug_dia.lines.filter(l => l.if && has(g.state, l.if) && String(l.if).includes('elo:'))
    expect(falas.map(l => l.de)).toEqual(['Sie sprechen schon richtig gut Deutsch!'])
  })

  it('prova de elo no balcão: errar dá pista e não rebaixa; acertar confirma um tier com troféu', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 9, 9, 0).getTime() }, rpg)
    g.state.flags.push('padaria')
    g.state.profile.de = { ...emptyLangProfile(), fala: { demonstrado: 9, exposicao: 9, ultimo: 0 } } // evidência de Prata
    enterInterior(g, 'padaria-hug')
    const hug = activeInterior(g)!.npcs.find(n => n.id === 'hug')!
    const p = interiorNpcPosition(hug, g.state.hugWork).pos
    g.state.player = { x: p.x, z: p.z + 0.8 }
    executeInteriorAction(g, nearbyInteriorAction(g)!, { openDialog: r => { openDialogNode(g, r.node, r.speakerId) }, openOrder: () => {}, openInspect: () => {}, exit: () => {} })
    expect(g.state.node).toBe('hug_prova')
    choose(g, visibleChoices(g).find(c => c.de === 'Zwei Euro.')!)
    expect(g.state.node).toBe('hug_prova') // errou: pista, nada perdido
    expect(g.state.hero.collection).not.toContain('elo-de-bronze')
    choose(g, visibleChoices(g).find(c => c.de === 'Ein Euro zehn.')!)
    expect(g.state.hero.collection).toContain('elo-de-bronze')
    expect(g.state.events.some(e => e.text === 'Elo de alemão: Bronze!')).toBe(true)
    expect(has(g.state, 'elo:de:pronto')).toBe(true) // Prata ainda espera: outra prova, outro dia
    expect(renderCadernoHtml(g)).toContain('prova para Prata')
  })

  it('repetir o ritual no mesmo dia real não infla o elo; outro dia, a mesma cena volta a contar', () => {
    const hero: { elo?: { pontos: Record<string, number>; dia?: string; cenas?: string[] } } = {}
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-07', 4)).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(5) // começa de onde o perfil estava (4) + 1
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-07', 5)).toBe(false) // mesma cena, mesmo dia
    expect(somarAoElo(hero, 'de', 'selin_dia', 1, '2026-12-07', 5)).toBe(true) // outra cena conta
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-08', 6)).toBe(true) // dia seguinte
    expect(pontosDoElo({ hero }, 'de')).toBe(7)
    expect(pontosDoElo({ hero }, 'fr')).toBe(0)
  })

  it('intervalo crescente: o ritual em 5 dias seguidos soma no máximo 3 vezes; em 8 dias não chega a Prata', () => {
    const hero: { elo?: EloHero } = {}
    const somou: number[] = []
    for (let d = 0; d < 8; d++) {
      const dia = `2026-12-${String(7 + d).padStart(2, '0')}`
      if (somarAoElo(hero, 'de', 'hug_dia', 1, dia, 0, ['de:brezel'])) somou.push(d)
      if (d === 4) expect(somou).toEqual([0, 1, 4]) // dia 0, +1 dia, +3 dias
    }
    expect(somou).toEqual([0, 1, 4]) // o próximo só depois de mais 7 dias
    expect(pontosDoElo({ hero }, 'de')).toBe(3)
    expect(eloDe(pontosDoElo({ hero }, 'de'))).toBe('bronze')
    expect(hero.elo!.historico!['de:hug_dia']).toEqual({ dia: '2026-12-11', vezes: 3 })
  })

  it('sequência completa: 1, 3, 7 e 14 dias; antes do prazo não conta, no prazo conta', () => {
    expect([...ELO_INTERVALOS]).toEqual([1, 3, 7, 14])
    const hero: { elo?: EloHero } = {}
    const base = Date.UTC(2026, 0, 1)
    const dia = (n: number) => new Date(base + n * 86_400_000).toISOString().slice(0, 10)
    let d = 0
    expect(somarAoElo(hero, 'de', 'meier_dia', 1, dia(d), 0)).toBe(true)
    for (const espera of [1, 3, 7, 14, 14, 14]) {
      if (espera > 1) expect(somarAoElo(hero, 'de', 'meier_dia', 1, dia(d + espera - 1), 0)).toBe(false)
      d += espera
      expect(somarAoElo(hero, 'de', 'meier_dia', 1, dia(d), 0)).toBe(true)
      expect(somarAoElo(hero, 'de', 'meier_dia', 1, dia(d), 0)).toBe(false) // mesmo dia nunca
    }
    expect(pontosDoElo({ hero }, 'de')).toBe(7)
    // Relógio atrasado (dia anterior ao último) nunca cumpre intervalo.
    expect(somarAoElo(hero, 'de', 'meier_dia', 1, dia(0), 0)).toBe(false)
    // Atravessa horário de verão e virada de mês sem erro de um dia.
    expect(diasEntre('2026-03-28', '2026-03-29')).toBe(1)
    expect(diasEntre('2026-10-24', '2026-10-31')).toBe(7)
    expect(diasEntre('2026-12-31', '2027-01-14')).toBe(14)
  })

  it('cena diferente no mesmo dia soma; palavra-alvo nova soma uma vez e repeti-la no dia seguinte não conta', () => {
    const hero: { elo?: EloHero } = {}
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-07', 0, ['die Brezel'])).toBe(true)
    expect(somarAoElo(hero, 'de', 'selin_dia', 1, '2026-12-07', 0, ['de:kuchen'])).toBe(true)
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-08', 0, ['brezel'])).toBe(true) // +1 dia: intervalo cumprido
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-09', 0, ['de:brezel'])).toBe(false) // falta chegar a 3 dias
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-09', 0, ['der Nusszopf'])).toBe(true) // palavra-alvo nova
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-09', 0, ['nusszopf'])).toBe(false) // já não é nova
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-10', 0, ['de:nusszopf'])).toBe(false) // nem no dia seguinte
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-11', 0, ['de:nusszopf'])).toBe(true) // 3 dias depois da última volta
    expect(pontosDoElo({ hero }, 'de')).toBe(5)
    expect(hero.elo!.palavras).toEqual(['de:brezel', 'de:kuchen', 'de:nusszopf'])
    // A mesma palavra em outro idioma é outra palavra.
    expect(chavePalavra('de', 'der Nusszopf')).toBe('de:nusszopf')
    expect(chavePalavra('fr', 'de:nusszopf')).toBe('fr:de:nusszopf')
    expect(somarAoElo(hero, 'de', 'hug_dia', 0, '2026-12-30', 0)).toBe(false) // sem evidência nada soma
  })

  it('percurso real: hug_dia em 5 dias seguidos soma no máximo 3 no elo; o perfil continua registrando', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 7, 9, 0).getTime() }, rpg)
    const elo = () => pontosDoElo(g.state, 'de')
    const perfil = () => pontosDemonstrados(g.state.profile, 'de')
    const dia = (n: number) => { g.state.clockBase = new Date(2026, 11, 7 + n, 9, 0).getTime() - Math.round(g.state.t * 1000) }
    const ganhos: number[] = []
    const perfilGanhos: number[] = []
    for (let n = 0; n < 5; n++) {
      dia(n)
      const [e0, p0] = [elo(), perfil()]
      expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
      expect(sayFree(g, 'Wie immer, bitte.', 'escrita')).not.toBeNull()
      ganhos.push(elo() - e0)
      perfilGanhos.push(perfil() - p0)
    }
    expect(perfilGanhos.every(x => x > 0)).toBe(true) // exposição e demonstração seguem no perfil
    expect(ganhos.map(x => x > 0)).toEqual([true, true, false, false, true])
    expect(elo()).toBeLessThan(perfil())
    // Dia 5 (dentro dos 7 dias de espera): a mesma frase não conta, o Nusszopf (palavra-alvo nova) conta.
    dia(5)
    openDialogNode(g, 'hug_dia', 'hug')
    let e0 = elo()
    sayFree(g, 'Wie immer, bitte.', 'escrita')
    expect(elo()).toBe(e0)
    openDialogNode(g, 'hug_dia', 'hug')
    e0 = elo()
    sayFree(g, 'Ich nehme einen Nusszopf.', 'escrita')
    expect(elo()).toBeGreaterThan(e0)
    expect(g.state.hero.elo!.palavras).toContain('de:nusszopf')
    dia(6)
    openDialogNode(g, 'hug_dia', 'hug')
    e0 = elo()
    sayFree(g, 'Ich nehme einen Nusszopf.', 'escrita')
    expect(elo()).toBe(e0) // a palavra já não é nova
  })

  it('percurso real: hug_ohne não repete no mesmo dia e, entre dias, só volta a contar no intervalo', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: new Date(2026, 11, 7, 10, 0).getTime() }, rpg)
    const ganho = (n: number) => {
      g.state.clockBase = new Date(2026, 11, 7 + n, 10, 0).getTime() - Math.round(g.state.t * 1000)
      g.state.rev = undefined
      openDialogNode(g, 'hug_dia', 'hug')
      choose(g, visibleChoices(g).find(c => c.next === 'hug_ohne')!)
      expect(g.state.node).toBe('hug_ohne')
      const e0 = pontosDoElo(g.state, 'de')
      sayFree(g, 'Eine Tüte, bitte.', 'fala')
      return pontosDoElo(g.state, 'de') - e0
    }
    expect(ganho(0)).toBe(2) // fala + a palavra lembrada sem a tela
    expect(ganho(0)).toBe(0) // mesmo dia
    expect(ganho(1)).toBeGreaterThan(0) // +1 dia
    expect(ganho(2)).toBe(0) // falta chegar a 3 dias
  })

  it('saves antigos, do PR #197 e novos carregam sem perder pontos nem rebaixar ninguém', () => {
    const profile = { de: { ...emptyLangProfile(), fala: { demonstrado: 9, exposicao: 9, ultimo: 0 } } }
    // Pré-PR #197: sem hero.elo, o elo vem do perfil (Prata) e nada é rebaixado.
    const antigo = migrate(JSON.parse(saveV({ level: 'A2', flags: [], profile, hero: normalizeHero({ collection: ['elo-de-bronze'] }) } as never)))
    expect(antigo.hero?.elo).toBeUndefined()
    expect(eloDe(pontosDoElo({ profile: antigo.profile, hero: antigo.hero }, 'de'))).toBe('prata')
    // PR #197: { pontos, dia, cenas } vira histórico; o bloqueio do dia continua, o dia seguinte conta.
    const pr197 = { pontos: { de: 12 }, dia: '2026-12-07', cenas: ['de:hug_dia', 'de:selin_dia'] }
    const h197 = migrate(JSON.parse(saveV({ level: 'A2', flags: [], profile, hero: { ...normalizeHero(undefined), elo: pr197 } } as never))).hero!
    expect(h197.elo).toEqual({ pontos: { de: 12 }, historico: { 'de:hug_dia': { dia: '2026-12-07', vezes: 1 }, 'de:selin_dia': { dia: '2026-12-07', vezes: 1 } } })
    expect(somarAoElo(h197, 'de', 'hug_dia', 1, '2026-12-07', 0)).toBe(false)
    expect(somarAoElo(h197, 'de', 'hug_dia', 1, '2026-12-08', 0)).toBe(true)
    expect(h197.elo!.pontos.de).toBe(13)
    // somarAoElo também migra um elo do PR #197 que ainda não passou pelo normalizeHero.
    const cru: { elo?: EloHero } = { elo: { pontos: { de: 4 }, dia: '2026-12-07', cenas: ['de:hug_dia'] } }
    expect(somarAoElo(cru, 'de', 'hug_dia', 1, '2026-12-07', 0)).toBe(false)
    expect(cru.elo).toEqual({ pontos: { de: 4 }, historico: { 'de:hug_dia': { dia: '2026-12-07', vezes: 1 } } })
    // Novo: histórico (inclusive `ultimo`) e palavras sobrevivem ao save, clonados profundamente (sem referência compartilhada).
    const novo: EloHero = {
      pontos: { de: 20 },
      historico: { 'de:hug_dia': { dia: '2026-12-01', vezes: 3, ultimo: '2026-12-03' } },
      palavras: ['de:brezel'],
    }
    const hn = migrate(JSON.parse(saveV({ level: 'A2', flags: [], profile, hero: { ...normalizeHero(undefined), elo: novo } } as never))).hero!
    expect(hn.elo).toEqual(novo)
    const clone = normalizeHero({ elo: novo })
    expect(clone.elo).toEqual(novo)
    expect(clone.elo).not.toBe(novo)
    expect(clone.elo!.pontos).not.toBe(novo.pontos)
    expect(clone.elo!.historico).not.toBe(novo.historico)
    expect(clone.elo!.historico!['de:hug_dia']).not.toBe(novo.historico!['de:hug_dia'])
    expect(clone.elo!.palavras).not.toBe(novo.palavras)
    novo.pontos.de = 0
    novo.historico!['de:hug_dia'].vezes = 99
    novo.palavras!.push('de:käse')
    expect(clone.elo!.pontos.de).toBe(20)
    expect(clone.elo!.historico!['de:hug_dia'].vezes).toBe(3)
    expect(clone.elo!.palavras).toEqual(['de:brezel'])
    // Lixo e entradas corrompidas/parciais no save são descartados sem erro nem rebaixamento.
    expect(normalizeEloHero({
      pontos: { de: 'x', fr: 3, en: -5, es: NaN, it: Infinity, '': 9 },
      historico: {
        a: null,
        b: { dia: 'ontem' },
        c: { dia: '2026-02-30', vezes: 2 },
        d: { dia: '2026-12-07', vezes: 0, ultimo: '2026-12-05' },
        e: { dia: '2026-12-07', vezes: 2.8, ultimo: '2026-12-09' },
      },
      palavras: [1, ':', 'de:', ':brezel', 'DE:der Nusszopf', 'de:nusszopf', 'de:tüte'],
    })).toEqual({
      pontos: { fr: 3 },
      historico: {
        d: { dia: '2026-12-07', vezes: 1 },
        e: { dia: '2026-12-07', vezes: 2, ultimo: '2026-12-09' },
      },
      palavras: ['de:nusszopf', 'de:tüte'],
    })
    expect(normalizeEloHero(null)).toBeUndefined()
    expect(normalizeEloHero([])).toBeUndefined()
    // Pontos ausentes após descartar lixo caem no fallback do perfil (nunca rebaixa).
    const corrompido = migrate(JSON.parse(saveV({
      level: 'A2', flags: [], profile,
      hero: { ...normalizeHero(undefined), elo: { pontos: { de: -10 } } },
    } as never)))
    expect(eloDe(pontosDoElo({ profile: corrompido.profile, hero: corrompido.hero }, 'de'))).toBe('prata')
  })

  it('mesmo dia real e relógio atrasado nunca somam na mesma cena, mesmo com palavra-alvo nova', () => {
    const hero: { elo?: EloHero } = {}
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-07', 0, ['die Brezel'])).toBe(true)
    // Mesmo dia com palavra-alvo nova: bloqueado (máx. 1×/dia por cena) e não consome a palavra nova.
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-07', 1, ['der Nusszopf'])).toBe(false)
    expect(hero.elo!.palavras).toEqual(['de:brezel'])
    // Dia seguinte (+1): intervalo cumprido.
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-08', 1, ['brezel'])).toBe(true)
    // Dia 2 (cooldown de 3 dias): palavra nova conta 1 vez (variações de artigo/caixa normalizam).
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-09', 2, ['der Nusszopf'])).toBe(true)
    // Mesmo dia 2: repetir a palavra (com outra caixa/artigo) ou tentar OUTRA palavra nova na mesma cena não conta.
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-09', 3, ['Nusszopf'])).toBe(false)
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-09', 3, ['de:nusszopf'])).toBe(false)
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-09', 3, ['die Tüte'])).toBe(false)
    expect(hero.elo!.palavras).not.toContain('de:tüte')
    // Relógio atrasado (anterior ao último dia ou à base do intervalo) nunca soma, mesmo com palavra nova.
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-08', 3, ['die Laugenstange'])).toBe(false)
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-05', 3, ['die Laugenstange'])).toBe(false)
    expect(hero.elo!.palavras).not.toContain('de:laugenstange')
    // Dia 3 (ainda em cooldown de 3 dias): a palavra preservada ('die Tüte') conta 1 vez em outro dia.
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-10', 3, ['die Tüte'])).toBe(true)
    // Dia 4 (+3 dias de 2026-12-08): intervalo cumprido normalmente, limpa `ultimo`.
    expect(somarAoElo(hero, 'de', 'hug_dia', 1, '2026-12-11', 4, ['de:brezel'])).toBe(true)
    expect(hero.elo!.historico!['de:hug_dia']).toEqual({ dia: '2026-12-11', vezes: 3 })
    expect(pontosDoElo({ hero }, 'de')).toBe(5)
  })

  it('datas inválidas, ano bissexto, DST, valores não finitos e isolamento entre idiomas (de vs fr)', () => {
    // Datas impossíveis nunca sofrem overflow silencioso em Date.UTC.
    for (const ruim of ['2026-02-29', '2026-02-30', '2026-04-31', '2026-13-01', '2026-00-10', 'ontem', '']) {
      expect(diasEntre('2026-02-28', ruim)).toBeNaN()
      expect(diasEntre(ruim, '2026-03-02')).toBeNaN()
    }
    // Bissexto, virada de mês/ano e horário de verão (Europa e Américas).
    expect(diasEntre('2024-02-28', '2024-02-29')).toBe(1)
    expect(diasEntre('2024-02-29', '2024-03-01')).toBe(1)
    expect(diasEntre('2026-01-31', '2026-02-01')).toBe(1)
    expect(diasEntre('2026-12-31', '2027-01-01')).toBe(1)
    expect(diasEntre('2026-03-07', '2026-03-09')).toBe(2)
    expect(diasEntre('2026-10-25', '2026-10-26')).toBe(1)
    // somarAoElo rejeita datas inválidas e deltas não finitos sem criar nem corromper o elo.
    const limpo: { elo?: EloHero } = {}
    expect(somarAoElo(limpo, 'de', 'hug_dia', 1, '2026-02-30', 0, ['der Nusszopf'])).toBe(false)
    expect(somarAoElo(limpo, 'de', 'hug_dia', 1, 'invalido', 0, ['der Nusszopf'])).toBe(false)
    expect(somarAoElo(limpo, 'de', 'hug_dia', Infinity, '2026-12-07', 0)).toBe(false)
    expect(somarAoElo(limpo, 'de', 'hug_dia', NaN, '2026-12-07', 0)).toBe(false)
    expect(somarAoElo(limpo, '', 'hug_dia', 1, '2026-12-07', 0)).toBe(false)
    expect(limpo.elo).toBeUndefined()
    // Cena existente também bloqueia data inválida mesmo com palavra-alvo nova.
    expect(somarAoElo(limpo, 'de', 'hug_dia', 1, '2026-12-07', 0, ['die Brezel'])).toBe(true)
    expect(somarAoElo(limpo, 'de', 'hug_dia', 1, '2026-02-30', 1, ['der Nusszopf'])).toBe(false)
    expect(pontosDoElo({ hero: limpo }, 'de')).toBe(1)
    // Isolamento total entre idiomas (`de` vs `fr`): mesma cena e mesma palavra não interferem.
    const multi: { elo?: EloHero } = {}
    expect(somarAoElo(multi, 'de', 'ritual_dia', 1, '2026-12-07', 0, ['das Café'])).toBe(true)
    expect(somarAoElo(multi, 'fr', 'ritual_dia', 1, '2026-12-07', 0, ['le café'])).toBe(true)
    expect(somarAoElo(multi, 'de', 'ritual_dia', 1, '2026-12-08', 1, ['das Café'])).toBe(true)
    expect(somarAoElo(multi, 'de', 'ritual_dia', 1, '2026-12-09', 2, ['das Café'])).toBe(false) // de em cooldown
    expect(somarAoElo(multi, 'fr', 'ritual_dia', 1, '2026-12-08', 1, ['le café'])).toBe(true) // fr segue seu próprio ciclo
    expect(somarAoElo(multi, 'fr', 'ritual_dia', 1, '2026-12-09', 2, ['le croissant'])).toBe(true) // palavra nova só em fr
    expect(somarAoElo(multi, 'de', 'ritual_dia', 1, '2026-12-09', 2, ['das Croissant'])).toBe(true) // ainda nova em de
    expect(pontosDoElo({ hero: multi }, 'de')).toBe(3)
    expect(pontosDoElo({ hero: multi }, 'fr')).toBe(3)
    expect(chavePalavra('', 'Brezel')).toBe('')
    expect(chavePalavra('de', '  DE:der Nusszopf! ')).toBe('de:nusszopf')
  })

  it('percurso real: rituais com dois cardápios (yilmaz_dia e selin_dia) alternando palavras conhecidas não furam o intervalo', () => {
    // yilmaz_dia (A2): alterna Äpfel (seg/qua/sex/dom) e Birnen (ter/qui/sab) já conhecidos em 8 dias seguidos.
    // Todos os 8 dias geram evidência no perfil (8 = Prata), mas alternar palavras conhecidas não fura o intervalo.
    const gYilmaz = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 7, 10, 0).getTime() }, rpg)
    gYilmaz.state.hero.elo = { pontos: { de: 0 }, palavras: ['de:apfel', 'de:birne'] }
    const somouYilmaz: boolean[] = []
    for (let n = 0; n < 8; n++) {
      const agora = new Date(2026, 11, 7 + n, 10, 0).getTime()
      gYilmaz.state.clockBase = agora - Math.round(gYilmaz.state.t * 1000)
      gYilmaz.state.jogoBase = agora
      gYilmaz.state.rev = undefined
      expect(openDialogNode(gYilmaz, 'yilmaz_dia', 'yilmaz')).toBe(true)
      const e0 = pontosDoElo(gYilmaz.state, 'de')
      const frase = (n === 1 || n === 3 || n === 5) ? 'Zwei Birnen, bitte.' : 'Zwei Äpfel, bitte.'
      expect(sayFree(gYilmaz, frase, 'escrita')).not.toBeNull()
      somouYilmaz.push(pontosDoElo(gYilmaz.state, 'de') > e0)
    }
    expect(pontosDemonstrados(gYilmaz.state.profile, 'de')).toBe(8)
    expect(somouYilmaz).toEqual([true, true, false, false, true, false, false, false])
    expect(pontosDoElo(gYilmaz.state, 'de')).toBe(3)
    expect(eloDe(pontosDoElo(gYilmaz.state, 'de'))).toBe('bronze')

    // selin_dia (A2): alterna Kuchen e Tee+Milch+Brezel já conhecidos em 8 dias seguidos sem furar o intervalo.
    const gSelin = newGame(freiburg, freiburgMapa, 'A2', { now: new Date(2026, 11, 7, 10, 0).getTime() }, rpg)
    gSelin.state.hero.elo = { pontos: { de: 0 }, palavras: ['de:kuchen', 'de:tee', 'de:milch', 'de:brezel'] }
    const somouSelin: boolean[] = []
    for (let n = 0; n < 8; n++) {
      const agora = new Date(2026, 11, 7 + n, 10, 0).getTime()
      gSelin.state.clockBase = agora - Math.round(gSelin.state.t * 1000)
      gSelin.state.jogoBase = agora
      gSelin.state.rev = undefined
      expect(openDialogNode(gSelin, 'selin_dia', 'selin')).toBe(true)
      const e0 = pontosDoElo(gSelin.state, 'de')
      const frase = (n === 1 || n === 3 || n === 5)
        ? 'Tee mit Milch und eine Brezel.'
        : 'Zwei Kaffee und ein Stück Kuchen.'
      expect(sayFree(gSelin, frase, 'escrita')).not.toBeNull()
      somouSelin.push(pontosDoElo(gSelin.state, 'de') > e0)
    }
    expect(somouSelin).toEqual([true, false, true, false, false, false, true, false])
    expect(pontosDoElo(gSelin.state, 'de')).toBe(3)
    expect(eloDe(pontosDoElo(gSelin.state, 'de'))).toBe('bronze')
  })

  it('percurso real: hug_ohne em 8 dias seguidos respeita o intervalo, fica abaixo de Prata e não dispara falso aviso de promoção', () => {
    const g = newGame(freiburg, freiburgMapa, 'A1', { now: new Date(2026, 11, 7, 10, 0).getTime() }, rpg)
    const ganhos: number[] = []
    for (let n = 0; n < 8; n++) {
      const dia = `2026-12-${String(7 + n).padStart(2, '0')}`
      g.state.clockBase = new Date(2026, 11, 7 + n, 10, 0).getTime() - Math.round(g.state.t * 1000)
      g.state.rev = { dia, flags: [] }
      expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
      choose(g, visibleChoices(g).find(c => c.next === 'hug_ohne')!)
      expect(g.state.node).toBe('hug_ohne')
      const e0 = pontosDoElo(g.state, 'de')
      sayFree(g, 'Eine Tüte, bitte.', 'fala')
      ganhos.push(pontosDoElo(g.state, 'de') - e0)
    }
    expect(ganhos).toEqual([2, 2, 0, 0, 2, 0, 0, 0])
    expect(pontosDoElo(g.state, 'de')).toBe(6)
    expect(pontosDemonstrados(g.state.profile, 'de')).toBe(16) // perfil segue registrando normalmente
    expect(eloDe(pontosDoElo(g.state, 'de'))).toBe('bronze')
    // Não dispara falso aviso de Prata mesmo com o perfil em 16 pontos (Ouro).
    expect(g.state.events.some(e => e.kind === 'level' && e.text.includes('Prata'))).toBe(false)
    // Após confirmar Bronze, não há prova pendente de Prata nem no estado nem no caderno.
    g.state.hero.collection.push('elo-de-bronze')
    expect(has(g.state, 'elo:de:pronto')).toBe(false)
    const html = renderCadernoHtml(g)
    expect(html).toContain('6,0 de evidência sem ajuda')
    expect(html).not.toContain('prova para Prata')
  })
})
