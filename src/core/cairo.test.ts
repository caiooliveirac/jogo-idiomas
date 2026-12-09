// Cairo (#309): Shari' al-Muizz jogável em árabe egípcio. Robô fecha A1/A2/B1, resposta livre árabe (com e sem
// hamza/harakat), norte do Módulo 1 do Kallimni Bishweesh, marcos com `name`, eixo norte = -z, nada de Freiburg
// (água, telhado europeu, kit de casas) e multidão em pontos caminháveis. Sem navegador.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { CURRICULOS, NORTE_COBRADO } from '../content/curriculo/index.ts'
import { FICHAS } from '../content/conversa/index.ts'
import { CAIRO_NOMES } from '../content/cairo-mapa.ts'
import { multidaoCairo } from '../content/multidao-cairo.ts'
import { newGame, step, sayFree, matchChoice, visibleChoices } from './game.ts'
import { runBot } from './bot.ts'
import { newHero } from './rpg.ts'
import { destinations, travel } from './world.ts'
import { conferirNorte, licoesDe, servidoPor } from './curriculo.ts'
import { dist, isBlocked, walkingRoute } from './map.ts'
import { LEVELS, type Level } from './types.ts'

const { content: cairo, map: cairoMapa } = world.cities.cairo!

function abrir(level: Level, id: string) {
  const g = newGame(cairo, cairoMapa, level, { hero: newHero('cairo') }, rpg)
  g.state.player = { ...cairo.npcs.find(n => n.id === id)!.at }
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  return g
}

const caixa = (name: string) => cairoMapa.boxes.find(b => b.name === name)!

describe('Cairo: viagem e a mesma engine em árabe egípcio', () => {
  it('Freiburg ↔ Cairo de trem: gratuito e instantâneo, muda a cidade e volta sem saldo (#597)', () => {
    expect(world.cities.cairo?.country).toBe('Egito')
    expect(destinations(world, 'freiburg').map(d => d.to)).toContain('cairo')
    expect(destinations(world, 'cairo').map(d => d.to)).toContain('freiburg')
    const rail = world.rails.find(r => (r.a === 'freiburg' && r.b === 'cairo') || (r.a === 'cairo' && r.b === 'freiburg'))!
    expect(rail).toMatchObject({ price: 0, minutes: 0 })
    const h = newHero(); h.money = 0
    expect(travel(h, world, 'cairo').ok).toBe(true)
    expect(h.city).toBe('cairo')
    expect(travel(h, world, 'freiburg').ok).toBe(true)
    expect(h.city).toBe('freiburg')
    expect(h.money).toBe(0)
  })

  for (const level of LEVELS) it(`${level}: o robô (?cidade=cairo&bot=1) chega ao fim, com e sem texto livre e com erro antes`, () => {
    for (const textoLivre of [false, true]) {
      const hero = newHero('cairo'); hero.level = 2
      const s = runBot(newGame(cairo, cairoMapa, level, { hero }, rpg), step, { textoLivre, erros: 1 })
      expect(s.phase, `textoLivre=${textoLivre}`).toBe('fim')
      expect(s.hero.items.shai).toBe(1)
      expect(s.flags).toEqual(expect.arrayContaining(['hasan:minen', 'sayyid:ahwa']))
      expect(s.hero.level).toBe(2)
      if (textoLivre) expect(s.stats.freeText).toBeGreaterThan(0)
    }
  })

  it('a cena da ahwa lembra o que o Ḥasan contou (hasan:minen) e o shai vem do catálogo RPG', () => {
    const fala = cairo.dialog.A1.sayyid_ahwa_shai.lines.find(l => l.if === 'hasan:minen')
    expect(fala?.de).toContain('برازيلي')
    expect(rpg.items.find(i => i.id === 'shai')?.name).toBe('شاي')
  })
})

