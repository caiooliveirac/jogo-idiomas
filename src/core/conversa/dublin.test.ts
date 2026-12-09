// Conversa livre em Dublin (#683, #854): 14 fichas autorais (0 derivadas), `jeitoDeEnsinar` único por morador,
// alinhamento do Ciarán à mala verde (`dublin-arco-mala.ts`), riqueza do Rónán em St Stephen’s Green,
// motor local em inglês (sem API), venda com o preço da tabela canônica e evidência `en.*`,
// recusa de venda em quem não vende, encontros simétricos, exemplos dois canais em `en.ts` e percurso A1 → A2 → B1.
// Sem navegador.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { ItemCurriculo } from '../curriculo.ts'
import { AOIFE, CIARAN, EOIN, FICHAS_DUBLIN, FIONA, MAEVE, PERCURSO_EN, RONAN, SIOBHAN, UNIDADES_EN } from '../../content/conversa/dublin.ts'
import { FICHAS } from '../../content/conversa/index.ts'
import { dublin } from '../../content/dublin.ts'
import { LEX_DUBLIN } from '../../content/dublin-lexico.ts'
import { CANONICAL_KNOWLEDGE } from '../conhecimento.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { pacote as pacoteEn } from './idiomas/en.ts'
import { parecePortuguesBr } from './escrita.ts'
import { fichasDaCidade } from './ficha-derivada.ts'
import { respostaLocal } from './local.ts'
import { acharItens, memoriaVazia } from './motor.ts'
import { fichaDoMorador } from './prompt.ts'
import type { PedidoTurno } from './tipos.ts'
import { partidaVazia, processarTurno, type Modelo } from './turno.ts'

// ── Itens do currículo ──────────────────────────────────────────────────────────────────────────
const CAMINHO_EN = fileURLToPath(new URL('../../content/curriculo/en.ts', import.meta.url))
const TEM_CURRICULO_EN = existsSync(CAMINHO_EN)
const caminhoDinamico = '../../content/curriculo/en.ts'
const modEn = TEM_CURRICULO_EN ? await import(/* @vite-ignore */ caminhoDinamico) as Record<string, unknown> : undefined
const curriculoEn = modEn ? Object.values(modEn).find((v): v is { lang: string; itens: ItemCurriculo[] } =>
  Boolean(v && typeof v === 'object' && (v as { lang?: string }).lang === 'en' && Array.isArray((v as { itens?: unknown }).itens))) : undefined

/** Contrato mínimo `en.can.*`/`en.gram.*` que as fichas e o percurso citam (fallback se `curriculo/en.ts` não existir). */
const can = (slug: string, formas: string[], tipo: 'can' | 'gram' = 'can'): ItemCurriculo => ({
  id: `en.${tipo}.${slug}`, tipo, titulo: slug, nivel: 'A1', ordem: 1, habilidades: ['fala'], fontes: [{ fonte: 'fixture', secao: '683' }], formas,
})
const FIXTURE_CAN: ItemCurriculo[] = [
  can('cumprimentar', ['hello', 'hiya', 'good morning', 'goodbye', 'bye']),
  can('apresentar-se', ['my name is', 'nice to meet you']),
  can('nacionalidade', ['i am from', "i'm from", 'brazil', 'brazilian']),
  can('pedir-comida', ['please', "i'd like", 'i would like', 'can i have', 'could i have']),
  can('comprar-alimentos', ["i'll take", 'i will take', 'i want to buy', 'a bag of']),
  can('escolher-prato', ["i'll have", 'i will have']),
  can('preco', ['how much', 'how much is']),
  can('localizar', ['where is', "where's"]),
  can('horas', ['what time', "o'clock"]),
  can('descrever', ['it is green', "it's green", 'it is old', "it's old", 'it is from']),
  can('descrever-objeto', ['small bag', 'red collar']),
  can('relacoes', ['neighbour', 'neighbours', 'my friend']),
  can('contar-passado', ['yesterday', 'last night', 'i left', 'i went', 'i was']),
  can('opiniao', ['i think', 'in my opinion']),
  can('justificar-opiniao', ['because']),
  can('viagem', ['day trip', 'i am going to', "i'm going to"]),
  can('transporte', ['by train', 'the dart', 'by bus', 'by bike', 'on foot']),
  can('pedir-direcoes', ["sorry, where's", 'how do i get to', 'cross the bridge']),
  can('musica-evento', ['live music', 'trad session', 'plays the fiddle']),
  can('negociar', ['a better price', 'is that your best price']),
  can('preferencias', ['i like', 'i love', 'i prefer']),
  can('pedir-ajuda', ['can you help me', 'could you help me']),
  can('orientar-parque', ['by the pond', 'on the bench', 'around the park']),
  can('prepositions-place', ['behind the', 'next to', 'under the'], 'gram'),
]
const ITENS: readonly ItemCurriculo[] = curriculoEn?.itens ?? [...FIXTURE_CAN, ...LEX_DUBLIN]
const IDS = new Set(ITENS.map(i => i.id))

