// Conversa livre em Kyoto (#476): fichas de Haruto, Tanaka-san, Mei, Fumiko, Kazuo-san e Kōsei,
// motor em japonês (kana/kanji/romaji), modo local, boatos entre eles e o gatilho que não engole a cena.
// Os 3 originais (HARUTO/TANAKA/MEI) e as 10 unidades originais ficam 100% intactos; as 6 unidades novas vêm depois.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FICHAS, PERCURSOS } from '../../content/conversa/index.ts'
import { FICHAS_KYOTO, PERCURSO_JA, UNIDADES_JA, HARUTO, TANAKA, MEI } from '../../content/conversa/kyoto.ts'
import { curriculoDe } from '../../content/curriculo/index.ts'
import { kyoto } from '../../content/kyoto.ts'
import { kyotoMapa } from '../../content/kyoto-mapa.ts'
import { rpg } from '../../content/rpg.ts'
import { world } from '../../content/world.ts'
import { CANONICAL_KNOWLEDGE } from '../conhecimento.ts'
import { newGame } from '../game.ts'
import { validateContentPurity } from '../validar-conteudo.ts'
import { fichasDaCidade } from './ficha-derivada.ts'
import { substituiCena } from './gatilho.ts'
import { respostaLocal } from './local.ts'
import { acharItens, aplicarMemoria, boatosDentroDoMundo, dispensarPorNivel, memoriaVazia, registroVazio, unidadeAtual, unidadeConcluida, validarAcao } from './motor.ts'
import { sistemaEstavel } from './prompt.ts'
import type { PedidoTurno, RespostaNpc } from './tipos.ts'
import { montarContexto, partidaVazia, processarTurno, relacao, type Modelo } from './turno.ts'

const ITENS = curriculoDe('ja')!.itens
const IDS = new Set(ITENS.map(i => i.id))
const F = FICHAS_KYOTO
const SEIS_NO_UNICO = ['fumiko', 'haruto', 'kazuo', 'kosei', 'mei', 'tanaka'] as const
const NOVOS = ['fumiko', 'kazuo', 'kosei'] as const
const PROMOVIDOS = ['sakura', 'yuki', 'daiki', 'ren', 'aoi', 'sora', 'sota', 'naoko', 'sato', 'kenji', 'yamada', 'mika'] as const
const resp = (over: Partial<RespostaNpc> = {}): RespostaNpc => ({ fala: [{ orig: 'そうですか。', rom: 'Sō desu ka.', pt: 'É mesmo?' }], sentido: '', entendeu: true, reformulacao: [], correcao: [], ensino: [], sugestoes: [], lembrar: [], mencionadas: [], cumpridas: [], apelido: '', improvisos: [], assunto: 'casa', acao: 'nenhuma', item: '', ...over })
const ped = (turno: string, entrada: string, over: Partial<PedidoTurno> = {}): PedidoTurno => ({ turno, cidade: 'kyoto', npc: 'haruto', entrada, nivel: 'A1', hora: 10, tJogo: Date.UTC(2026, 11, 7, 10), dinheiro: 1000, missao: '', revisar: [], camadas: { rom: false, pt: true }, sugestoesMostradas: [], ...over })
const semApi: Modelo = async () => null
const deps = (modelo: Modelo = semApi, agora = 1_800_000_000_000) => ({ fichas: F, percurso: PERCURSO_JA, itens: ITENS, agora, modelo })
const local = (npc: string, entrada: string, turno = 0) => respostaLocal({ ficha: F[npc], memoria: memoriaVazia(), entrada, turno, sugestoes: [], itens: ITENS })
const lem = (texto: string, privada = false) => ({ tipo: 'contou' as const, texto, importancia: 3 as const, privada, quem: '' as const, corrige: '' })