describe('Cairo: resposta livre em árabe', () => {
  it('matchChoice reconhece a resposta sem harakat, com harakat e com hamza trocada (ا/أ/إ)', () => {
    const cs = cairo.dialog.A1.hasan_minen.choices
    const certa = cs.find(c => c.ok)!
    for (const dito of ['انا من البرازيل', 'أنا برازيلي', 'أَنَا مِنَ البَرَازِيل', 'إنا برازيلي']) expect(matchChoice(dito, cs), dito).toBe(certa)
    const oi = cairo.dialog.A1.sayyid_ahwa.choices
    expect(matchChoice('وَعَلَيْكُمُ السَّلَام', oi)?.ok).toBe(true)
    expect(matchChoice('صباح النور', oi)?.ok).toBe(false)
    expect(matchChoice('شاي', cairo.dialog.A1.sayyid_ahwa_talab.choices)?.de).toBe('شاي، لو سمحت.')
    expect(matchChoice('قَهْوَة', cairo.dialog.A1.sayyid_ahwa_talab.choices)?.de).toBe('قهوة، لو سمحت.')
  })

  it('sayFree avança o Ḥasan sem hamza e o Sayyid com harakat, e conta como fala própria', () => {
    const g = abrir('A1', 'hasan')
    expect(g.state.node).toBe('hasan_minen')
    expect(sayFree(g, 'انا من البرازيل')?.ok).toBe(true)
    expect(g.state.node).toBe('hasan_minen_abuya')
    expect(g.state.stats.freeText).toBe(1)

    const s = abrir('B1', 'sayyid')
    expect(s.state.node).toBe('sayyid_ahwa')
    expect(sayFree(s, 'وَعَلَيْكُمُ السَّلَامُ')?.ok).toBe(true)
    expect(s.state.node).toBe('sayyid_ahwa_talab')
    expect(sayFree(s, 'شاي لو سمحت')?.ok).toBe(true)
    expect(s.state.node).toBe('sayyid_ahwa_shai')
  })

  it('regressão #335: a resposta com و separado ("و عليكم السلام") avança, sem contar como erro', () => {
    for (const dito of ['و عليكم السلام', 'و عليكم السلام يا عم سيد']) {
      const g = abrir('A1', 'sayyid')
      expect(sayFree(g, dito)?.ok, dito).toBe(true)
      expect(g.state.node, dito).toBe('sayyid_ahwa_talab')
      expect(g.state.nodeMistakes, dito).toBe(0)
    }
  })

  it('toda produção autoral das respostas certas, sem hamza nem pontuação, leva a uma resposta certa', () => {
    for (const level of LEVELS) for (const [no, n] of Object.entries(cairo.dialog[level]))
      for (const c of n.choices.filter(c => c.ok)) for (const p of c.producoes ?? []) {
        const g = newGame(cairo, cairoMapa, level, { hero: newHero('cairo') }, rpg)
        Object.assign(g.state, { phase: 'dialogo', node: no })
        const dito = p.replace(/[أإآ]/g, 'ا').replace(/[،.!؟]/g, '')
        expect(sayFree(g, dito)?.ok, `${level} ${no}: ${dito}`).toBe(true)
      }
  })

  it('toda cena tem erro plausível com reformulação ou é desfecho; o Sayyid fecha com effect "fim"', () => {
    for (const level of LEVELS) for (const [no, n] of Object.entries(cairo.dialog[level])) {
      for (const c of n.choices.filter(c => !c.ok)) expect(c.reply?.length, `${level} ${no}`).toBeGreaterThan(0)
      expect(n.choices.some(c => c.ok && !c.info), `${level} ${no}`).toBe(true)
    }
    expect(cairo.dialog.A1.sayyid_ahwa_shai.choices.some(c => c.effect === 'fim')).toBe(true)
    const g = abrir('A1', 'sayyid')
    expect(visibleChoices(g).some(c => !c.ok)).toBe(true)
  })
})

