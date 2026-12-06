import { describe, expect, it } from 'vitest'
import {
  diasEntre, ELO_PISO, eloDe, flagDeElo, intervaloEloDias, INTERVALOS_ELO,
  normalizarFraseElo, normalizeEloHero, pontosDoElo, proximoElo, somarAoElo,
  type EloHero,
} from './elos.ts'
import { choose, grab, has, newGame, openDialogNode, sayFree, step, visibleChoices } from './game.ts'
import { activeInterior, enterInterior, executeInteriorAction, interiorNpcPosition, nearbyInteriorAction } from './interiores.ts'
import { chooseOption, inspectOption, resetOrderForNextVariant, startOrder } from './encomendas.ts'
import { orderById } from '../content/encomendas/index.ts'
import { freiburg } from '../content/freiburg.ts'
import { freiburgMapa } from '../content/freiburg-mapa.ts'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { rpg } from '../content/rpg.ts'
import { emptyLangProfile, migrate, saveV } from './pedagogia.ts'
import { renderCadernoHtml } from '../ui/ficha.ts'

const diaRealMs = (offsetDias: number, hora = 10) => new Date(2026, 11, 7 + offsetDias, hora, 0).getTime()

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

  it('normalizarFraseElo e diasEntre: NFC, pontuação, tremas/ß, DST e relógio para trás', () => {
    expect(INTERVALOS_ELO.slice(0, 3)).toEqual([1, 3, 7])
    expect([intervaloEloDias(1), intervaloEloDias(2), intervaloEloDias(3)]).toEqual([1, 3, 7])
    expect(intervaloEloDias(4)).toBeGreaterThanOrEqual(7)

    expect(normalizarFraseElo('  EINE  TÜTE,  BITTE!! ')).toBe('eine tüte bitte')
    expect(normalizarFraseElo('Eine Tu\u0308te, bitte.')).toBe('eine tüte bitte')
    expect(normalizarFraseElo('J’aimerais un air rythmé.')).toBe("j'aimerais un air rythmé")
    expect(normalizarFraseElo('Ich weiß es nicht mehr.')).toBe('ich weiß es nicht mehr')

    expect(diasEntre('2026-12-07', '2026-12-07')).toBe(0)
    expect(diasEntre('2026-12-07', '2026-12-08')).toBe(1)
    expect(diasEntre('2026-03-28', '2026-03-29')).toBe(1) // transição DST
    expect(diasEntre('2026-10-24', '2026-10-25')).toBe(1) // transição DST
    expect(diasEntre('2028-02-28', '2028-03-01')).toBe(2) // ano bissexto
    expect(diasEntre('2026-02-29', '2026-03-01')).toBeNull() // data inválida
    expect(diasEntre('2026-12-10', '2026-12-09')).toBe(-1) // relógio para trás

    const hero: { elo?: EloHero } = {}
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-10', base: 0 })).toBe(true)
    // Relógio andando para trás (diff < 0): não pontua a frase nem limpa os pares do dia mais recente.
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-09', base: 1 })).toBe(false)
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Ich nehme einen Nusszopf.', delta: 1, diaReal: '2026-12-09', base: 1 })).toBe(false)
    expect(pontosDoElo({ hero }, 'de')).toBe(1)
    expect(hero.elo?.dia).toBe('2026-12-10')
  })

  it('somarAoElo: teto diário por par e intervalo crescente (1, 3, 7 dias reais), sem queimar o par em bloqueio', () => {
    const hero: { elo?: EloHero } = {}
    // Dia 0: 1ª demonstração parte de `base` (4 -> 5).
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-07', base: 4 })).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(5)
    // Mesmo par no mesmo dia com outra frase nova: bloqueado pela regra 1.
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Ich nehme einen Nusszopf.', delta: 1, diaReal: '2026-12-07', base: 5 })).toBe(false)
    // Mesma frase exata trocando fala por escrita no mesmo dia: bloqueado pela regra 2.
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'escrita', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-07', base: 5 })).toBe(false)
    // Outro nó e frase nova no mesmo dia: conta.
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:selin_dia', skill: 'fala', frase: 'Einen Tee, bitte.', delta: 1, diaReal: '2026-12-07', base: 5 })).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(6)

    // Dia 1 (+1): 2ª vez da frase conta (próximo intervalo: 3 dias).
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-08', base: 6 })).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(7)
    // Dia 2 (+1 após Dia 1): bloqueado pelo intervalo de 3 dias — NÃO queima o par do dia!
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-09', base: 7 })).toBe(false)
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Ich nehme einen Nusszopf.', delta: 1, diaReal: '2026-12-09', base: 7 })).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(8)
    // Dia 3 (+2 após Dia 1): ainda bloqueado.
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-10', base: 8 })).toBe(false)
    // Dia 4 (+3 após Dia 1): 3ª vez conta (próximo intervalo: 7 dias).
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-11', base: 8 })).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(9)
    // Dias 5..10 (+1..+6 após Dia 4): todos bloqueados.
    for (let d = 12; d <= 17; d++) {
      expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: `2026-12-${String(d).padStart(2, '0')}`, base: 9 })).toBe(false)
    }
    // Dia 11 (+7 após Dia 4): 4ª vez volta a contar.
    expect(somarAoElo(hero, { lang: 'de', alvo: 'freiburg:hug_dia', skill: 'fala', frase: 'Wie immer, bitte.', delta: 1, diaReal: '2026-12-18', base: 9 })).toBe(true)
    expect(pontosDoElo({ hero }, 'de')).toBe(10)
    expect(pontosDoElo({ hero }, 'fr')).toBe(0)
  })

  it('repetir a mesma frase em hug_dia (A2/B1) em dias seguidos não sobe o elo, mas registra exposição; outra frase ou voltar após 1, 3, 7 dias sobe', () => {
    for (const nivel of ['A2', 'B1'] as const) {
      let saved = migrate(null)
      const jogarDia = (offsetDias: number, frase: string, extraT = 0) => {
        const g = newGame(freiburg, freiburgMapa, nivel, {
          hero: saved.hero, profile: saved.profile, vocab: saved.vocab, now: diaRealMs(offsetDias),
        }, rpg)
        g.state.t = extraT
        expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
        expect(sayFree(g, frase, 'fala')?.ok).toBe(true)
        saved = migrate(saveV({ hero: g.state.hero, profile: g.state.profile, vocab: g.state.vocab }))
        return g
      }

      const esperadoElo = [1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4]
      for (let d = 0; d <= 11; d++) {
        const g = jogarDia(d, 'Wie immer, bitte.')
        expect(pontosDoElo(g.state, 'de'), `${nivel} dia ${d} elo`).toBe(esperadoElo[d])
        expect(g.state.profile.de.fala.demonstrado, `${nivel} dia ${d} demonstrado`).toBe(esperadoElo[d])
        expect(g.state.profile.de.fala.exposicao, `${nivel} dia ${d} exposicao`).toBe(d + 1)

        if (d === 0) {
          // Mesmo avançando 2h reais (24h no relógio do mundo 12×), o dia REAL é o mesmo: não sobe elo.
          const mesmoDia = jogarDia(0, 'Wie immer, bitte.', 7200)
          expect(pontosDoElo(mesmoDia.state, 'de')).toBe(1)
          expect(mesmoDia.state.profile.de.fala.demonstrado).toBe(1)
          expect(mesmoDia.state.profile.de.fala.exposicao).toBe(2)
          // Desfaz só a exposição extra na linha principal de d=0..11 para manter a contagem d+1 limpa.
          saved.profile.de.fala.exposicao = 1
        }
        if (d === 2) {
          // Com "Wie immer, bitte." bloqueada no dia 2, dizer outra frase no mesmo ritual sobe o elo!
          const ramo = newGame(freiburg, freiburgMapa, nivel, {
            hero: structuredClone(saved.hero), profile: structuredClone(saved.profile), vocab: structuredClone(saved.vocab), now: diaRealMs(2),
          }, rpg)
          expect(openDialogNode(ramo, 'hug_dia', 'hug')).toBe(true)
          expect(sayFree(ramo, 'Ich nehme einen Nusszopf.', 'fala')?.ok).toBe(true)
          expect(pontosDoElo(ramo.state, 'de')).toBe(3)
          expect(ramo.state.profile.de.fala.demonstrado).toBe(3)
        }
      }
    }
  })

  it('repetir Eine Tüte, bitte. em hug_ohne (A1) em dias seguidos bloqueia fala e palavra-alvo após o 1º intervalo, mas outra frase ou voltar após 1, 3, 7 dias sobe', () => {
    let saved = migrate(null)
    const jogarOhne = (offsetDias: number, frase: string, viaRitual: boolean) => {
      const g = newGame(freiburg, freiburgMapa, 'A1', {
        hero: saved.hero, profile: saved.profile, vocab: saved.vocab, now: diaRealMs(offsetDias),
      }, rpg)
      if (viaRitual) {
        expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
        const convite = visibleChoices(g).find(c => c.next === 'hug_ohne')!
        expect(convite).toBeDefined()
        choose(g, convite)
        expect(g.state.node).toBe('hug_ohne')
      } else {
        expect(openDialogNode(g, 'hug_ohne', 'hug')).toBe(true)
      }
      expect(sayFree(g, frase, 'fala')?.ok).toBe(true)
      saved = migrate(saveV({ hero: g.state.hero, profile: g.state.profile, vocab: g.state.vocab }))
      return g
    }

    // Dia 0 (+2), Dia 1 (+2 -> 4), Dias 2..3 (bloqueado -> 4), Dia 4 (+2 -> 6), Dias 5..10 (bloqueado -> 6), Dia 11 (+2 -> 8)
    const esperadoElo = [2, 4, 4, 4, 6, 6, 6, 6, 6, 6, 6, 8]
    const esperadoDem = [1, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 4]
    for (let d = 0; d <= 11; d++) {
      // No dia 1, `rev:tüte` ativa naturalmente porque `recuperacoes === 1`; nos demais dias entra direto pelo convite de `hug_dia`.
      const g = jogarOhne(d, 'Eine Tüte, bitte.', d !== 1)
      expect(pontosDoElo(g.state, 'de'), `A1 hug_ohne dia ${d} elo`).toBe(esperadoElo[d])
      expect(g.state.profile.de.fala.demonstrado, `A1 hug_ohne dia ${d} fala`).toBe(esperadoDem[d])
      expect(g.state.profile.de.vocabulario.demonstrado, `A1 hug_ohne dia ${d} vocab`).toBe(esperadoDem[d])
      expect(g.state.profile.de.fala.exposicao, `A1 hug_ohne dia ${d} fala exp`).toBe(d + 1)
      expect(g.state.profile.de.vocabulario.exposicao, `A1 hug_ohne dia ${d} vocab exp`).toBe(d + 1)

      if (d === 2) {
        // Outra frase nova no dia 2: `vocab:de:tüte` segue em espera, mas a frase nova sobe +1 em fala e no elo!
        const ramo = newGame(freiburg, freiburgMapa, 'A1', {
          hero: structuredClone(saved.hero), profile: structuredClone(saved.profile), vocab: structuredClone(saved.vocab), now: diaRealMs(2),
        }, rpg)
        expect(openDialogNode(ramo, 'hug_ohne', 'hug')).toBe(true)
        expect(sayFree(ramo, 'Ich brauche eine Tüte.', 'fala')?.ok).toBe(true)
        expect(pontosDoElo(ramo.state, 'de')).toBe(5)
        expect(ramo.state.profile.de.fala.demonstrado).toBe(3)
        expect(ramo.state.profile.de.vocabulario.demonstrado).toBe(2)
        expect(ramo.state.profile.de.vocabulario.exposicao).toBe(4)

        // Recuperar OUTRA palavra-alvo do léxico (`vocab:de:brezel` em `hug_tuete`, A2) sobe vocabulário e elo mesmo com `tüte` em espera.
        const ramoVocab = newGame(freiburg, freiburgMapa, 'A2', {
          hero: structuredClone(saved.hero), profile: structuredClone(saved.profile), vocab: structuredClone(saved.vocab), now: diaRealMs(2),
        }, rpg)
        expect(openDialogNode(ramoVocab, 'hug_tuete', 'hug')).toBe(true)
        expect(sayFree(ramoVocab, 'Nein danke, ich esse die Brezel gleich.', 'fala')?.ok).toBe(true)
        expect(pontosDoElo(ramoVocab.state, 'de')).toBe(6) // +1 vocab:de:brezel + 1 fala nova
        expect(ramoVocab.state.profile.de.vocabulario.demonstrado).toBe(3)
        expect(ramoVocab.state.profile.de.fala.demonstrado).toBe(3)
      }
    }
  })

  it('mesma frase exata entre moradores diferentes (nico_dia, yilmaz_dia, hoffmann_dia) e mesmo par no mesmo dia não infla o elo', () => {
    const g = newGame(freiburg, freiburgMapa, 'A2', { now: diaRealMs(0) }, rpg)

    // 1) "Nein, danke." em 3 moradores diferentes no mesmo dia: conta só na 1ª vez; depois só exposição.
    expect(openDialogNode(g, 'nico_dia', 'nico')).toBe(true)
    expect(sayFree(g, 'Nein, danke.', 'escrita')?.ok).toBe(true)
    expect(pontosDoElo(g.state, 'de')).toBe(1)

    expect(openDialogNode(g, 'yilmaz_dia', 'yilmaz')).toBe(true)
    expect(sayFree(g, 'Nein, danke.', 'escrita')?.ok).toBe(true)
    expect(pontosDoElo(g.state, 'de')).toBe(1)

    expect(openDialogNode(g, 'hoffmann_dia', 'hoffmann')).toBe(true)
    expect(sayFree(g, 'Nein, danke.', 'escrita')?.ok).toBe(true)
    expect(pontosDoElo(g.state, 'de')).toBe(1)
    expect(g.state.profile.de.escrita.demonstrado).toBe(1)
    expect(g.state.profile.de.escrita.exposicao).toBe(3)

    // 2) Mesmo par (freiburg:hug_dia, escrita) no mesmo dia com duas frases diferentes: conta no máximo 1 vez.
    expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
    expect(sayFree(g, 'Wie immer, bitte.', 'escrita')?.ok).toBe(true)
    expect(pontosDoElo(g.state, 'de')).toBe(2)

    expect(openDialogNode(g, 'hug_dia', 'hug')).toBe(true)
    expect(sayFree(g, 'Ich nehme einen Nusszopf.', 'escrita')?.ok).toBe(true)
    expect(pontosDoElo(g.state, 'de')).toBe(2)
    expect(g.state.profile.de.escrita.demonstrado).toBe(2)
    expect(g.state.profile.de.escrita.exposicao).toBe(5)
  })

  it('demonstrações fora de choose (barco em grab e encomenda cross-cidade) somam ao elo e avisam sem misturar cidades', () => {
    // 1) Barco via grab() depois que hero.elo.pontos.de já foi inicializado por diálogo.
    const gBarco = newGame(freiburg, freiburgMapa, 'B1', { now: diaRealMs(0) }, rpg)
    gBarco.state.profile.de = { ...emptyLangProfile(), leitura: { demonstrado: 1, exposicao: 1, ultimo: 0 } }
    expect(openDialogNode(gBarco, 'hug_dia', 'hug')).toBe(true)
    expect(sayFree(gBarco, 'Wie immer, bitte.', 'fala')?.ok).toBe(true)
    expect(pontosDoElo(gBarco.state, 'de')).toBe(2) // hero.elo.pontos.de agora está inicializado

    // Dispara fuga do barco, lê a pista em lena_oi sem ajuda e pega o barco certo de primeira.
    gBarco.state.player = { ...freiburgMapa.anchors.lena }
    for (let i = 0; i < 10 && gBarco.state.phase !== 'dialogo'; i++) step(gBarco, 0.1)
    expect(gBarco.state.node).toBe('lena_oi')
    choose(gBarco, visibleChoices(gBarco).find(c => c.effect === 'ajudar')!)
    const real = gBarco.state.boats.find(b => !b.decoy)!
    gBarco.state.player = { ...real.pos }
    expect(grab(gBarco)).toBe(true)
    expect(pontosDoElo(gBarco.state, 'de')).toBe(3)
    expect(gBarco.state.events.some(e => e.kind === 'level' && e.text === 'Seu alemão chegou a Bronze: prova com Frau Hug, no balcão da padaria.')).toBe(true)

    // 2) Encomenda cross-cidade (weber-alsacia) concluída em Strasbourg com hero.elo já inicializado em de e fr.
    const weber = orderById('weber-alsacia')!
    const gFr = newGame(freiburg, freiburgMapa, 'B1', { now: diaRealMs(0) }, rpg)
    gFr.state.hero.elo = { pontos: { de: 2, fr: 2 }, dia: '2026-12-07' }
    startOrder(gFr, weber, { variantId: 'pedido-ponte' })

    const gSt = newGame(strasbourg, strasbourgMapa, 'B1', {
      hero: gFr.state.hero, profile: gFr.state.profile, vocab: gFr.state.vocab, orders: gFr.state.orders, now: diaRealMs(0, 11),
    }, rpg)
    inspectOption(gSt, weber, 'edicao-ponte')
    const chosen = chooseOption(gSt, weber, 'edicao-ponte', { audio: { muted: true } })
    expect(chosen.ok).toBe(true)
    expect(pontosDoElo(gSt.state, 'de')).toBe(3)
    expect(pontosDoElo(gSt.state, 'fr')).toBe(3)
    // Em Strasbourg (`lang: 'fr'`), o aviso de alemão NÃO cita Henri; o de francês cita Henri.
    expect(gSt.state.events.some(e => e.kind === 'level' && e.text === 'Seu alemão chegou a Bronze.')).toBe(true)
    expect(gSt.state.events.some(e => e.kind === 'level' && e.text === 'Seu francês chegou a Bronze: prova com Henri, na banca de livros.')).toBe(true)

    // Repetir outra variante da mesma encomenda no mesmo dia não infla o elo nem demonstrado.
    gSt.state.orders[weber.id].stage = 'concluida'
    resetOrderForNextVariant(gSt, weber, 'pedido-catedral')
    startOrder(gSt, weber)
    inspectOption(gSt, weber, 'edicao-catedral')
    expect(chooseOption(gSt, weber, 'edicao-catedral', { audio: { muted: true } }).ok).toBe(true)
    expect(pontosDoElo(gSt.state, 'de')).toBe(3)
    expect(pontosDoElo(gSt.state, 'fr')).toBe(3)
    expect(gSt.state.profile.de.leitura.demonstrado).toBe(1)
    expect(gSt.state.profile.de.leitura.exposicao).toBe(2)
  })

  it('saves antigos (pré-#197 e PR #197) nunca rebaixam e saves novos preservam intervalos em round-trip idempotente', () => {
    // 1) Save pré-#197: só `profile` sem `hero.elo`.
    const pre197 = migrate(saveV({
      hero: { ...newGame(freiburg, freiburgMapa, 'A2', {}, rpg).state.hero },
      profile: { de: { ...emptyLangProfile(), leitura: { demonstrado: 5, exposicao: 6, ultimo: 100 } } },
    }))
    expect(pre197.hero?.elo).toBeUndefined()
    const gPre = newGame(freiburg, freiburgMapa, 'A2', { hero: pre197.hero, profile: pre197.profile, now: diaRealMs(0) }, rpg)
    expect(pontosDoElo(gPre.state, 'de')).toBe(5)
    expect(openDialogNode(gPre, 'hug_dia', 'hug')).toBe(true)
    expect(sayFree(gPre, 'Wie immer, bitte.', 'fala')?.ok).toBe(true)
    expect(pontosDoElo(gPre.state, 'de')).toBe(6)

    // 2) Save do PR #197: `{ pontos, dia, cenas }`.
    const pr197Raw = JSON.stringify({
      v: 3,
      visitas: 1,
      lenaAmiga: false,
      lex: {},
      hero: {
        city: 'freiburg',
        elo: { pontos: { de: 5 }, dia: '2026-12-07', cenas: ['de:hug_dia'] },
      },
      profile: { de: { ...emptyLangProfile(), fala: { demonstrado: 5, exposicao: 5, ultimo: 100 } } },
      vocab: { v: 1, entries: {} },
      interesses: [],
      progresso: {},
    })
    const pr197 = migrate(pr197Raw)
    expect(pr197.hero?.elo).toEqual({ pontos: { de: 5 }, dia: '2026-12-07', cenas: ['de:hug_dia'] })
    const gPr197MesmoDia = newGame(freiburg, freiburgMapa, 'A2', { hero: pr197.hero, profile: pr197.profile, now: diaRealMs(0) }, rpg)
    expect(pontosDoElo(gPr197MesmoDia.state, 'de')).toBe(5)
    expect(openDialogNode(gPr197MesmoDia, 'hug_dia', 'hug')).toBe(true)
    expect(sayFree(gPr197MesmoDia, 'Wie immer, bitte.', 'fala')?.ok).toBe(true)
    expect(pontosDoElo(gPr197MesmoDia.state, 'de')).toBe(5) // bloqueado pela cena legada no mesmo dia

    const gPr197OutroDia = newGame(freiburg, freiburgMapa, 'A2', { hero: pr197.hero, profile: pr197.profile, now: diaRealMs(1) }, rpg)
    expect(openDialogNode(gPr197OutroDia, 'hug_dia', 'hug')).toBe(true)
    expect(sayFree(gPr197OutroDia, 'Wie immer, bitte.', 'fala')?.ok).toBe(true)
    expect(pontosDoElo(gPr197OutroDia.state, 'de')).toBe(6)
    expect(gPr197OutroDia.state.hero.elo?.cenas).toBeUndefined()

    // 3) Round-trip idempotente de save novo e sanitização defensiva de `normalizeEloHero`.
    const roundTrip1 = migrate(saveV({ hero: gPr197OutroDia.state.hero, profile: gPr197OutroDia.state.profile }))
    const roundTrip2 = migrate(saveV(roundTrip1))
    expect(roundTrip2).toEqual(roundTrip1)
    expect(roundTrip1.hero?.elo).toEqual(gPr197OutroDia.state.hero.elo)
    expect(normalizeEloHero(gPr197OutroDia.state.hero.elo)).toEqual(gPr197OutroDia.state.hero.elo)

    const sujo = normalizeEloHero({
      pontos: { DE: 3.126, fr: -2, bad: Number.NaN, __proto__: 99 },
      dia: '2026-12-08',
      pares: ['DE:freiburg:hug_dia:fala', 'de:freiburg:hug_dia:fala', ''],
      frases: {
        'FRASE:DE:Wie immer bitte': { dia: '2026-12-08', vezes: 2.9 },
        invalida: { dia: '2026-02-29', vezes: 1 },
        zero: { dia: '2026-12-08', vezes: 0 },
      },
    })
    expect(sujo).toEqual({
      pontos: { de: 3.13 },
      dia: '2026-12-08',
      pares: ['de:freiburg:hug_dia:fala'],
      frases: { 'frase:de:wie immer bitte': { dia: '2026-12-08', vezes: 2 } },
    })
    expect(normalizeEloHero(sujo)).toEqual(sujo)
    expect(normalizeEloHero({ pontos: {} })).toBeUndefined()
    expect(normalizeEloHero(null)).toBeUndefined()
  })
})