describe('Kyoto: fichas canônicas', () => {
  it('18/18 moradores com ficha autoral (6 de nó único sem capítulos + 12 promovidos com cenaPrimeiro), cadências 2/2/2 nos 6 originais', () => {
    expect(Object.keys(FICHAS.kyoto).sort()).toEqual([...SEIS_NO_UNICO, ...PROMOVIDOS].sort())
    const npcs = world.cities.kyoto!.content.npcs
    expect(Object.keys(F)).toHaveLength(npcs.length)
    for (const id of Object.keys(F)) {
      const n = npcs.find(x => x.id === id)
      expect(n?.modelo, id).toBeTruthy()
      expect(n?.if, id).toBeUndefined()
      expect(F[id]).toMatchObject({ id, cidade: 'kyoto', lang: 'ja' })
    }
    for (const id of SEIS_NO_UNICO) {
      const n = npcs.find(x => x.id === id)
      expect(n?.capitulos, id).toBeUndefined()
      expect(F[id].cenaPrimeiro, id).toBeUndefined()
    }
    const cad: Record<string, number> = {}
    for (const id of SEIS_NO_UNICO) cad[F[id].cadencia] = (cad[F[id].cadencia] ?? 0) + 1
    expect(cad).toEqual({ contador: 2, lacônico: 2, perguntador: 2 })
    expect([F.fumiko.cadencia, F.kazuo.cadencia, F.kosei.cadencia]).toEqual(['perguntador', 'contador', 'lacônico'])
    expect(PERCURSOS.ja).toBe(PERCURSO_JA)
  })
  it('os 3 originais seguem intactos (cadência, objetos, encontros, oferta da Tanaka)', () => {
    expect(HARUTO).toMatchObject({ id: 'haruto', cadencia: 'contador' })
    expect(HARUTO.objetos.map(o => o.orig)).toEqual(['かんな', 'のみ', 'のこぎり', 'ひのき', 'くみもの', 'めいし'])
    expect(HARUTO.encontros).toEqual([{ com: 'tanaka', hora: 15 }, { com: 'mei', hora: 9 }])
    expect(HARUTO.oferece).toBeUndefined()
    expect(TANAKA).toMatchObject({ id: 'tanaka', cadencia: 'perguntador' })
    expect(TANAKA.oferece).toEqual([{ item: 'dango', preco: 200, pt: 'dango', exige: ['ja.can.pedir-comida', 'ja.gram.onegaishimasu-kudasai', 'ja.can.escolher-prato', 'ja.lex.だんご'] }])
    expect(TANAKA.encontros).toEqual([{ com: 'haruto', hora: 15 }, { com: 'mei', hora: 18 }])
    expect(MEI).toMatchObject({ id: 'mei', cadencia: 'lacônico' })
    // #1028: preserva os 2 objetos originais na frente e completa com といし e えんぴつ para a régua de ficha rica (≥ 3)
    expect(MEI.objetos.map(o => o.orig)).toEqual(['ほうき', 'スケッチブック', 'といし', 'えんぴつ'])
    expect(MEI.encontros).toEqual([{ com: 'haruto', hora: 9 }, { com: 'tanaka', hora: 18 }])
  })
  it('encontros simétricos nos 6 triângulos (2 originais intactos + 4 fios); originais não cruzam com novos nem promovidos', () => {
    for (const f of Object.values(F)) for (const e of f.encontros) {
      expect(F[e.com], `${f.id} → ${e.com}`).toBeDefined()
      expect(F[e.com].encontros, `${e.com} ↔ ${f.id}`).toContainEqual({ com: f.id, hora: e.hora })
    }
    const pares = new Set(Object.values(F).flatMap(f => f.encontros.map(e => [f.id, e.com].sort().join('-'))))
    expect([...pares].sort()).toEqual([
      'aoi-mika', 'aoi-yamada', 'daiki-kenji', 'daiki-sora',
      'fumiko-kazuo', 'fumiko-kosei', 'haruto-mei', 'haruto-tanaka',
      'kazuo-kosei', 'kenji-sora', 'mei-tanaka', 'mika-yamada',
      'naoko-ren', 'naoko-sato', 'ren-sato', 'sakura-sota', 'sakura-yuki', 'sota-yuki',
    ])
    for (const id of ['haruto', 'tanaka', 'mei']) expect(F[id].encontros.every(e => ['haruto', 'tanaka', 'mei'].includes(e.com)), id).toBe(true)
    for (const id of NOVOS) expect(F[id].encontros.every(e => (NOVOS as readonly string[]).includes(e.com)), id).toBe(true)
    for (const id of PROMOVIDOS) expect(F[id].encontros.every(e => (PROMOVIDOS as readonly string[]).includes(e.com)), id).toBe(true)
    expect(F.fumiko.encontros).toEqual([{ com: 'kosei', hora: 8 }, { com: 'kazuo', hora: 11 }])
    expect(F.kazuo.encontros).toEqual([{ com: 'fumiko', hora: 11 }, { com: 'kosei', hora: 16 }])
    expect(F.kosei.encontros).toEqual([{ com: 'fumiko', hora: 8 }, { com: 'kazuo', hora: 16 }])
  })
  it('objetos e falas locais dos 3 novos: japonês com romanização, português preenchido, 7 campos, 4 objetos', () => {
    for (const id of NOVOS) {
      const f = F[id]
      expect(f.objetos.length, id).toBe(4)
      for (const o of f.objetos) expect(o.orig && o.rom && o.pt && o.nota, `${id}: ${o.orig}`).toBeTruthy()
      // primeira palavra de conteúdo distinta em cada ficha (o modo local casa por ela)
      const primeiras = f.objetos.map(o => o.pt.toLowerCase().split(/[ ,(]/).find(w => w && !['o', 'a', 'os', 'as', 'um', 'uma'].includes(w)))
      expect(new Set(primeiras).size, id).toBe(4)
      expect(Object.keys(f.local).sort()).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) for (const x of falas) expect(x.orig && x.rom && x.pt, `${id}: ${x.orig}`).toBeTruthy()
      expect(f.oferece, id).toBeUndefined() // nenhum dos três vende pela conversa livre
    }
  })
  it('todo id citado no percurso existe em curriculoDe("ja"); fontes idem', () => {
    const citados = PERCURSO_JA.unidades.flatMap(u => [...u.can, ...u.requer, ...u.alvos])
    for (const id of citados) expect(IDS.has(id), id).toBe(true)
    const fontes = new Set(curriculoDe('ja')!.fontes.map(x => x.id))
    for (const u of PERCURSO_JA.unidades) for (const x of u.fontes) expect(fontes.has(x.fonte), `${u.id}: ${x.fonte}`).toBe(true)
    expect(new Set(PERCURSO_JA.unidades.map(u => u.npc))).toEqual(new Set(['haruto', 'tanaka', 'mei', 'fumiko', 'kazuo', 'kosei']))
  })
  it('as 10 unidades originais seguem na frente e intactas; as 6 novas vêm depois, ordem crescente por nível', () => {
    const us = UNIDADES_JA
    expect(us.slice(0, 10).map(u => u.id)).toEqual(['ja-a1-01', 'ja-a1-02', 'ja-a1-03', 'ja-a1-04', 'ja-a1-05', 'ja-a1-06', 'ja-a1-07', 'ja-a2-01', 'ja-a2-02', 'ja-a2-03'])
    expect(us.slice(0, 10).map(u => u.alvos)).toEqual([
      ['ja.lex.こんにちは', 'ja.can.agradecer-e-desculpar'],
      ['ja.can.pedir-para-repetir', 'ja.can.perguntar-como-se-diz'],
      ['ja.can.apresentar-se', 'ja.can.perguntar-origem'],
      ['ja.lex.これ', 'ja.gram.wa-nan-desu-ka'],
      ['ja.gram.ga-suki', 'ja.lex.おいしい'],
      ['ja.can.pedir-comida', 'ja.lex.おねがいします'],
      ['ja.lex.どこ', 'ja.can.perguntar-onde-alguem-esta'],
      ['ja.can.falar-do-trabalho', 'ja.gram.te-imasu-estado'],
      ['ja.can.comentar-o-tempo', 'ja.gram.mashita'],
      ['ja.gram.ta-koto-ga-aru', 'ja.gram.masen-ka'],
    ])
    const novas = us.slice(10)
    expect(novas.map(u => u.id)).toEqual(['ja-a1-08', 'ja-a1-09', 'ja-a1-10', 'ja-a2-04', 'ja-a2-05', 'ja-a2-06'])
    expect(novas.map(u => u.npc).sort()).toEqual(['fumiko', 'fumiko', 'kazuo', 'kazuo', 'kosei', 'kosei'])
    expect(us.filter(u => u.nivel === 'A1').map(u => u.ordem)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(us.filter(u => u.nivel === 'A2').map(u => u.ordem)).toEqual([101, 102, 103, 104, 105, 106])
    expect(novas.filter(u => u.nivel === 'A1').every(u => u.ordem > 7 && u.ordem < 100)).toBe(true)
    expect(novas.filter(u => u.nivel === 'A2').every(u => u.ordem > 103)).toBe(true)
    expect(new Set(us.map(u => u.id)).size).toBe(us.length)
  })
  it('o percurso continua começando em ja-a1-01 (A1) e ja-a2-01 (A2); as novas não furam a fila', () => {
    expect(unidadeAtual(PERCURSO_JA, registroVazio(), 'A1')?.id).toBe('ja-a1-01')
    const regA2 = registroVazio()
    dispensarPorNivel(PERCURSO_JA, regA2, 'A2')
    expect(unidadeAtual(PERCURSO_JA, regA2, 'A2')?.id).toBe('ja-a2-01')
    expect(regA2.evidencias).toEqual([])
  })
  it('cada alvo das 6 unidades novas é reconhecível por acharItens em escrita nativa E em romaji', () => {
    for (const u of UNIDADES_JA.slice(10)) for (const a of u.alvos) {
      const it = ITENS.find(i => i.id === a)!
      expect(it, a).toBeTruthy()
      expect((it.formas ?? []).some(f => acharItens('ja', ITENS, f).includes(a)), `${u.id}: ${a} nativa`).toBe(true)
      expect((it.romanizacao ?? []).some(r => acharItens('ja', ITENS, r).includes(a)), `${u.id}: ${a} romaji`).toBe(true)
    }
  })
  it('frases reais das lições casam os alvos novos (kana, kanji e romaji)', () => {
    const tem = (t: string, id: string) => acharItens('ja', ITENS, t).includes(id)
    expect(tem('さかなが好きです', 'ja.gram.ga-suki')).toBe(true)
    expect(tem('さかなが好きです', 'ja.lex.さかな')).toBe(true)
    expect(tem('sakana ga suki desu', 'ja.lex.さかな')).toBe(true)
    expect(tem('わさびはちょっと…', 'ja.gram.wa-chotto')).toBe(true)
    expect(tem('wasabi wa chotto', 'ja.gram.wa-chotto')).toBe(true)
    expect(tem('トイレはありますか', 'ja.gram.arimasu-ka')).toBe(true)
    expect(tem('トイレはありますか', 'ja.lex.トイレ')).toBe(true)
    expect(tem('toire wa arimasu ka', 'ja.lex.トイレ')).toBe(true)
    expect(tem('部屋', 'ja.lex.部屋')).toBe(true)
    expect(tem('へや', 'ja.lex.部屋')).toBe(true)
    expect(tem('heya', 'ja.lex.部屋')).toBe(true)
    expect(tem('そうじ', 'ja.lex.そうじ')).toBe(true)
    expect(tem('掃除', 'ja.lex.そうじ')).toBe(true)
    expect(tem('souji', 'ja.lex.そうじ')).toBe(true)
    expect(tem('予定', 'ja.lex.予定')).toBe(true)
    expect(tem('よてい', 'ja.lex.予定')).toBe(true)
    expect(tem('yotei', 'ja.lex.予定')).toBe(true)
    expect(tem('日曜日がいいです', 'ja.gram.ga-ii-desu')).toBe(true)
    expect(tem('nichiyoubi ga ii desu', 'ja.gram.ga-ii-desu')).toBe(true)
    expect(tem('朝ご飯', 'ja.lex.朝ご飯')).toBe(true)
    expect(tem('あさごはん', 'ja.lex.朝ご飯')).toBe(true)
    expect(tem('asagohan', 'ja.lex.朝ご飯')).toBe(true)
    expect(tem('ごはん', 'ja.lex.ごはん')).toBe(true)
    expect(tem('gohan', 'ja.lex.ごはん')).toBe(true)
    expect(tem('いつもごはんを食べます', 'ja.gram.frequencia-basica')).toBe(true)
    expect(tem('itsumo', 'ja.gram.frequencia-basica')).toBe(true)
    expect(tem('まちや', 'ja.lex.まちや')).toBe(true)
    expect(tem('machiya', 'ja.lex.まちや')).toBe(true)
    expect(tem('広くないです', 'ja.gram.adjetivos-negativo')).toBe(true)
    expect(tem('kunai desu', 'ja.gram.adjetivos-negativo')).toBe(true)
    expect(tem('お寺で働いています', 'ja.can.falar-do-trabalho')).toBe(true)
    expect(tem('de hataraite imasu', 'ja.can.falar-do-trabalho')).toBe(true)
    expect(tem('掲示板', 'ja.lex.掲示板')).toBe(true)
    expect(tem('けいじばん', 'ja.lex.掲示板')).toBe(true)
    expect(tem('keijiban', 'ja.lex.掲示板')).toBe(true)
    expect(tem('そうじをしたことがありますか', 'ja.gram.ta-koto-ga-aru')).toBe(true)
    expect(tem('ta koto ga arimasu', 'ja.gram.ta-koto-ga-aru')).toBe(true)
    expect(tem('そうじをしませんか', 'ja.gram.masen-ka')).toBe(true)
    expect(tem('masen ka', 'ja.gram.masen-ka')).toBe(true)
  })
  it('cada unidade nova pode ser concluída: alvos usados pelo jogador fecham a unidade', () => {
    for (const u of UNIDADES_JA.slice(10)) {
      const reg = registroVazio()
      for (const a of u.alvos) reg.evidencias.push({ item: a, nivel: 'recuperado', iniciativa: 'jogador', apoios: [], t: 1, onde: '', modo: 'autonoma', npc: u.npc, trecho: '', conversa: '' })
      expect(unidadeConcluida(reg, u), u.id).toBe(true)
    }
  })
  it('cada objeto dos 3 novos tem item ja.lex.* verificável (kanji/kana/romaji)', () => {
    for (const id of NOVOS) for (const o of F[id].objetos) {
      const it = ITENS.find(i => i.id === `ja.lex.${o.orig}`)
      expect(it, `${id}: ja.lex.${o.orig}`).toBeTruthy()
      expect(it!.fontes[0].fonte).toBe('jogo-kyoto')
      expect(acharItens('ja', ITENS, o.orig), `${id}: ${o.orig}`).toContain(it!.id)
      expect(acharItens('ja', ITENS, o.rom), `${id}: ${o.rom}`).toContain(it!.id)
    }
  })
  it('o arquivo de fichas é só dado (pureza de src/content)', () => {
    expect(validateContentPurity('conversa/kyoto.ts', readFileSync(join(process.cwd(), 'src/content/conversa/kyoto.ts'), 'utf8'))).toEqual([])
  })
})

describe('Kyoto: prompt estável em japonês', () => {
  it('cada ficha: estável, longa, diz japonês e Kyoto, sem dado dinâmico nem árabe', () => {
    for (const f of Object.values(F)) {
      const s = sistemaEstavel(f)
      expect(sistemaEstavel(f), f.id).toBe(s)
      expect(s.length, f.id).toBeGreaterThan(2500)
      expect(s, f.id).toContain('aprende japonês')
      expect(s, f.id).toContain('kyoto')
      expect(s, f.id).not.toMatch(/Hora agora|visitas:/)
      expect(s, f.id).not.toMatch(/[؀-ۿ]/u)
      expect(s, f.id).toContain('wakarimasen')
    }
  })
  it('as 3 fichas novas não vazam outro idioma (alemão/mandarim/árabe) nem renderizam parênteses vazios', () => {
    for (const id of NOVOS) {
      const s = sistemaEstavel(F[id])
      expect(s, id).not.toMatch(/alemão|Deutsch|mandarim|árabe/)
      expect(s, id).not.toContain('()')
      expect(s, id).toMatch(/\([^)]+\):/) // objetos renderizam a romanização entre parênteses
    }
  })
})