describe('Cairo: norte pedagógico arz (Kallimni Bishweesh, Módulo 1)', () => {
  it('cairo está em NORTE_COBRADO e toda cena declara itens reais usando a forma deles', () => {
    expect(NORTE_COBRADO).toContain('cairo')
    expect(conferirNorte(cairo, CURRICULOS.arz, [CURRICULOS.ar])).toEqual([])
    for (const n of cairo.npcs) expect(n.curriculo?.length, n.id).toBeGreaterThan(0)
  })

  it('o Módulo 1 (01-01 e 01-02) está inteiro nas cenas dos dois moradores', () => {
    const declarados = new Set(LEVELS.flatMap(l => Object.values(cairo.dialog[l]).flatMap(n => n.curriculo ?? [])))
    for (const id of ['arz.licao.kallimni-bishweesh-01-01', 'arz.licao.kallimni-bishweesh-01-02']) {
      const licao = licoesDe(CURRICULOS.arz).find(l => l.id === id)!
      expect(licao.itens.filter(i => !declarados.has(i)), id).toEqual([])
    }
  })

  it('romanização entre «» na glosa do A1 e nunca no A2/B1; mesmos nós nos três níveis', () => {
    // regressão #335: além dos «», o A2/B1 não pode carregar o alfabeto da romanização (ā ē ī ū š ṣ ḥ ṭ ḍ ġ ʾ ʿ…)
    // solto na glosa ("Diga: ana barazīli") — a ajuda que some não volta por fora dos «». Nomes próprios (Ḥasan,
    // ʿAmm Sayyid) são identificadores da UI, não romanização de fala, e ficam de fora da varredura.
    const ALFABETO_ROM = /[šŠāĀēĒīĪūŪōŌṣṢḥḤṭṬḍḌġĠʾʿ]/
    const semNomes = (pt: string) => pt.replace(/Ḥasan|ʿAmm Sayyid/g, '')
    const ids = Object.keys(cairo.dialog.A1).sort()
    for (const level of LEVELS) {
      expect(Object.keys(cairo.dialog[level]).sort()).toEqual(ids)
      for (const [no, n] of Object.entries(cairo.dialog[level])) {
        const glosas = [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])].map(l => l.pt)
        if (level === 'A1') { for (const pt of glosas) expect(pt, `${no}: ${pt}`).toMatch(/^«[^»]+»/); continue }
        for (const pt of glosas.concat(n.choices.map(c => c.pt))) {
          expect(pt, `${level} ${no}: ${pt}`).not.toMatch(/«/)
          expect(semNomes(pt), `${level} ${no}: ${pt}`).not.toMatch(ALFABETO_ROM)
        }
      }
      for (const b of Object.values(cairo.barks[level])) {
        if (level === 'A1') continue
        expect(semNomes(b.pt), `${level} bark: ${b.pt}`).not.toMatch(ALFABETO_ROM)
      }
    }
  })

  it('egípcio do Cairo: ج = g e ق = ʾ na romanização (gamīl, ʾahwa), nunca "jamīl"/"qahwa"', () => {
    const a1 = Object.values(cairo.dialog.A1).flatMap(n => [...n.lines, ...n.choices.flatMap(c => c.reply ?? [])]).map(l => l.pt).join(' ')
    expect(a1).toMatch(/Gamīl/)
    expect(a1).toMatch(/ʾahwa/)
    expect(a1).not.toMatch(/jamīl|qahwa/i)
  })

  it('conversa livre: toda ficha do Cairo (ʿAmm Sayyid) é um morador do mapa, e vice-versa só quem tem ficha', () => {
    for (const f of Object.values(FICHAS.cairo)) {
      expect(f.cidade).toBe('cairo')
      expect(f.lang).toBe('arz')
      expect(cairo.npcs.map(n => n.id)).toContain(f.id)
    }
    expect(FICHAS.cairo.sayyid.quem).toMatch(/al-Muizz/)
  })

  it('regressão #335: o morador só lista o que as suas cenas ensinam (trilha "onde praticar"), mesmo com ficha (#544)', () => {
    // #544: o Ḥasan ganhou ficha de conversa livre, mas a lista curriculo continua só o que as cenas dele ensinam.
    // Antes (#335) a lista alimentava a trilha com números, trabalho e "onde fica" (Módulos 3, 5 e 8), que nenhuma
    // cena dele toca — o jogador era mandado praticar com quem não ensina. A ficha não acrescenta itens à lista.
    expect(FICHAS.cairo.hasan).toBeDefined()
    const nosDe = (npcId: string) => {
      const npc = cairo.npcs.find(n => n.id === npcId)!
      const vistos = new Set<string>(), fila = [npc.node]
      while (fila.length) {
        const id = fila.pop()!
        if (vistos.has(id)) continue
        vistos.add(id)
        for (const c of cairo.dialog.A1[id]?.choices ?? []) if (c.next) fila.push(c.next)
      }
      return new Set(LEVELS.flatMap(l => [...vistos].flatMap(id => cairo.dialog[l][id]?.curriculo ?? [])))
    }
    const ensinados = nosDe('hasan')
    const hasan = cairo.npcs.find(n => n.id === 'hasan')!
    for (const id of hasan.curriculo ?? []) expect(ensinados.has(id), id).toBe(true)
    const serve = servidoPor(cairo)
    for (const id of ['arz.can.dar-numeros', 'arz.can.falar-do-trabalho', 'arz.can.perguntar-onde-fica'])
      expect(serve.get(id) ?? [], id).not.toContain('cairo/morador:hasan')
  })

  it('regressão #335: o preço da conversa livre (centavos da moeda do jogo) é o custo da missão que dá o mesmo item', () => {
    // A ficha do Sayyid trazia preco 10 (10 جنيه lidos como centavos = 0,10 €) enquanto a missão cobra 150.
    for (const [cidadeId, fichas] of Object.entries(FICHAS)) {
      const city = world.cities[cidadeId]?.content
      if (!city) continue // ficha de exemplo sem cidade jogável (Xi'an)
      for (const f of Object.values(fichas)) for (const of of f.oferece ?? []) {
        // só as cenas do próprio morador da ficha: outro vendedor pode dar o mesmo item por outro preço (konbini do Kenji, lição 16)
        const custos = LEVELS.flatMap(l => Object.values(city.dialog[l]).filter(n => n.lines.some(x => x.who === f.id)).flatMap(n =>
          n.choices.filter(c => c.reward?.item === of.item && c.cost !== undefined).map(c => c.cost!)))
        // comércio declarativo (core/comercio.ts, Dublin): o preço da banca do próprio morador também conta como custo
        for (const com of Object.values(city.comercio ?? {})) if (com.npcId === f.id)
          for (const l of LEVELS) { const p = com.precosPorNivel?.[l]?.[of.item]; if (p !== undefined) custos.push(p) }
        // banca vizinha da mesma rua (Dublin: Niamh oferece na conversa os legumes que o Pádraig vende na cena)
        if (!custos.length) custos.push(...LEVELS.flatMap(l => Object.values(city.dialog[l]).flatMap(n =>
          n.choices.filter(c => c.reward?.item === of.item && c.cost !== undefined).map(c => c.cost!))))
        expect(custos.length, `${cidadeId}/${f.id}/${of.item}`).toBeGreaterThan(0)
        for (const custo of custos) expect(of.preco, `${cidadeId}/${f.id}/${of.item}`).toBe(custo)
      }
    }
  })

  it('regressão #335: a ficha do Sayyid é da ahwa (chá, café, gamão), sem resto da barraca de kušari', () => {
    const f = FICHAS.cairo.sayyid
    const vida = [f.motivo, f.rotina.manha, f.rotina.tarde, f.rotina.noite, ...f.fatos].join(' ')
    expect(vida).not.toMatch(/lentilha|arroz|fila do almoço|prato do pai/i)
    expect(f.rotina.tarde).toMatch(/chá|café|gamão/)
    expect(f.motivo).toMatch(/chá/)
  })
})

