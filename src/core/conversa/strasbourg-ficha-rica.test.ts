// Strasbourg · Place de la Cathédrale (#1015, #1026): régua de ficha rica nos 10 moradores com corpo
// (roux, lucie, bastien, odile, colette, etienne, henri, joris, mathis e marguerite), contrato de
// oportunidades e fluxo local fechada → aberta. camille e theo não têm modelo e seguem sem ficha rica.
import { describe, expect, it } from 'vitest'
import { FICHAS_STRASBOURG, PERCURSO_FR } from '../../content/conversa/strasbourg.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { strasbourg } from '../../content/strasbourg.ts'
import { strasbourgMapa } from '../../content/strasbourg-mapa.ts'
import { medir } from '../metas.ts'
import { adaptacaoPara, avaliarOportunidades, contemFrase } from './adaptacao.ts'
import { faltasFichaRica, fichaRica } from './ficha-rica.ts'
import { acharItens } from './motor.ts'
import type { PedidoTurno } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, type Modelo } from './turno.ts'

const ITENS = curriculoDe('fr')!.itens
const POR_ID = new Map(ITENS.map(i => [i.id, i]))
const F = FICHAS_STRASBOURG
const DEZ_RICOS = ['roux', 'lucie', 'bastien', 'odile', 'colette', 'etienne', 'henri', 'joris', 'mathis', 'marguerite'] as const
const SEM_MODELO = ['camille', 'theo'] as const
const VOUS = ['roux', 'lucie', 'bastien', 'odile', 'colette', 'mathis'] as const
const RE_TU = /(?<!\p{L})(tu|toi|te|t’|t'|tes|ton|ta)(?!\p{L})/iu
const RE_VOUS = /(?<!\p{L})(vous|votre|vos)(?!\p{L})/iu

const semApi: Modelo = async () => null
const T0 = Date.UTC(2026, 11, 9, 9)
const deps = (agora = T0) => ({ fichas: F, percurso: PERCURSO_FR, itens: ITENS, agora, modelo: semApi })
const ped = (turno: string, npc: string, entrada: string): PedidoTurno => ({
  turno, cidade: 'strasbourg', npc, entrada, nivel: 'A1', hora: 9, tJogo: T0, dinheiro: 2000,
  missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [],
})

describe('Strasbourg · fichas ricas (lote 5 → 10)', () => {
  it('os 10 moradores com corpo passam em faltasFichaRica e elevam o eixo conversa para exatamente 10', () => {
    for (const id of DEZ_RICOS) {
      expect(faltasFichaRica(F[id]), id).toEqual([])
      expect(fichaRica(F[id]), id).toBe(true)
    }
    for (const id of SEM_MODELO) {
      expect(fichaRica(F[id]), id).toBe(false)
    }
    const comCorpo = strasbourg.npcs.filter(n => n.modelo).map(n => n.id)
    expect(comCorpo).toHaveLength(10)
    expect([...comCorpo.filter(id => fichaRica(F[id]))].sort()).toEqual([...DEZ_RICOS].sort())
    expect(medir(strasbourgMapa, strasbourg, F).conversa).toBe(10)
  })

  it('oportunidades têm ids reais de curriculoDe("fr"), rom vazio, tratamento fiel (vous ↔ tu) e fechada sem entregar a expressão-alvo', () => {
    for (const id of DEZ_RICOS) {
      const f = F[id]
      expect(f.oportunidades?.length ?? 0, id).toBeGreaterThanOrEqual(1)
      for (const op of f.oportunidades!) {
        expect(op.situacao.trim().length, `${id}: situacao`).toBeGreaterThan(0)
        expect(op.motivo.trim().length, `${id}: motivo`).toBeGreaterThan(0)
        expect(op.reencontro.trim().length, `${id}: reencontro`).toBeGreaterThan(0)

        const obj = POR_ID.get(op.objetivo)
        expect(obj, `${id}: objetivo ${op.objetivo}`).toBeDefined()
        expect(obj?.tipo, `${id}: tipo do objetivo`).toBe('can')

        expect(op.expressoes.length, `${id}: expressoes`).toBeGreaterThanOrEqual(1)
        for (const exp of op.expressoes) expect(POR_ID.has(exp), `${id}: expressao ${exp}`).toBe(true)

        expect(op.alternativas.length, `${id}: alternativas`).toBeGreaterThanOrEqual(1)
        for (const fala of [op.fechada, op.aberta, ...op.alternativas]) {
          expect(fala.rom, `${id}: rom`).toBe('')
          expect(fala.orig.trim().length, `${id}: orig`).toBeGreaterThan(0)
          expect(fala.pt.trim().length, `${id}: pt`).toBeGreaterThan(0)
          if ((VOUS as readonly string[]).includes(id)) {
            expect(fala.orig, `${id}: sem tu (${fala.orig})`).not.toMatch(RE_TU)
          } else {
            expect(fala.orig, `${id}: sem vous (${fala.orig})`).not.toMatch(RE_VOUS)
          }
        }

        // A pergunta fechada não entrega a expressão-alvo nem a alternativa pronta.
        const achadosFechada = acharItens('fr', ITENS, op.fechada.orig)
        for (const exp of op.expressoes) {
          expect(achadosFechada, `${id}: fechada entrega ${exp}`).not.toContain(exp)
        }
        for (const alt of op.alternativas) {
          expect(contemFrase('fr', op.fechada.orig, alt.orig), `${id}: fechada entrega alternativa`).toBe(false)
        }
      }
    }
  })

  const casosFluxo = [
    { npc: 'roux', fraseAlvo: 'Un croissant, s’il vous plaît.', expEsperada: 'fr.lex.croissant', alternativa: 'Juste une baguette, merci.' },
    { npc: 'lucie', fraseAlvo: 'Je voudrais une tarte flambée.', expEsperada: 'fr.lex.tarte-flambée', alternativa: 'Le plat du jour, merci.' },
    { npc: 'bastien', fraseAlvo: 'Où est l’horloge de la cathédrale ?', expEsperada: 'fr.lex.horloge', alternativa: 'C’est par où, la Petite France ?' },
    { npc: 'odile', fraseAlvo: 'J’ai besoin d’un médicament avec de l’eau.', expEsperada: 'fr.lex.médicament', alternativa: 'Je ne me sens pas bien.' },
    { npc: 'colette', fraseAlvo: 'Un kilo de pommes, s’il vous plaît.', expEsperada: 'fr.gram.quantidade', alternativa: 'Deux ou trois seulement, merci.' },
    { npc: 'etienne', fraseAlvo: 'Je viens de Colmar et j’étudie à l’université.', expEsperada: 'fr.gram.venir-de', alternativa: 'Oui, j’étudie l’histoire !' },
    { npc: 'henri', fraseAlvo: 'Je cherche un vieux livre.', expEsperada: 'fr.gram.adjetivos', alternativa: 'J’aime les livres anciens.' },
    { npc: 'joris', fraseAlvo: 'Je suis charpentier.', expEsperada: 'fr.gram.etre', alternativa: 'Oui, je travaille le bois.' },
    { npc: 'mathis', fraseAlvo: 'Je voudrais une tarte flambée.', expEsperada: 'fr.lex.tarte-flambée', alternativa: 'Je reste pour le déjeuner, merci.' },
    { npc: 'marguerite', fraseAlvo: 'J’aime l’histoire de la rivière Ill.', expEsperada: 'fr.lex.rivière', alternativa: 'Oui, les comédies françaises !' },
  ] as const

  it.each(casosFluxo)('$npc: fluxo local fechada → expressão-alvo autônoma → aberta', async ({ npc, fraseAlvo, expEsperada }) => {
    const f = F[npc]
    const op = f.oportunidades![0]
    const p = partidaVazia()

    // 1. Conta nova recebe pergunta fechada via adaptacaoPara e na abertura local de processarTurno.
    const adAntes = adaptacaoPara(f, p.registro.indice?.fr ?? {}, ITENS, { agora: T0, percurso: PERCURSO_FR })
    expect(adAntes.pergunta).toMatchObject({ objetivo: op.objetivo, situacao: op.situacao, estilo: 'fechada', fala: op.fechada })

    const abertura = await processarTurno(p, ped(`t-rica-${npc}-0`, npc, ''), deps(T0))
    expect(abertura.resposta.fala.map(x => x.orig)).toContain(op.fechada.orig)

    // 2. Resposta com expressão-alvo resolve a intenção em avaliarOportunidades e em processarTurno.
    const itensFrase = acharItens('fr', ITENS, fraseAlvo)
    expect(itensFrase).toContain(expEsperada)
    const aval = avaliarOportunidades(f, fraseAlvo, itensFrase)
    expect(aval).toHaveLength(1)
    expect(aval[0].expressoes).toContain(expEsperada)
    expect(aval[0].alternativa).toBeNull()

    const turnoResp = await processarTurno(p, ped(`t-rica-${npc}-1`, npc, fraseAlvo), deps(T0 + 60_000))
    const evObj = turnoResp.evidencias.find(e => e.iniciativa === 'jogador' && e.item === op.objetivo && e.resolveu)
    expect(evObj, `${npc}: objetivo resolvido`).toBeDefined()
    expect(evObj?.modo).toBe('autonoma')

    // 3. Novo turno após uso autônomo passa para pergunta aberta.
    const adDepois = adaptacaoPara(f, p.registro.indice?.fr ?? {}, ITENS, { agora: T0 + 120_000, percurso: PERCURSO_FR })
    expect(adDepois.pergunta).toMatchObject({ objetivo: op.objetivo, estilo: 'aberta', fala: op.aberta })
    const ctxDepois = montarContexto(p, f, ped(`t-rica-${npc}-2`, npc, ''), deps(T0 + 120_000))
    expect(ctxDepois.adaptacao?.pergunta).toMatchObject({ estilo: 'aberta', fala: op.aberta })
  })

  it.each(casosFluxo)('$npc: alternativa válida resolve a intenção sem expressão-alvo e avança para aberta', async ({ npc, alternativa }) => {
    const f = F[npc]
    const op = f.oportunidades![0]
    const p = partidaVazia()

    const itensAlt = acharItens('fr', ITENS, alternativa)
    const aval = avaliarOportunidades(f, alternativa, itensAlt)
    expect(aval).toHaveLength(1)
    expect(aval[0].expressoes).toEqual([])
    expect(aval[0].alternativa?.orig).toBe(alternativa)

    await processarTurno(p, ped(`t-alt-${npc}-0`, npc, ''), deps(T0))
    const turnoAlt = await processarTurno(p, ped(`t-alt-${npc}-1`, npc, alternativa), deps(T0 + 60_000))
    const evObj = turnoAlt.evidencias.find(e => e.iniciativa === 'jogador' && e.item === op.objetivo && e.resolveu)
    expect(evObj, `${npc}: objetivo resolvido por alternativa`).toBeDefined()
    expect(evObj?.modo).toBe('autonoma')
    expect(turnoAlt.evidencias.some(e => e.item.startsWith('x:fr:'))).toBe(true)

    const adDepois = adaptacaoPara(f, p.registro.indice?.fr ?? {}, ITENS, { agora: T0 + 120_000, percurso: PERCURSO_FR })
    expect(adDepois.pergunta).toMatchObject({ objetivo: op.objetivo, estilo: 'aberta', fala: op.aberta })
  })
})