describe('Kyoto: modo local (sem API) responde em japonês', () => {
  it('saudação, retorno, obrigado, não entendi e despedida', () => {
    for (const id of NOVOS) {
      expect(local(id, 'こんにちは').sentido, id).toBe('cumprimentou')
      expect(local(id, 'こんにちは').fala[0].orig, id).toBe(F[id].local.saudacao[0].orig)
      expect(local(id, 'ありがとう').sentido, id).toBe('agradeceu')
      expect(local(id, 'わかりません').sentido, id).toBe('não entendeu')
      expect(local(id, 'さようなら'), id).toMatchObject({ sentido: 'despedida', acao: 'despedir' })
      expect(local(id, 'xyz').sentido, id).toBe('algo que o modo local não entende')
    }
  })
  it('guarda o nome (watashi wa / わたしは)', () => {
    for (const id of NOVOS) for (const t of ['watashi wa Caio desu', 'わたしはカイオです']) {
      const r = local(id, t)
      expect(r.lembrar[0], `${id}: ${t}`).toMatchObject({ importancia: 3 })
      expect(r.lembrar[0].texto, `${id}: ${t}`).toMatch(/^o jogador se chama /)
    }
  })
  it('ensina o objeto citado em kana, romaji e português, em qualquer turno', () => {
    for (const id of NOVOS) for (const o of F[id].objetos) for (const turno of [0, 1, 2, 3]) {
      expect(local(id, o.rom, turno).fala[0].orig, `${id} rom ${o.rom} t${turno}`).toBe(`${o.orig}です。`)
      expect(local(id, `o que é ${o.pt}?`, turno).fala[0].orig, `${id} pt ${o.pt} t${turno}`).toBe(`${o.orig}です。`)
      expect(local(id, o.orig, turno).fala[0].orig, `${id} orig ${o.orig} t${turno}`).toBe(`${o.orig}です。`)
      expect(local(id, o.rom, turno).ensino[0].nota, `${id} nota`).toBe(o.nota)
    }
  })
  it('objeto de kanji comum também ensina pela forma hiragana (朝ご飯/部屋/掲示板/予定)', () => {
    for (const turno of [0, 1, 2, 3]) {
      expect(local('fumiko', 'あさごはん', turno).fala[0].orig).toBe('朝ご飯です。')
      expect(local('kazuo', 'へや', turno).fala[0].orig).toBe('部屋です。')
      expect(local('kosei', 'けいじばん', turno).fala[0].orig).toBe('掲示板です。')
      expect(local('kosei', 'よてい', turno).fala[0].orig).toBe('予定です。')
      expect(local('kosei', 'souji', turno).fala[0].orig).toBe('そうじです。')
    }
  })
  it('nenhum falso positivo de objeto em frases comuns (いいえ, こんにちは, ありがとう, わかりません, さようなら)', () => {
    for (const id of NOVOS) for (const t of ['いいえ', 'こんにちは', 'ありがとう', 'わかりません', 'さようなら']) {
      const r = local(id, t)
      const ensinouObjeto = F[id].objetos.some(o => r.fala[0].orig === `${o.orig}です。`)
      expect(ensinouObjeto, `${id}: "${t}" -> ${r.fala[0].orig}`).toBe(false)
    }
    // いいえ não é casa (ie) nem nenhum objeto: cai no fallback, não ensina
    expect(local('kazuo', 'いいえ').fala[0].orig).not.toMatch(/です。$/)
  })
  it('nenhum dos três vende: oferece ausente, pedido local não oferece e validarAcao devolve null', () => {
    for (const id of NOVOS) {
      expect(F[id].oferece, id).toBeUndefined()
      expect(local(id, 'ください').acao, id).toBe('nenhuma')
      expect(local(id, 'だんごをください').acao, id).toBe('nenhuma')
      expect(validarAcao(F[id], resp({ acao: 'oferecer_item', item: 'dango' }), ['ja.can.pedir-comida'], 1000), id).toBeNull()
    }
    // o único item comprável de Kyoto segue sendo o dango da Tanaka
    expect(rpg.items.some(i => i.id === 'dango')).toBe(true)
    expect(validarAcao(F.tanaka, resp({ acao: 'oferecer_item', item: 'dango' }), ['ja.can.pedir-comida'], 1000)).toMatchObject({ item: 'dango', preco: 200 })
  })
})