describe("Cairo: mapa da Shari' al-Muizz", () => {
  it('estilo egípcio: sem água, sem Bächle, sem telhado europeu, kit e marcos só do próprio Cairo, sem mosaicos', () => {
    expect(cairoMapa.estilo).toBe('egito')
    expect(cairoMapa.water).toBeUndefined()
    expect(cairoMapa.branchOk).toBeUndefined()
    expect(cairoMapa.branchWrong).toBeUndefined()
    expect(cairoMapa.kitCasas?.length).toBeGreaterThan(0)
    expect(cairoMapa.kitCasas?.every(k => k.startsWith('cairo-'))).toBe(true)
    expect(cairoMapa.mosaicos).toBeUndefined()
    expect(cairoMapa.canais).toBeUndefined()
    expect(cairoMapa.enfeites).toBeUndefined()
    for (const b of cairoMapa.boxes) {
      expect(['cairo', 'mesquita', 'arco'], b.name).toContain(b.kind)
      expect(b.roof, b.name).toBeUndefined()
      expect(b.modelo === undefined || b.modelo.nome.startsWith('cairo-'), b.name).toBe(true)
    }
    expect(cairoMapa.stations).toEqual([{ id: 'cairo', at: expect.any(Object), label: 'محطة مصر' }])
  })

  it('céu, luz e chão próprios (#481): ambiente declara ceu, luz e chao_cairo.jpg', () => {
    const amb = cairoMapa.ambiente!
    expect(amb.ceu).toBeTruthy()
    expect(amb.luz).toBeTruthy()
    expect(amb.chao).toBe('chao_cairo.jpg')
  })

  it('marcos com name estável: Qalawun monumental, Katkhuda sabil-kuttab (< 7 m) e a ahwa com entrada para a rua', () => {
    const qalawun = caixa(CAIRO_NOMES.qalawun), katkhuda = caixa(CAIRO_NOMES.katkhuda), ahwa = caixa(CAIRO_NOMES.ahwa)
    expect(qalawun.kind).toBe('mesquita')
    expect(Math.min(qalawun.w, qalawun.d)).toBeGreaterThanOrEqual(7)
    expect(katkhuda.kind).toBe('mesquita')
    expect(Math.min(katkhuda.w, katkhuda.d)).toBeLessThan(7)
    expect(ahwa.kind).toBe('cairo')
    expect(ahwa.entry).toBe('east')
    expect(ahwa.x + ahwa.w / 2).toBeLessThanOrEqual(-5) // fachada na borda oeste da rua
    expect(CAIRO_NOMES.qalawun).toMatch(/Qalawun/)
    expect(CAIRO_NOMES.katkhuda).toMatch(/Katkhuda/)
    expect(CAIRO_NOMES.ahwa).toMatch(/ahwa/)
    const nomes = cairoMapa.boxes.map(b => b.name).filter(Boolean)
    expect(new Set(nomes).size).toBe(nomes.length)
  })

  it('eixo sul → norte é -z: estação → ahwa → Qalawun → Katkhuda → arco', () => {
    const z = (n: string) => caixa(n).z
    const est = cairoMapa.stations![0].at.z
    expect(est).toBeGreaterThan(z(CAIRO_NOMES.ahwa))
    expect(z(CAIRO_NOMES.ahwa)).toBeGreaterThan(z(CAIRO_NOMES.qalawun))
    expect(z(CAIRO_NOMES.qalawun)).toBeGreaterThan(z(CAIRO_NOMES.katkhuda))
    expect(z(CAIRO_NOMES.katkhuda)).toBeGreaterThan(z(CAIRO_NOMES.arco))
  })

  it('a rua é percorrível de ponta a ponta pelo eixo (inclusive sob o arco) e por walkingRoute', () => {
    for (let z = cairoMapa.bounds.maxZ - 1; z >= cairoMapa.bounds.minZ + 1; z -= 0.25) {
      expect(isBlocked(cairoMapa, { x: 0, z }), `z=${z}`).toBe(false)
    }
    const fim = { x: 0, z: cairoMapa.bounds.minZ + 2 }
    const rota = walkingRoute(cairoMapa, cairoMapa.anchors.start, fim)
    expect(dist(rota[rota.length - 1], fim)).toBeLessThan(0.25)
  })

  it('casario dos dois lados com a fachada voltada para a rua', () => {
    // as duas fileiras que margeiam a Shari' al-Muizz (face oeste em x = -5, face leste em x = 5)
    const casas = cairoMapa.boxes.filter(b => b.kind === 'cairo')
    const oeste = casas.filter(b => b.x + b.w / 2 === -5), leste = casas.filter(b => b.x - b.w / 2 === 5)
    expect(oeste.length).toBeGreaterThanOrEqual(4)
    expect(leste.length).toBeGreaterThanOrEqual(4)
    for (const b of oeste) expect(b.frente, b.name).toBe('+x')
    for (const b of leste) expect(b.frente, b.name).toBe('-x')
    // nenhuma casa ou marco invade a rua central x ∈ (-5, 5); o arco é passagem (só pilares colidem)
    for (const b of cairoMapa.boxes.filter(b => b.kind !== 'arco')) {
      const invade = b.x - b.w / 2 < 5 - 1e-9 && b.x + b.w / 2 > -5 + 1e-9
      expect(invade, JSON.stringify(b)).toBe(false)
    }
  })

  it('âncoras, moradores, estação e rótulos ficam na rua livre; rótulos bilíngues', () => {
    const a = cairoMapa.anchors
    for (const p of [a.start, ...(a.lookAt ? [a.lookAt] : []), cairoMapa.stations![0].at, ...cairo.npcs.map(n => n.at)]) {
      expect(isBlocked(cairoMapa, p), JSON.stringify(p)).toBe(false)
    }
    for (const l of cairoMapa.labels) expect(l.text, l.text).toMatch(/[؀-ۿ].* · .*[A-Za-z]/)
  })

  it('multidão: pontos caminháveis e alcançáveis, sem ciclistas nem feira, teto leve', () => {
    expect(multidaoCairo.ciclistas).toBe(0)
    expect(multidaoCairo.voltaCiclistas).toEqual([])
    expect(multidaoCairo.extraFeira).toBe(0)
    expect(multidaoCairo.teto).toBeLessThanOrEqual(10)
    expect(multidaoCairo.porHora).toHaveLength(24)
    for (const p of multidaoCairo.pontos) {
      expect(p.feira, p.id).toBeFalsy()
      expect(isBlocked(cairoMapa, p.at), p.id).toBe(false)
      const rota = walkingRoute(cairoMapa, cairoMapa.anchors.start, p.at)
      expect(dist(rota[rota.length - 1], p.at), p.id).toBeLessThan(0.25)
      for (const n of cairo.npcs) expect(dist(p.at, n.at), `${p.id} × ${n.id}`).toBeGreaterThan(2.6)
    }
  })
})