const ORIGINAIS_6 = ['aoife', 'ciaran', 'maeve', 'niamh', 'orla', 'seamus'] as const
const LOTE_1_4 = ['eoin', 'fiona', 'ronan', 'siobhan'] as const
const EX_DERIVADOS_8 = ['aisling', 'colin', 'declan', 'eoin', 'fiona', 'padraig', 'ronan', 'siobhan'] as const
const TODOS_14 = [...ORIGINAIS_6, ...EX_DERIVADOS_8].sort()

const F = FICHAS_DUBLIN
const semApi: Modelo = async () => null
const T0 = Date.UTC(2026, 11, 7, 9)
const deps = (agora = T0) => ({ fichas: F, percurso: PERCURSO_EN, itens: ITENS, agora, modelo: semApi })
const ped = (turno: string, npc: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({
  turno, cidade: 'dublin', npc, entrada, nivel: 'A1', hora: 10, tJogo: T0, dinheiro: 2000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...over,
})
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })

/** Ids do currículo citados pelas fichas e pelo percurso. */
function idsCitados(): string[] {
  const out = new Set<string>()
  for (const f of Object.values(F)) {
    for (const o of f.oferece ?? []) for (const id of o.exige) out.add(id)
    for (const op of f.oportunidades ?? []) for (const id of [op.objetivo, ...op.expressoes]) out.add(id)
  }
  for (const u of UNIDADES_EN) for (const id of [...u.can, ...u.requer, ...u.alvos]) out.add(id)
  return [...out].sort()
}