describe('Kyoto: turno completo (motor + memória + evidência), sem venda', () => {
  it('abrir a conversa sem API: a saudação vem em japonês para os 3 novos', async () => {
    for (const id of NOVOS) {
      const r = await processarTurno(partidaVazia(), ped(`t-ky-abrir-${id}`, '', { npc: id }), deps())
      expect(r.resposta.fala[0].orig, id).toBe(F[id].local.saudacao[0].orig)
      expect(r.metricas.origem, id).toBe('local')
      expect(r.venda, id).toBeNull()
    }
  })
  it('a Fumiko: peixe em japonês gera evidência ja.lex.さかな e ja.gram.ga-suki, sem venda', async () => {
    const p = partidaVazia()
    const r = await processarTurno(p, ped('t-ky-fum01', 'さかなが好きです', { npc: 'fumiko' }), deps())
    expect(r.venda).toBeNull()
    expect(r.evidencias.map(e => e.item)).toEqual(expect.arrayContaining(['ja.lex.さかな', 'ja.gram.ga-suki']))
    expect(r.evidencias.every(e => e.item.startsWith('ja.'))).toBe(true)
    expect(r.evidencias.some(e => e.item === 'ja.lex.さかな' && e.iniciativa === 'jogador')).toBe(true)
  })
  it('o Kazuo-san e o Kōsei recusam venda mesmo se o modelo propuser (não têm oferece)', async () => {
    const modelo: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'dango' }), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
    for (const npc of NOVOS) {
      const r = await processarTurno(partidaVazia(), ped(`t-ky-nv-${npc}`, 'だんごをください', { npc }), deps(modelo))
      expect(r.venda, npc).toBeNull()
    }
  })
  it('boato dentro do mundo: Fumiko→Kōsei (8h) e Fumiko→Kazuo (11h), antes/depois e privado respeitado', () => {
    const p = partidaVazia()
    const base = Date.UTC(2026, 11, 7, 7)
    const mF = relacao(p, 'kyoto', 'fumiko')
    aplicarMemoria(mF, resp({ lembrar: [lem('o jogador gosta de peixe'), lem('o jogador tem saudade da avó', true)] }), { t: 1, tJogo: base })
    const h = 3_600_000
    // Kōsei encontra a Fumiko às 8h: às 7h30 não sabe; às 9h sabe — e o privado não passa.
    const kAntes = montarContexto(p, F.kosei, ped('t-ky-b1', 'こんにちは', { npc: 'kosei', hora: 7.5, tJogo: base + 0.5 * h }), deps())
    expect(kAntes.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
    const kDepois = montarContexto(p, F.kosei, ped('t-ky-b2', 'こんにちは', { npc: 'kosei', hora: 9, tJogo: base + 2 * h }), deps())
    expect(kDepois.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador gosta de peixe')).toBe(true)
    expect(kDepois.lembrancas.some(l => l.texto.includes('saudade'))).toBe(false)
    // Kazuo encontra a Fumiko às 11h: às 9h não sabe; às 12h sabe.
    const zAntes = montarContexto(p, F.kazuo, ped('t-ky-b3', 'こんにちは', { npc: 'kazuo', hora: 9, tJogo: base + 2 * h }), deps())
    expect(zAntes.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
    const zDepois = montarContexto(p, F.kazuo, ped('t-ky-b4', 'こんにちは', { npc: 'kazuo', hora: 12, tJogo: base + 5 * h }), deps())
    expect(zDepois.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador gosta de peixe')).toBe(true)
    // Os 3 originais não se encontram com os novos: não ouvem.
    const hCtx = montarContexto(p, F.haruto, ped('t-ky-b5', 'こんにちは', { npc: 'haruto', hora: 12, tJogo: base + 5 * h }), deps())
    expect(hCtx.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
  })
  it('boato Kazuo→Kōsei (16h) e simetria dos encontros dos novos', () => {
    const p = partidaVazia()
    const base = Date.UTC(2026, 11, 7, 12)
    const mZ = relacao(p, 'kyoto', 'kazuo')
    aplicarMemoria(mZ, resp({ lembrar: [lem('o jogador mora num apartamento')] }), { t: 1, tJogo: base })
    const h = 3_600_000
    const antes = montarContexto(p, F.kosei, ped('t-ky-b6', 'こんにちは', { npc: 'kosei', hora: 15, tJogo: base + 3 * h }), deps())
    expect(antes.lembrancas.some(l => l.tipo === 'ouviu')).toBe(false)
    const depois = montarContexto(p, F.kosei, ped('t-ky-b7', 'こんにちは', { npc: 'kosei', hora: 17, tJogo: base + 5 * h }), deps())
    expect(depois.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === 'o jogador mora num apartamento')).toBe(true)
    // boatosDentroDoMundo direto: antes/depois da hora do encontro
    const hora = F.kosei.encontros.find(e => e.com === 'kazuo')!.hora
    expect(boatosDentroDoMundo({ nome: 'Kazuo-san', memoria: mZ, horaEncontro: hora }, base + 3 * h, 15)).toEqual([])
    expect(boatosDentroDoMundo({ nome: 'Kazuo-san', memoria: mZ, horaEncontro: hora }, base + 5 * h, 17).map(b => b.texto)).toEqual(['o jogador mora num apartamento'])
  })
})

describe('Kyoto #791: Tanaka confirma venda citando o dango (local e API); pergunta, negação, português, falta de dinheiro e os outros recusam', () => {
  const PEDIDOS = ['だんごをください', 'だんごください', 'だんご、おねがいします', '団子をお願いします', 'だんごにします', 'だんごをひとつください', 'だんごをください、ありがとう', 'dango o kudasai', 'dango onegai shimasu', 'dango ni shimasu'] as const
  const vende: Modelo = async () => ({ r: resp({ acao: 'oferecer_item', item: 'dango' }), m: { modelo: 'x', latenciaMs: 1, entrada: 1, saida: 1, cacheLeitura: 0, cacheEscrita: 0, custoUsd: 0, origem: 'api' } })
  it('modo local: as 10 formas de pedir citando o dango propõem oferecer_item (kana, kanji e romaji)', () => {
    for (const t of PEDIDOS) {
      expect(local('tanaka', t), t).toMatchObject({ acao: 'oferecer_item', item: 'dango' })
    }
  })
  it('processarTurno local (sem API): as 10 formas vendem dango por 200', async () => {
    for (const [i, t] of PEDIDOS.entries()) {
      const r = await processarTurno(partidaVazia(), ped(`t-791-local-${i}`, t, { npc: 'tanaka' }), deps())
      expect(r.venda, t).toEqual({ item: 'dango', preco: 200, pt: 'dango' })
    }
  })
  it('processarTurno API (modelo propõe oferecer_item): as 10 formas vendem dango por 200', async () => {
    for (const [i, t] of PEDIDOS.entries()) {
      const r = await processarTurno(partidaVazia(), ped(`t-791-api-${i}`, t, { npc: 'tanaka' }), deps(vende))
      expect(r.venda, t).toEqual({ item: 'dango', preco: 200, pt: 'dango' })
    }
  })
  it('recusa no modo local: pergunta, item solto, negação e português puro não propõem venda', () => {
    for (const t of ['だんごはなんですか？', 'だんご？', 'だんごを食べないでください', 'quero um bolinho de arroz'] as const) {
      expect(local('tanaka', t).acao, t).not.toBe('oferecer_item')
    }
    // pergunta e negação ensinam o objeto, não vendem
    expect(local('tanaka', 'だんごはなんですか？').fala[0].orig).toBe('だんごです。')
  })
  it('recusa no turno local: pergunta, negação e português puro devolvem venda null', async () => {
    for (const [i, t] of ['だんごはなんですか？', 'だんご？', 'だんごを食べないでください', 'quero um bolinho de arroz'].entries()) {
      const r = await processarTurno(partidaVazia(), ped(`t-791-neg-${i}`, t, { npc: 'tanaka' }), deps())
      expect(r.venda, t).toBeNull()
    }
  })
  it('saldo insuficiente (100) não vende no modo local nem com modelo propondo', async () => {
    const rLocal = await processarTurno(partidaVazia(), ped('t-791-pobre-local', 'だんごをください', { npc: 'tanaka', dinheiro: 100 }), deps())
    expect(rLocal.venda).toBeNull()
    const rApi = await processarTurno(partidaVazia(), ped('t-791-pobre-api', 'だんごをください', { npc: 'tanaka', dinheiro: 100 }), deps(vende))
    expect(rApi.venda).toBeNull()
  })
  it('os 5 que não vendem recusam no modo local e mesmo se o modelo propuser', async () => {
    const outros = ['haruto', 'mei', 'fumiko', 'kazuo', 'kosei'] as const
    for (const npc of outros) {
      expect(local(npc, 'だんごをください').acao, npc).not.toBe('oferecer_item')
      const rLocal = await processarTurno(partidaVazia(), ped(`t-791-out-${npc}-local`, 'だんごをください', { npc }), deps())
      expect(rLocal.venda, npc).toBeNull()
      const rApi = await processarTurno(partidaVazia(), ped(`t-791-out-${npc}-api`, 'だんごをください', { npc }), deps(vende))
      expect(rApi.venda, npc).toBeNull()
    }
  })
})

describe('Kyoto: gatilho não engole a cena', () => {
  it('substituiCena é true para os 6 de nó único e false para os 12 promovidos (cenaPrimeiro: true)', () => {
    const g = newGame(kyoto, kyotoMapa, 'A1', { now: 1000 }, rpg)
    for (const id of SEIS_NO_UNICO) expect(substituiCena(g, id), id).toBe(true)
    for (const id of PROMOVIDOS) expect(substituiCena(g, id, true), id).toBe(false)
    const k = world.cities.kyoto!.content
    expect(k.npcs.filter(n => FICHAS.kyoto[n.id] && !FICHAS.kyoto[n.id]?.cenaPrimeiro).every(n => !n.capitulos?.length)).toBe(true)
  })
})

// #492 — revisão adversarial da entrega #476: cada achado vira um teste de regressão.
describe('Kyoto #492: revisão adversarial (regressões)', () => {
  it('cânone: a Fumiko cruza com o Kōsei às 8h DEPOIS da limpeza (6h–7h), não "a caminho" dela', () => {
    const rel = F.fumiko.relacoes.find(r => r.startsWith('Kōsei'))!
    expect(rel).not.toMatch(/a caminho da limpeza/)
    expect(rel).toMatch(/8h, depois da limpeza/)
    expect(F.kosei.fatos.join(' ')).toMatch(/6時から7時まで/)
    // sem detalhe inventado (a lição só oferece 水) nem o dialeto que é marca da Tanaka
    expect(F.fumiko.fatos.join(' ')).not.toMatch(/gelada/)
    expect(F.fumiko.jeitoDeFalar).not.toMatch(/um toque de dialeto/)
  })
  it('japonês/pt das falas locais: agradecimento natural e tradução fiel', () => {
    expect(F.kazuo.local.obrigado[0]).toMatchObject({ orig: 'いえいえ、こちらこそ。', rom: 'Ie ie, kochira koso.' })
    expect(F.kosei.local.obrigado[0]).toMatchObject({ orig: 'いえ、こちらこそ。', rom: 'Ie, kochira koso.' })
    // ごはん aqui é "refeição", não "um arroz"; e です/ます como diz o jeito de falar
    expect(F.fumiko.local.saudacao[1]).toMatchObject({ orig: 'あら、いらっしゃい！ごはん、食べますか？', rom: 'Ara, irasshai! Gohan, tabemasu ka?', pt: 'Ora, bem-vindo! Vai comer alguma coisa?' })
    expect(F.kazuo.local.pergunta[1].pt).toMatch(/apāto.*manshon/)
    for (const id of NOVOS) for (const fs of Object.values(F[id].local)) for (const f of fs) {
      // romaji Hepburn: sem "ou"/"oo" de vogal longa onde a lição usa mácron (dōzo, sō, mō, arigatō, ohayō)
      expect(f.rom, `${id}: ${f.orig}`).not.toMatch(/\b(douzo|sou desu|mou|arigatou|ohayou)\b/i)
    }
  })
  it('modo local: romaji com "oi" não vira cumprimento (oishii, toire, omoshiroi) — em todos os 6 moradores', () => {
    for (const id of Object.keys(F)) for (const t of ['oishii desu', 'toire wa doko desu ka', 'omoshiroi', 'koi']) {
      expect(local(id, t).sentido, `${id}: ${t}`).not.toBe('cumprimentou')
    }
    // "Onde fica o banheiro?" não é identificação de objeto. O modo local deve admitir o limite.
    expect(local('kazuo', 'toire wa doko desu ka')).toMatchObject({ limiteLocal: true, entendeu: false })
    expect(local('kazuo', 'toire wa nan desu ka').fala[0].orig).toBe('トイレです。')
    // "oi", "olá", "bom dia" em português continuam cumprimentando
    for (const id of Object.keys(F)) for (const t of ['oi', 'Oi!', 'oii', 'olá', 'ola, tudo bem?', 'bom dia']) {
      expect(local(id, t).sentido, `${id}: ${t}`).toBe('cumprimentou')
    }
  })
  it('modo local: o kanji que as lições usam acha o objeto certo em qualquer turno (魚, ご飯, 朝ごはん, 掃除, 机, 町家)', () => {
    const casos: [string, string, string][] = [['fumiko', '魚はなんですか', 'さかな'], ['fumiko', '魚が好きです', 'さかな'], ['fumiko', 'ご飯はなんですか', 'ごはん'],
      ['fumiko', '朝ごはん', '朝ご飯'], ['kosei', '7時から朝ごはん', '朝ご飯'], ['kosei', '掃除はなんですか', 'そうじ'], ['kosei', 'soji', 'そうじ'], ['kosei', 'sōji', 'そうじ'],
      ['kazuo', '机はなんですか', 'つくえ'], ['kazuo', '町家はなんですか', 'まちや']]
    for (const [id, t, orig] of casos) for (const turno of [0, 1, 2, 3]) {
      expect(local(id, t, turno).fala[0].orig, `${id}: ${t} t${turno}`).toBe(`${orig}です。`)
    }
    // "掃除の予定" segue sendo o quadro (予定 vem antes de そうじ)
    expect(local('kosei', '掃除の予定').fala[0].orig).toBe('予定です。')
  })
  it('modo local: "café" sozinho é a bebida — a Fumiko (sem café, lição 5) e o Kōsei não ensinam 朝ご飯', () => {
    for (const id of ['fumiko', 'kosei']) for (const t of ['tem café?', 'quero café', 'um cafe, por favor']) {
      expect(local(id, t).fala[0].orig, `${id}: ${t}`).not.toBe('朝ご飯です。')
    }
    for (const id of ['fumiko', 'kosei']) for (const t of ['o que é café da manhã?', 'como se diz cafe da manha?']) {
      expect(local(id, t).fala[0].orig, `${id}: ${t}`).toBe('朝ご飯です。')
    }
    // "casa" em português (resposta à pergunta do Kazuo sobre a casa do jogador) não vira まちや
    expect(local('kazuo', 'minha casa é pequena').fala[0].orig).not.toBe('まちやです。')
    expect(local('kazuo', 'o que é machiya?').fala[0].orig).toBe('まちやです。')
  })
  it('modo local: frases comuns de A1 não são sequestradas por objeto em nenhum dos 6 moradores', () => {
    for (const id of Object.keys(F)) for (const t of ['いいえ', 'はい', 'こんにちは', 'ありがとう', 'わかりません', 'さようなら', 'おちゃください', 'すみません', 'iie', 'hai']) {
      for (const turno of [0, 1, 2, 3]) {
        const r = local(id, t, turno)
        // citar o objeto de verdade vale (a Tanaka tem おちゃ à vista): só conta sequestro de objeto que a frase não cita
        expect(F[id].objetos.some(o => r.fala[0].orig === `${o.orig}です。` && !t.includes(o.orig)), `${id}: ${t} t${turno} -> ${r.fala[0].orig}`).toBe(false)
      }
    }
  })
  it('evidência: copiar a grafia da fala do morador gera o alvo da unidade (魚 → ja.lex.さかな, 朝ごはん → ja.lex.朝ご飯)', async () => {
    const r = await processarTurno(partidaVazia(), ped('t-ky-492-a', '魚が好きです', { npc: 'fumiko' }), deps())
    expect(r.evidencias.map(e => e.item)).toEqual(expect.arrayContaining(['ja.lex.さかな', 'ja.gram.ga-suki']))
    const k = await processarTurno(partidaVazia(), ped('t-ky-492-b', '朝ごはんを食べます', { npc: 'kosei' }), deps())
    expect(k.evidencias.map(e => e.item)).toContain('ja.lex.朝ご飯')
    expect(k.venda).toBeNull()
  })
  it('boatos nos dois sentidos dos 3 pares, sem atravessar para Haruto, Tanaka ou Mei', () => {
    const h = 3_600_000
    const pares: [string, string, number][] = [['kosei', 'fumiko', 8], ['kazuo', 'fumiko', 11], ['kosei', 'kazuo', 16]]
    for (const [quemConta, quemOuve, hora] of pares) for (const [a, b] of [[quemConta, quemOuve], [quemOuve, quemConta]]) {
      const p = partidaVazia()
      const base = Date.UTC(2026, 11, 7, hora - 2)
      aplicarMemoria(relacao(p, 'kyoto', a), resp({ lembrar: [lem(`segredo-publico de ${a}`), lem(`privado de ${a}`, true)] }), { t: 1, tJogo: base })
      const antes = montarContexto(p, F[b], ped(`t-492-${a}-${b}-1`, 'こんにちは', { npc: b, hora: hora - 1, tJogo: base + h }), deps())
      expect(antes.lembrancas.some(l => l.tipo === 'ouviu'), `${a}→${b} antes`).toBe(false)
      const depois = montarContexto(p, F[b], ped(`t-492-${a}-${b}-2`, 'こんにちは', { npc: b, hora: hora + 1, tJogo: base + 3 * h }), deps())
      expect(depois.lembrancas.some(l => l.tipo === 'ouviu' && l.texto === `segredo-publico de ${a}`), `${a}→${b} depois`).toBe(true)
      expect(depois.lembrancas.some(l => l.texto === `privado de ${a}`), `${a}→${b} privado`).toBe(false)
      for (const original of ['haruto', 'tanaka', 'mei']) {
        const c = montarContexto(p, F[original], ped(`t-492-${a}-${original}`, 'こんにちは', { npc: original, hora: 23, tJogo: base + 21 * h }), deps())
        expect(c.lembrancas.some(l => l.tipo === 'ouviu'), `${a}→${original}`).toBe(false)
      }
    }
    // e o triângulo original não vaza para os novos
    const p = partidaVazia()
    const base = Date.UTC(2026, 11, 7, 6)
    for (const o of ['haruto', 'tanaka', 'mei']) aplicarMemoria(relacao(p, 'kyoto', o), resp({ lembrar: [lem(`contou ao ${o}`)] }), { t: 1, tJogo: base })
    for (const novo of NOVOS) {
      const c = montarContexto(p, F[novo], ped(`t-492-tri-${novo}`, 'こんにちは', { npc: novo, hora: 23, tJogo: base + 17 * h }), deps())
      expect(c.lembrancas.some(l => l.tipo === 'ouviu'), novo).toBe(false)
    }
  })
  it('percurso: a unidade A2 do Kōsei tem oportunidade real para o alvo 〜たことがあります', () => {
    const u = UNIDADES_JA.find(x => x.id === 'ja-a2-06')!
    expect(u.alvos).toContain('ja.gram.ta-koto-ga-aru')
    expect(u.oportunidades.some(o => o.includes('たことがありますか'))).toBe(true)
    expect(acharItens('ja', ITENS, 'お寺のそうじをしたことがありますか')).toEqual(expect.arrayContaining(['ja.gram.ta-koto-ga-aru', 'ja.lex.そうじ']))
  })
})

describe('Kyoto #866: 18/18 fichas autorais, cenaPrimeiro, genero e jeitoDeEnsinar', () => {
  it('fichasDaCidade retorna 18 fichas autorais e 0 derivadas', () => {
    const todas = fichasDaCidade(kyoto, FICHAS_KYOTO, CANONICAL_KNOWLEDGE.npcs)
    expect(Object.keys(todas)).toHaveLength(18)
    expect(Object.values(todas).filter(f => f.derivada)).toHaveLength(0)
    for (const n of kyoto.npcs) expect(todas[n.id], n.id).toBe(FICHAS_KYOTO[n.id])
  })

  it('todas as 18 fichas têm jeitoDeEnsinar preenchido, distinto e emitido no prompt estável', () => {
    const jeitos = Object.values(F).map(f => f.jeitoDeEnsinar?.trim() ?? '')
    for (const f of Object.values(F)) {
      expect(f.jeitoDeEnsinar?.trim().length ?? 0, f.id).toBeGreaterThanOrEqual(40)
      expect(sistemaEstavel(f), f.id).toContain(`Jeito de ensinar: ${f.jeitoDeEnsinar!.trim()}`)
      expect(['f', 'm'], `${f.id} genero`).toContain(f.genero)
    }
    expect(new Set(jeitos).size).toBe(18)
  })

  it('os 12 promovidos têm cenaPrimeiro: true, genero coerente, 4 objetos, 7 campos locais e zero venda', () => {
    const generosEsperados: Record<(typeof PROMOVIDOS)[number], 'f' | 'm'> = {
      sakura: 'f', yuki: 'm', daiki: 'm', ren: 'm', aoi: 'f', sora: 'm',
      sota: 'm', naoko: 'f', sato: 'm', kenji: 'm', yamada: 'm', mika: 'f',
    }
    for (const id of PROMOVIDOS) {
      const f = F[id]
      expect(f.derivada, id).toBeUndefined()
      expect(f.cenaPrimeiro, id).toBe(true)
      expect(f.genero, id).toBe(generosEsperados[id])
      expect(f.oferece, id).toBeUndefined()
      expect(f.objetos.length, id).toBe(4)
      for (const o of f.objetos) expect(o.orig && o.rom && o.pt && o.nota, `${id}: ${o.orig}`).toBeTruthy()
      const primeiras = f.objetos.map(o => o.pt.toLowerCase().split(/[ ,(]/).find(w => w && !['o', 'a', 'os', 'as', 'um', 'uma', 'dois', 'duas'].includes(w)))
      expect(new Set(primeiras).size, id).toBe(4)
      expect(Object.keys(f.local).sort(), id).toEqual(['despedida', 'naoEntendi', 'obrigado', 'outro', 'pergunta', 'retorno', 'saudacao'])
      for (const falas of Object.values(f.local)) {
        expect(falas.length, id).toBeGreaterThan(0)
        for (const x of falas) {
          expect(x.orig && x.rom && x.pt, `${id}: ${x.orig}`).toBeTruthy()
          expect(x.rom, `${id}: ${x.orig}`).not.toMatch(/\b(douzo|sou desu|mou|arigatou|ohayou|kouhii|youkoso|ryokou)\b/i)
        }
      }
      const s = sistemaEstavel(f)
      expect(s, id).not.toContain('()')
      expect(s, id).not.toMatch(/mandarim|árabe/)
    }
  })

  it('modo local dos 12 promovidos: saudações, objetos em orig/rom/pt, nome e sem sequestro de frases comuns', () => {
    for (const id of PROMOVIDOS) {
      expect(local(id, 'こんにちは').sentido, id).toBe('cumprimentou')
      expect(local(id, 'ありがとう').sentido, id).toBe('agradeceu')
      expect(local(id, 'わかりません').sentido, id).toBe('não entendeu')
      expect(local(id, 'さようなら'), id).toMatchObject({ sentido: 'despedida', acao: 'despedir' })
      expect(local(id, 'わたしはカイオです').lembrar[0]?.texto, id).toBe('o jogador se chama カイオ')
      expect(local(id, 'だんごをください').acao, id).toBe('nenhuma')
      for (const o of F[id].objetos) {
        expect(local(id, o.orig, 0).fala[0].orig, `${id} orig ${o.orig}`).toBe(`${o.orig}です。`)
        expect(local(id, o.rom, 1).fala[0].orig, `${id} rom ${o.rom}`).toBe(`${o.orig}です。`)
        expect(local(id, `o que é ${o.pt}?`, 2).fala[0].orig, `${id} pt ${o.pt}`).toBe(`${o.orig}です。`)
      }
    }
  })
})
