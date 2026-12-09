// Regressão adversarial da revisão t4 (#648 / #612):
// cobre sondagem multilíngue nas 5 cidades, não-invenção, fronteira estrita Guia × NPC,
// ausência de seletores CSS no texto do jogador, resolução real de todos os destaques e cobertura de FICHAS.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CANONICAL_KNOWLEDGE, askGuide, askNpc } from './conhecimento.ts'
import {
  applyGuideHighlight,
  clearGuideHighlight,
  hint,
  newGame,
  objectivePos,
  resolveHighlightPosition,
  step,
} from './game.ts'
import { marcasDoMapa } from './painel.ts'
import { LEVELS } from './types.ts'
import { world } from '../content/world.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { DISCOVERIES } from '../content/descobertas/index.ts'

const base = CANONICAL_KNOWLEDGE
const CITIES = Object.keys(world.cities) as Array<keyof typeof world.cities>

describe('revisão adversarial #648: sondagem multilíngue e não-invenção nas 5 cidades', () => {
  it('resolve perguntas de borda (acentos, caixa, mistura PT+alvo, kanji/katakana/romaji, pinyin com tom, árabe com harakat)', () => {
    const casos: [string, string, string][] = [
      ['freiburg', 'QUANTO CUSTA A BREZEL?!', 'freiburg:padaria-precos'],
      ['freiburg', 'preço do pretzel na backerei hug', 'freiburg:padaria-precos'],
      ['freiburg', 'placa do crocodilo', 'freiburg:krokodil-schild'],
      ['strasbourg', 'croissant preço boulangerie', 'strasbourg:boulangerie-roux'],
      ['strasbourg', 'música no rio ill', 'strasbourg:rio-ill-musica'],
      ['kyoto', 'ダンゴはいくら？', 'kyoto:chaya-tanaka'],
      ['kyoto', '団子はいくらですか', 'kyoto:chaya-tanaka'],
      ['kyoto', '春人さんの工房', 'kyoto:oficina-haruto'],
      ['kyoto', 'ハルトさんのこうぼう', 'kyoto:oficina-haruto'],
      ['kyoto', 'otera souji nanji', 'kyoto:templo-kosei'],
      ['kyoto', 'machiya kazuo', 'kyoto:machiya-kazuo'],
      ['kyoto', 'café da fumiko', 'kyoto:fumiko-cafe'],
      ['xian', 'yángròu pàomó duōshao qián?', 'xian:paomo-laoma'],
      ['xian', '肉夹馍多少钱', 'xian:roujiamo-laobai'],
      ['xian', '皮影戏', 'xian:piying-yangayi'],
      ['xian', 'gǔlóu torre do tambor', 'xian:gulou-laozhou'],
      ['xian', 'pagar celular qr code saoma', 'xian:saoma-pagamento'],
      ['cairo', 'بِكَامِ الشَّايِ؟', 'cairo:ahwa-sayyid'],
      ['cairo', 'شاي عم سيد', 'cairo:ahwa-sayyid'],
      ['cairo', 'موز بكام عند نادية', 'cairo:frutas-nadia'],
      ['cairo', 'محل الموبايل كريم', 'cairo:celular-karim'],
      ['cairo', 'صيدلية طارق', 'cairo:farmacia-tarek'],
      ['cairo', 'محطة مصر القطر', 'cairo:estacao-viagem'],
    ]
    for (const [cityId, query, expected] of casos) {
      const g = askGuide(base, cityId, query, 'A1')
      expect(g.matched, `${cityId}/${query}`).toBe(true)
      expect(g.intentId, `${cityId}/${query}`).toBe(expected)
    }
  })

  it('rejeita falsos positivos curtos, palavras soltas genéricas e perguntas absurdas em todas as 5 cidades', () => {
    const absurdas = [
      '', ' ', 'a', '?', 'oi', 'sim', 'não',
      'onde', 'como', 'quanto', 'custa', 'preço', 'rua', 'que kilo',
      'quanto custa um dragão?',
      'onde comprar foguete?',
      'wie viel kostet ein einhorn?',
      'combien coûte un dragon?',
      'ドラゴンはいくらですか',
      '恐龙多少钱',
      'بكام التنين',
      'como fazer bolo de cenoura',
      'posso perguntar sobre dragões?',
      'quero escrever uma carta para marte',
    ]
    for (const cityId of CITIES) {
      for (const query of absurdas) {
        const g = askGuide(base, cityId, query, 'A1')
        expect(g.matched, `${cityId}/${query} -> ${g.intentId}`).toBe(false)
        expect(g.canonicalFact).toBeUndefined()
      }
    }
  })

  it('zero contradição entre Guia e todo NPC dono da intenção nos 3 níveis das 5 cidades', () => {
    for (const intent of base.intents) {
      if (intent.scope === 'interface') continue
      const flags = intent.ifFlag && !intent.ifFlag.startsWith('!') ? [intent.ifFlag] : []
      for (const level of LEVELS) {
        const g = askGuide(base, intent.city, intent.suggestedQuestion.pt, level, flags)
        expect(g.intentId, `${intent.intentId}/${level}`).toBe(intent.intentId)
        for (const owner of intent.owners) {
          const n = askNpc(base, intent.city, owner, intent.suggestedQuestion.pt, level, flags)
          expect(n.matched && n.known, `${intent.intentId}/${owner}/${level}`).toBe(true)
          expect(n.factId).toBe(g.factId)
          expect(n.canonicalFact).toEqual(g.canonicalFact)
        }
      }
    }
  })
})