describe('Dublin: 14 fichas autorais e jeito de ensinar', () => {
  it('cobre todos os 14 moradores em FICHAS.dublin e deixa 0 moradores derivados em fichasDaCidade', () => {
    expect(Object.keys(F).sort()).toEqual(TODOS_14)
    expect(Object.keys(FICHAS.dublin).sort()).toEqual(TODOS_14)
    expect(FICHAS.dublin).toBe(F)

    const resolvidas = fichasDaCidade(dublin, FICHAS.dublin, CANONICAL_KNOWLEDGE.npcs)
    expect(Object.keys(resolvidas).sort()).toEqual(TODOS_14)
    expect(Object.values(resolvidas).filter(f => f.derivada)).toEqual([])

    const cad: Record<string, number> = {}
    for (const [id, f] of Object.entries(F)) {
      expect(f).toMatchObject({ id, cidade: 'dublin', lang: 'en' })
      expect(f.derivada, id).toBeUndefined()
      expect(['f', 'm']).toContain(f.genero)
      cad[f.cadencia] = (cad[f.cadencia] ?? 0) + 1
      for (const campo of ['quem', 'personalidade', 'jeitoDeFalar', 'humor', 'motivo'] as const) expect(f[campo].length, `${id}.${campo}`).toBeGreaterThan(20)
      for (const campo of ['gostos', 'opinioes', 'relacoes', 'fatos', 'improvisavel', 'desconhece', 'curiosidades'] as const) expect(f[campo].length, `${id}.${campo}`).toBeGreaterThanOrEqual(3)
      expect(Object.keys(f.rotina).sort()).toEqual(['manha', 'noite', 'tarde'])
      expect(f.objetos.length, id).toBeGreaterThanOrEqual(3)
      for (const o of f.objetos) {
        expect(o.orig.trim(), `${id}.obj`).not.toBe('')
        expect(o.pt.trim(), `${id}.obj`).not.toBe('')
        expect(o.nota.trim(), `${id}.obj`).not.toBe('')
        expect(o.rom, `${id}.obj`).toBe('')
        expect(parecePortuguesBr(o.orig, 'en'), `${id}.obj:${o.orig}`).toBe(false)
      }
      for (const [k, falas] of Object.entries(f.local)) {
        expect(falas.length, `${id}.local.${k}`).toBeGreaterThan(0)
        for (const x of falas) {
          expect(x.orig.trim(), `${id}.${k}`).not.toBe('')
          expect(x.pt.trim(), `${id}.${k}`).not.toBe('')
          expect(x.rom, `${id}.${k}`).toBe('')
        }
      }
      expect(f.oportunidades?.length, id).toBeGreaterThan(0)
    }
    // Os 8 ex-derivados preservam `cenaPrimeiro: true` para não engolir suas cenas roteirizadas
    for (const id of EX_DERIVADOS_8) expect(F[id].cenaPrimeiro, id).toBe(true)
    // Boa variedade de cadências nas 14 fichas
    expect(cad.contador).toBeGreaterThanOrEqual(4)
    expect(cad.perguntador).toBeGreaterThanOrEqual(4)
    expect(cad['lacônico']).toBeGreaterThanOrEqual(3)
  })

  it('todas as 14 fichas têm jeitoDeEnsinar (> 30 chars) único e coerente com o personagem', () => {
    const jeitos = Object.values(F).map(f => f.jeitoDeEnsinar.trim())
    for (const f of Object.values(F)) {
      expect(typeof f.jeitoDeEnsinar, f.id).toBe('string')
      expect(f.jeitoDeEnsinar.trim().length, f.id).toBeGreaterThan(30)
    }
    expect(new Set(jeitos).size).toBe(14)

    // Foco nos quatro personagens-chave destacados pelo Caio
    expect(CIARAN.jeitoDeEnsinar).toMatch(/ferroviário|balcão/i)
    expect(CIARAN.jeitoDeEnsinar).toMatch(/soletra|horários|números/i)
    expect(CIARAN.jeitoDeEnsinar).toMatch(/DART|Howth/i)
    expect(AOIFE.jeitoDeEnsinar).toMatch(/música|ritmo/i)
    expect(AOIFE.jeitoDeEnsinar).toMatch(/grand.*lovely|pub/i)
    expect(MAEVE.jeitoDeEnsinar).toMatch(/origem|história das palavras|raízes/i)
    expect(MAEVE.jeitoDeEnsinar).toMatch(/opinião/i)
    expect(RONAN.jeitoDeEnsinar).toMatch(/preposições|parque|estações/i)
    expect(RONAN.jeitoDeEnsinar).toMatch(/patos/i)
  })

  it('fichaDoMorador expõe "Jeito de ensinar:" para Ciarán, Aoife, Maeve, Rónán e todos os 14', () => {
    for (const id of ['ciaran', 'aoife', 'maeve', 'ronan'] as const) {
      const txt = fichaDoMorador(F[id])
      expect(txt, id).toContain('Jeito de ensinar:')
      expect(txt, id).toContain(F[id].jeitoDeEnsinar)
    }
    for (const f of Object.values(F)) {
      expect(fichaDoMorador(f), f.id).toContain(`Jeito de ensinar: ${f.jeitoDeEnsinar}`)
    }
  })

  it('Ciarán alinhado 100% à cena da mala verde (dublin-arco-mala.ts) e sem "mala azul"', () => {
    const tudoCiaran = [CIARAN.quem, ...CIARAN.fatos, ...CIARAN.objetos.map(o => o.nota), ...UNIDADES_EN.flatMap(u => [...u.oportunidades, ...u.retorno])].join(' ')
    expect(tudoCiaran).not.toMatch(/mala azul|blue suitcase|blue bag/i)
    expect(CIARAN.fatos.join(' ')).toMatch(/mala verde/i)
    expect(CIARAN.fatos.join(' ')).toMatch(/plataforma dois/i)
    expect(CIARAN.fatos.join(' ')).toMatch(/E\. D\./)
    expect(CIARAN.fatos.join(' ')).toMatch(/10:15.*Belfast|Belfast.*10:15/i)
    expect(CIARAN.fatos.join(' ')).toMatch(/Moore Street/i)
    expect(CIARAN.fatos.join(' ')).toMatch(/Lost & Found/i)
    expect(CIARAN.fatos.join(' ')).toMatch(/Siobhán|Aoife|Maeve/)
    expect(CIARAN.objetos[0].nota).toMatch(/mala verde/i)
  })

  it('Rónán tem ficha ampla sobre St Stephen’s Green, bairro georgiano, comida e estações além dos patos', () => {
    const tudoRonan = [RONAN.quem, RONAN.personalidade, RONAN.jeitoDeEnsinar, RONAN.humor, ...RONAN.gostos, ...RONAN.opinioes, ...RONAN.relacoes, ...RONAN.fatos].join(' ')
    expect(RONAN).toMatchObject({ cenaPrimeiro: true, genero: 'm', cadencia: 'contador' })
    expect(RONAN.oferece).toBeUndefined()
    expect(tudoRonan).toMatch(/St Stephen’s Green/i)
    expect(tudoRonan).toMatch(/georgian/i)
    expect(tudoRonan).toMatch(/1880/)
    expect(tudoRonan).toMatch(/Lord Ardilaun|Guinness/i)
    expect(tudoRonan).toMatch(/1916/)
    expect(tudoRonan).toMatch(/coreto/i)
    expect(tudoRonan).toMatch(/jardim aromático/i)
    expect(tudoRonan).toMatch(/OPW/)
    expect(tudoRonan).toMatch(/Fusiliers’ Arch/i)
    expect(tudoRonan).toMatch(/Merrion Square/i)
    expect(tudoRonan).toMatch(/MoLI/)
    expect(tudoRonan).toMatch(/National Gallery/i)
    expect(tudoRonan).toMatch(/comer|café|chá|Irish stew/i)
    expect(tudoRonan).toMatch(/primavera.*verão.*outono.*inverno/i)
    expect(tudoRonan).toMatch(/turista/i)
    expect(tudoRonan).toMatch(/Fiona/)
    expect(tudoRonan).toMatch(/Séamus/)
    expect(tudoRonan).toMatch(/Aisling/)
    expect(tudoRonan).toMatch(/Orla/)
    expect(tudoRonan).toMatch(/patos/i)
    const falasRonan = Object.values(RONAN.local).flat().map(f => f.orig).join(' ')
    expect(falasRonan).not.toMatch(/look at the ducks/i)
  })

  it('Fiona, Eoin e Siobhán têm fichas autorais ricas, alinhadas às cenas e sem falas locais engessadas', () => {
    // Fiona (St Stephen’s Green)
    const tudoFiona = [FIONA.quem, FIONA.personalidade, FIONA.jeitoDeEnsinar, FIONA.humor, ...FIONA.gostos, ...FIONA.opinioes, ...FIONA.relacoes, ...FIONA.fatos].join(' ')
    expect(FIONA).toMatchObject({ cenaPrimeiro: true, genero: 'f' })
    expect(FIONA.oferece).toBeUndefined()
    expect(FIONA.jeitoDeEnsinar).toMatch(/ajuda/i)
    expect(FIONA.jeitoDeEnsinar).toMatch(/preposições/i)
    expect(tudoFiona).toMatch(/Biscuit/)
    expect(tudoFiona).toMatch(/coleira vermelha/i)
    expect(tudoFiona).toMatch(/esboços|desenho/i)
    expect(tudoFiona).toMatch(/cafés/i)
    expect(tudoFiona).toMatch(/Rónán/)
    expect(tudoFiona).toMatch(/Séamus/)
    expect(tudoFiona).toMatch(/Aisling/)

    // Eoin (Merrion Square / Trinity College — alinhado a dublin-arco-mala.ts)
    const tudoEoin = [EOIN.quem, EOIN.personalidade, EOIN.jeitoDeEnsinar, EOIN.humor, ...EOIN.gostos, ...EOIN.opinioes, ...EOIN.relacoes, ...EOIN.fatos].join(' ')
    expect(EOIN).toMatchObject({ cenaPrimeiro: true, genero: 'm' })
    expect(EOIN.oferece).toBeUndefined()
    expect(EOIN.jeitoDeEnsinar).toMatch(/passado simples/i)
    expect(EOIN.jeitoDeEnsinar).toMatch(/arquitetura|fanlight|brick/i)
    expect(tudoEoin).toMatch(/mala verde/i)
    expect(tudoEoin).toMatch(/E\. D\./)
    expect(tudoEoin).toMatch(/10:15/)
    expect(tudoEoin).toMatch(/Belfast/)
    expect(tudoEoin).toMatch(/Moore Street/)
    expect(tudoEoin).toMatch(/Merrion Square/)
    expect(tudoEoin).toMatch(/Trinity/)
    expect(tudoEoin).toMatch(/tijolo/i)
    expect(tudoEoin).toMatch(/janelas/i)
    expect(tudoEoin).toMatch(/fanlights/i)
    expect(tudoEoin).toMatch(/Maeve/)
    expect(tudoEoin).toMatch(/Séamus/)
    expect(tudoEoin).toMatch(/Ciarán/)
    expect(tudoEoin).toMatch(/Niamh/)
    const falasEoin = Object.values(EOIN.local).flat().map(f => f.orig).join(' ')
    expect(falasEoin).not.toMatch(/is it at the station\??/i)
    expect(falasEoin).not.toMatch(/i lost my bag\. a green bag\./i)

    // Siobhán (Ha’penny Bridge — alinhada a dublin-arco-mala.ts e dublin-cultura-parque.ts)
    const tudoSiobhan = [SIOBHAN.quem, SIOBHAN.personalidade, SIOBHAN.jeitoDeEnsinar, SIOBHAN.humor, ...SIOBHAN.gostos, ...SIOBHAN.opinioes, ...SIOBHAN.relacoes, ...SIOBHAN.fatos].join(' ')
    expect(SIOBHAN).toMatchObject({ cenaPrimeiro: true, genero: 'f' })
    expect(SIOBHAN.oferece).toBeUndefined()
    expect(SIOBHAN.jeitoDeEnsinar).toMatch(/direções/i)
    expect(SIOBHAN.jeitoDeEnsinar).toMatch(/registro rápido|polido/i)
    expect(tudoSiobhan).toMatch(/1816/)
    expect(tudoSiobhan).toMatch(/meio penny|halfpenny/i)
    expect(tudoSiobhan).toMatch(/Moore Street/)
    expect(tudoSiobhan).toMatch(/Temple Bar/)
    expect(tudoSiobhan).toMatch(/O’Connell Bridge/)
    expect(tudoSiobhan).toMatch(/Samuel Beckett Bridge/)
    expect(tudoSiobhan).toMatch(/Eoin.*mala verde|mala verde.*Connolly/i)
    expect(tudoSiobhan).toMatch(/Colin/)
    expect(tudoSiobhan).toMatch(/Aoife/)
    expect(tudoSiobhan).toMatch(/Ciarán/)
    expect(tudoSiobhan).toMatch(/Eoin/)
  })

  it('preços da tabela canônica (centavos) e quem não vende', () => {
    const tabela = Object.fromEntries(Object.values(F).map(f => [f.id, (f.oferece ?? []).map(o => [o.item, o.preco])]))
    expect(tabela).toEqual({
      ciaran: [], maeve: [], siobhan: [], declan: [], aisling: [], eoin: [], fiona: [], ronan: [], colin: [],
      aoife: [['dublin-tea', 250], ['dublin-irish-stew', 850]],
      niamh: [['dublin-soda-bread', 300], ['dublin-stew-veg', 450]],
      padraig: [['dublin-stew-veg', 450]],
      orla: [['dublin-postcard', 200], ['dublin-vintage-map', 500]],
      seamus: [['dublin-tea', 250], ['dublin-pocket-guide', 400]],
    })
    // os fatos dizem o mesmo preço em euro
    expect(F.aoife.fatos.join(' ')).toMatch(/2,50 €.*8,50 €/)
    expect(F.niamh.fatos.join(' ')).toMatch(/3,00 €.*4,50 €/)
    expect(F.padraig.fatos.join(' ')).toMatch(/4,50 €/)
    expect(F.orla.fatos.join(' ')).toMatch(/2,00 €.*5,00 €/)
    expect(F.seamus.fatos.join(' ')).toMatch(/2,50 €.*4,00 €/)
    expect(F.ciaran.fatos.join(' ')).toMatch(/Não vende nada/)
    expect(F.maeve.fatos.join(' ')).toMatch(/Não vende nada/)
    // viagem do portal: gratuita e instantânea
    expect(F.ciaran.fatos.join(' ')).toMatch(/gratuita e instantânea: zero euro, zero minuto/)
  })

  it('inglês irlandês sem caricatura e sem português nas falas em inglês', () => {
    const todas = Object.values(F).flatMap(f => Object.values(f.local).flat().map(x => x.orig)).join(' \n ')
    expect(todas).not.toMatch(/top o[’']? the mornin|begorrah|leprechaun|shamrock|faith and/i)
    for (const f of Object.values(F)) for (const x of Object.values(f.local).flat()) expect(parecePortuguesBr(x.orig, 'en'), `${f.id}: ${x.orig}`).toBe(false)
  })

  it('encontros simétricos entre os 14, sem conflito de horário, e cada morador cita os parceiros nas relações', () => {
    for (const f of Object.values(F)) {
      const horas = new Set<number>()
      for (const e of f.encontros) {
        expect(horas.has(e.hora), `${f.id} hora duplicada ${e.hora}`).toBe(false)
        horas.add(e.hora)
        expect(F[e.com], `${f.id} → ${e.com}`).toBeDefined()
        expect(F[e.com].encontros, `${e.com} ↔ ${f.id}`).toContainEqual({ com: f.id, hora: e.hora })
        expect(f.relacoes.some(r => r.startsWith(F[e.com].nome.split(' ')[0])), `${f.id} relaciona ${e.com}`).toBe(true)
      }
    }
  })

  it('objetos das 6 originais e do lote 1 (ronan, fiona, eoin, siobhan) têm en.lex.* em LEX_DUBLIN e curriculoEn, sem falsos positivos em pt', () => {
    const lexIds = new Set(LEX_DUBLIN.map(i => i.id))
    const slugsCobertos = new Set<string>()
    for (const id of [...ORIGINAIS_6, ...LOTE_1_4]) for (const o of F[id].objetos) {
      const slug = o.orig.replace(/^(?:the|a|an)\s+/i, '').toLowerCase().replace(/\s+/g, '-')
      const lexId = `en.lex.${slug}`
      expect(lexIds.has(lexId), `${id}: ${o.orig} (${lexId}) em LEX_DUBLIN`).toBe(true)
      expect(IDS.has(lexId), `${id}: ${o.orig} (${lexId}) em curriculoEn`).toBe(true)
      expect(acharItens('en', ITENS, o.orig), `${id}: acharItens("${o.orig}")`).toContain(lexId)
      slugsCobertos.add(lexId)
    }
    expect(slugsCobertos.size).toBeGreaterThanOrEqual(25)
    expect(acharItens('en', ITENS, 'A cup of tea, please.')).toEqual(expect.arrayContaining(['en.lex.tea', 'en.can.pedir-comida']))
    expect(acharItens('en', ITENS, 'Could I have an Irish stew?')).toContain('en.lex.irish-stew')
    expect(acharItens('en', ITENS, 'Where is the Book of Kells?')).toEqual(expect.arrayContaining(['en.lex.book-of-kells', 'en.can.localizar']))
    expect(acharItens('en', ITENS, 'Cross the bridge over the river and pass through the arch.')).toEqual(
      expect.arrayContaining(['en.lex.bridge', 'en.lex.river', 'en.lex.arch']),
    )
    expect(acharItens('en', ITENS, 'A small red collar and a dog lead behind the bench near the lake and flowerbed.')).toEqual(
      expect.arrayContaining(['en.lex.red-collar', 'en.lex.lead', 'en.lex.bench', 'en.lex.lake', 'en.lex.flowerbed']),
    )
    expect(acharItens('en', ITENS, 'He drew the Georgian door in his notebook.')).toEqual(
      expect.arrayContaining(['en.lex.door', 'en.lex.notebook']),
    )
    // português não gera evidência falsa de en.lex
    for (const t of [
      'quero um chá',
      'quanto custa o mapa?',
      'onde fica a biblioteca?',
      'o que é isso?',
      'o cachorro perdeu a coleira vermelha e a guia perto do banco do lago',
      'atravessei a ponte sobre o rio pelo arco até o canteiro de flores',
      'anotei no meu caderno a porta da praça',
    ]) {
      expect(acharItens('en', ITENS, t).filter(id => id.startsWith('en.lex.')), t).toEqual([])
    }
  })

  it('pacote de idioma en.ts demonstra dois canais (resposta + ensino com 2–3 itens, dois jeitos e gancho)', () => {
    const ex = pacoteEn.exemplos ?? ''
    expect(ex).toMatch(/dois canais/i)
    expect(ex).toMatch(/Canal 1/)
    expect(ex).toMatch(/Canal 2/)
    expect(ex).toMatch(/nota cultural/i)
    expect(ex).toMatch(/correcao: \[\]/)
    expect(ex).toMatch(/ensino: \[\]/)
    // Cada exemplo pedagógico com ensino oferece múltiplos itens separados por `|`
    const blocosEnsino = [...ex.matchAll(/ensino: \[([^\]]+)\]/g)].map(m => m[1])
    expect(blocosEnsino.length).toBeGreaterThanOrEqual(3)
    for (const bloco of blocosEnsino) expect(bloco.split('|').length).toBeGreaterThanOrEqual(2)
  })

  it('conteúdo puro (sem DOM e sem API paga)', () => {
    for (const arq of ['content/conversa/dublin.ts', 'content/dublin-lexico.ts']) {
      expect(validateContentPurity(arq, readFileSync(fileURLToPath(new URL(`../../${arq}`, import.meta.url)), 'utf8')), arq).toEqual([])
    }
  })
})

describe('Dublin: currículo (ids reais)', () => {
  it('todo id citado pelas 14 fichas e por PERCURSO_EN existe no currículo de inglês', () => {
    const faltam = idsCitados().filter(id => !IDS.has(id))
    expect(faltam, TEM_CURRICULO_EN ? 'ids ausentes de src/content/curriculo/en.ts (espalhar LEX_DUBLIN e conferir os can)' : 'fixture').toEqual([])
    expect(idsCitados().every(id => id.startsWith('en.'))).toBe(true)
  })
  it.runIf(TEM_CURRICULO_EN)('com o currículo real: os en.lex.* de Dublin estão lá, com as mesmas formas', () => {
    for (const lex of LEX_DUBLIN) expect(ITENS.find(i => i.id === lex.id)?.formas, lex.id).toEqual(expect.arrayContaining(lex.formas!))
  })
  it('percurso A1 → A2 → B1, ordenado, cada unidade aberta por um morador de FICHAS_DUBLIN e requisitos já vistos antes', () => {
    expect(PERCURSO_EN.lang).toBe('en')
    const niveis = UNIDADES_EN.map(u => u.nivel)
    expect(niveis.filter(n => n === 'A1').length).toBeGreaterThanOrEqual(6)
    expect(niveis.filter(n => n === 'A2').length).toBeGreaterThanOrEqual(3)
    expect(niveis.filter(n => n === 'B1').length).toBeGreaterThanOrEqual(3)
    expect([...niveis].sort()).toEqual(niveis)
    const ordens = UNIDADES_EN.map(u => u.ordem)
    expect([...ordens].sort((a, b) => a - b)).toEqual(ordens)
    const vistos = new Set<string>()
    for (const u of UNIDADES_EN) {
      expect(F[u.npc], u.id).toBeDefined()
      for (const r of u.requer) expect(vistos.has(r), `${u.id} requer ${r}`).toBe(true)
      for (const c of u.can) expect(u.alvos.includes(c) || u.can.length > 1, `${u.id}: ${c}`).toBe(true)
      for (const id of [...u.can, ...u.alvos]) vistos.add(id)
    }
    expect(new Set(UNIDADES_EN.map(u => u.npc))).toEqual(new Set(ORIGINAIS_6))
  })
})

describe('Dublin: modo local (sem API) em inglês', () => {
  it('saudação, agradecimento, não entendi e despedida funcionam para todos os 14 moradores', () => {
    for (const npc of Object.keys(F)) {
      expect(local(npc, 'Hello!').sentido, npc).toBe('cumprimentou')
      expect(local(npc, 'Good morning').sentido, npc).toBe('cumprimentou')
      expect(local(npc, 'Thank you!').sentido, npc).toBe('agradeceu')
      expect(local(npc, 'Cheers').sentido, npc).toBe('agradeceu')
      expect(local(npc, "Sorry, I don't understand").sentido, npc).toBe('não entendeu')
      expect(local(npc, 'Sorry?').sentido, npc).toBe('não entendeu')
      expect(local(npc, 'Bye!').acao, npc).toBe('despedir')
      expect(local(npc, 'See you later').acao, npc).toBe('despedir')
      const r = local(npc, 'xyz')
      expect(r.sentido).toBe('algo que o modo local não entende')
      expect(r.fala.map(f => f.orig).join(' ')).not.toMatch(/[぀-ヿ一-鿿؀-ۿ]/u)
    }
    expect(local('ciaran', 'Hello!').fala[0]).toEqual(F.ciaran.local.saudacao[0])
    expect(local('ciaran', 'Bye!').fala[0]).toEqual(F.ciaran.local.despedida[0])
    expect(local('ronan', 'Hello!').fala[0]).toEqual(F.ronan.local.saudacao[0])
  })
  it('nome: "My name is Caio" e "I\'m Caio"; origem e estado não são nome', () => {
    const r = local('maeve', 'My name is Caio')
    expect(r).toMatchObject({ sentido: 'disse o nome', assunto: 'apresentação' })
    expect(r.fala[0].orig).toBe('Nice to meet you, Caio!')
    expect(r.lembrar[0].texto).toBe('o jogador se chama Caio')
    expect(local('aoife', "Hi, I'm Caio").fala[0].orig).toBe('Nice to meet you, Caio!')
    expect(local('aoife', "I'm Brazilian").sentido).not.toBe('disse o nome')
    expect(local('aoife', "I'm Hungry").sentido).not.toBe('disse o nome')
  })
  it('pergunta de objeto: "What is the soda bread?" ensina o objeto certo (singular e plural)', () => {
    const r = local('niamh', 'What is the soda bread?')
    expect(r.fala[0]).toEqual({ orig: 'This is the soda bread.', rom: '', pt: 'É o pão de soda.' })
    expect(r.ensino[0].nota).toMatch(/3,00 €/)
    expect(local('niamh', 'vegetables?').fala[0].orig).toBe('These are the vegetables.')
    expect(local('maeve', "What's the Book of Kells?").fala[0].orig).toBe('This is the Book of Kells.')
    expect(local('ciaran', 'o que é a mala?').fala[0].orig).toBe('This is the suitcase.')
    expect(local('ronan', 'What is the lake?').fala[0].orig).toBe('This is the lake.')
  })
  it('pedido: entrega o item certo com artigo inglês e a oferta da ficha', () => {
    expect(local('aoife', 'A cup of tea, please')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-tea' })
    expect(local('aoife', 'A cup of tea, please').fala[0].orig).toBe('Here you go: a tea. Enjoy!')
    expect(local('aoife', "I'd like an Irish stew")).toMatchObject({ acao: 'oferecer_item', item: 'dublin-irish-stew' })
    expect(local('aoife', "I'd like an Irish stew").fala[0].orig).toBe('Here you go: an Irish stew. Enjoy!')
    expect(local('niamh', 'Can I have a bag of vegetables?')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-stew-veg' })
    expect(local('niamh', 'Can I have a bag of vegetables?').fala[0].orig).toBe('Here you go: some vegetables. Enjoy!')
    expect(local('niamh', 'A soda bread, thanks')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-soda-bread' })
    expect(local('padraig', 'Can I have a bag of vegetables?')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-stew-veg' })
    expect(local('orla', 'Two postcards, please')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-postcard' })
    expect(local('orla', 'Could I have an old map?')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-vintage-map' })
    expect(local('seamus', 'A guidebook, please')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-pocket-guide' })
    expect(local('seamus', 'A pot of tea, please')).toMatchObject({ acao: 'oferecer_item', item: 'dublin-tea' })
  })
  it('recusa de venda: Ciarán, Maeve, Rónán, Fiona, Eoin e Siobhán não vendem nada, nem com pedido explícito', () => {
    for (const npc of ['ciaran', 'maeve', 'ronan', 'fiona', 'eoin', 'siobhan']) for (const t of ['A cup of tea, please', "I'd like a guidebook", 'Can I have a map, please?']) {
      const r = local(npc, t)
      expect(r.acao, `${npc}: ${t}`).not.toBe('oferecer_item')
      expect(r.item, `${npc}: ${t}`).toBe('')
    }
  })
})

describe('Dublin: turno completo (processarTurno) com venda e evidência en.*', () => {
  it('abre com a saudação em inglês, vende o chá da Aoife por 250 e registra evidência en.lex.tea do jogador', async () => {
    const p = partidaVazia()
    const abre = await processarTurno(p, ped('t-dub-00001', 'aoife', ''), deps())
    expect(abre.resposta.fala[0].orig).toMatch(/^(Hello! Come in!|Hiya!)/)
    const r = await processarTurno(p, ped('t-dub-00002', 'aoife', 'A cup of tea, please!'), deps(T0 + 60_000))
    expect(r.venda).toMatchObject({ item: 'dublin-tea', preco: 250 })
    expect(r.evidencias.some(e => e.item === 'en.lex.tea' && e.iniciativa === 'jogador')).toBe(true)
    expect(r.evidencias.some(e => e.item === 'en.can.pedir-comida' && e.iniciativa === 'jogador')).toBe(true)
    expect(r.evidencias.every(e => e.item.startsWith('en.') || e.item.startsWith('x:en:'))).toBe(true)
  })
  it('sem dinheiro não vende; Ciarán nunca vende, nem se o modelo tentar', async () => {
    const pobre = await processarTurno(partidaVazia(), ped('t-dub-00003', 'aoife', "I'd like an Irish stew", { dinheiro: 100 }), deps())
    expect(pobre.venda).toBeFalsy()
    const modelo: Modelo = async () => ({
      r: { ...local('aoife', 'A cup of tea, please'), acao: 'oferecer_item', item: 'dublin-tea' },
      m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' },
    })
    const r = await processarTurno(partidaVazia(), ped('t-dub-00004', 'ciaran', 'A cup of tea, please'), { ...deps(), modelo })
    expect(r.venda).toBeFalsy()
  })
  it('a ficha da Aoife declara "Pedir uma bebida" com objetivo e expressões do currículo', () => {
    const op = AOIFE.oportunidades![0]
    expect(op.situacao).toBe('Pedir uma bebida')
    for (const id of [op.objetivo, ...op.expressoes]) expect(IDS.has(id), id).toBe(true)
    expect(op.fechada.orig).not.toMatch(/\btea\b/i)
  })
  it('processarTurno registra evidência en.lex.* dos novos objetos de ronan, fiona, eoin e siobhan', async () => {
    const casos: [string, string, string[]][] = [
      ['ronan', 'Where is the flowerbed next to the lake and the bench?', ['en.lex.flowerbed', 'en.lex.lake', 'en.lex.bench']],
      ['fiona', 'I saw a small red collar and a dog lead behind the bench.', ['en.lex.red-collar', 'en.lex.lead', 'en.lex.bench']],
      ['eoin', 'Nice notebook! Did you draw the Georgian door?', ['en.lex.notebook', 'en.lex.door']],
      ['siobhan', 'Cross the bridge over the river and go through the arch.', ['en.lex.bridge', 'en.lex.river', 'en.lex.arch']],
    ]
    for (const [i, [npc, entrada, esperados]] of casos.entries()) {
      const r = await processarTurno(partidaVazia(), ped(`t-dub-lote1-${i}`, npc, entrada), deps(T0 + i * 60_000))
      expect(r.venda, npc).toBeFalsy()
      for (const item of esperados) {
        expect(r.evidencias.some(e => e.item === item && e.iniciativa === 'jogador'), `${npc}: ${item}`).toBe(true)
      }
    }
  })
})