describe('revisão adversarial #648: fronteira estrita Guia × NPC e texto limpo da interface', () => {
  const perguntasInterface = [
    'mapa', 'como abro o mapa?', 'Wie öffne ich die Karte?', 'comment ouvrir la carte', '地図を開く', '打开地图', 'افتح الخريطة',
    'controles', 'bicicleta', 'quais são as teclas?', 'atalhos',
    'missões', 'vocabulário', 'níveis A1 A2 B1', 'microfone', 'diário',
  ]

  it('toda pergunta de interface funciona no Guia nas 5 cidades (lang=pt, com destaque) e é recusada por todo NPC', () => {
    for (const cityId of CITIES) {
      const npcs = Object.values(base.npcs).filter(n => n.city === cityId)
      expect(npcs.length, cityId).toBeGreaterThanOrEqual(6)
      for (const q of perguntasInterface) {
        const g = askGuide(base, cityId, q, 'A1')
        expect(g.matched, `Guia ${cityId}/${q}`).toBe(true)
        expect(g.scope, `Guia ${cityId}/${q}`).toBe('interface')
        expect(g.highlight, `Guia ${cityId}/${q}`).toBeDefined()
        // Texto de interface está em português: no Cairo não pode herdar lang="arz" (quebraria com dir="rtl").
        expect(g.lang, `Guia lang ${cityId}/${q}`).toBe('pt')

        // Amostra o 1º e o último morador da cidade para toda pergunta (mais cobertura total em "vocabulário").
        const alvos = q === 'vocabulário' ? npcs : [npcs[0], npcs[npcs.length - 1]]
        for (const npc of alvos) {
          const n = askNpc(base, cityId, npc.id, q, 'A1')
          expect(n.outOfUniverse, `NPC ${cityId}/${npc.id}/${q}`).toBe(true)
          expect(n.known).toBe(false)
          expect(n.canonicalFact).toBeUndefined()
          expect(n.referral).toBeUndefined()
          expect(n.diaryEntry).toBeUndefined()
          expect(`${n.reply.target} ${n.reply.pt}`).not.toMatch(/botão|bot[aã]o|#|tecla|HUD|menu|painel|interface/i)
        }
      }
    }
  })

  it('nenhum texto de interface voltado ao jogador vaza seletores CSS (#id) ou jargão técnico interno', () => {
    for (const intent of base.intents.filter(i => i.scope === 'interface')) {
      for (const level of LEVELS) {
        const { target, pt } = intent.fact.text[level]
        expect(target, `${intent.intentId}/${level}`).not.toMatch(/#[a-zA-Z]|\(station\)/)
        expect(pt, `${intent.intentId}/${level}`).not.toMatch(/#[a-zA-Z]|\(station\)/)
      }
    }
  })
})

describe('revisão adversarial #648: destaques reais e cobertura de FICHAS', () => {
  it('todo highlight de mundo em conhecimento.json resolve posição real, liga no núcleo e limpa ao chegar', () => {
    let checked = 0
    for (const intent of base.intents) {
      const h = intent.highlight
      if (!h || h.kind === 'ui') continue
      const citiesToCheck = intent.city === 'global' ? CITIES : [intent.city as (typeof CITIES)[number]]
      for (const cid of citiesToCheck) {
        checked++
        const g = newGame(world.cities[cid].content, world.cities[cid].map, 'A1')
        const pos = resolveHighlightPosition(g, h, { orders: ORDERS, discoveries: DISCOVERIES })
        expect(pos, `${intent.intentId}@${cid}`).not.toBeNull()
        const st = applyGuideHighlight(g, h, { orders: ORDERS, discoveries: DISCOVERIES })
        expect(st?.at, `${intent.intentId}@${cid}`).toEqual(pos)
        expect(objectivePos(g)).toEqual(pos)
        expect(hint(g)).toContain('Guia:')
        expect(marcasDoMapa(g).some(m => m.tipo === 'destaque')).toBe(true)
        // Limpa ao chegar perto do ponto destacado
        g.state.player = { x: pos!.x + 1, z: pos!.z }
        step(g, 0.016)
        expect(g.state.guideHighlight, `clear ${intent.intentId}@${cid}`).toBeNull()
        clearGuideHighlight(g)
      }
    }
    expect(checked).toBeGreaterThanOrEqual(40)
  })

  it('todo highlight kind=ui aponta para um seletor CSS real do DOM (index.html ou acoes-heroi.ts)', () => {
    const html = readFileSync('index.html', 'utf8')
    const acoes = readFileSync('src/ui/acoes-heroi.ts', 'utf8')
    for (const intent of base.intents) {
      if (intent.highlight?.kind !== 'ui') continue
      const sel = intent.highlight.selector
      expect(sel.startsWith('#'), `${intent.intentId}: ${sel}`).toBe(true)
      const id = sel.slice(1)
      const exists = html.includes(`id="${id}"`) || acoes.includes(`id = '${id}'`)
      expect(exists, `${intent.intentId}: seletor ${sel} não encontrado no DOM`).toBe(true)
    }
  })

  it('todos os moradores da conversa livre (FICHAS) das 5 cidades têm perfil canônico completo', () => {
    for (const [cityId, fichas] of Object.entries(FICHAS)) {
      expect(base.cities[cityId], cityId).toBeDefined()
      for (const [npcId, ficha] of Object.entries(fichas)) {
        // #866 / #819: moradores promovidos com `cenaPrimeiro: true` ainda podem não ter perfil no guia determinístico (conhecimento.json, zona comum).
        if (ficha.cenaPrimeiro && !base.npcs[npcId]) continue
        const perfil = base.npcs[npcId]
        expect(perfil, `${cityId}/${npcId}`).toBeDefined()
        // Moradores viajantes presentes em duas cidades (ex.: Haruto em Kyoto/Freiburg, Joris em Freiburg/Strasbourg)
        // mantêm um perfil canônico único em base.npcs vinculado a uma das cidades onde atuam.
        const cidadesDoNpc = Object.entries(FICHAS).filter(([, fs]) => npcId in fs).map(([c]) => c)
        expect(cidadesDoNpc, `${cityId}/${npcId}`).toContain(perfil.city)
        expect(perfil.profession?.trim().length).toBeGreaterThan(0)
        const limits = Array.isArray(perfil.limits) ? perfil.limits : perfil.limits ? [perfil.limits] : []
        expect(limits.length).toBeGreaterThan(0)
      }
    }
  })
})
