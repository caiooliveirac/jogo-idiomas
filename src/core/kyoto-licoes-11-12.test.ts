import { describe, expect, it } from 'vitest'
import { CURRICULOS } from '../content/curriculo/index.ts'
import { rpg } from '../content/rpg.ts'
import { world } from '../content/world.ts'
import { runBot } from './bot.ts'
import { cobertura, conferirNorte, licoesDe, servidoPor, trechosDaCidade } from './curriculo.ts'
import { choose, newGame, sayFree, setTarget, step, visibleChoices } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { newHero } from './rpg.ts'
import { LEVELS, type Level } from './types.ts'

const { content: kyoto, map: kyotoMap } = world.cities.kyoto!

function walkVia(g: ReturnType<typeof newGame>, points: { x: number; z: number }[], maxSteps = 900) {
  for (const target of points) {
    if (g.state.phase !== 'explorar') break
    setTarget(g, target)
    for (let i = 0; i < maxSteps && g.state.phase === 'explorar'; i++) {
      step(g, 1 / 30)
      if (!g.state.target && dist(g.state.player, target) < 0.5) break
    }
  }
}

const rotaAoi = (at: { x: number; z: number }) => [{ x: -18, z: 1 }, { x: -6, z: 1.5 }, at]
const rotaSoraDeInicio = (at: { x: number; z: number }) => [{ x: -18, z: 1 }, { x: -6, z: 1.5 }, { x: 0, z: 4.5 }, { x: 11.5, z: 1 }, at]
const rotaSoraDeAoi = (at: { x: number; z: number }) => [{ x: -6.5, z: -2 }, { x: 0, z: 4.5 }, { x: 11.5, z: 1 }, at]

describe('Kyoto: lições 11 e 12 do Irodori Starter A1', () => {
  const licoes = licoesDe(CURRICULOS.ja)
  const l11 = licoes.find(l => l.id === 'ja.licao.irodori-a1-11')!
  const l12 = licoes.find(l => l.id === 'ja.licao.irodori-a1-12')!
  const todos20 = [...l11.itens, ...l12.itens]

  it('cobre e declara todos os 20 itens de L11 e L12 em servidoPor(kyoto) e passa em conferirNorte', () => {
    expect(l11.itens).toHaveLength(10)
    expect(l12.itens).toHaveLength(10)
    expect(conferirNorte(kyoto, CURRICULOS.ja)).toEqual([])

    const serve = servidoPor(kyoto)
    for (const id of todos20) {
      const lugares = serve.get(id) ?? []
      expect(lugares.length, `${id} deve ser declarado em Kyoto`).toBeGreaterThan(0)
      expect(
        lugares.some(l => /^kyoto\/(aoi_|sora_|morador:(aoi|sora))/.test(l)),
        `${id} deve ser servido por cena ou morador de L11/L12 (atual: ${lugares.join(', ')})`,
      ).toBe(true)
    }
  })

  it('alcança cobertura "ouve e diz" em todos os 17 itens com formas e pratica de fato os 3 itens sem forma', () => {
    const cob = new Map(cobertura(CURRICULOS.ja, trechosDaCidade(kyoto)).map(c => [c.item, c]))
    const comFormaL11 = l11.itens.filter(id => !cob.get(id)!.semForma)
    const comFormaL12 = l12.itens.filter(id => !cob.get(id)!.semForma)
    const semForma = todos20.filter(id => cob.get(id)!.semForma)

    expect(comFormaL11).toHaveLength(9)
    expect(comFormaL12).toHaveLength(8)
    expect(semForma.sort()).toEqual([
      'ja.can.ler-aviso-de-evento',
      'ja.can.ler-perfil',
      'ja.can.responder-convite-por-mensagem',
    ])

    for (const id of [...comFormaL11, ...comFormaL12]) {
      const c = cob.get(id)!
      expect(c.onde.length, `${id} deve aparecer em Kyoto`).toBeGreaterThan(0)
      expect(c.jogadorDiz, `${id} deve atingir cobertura "ouve e diz"`).toBe(true)
    }

    // Verifica integridade pedagógica das formas específicas nas cenas novas
    const textosL11 = LEVELS.flatMap(lvl =>
      ['aoi_hobby', 'aoi_folga', 'aoi_perfil'].flatMap(id => {
        const n = kyoto.dialog[lvl][id]
        return [
          ...n.lines.map(l => l.de),
          ...n.choices.flatMap(ch => [ch.de, ...(ch.producoes ?? []), ...(ch.reply ?? []).map(r => r.de)]),
        ]
      }),
    ).join('\n')

    expect(textosL11).toContain('あまり好きじゃないです')
    for (const freq of ['たいてい', 'ときどき', 'ぜんぜん']) expect(textosL11, freq).toContain(freq)
    for (const k of ['読みます', '聞きます', '見ます', '本', '友だち', '何']) expect(textosL11, k).toContain(k)
    expect(kyoto.dialog.A1.aoi_perfil.lines.map(l => l.de).join('\n')).toContain('名前：メイ')

    const textosL12 = LEVELS.flatMap(lvl =>
      ['sora_aviso', 'sora_convite', 'sora_mensagem'].flatMap(id => {
        const n = kyoto.dialog[lvl][id]
        return [
          ...n.lines.map(l => l.de),
          ...n.choices.flatMap(ch => [ch.de, ...(ch.producoes ?? []), ...(ch.reply ?? []).map(r => r.de)]),
        ]
      }),
    ).join('\n')

    for (const fin of ['聞きに行きます', '食べに行きます', '見に行きます', '飲みに行きます']) {
      expect(textosL12, fin).toContain(fin)
    }
    for (const k of ['年', '月', '日', '今日', '今週', '今度']) expect(textosL12, k).toContain(k)
    expect(kyoto.dialog.A1.sora_aviso.lines.map(l => l.de).join('\n')).toContain('5月8日')
    expect(kyoto.dialog.A1.sora_mensagem.lines.map(l => l.de).join('\n')).toContain('メッセージ')
  })

  it('posiciona Aoi e Sora em pontos caminháveis, distantes dos moradores antigos e com romaji só no A1', () => {
    const aoi = kyoto.npcs.find(n => n.id === 'aoi')!
    const sora = kyoto.npcs.find(n => n.id === 'sora')!
    expect(aoi).toBeDefined()
    expect(sora).toBeDefined()
    expect(isBlocked(kyotoMap, aoi.at)).toBe(false)
    expect(isBlocked(kyotoMap, sora.at)).toBe(false)

    const outros = kyoto.npcs.filter(n => n.id !== 'aoi' && n.id !== 'sora')
    for (const novo of [aoi, sora]) {
      for (const outro of outros) {
        expect(dist(novo.at, outro.at), `${novo.id} vs ${outro.id}`).toBeGreaterThan(4)
      }
    }

    const novosNos = ['aoi_hobby', 'aoi_folga', 'aoi_perfil', 'sora_aviso', 'sora_convite', 'sora_mensagem']
    for (const id of novosNos) {
      for (const line of kyoto.dialog.A1[id].lines) expect(line.pt, `A1 ${id}`).toMatch(/^«.+» /)
      for (const line of kyoto.dialog.A2[id].lines) expect(line.pt, `A2 ${id}`).not.toContain('«')
      for (const line of kyoto.dialog.B1[id].lines) expect(line.pt, `B1 ${id}`).not.toContain('«')
    }
  })

  for (const level of LEVELS as Level[]) {
    it(`${level}: executa fluxo completo de L11 → L12 com erro recuperável, sayFree e consequência cruzada`, () => {
      const hero = newHero('kyoto')
      const g = newGame(kyoto, kyotoMap, level, { hero }, rpg)
      const aoi = kyoto.npcs.find(n => n.id === 'aoi')!
      const sora = kyoto.npcs.find(n => n.id === 'sora')!

      // 1. Anda até Aoi e abre aoi_hobby
      walkVia(g, rotaAoi(aoi.at))
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('aoi_hobby')

      // Erro recuperável em aoi_hobby
      const errL11 = visibleChoices(g).find(c => !c.ok)!
      choose(g, errL11)
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('aoi_hobby')
      expect(g.state.nodeMistakes).toBe(1)

      // Pergunta de curiosidade (info)
      const infoL11 = visibleChoices(g).find(c => c.info)!
      choose(g, infoL11)
      expect(g.state.node).toBe('aoi_hobby')

      // Resposta livre (sayFree) por produção própria em aoi_hobby -> grava l11:hobby:ongaku
      const matched1 = sayFree(g, 'よく音楽を聞きます。')
      expect(matched1?.ok).toBe(true)
      expect(g.state.flags).toContain('l11:hobby:ongaku')
      expect(g.state.node).toBe('aoi_folga')

      // aoi_folga mostra reação ao hobby música
      expect(g.state.shown.some(l => l.de.includes('音楽'))).toBe(true)

      // Avança para aoi_perfil via sayFree com forma de frequência ampliada
      const matched2 = sayFree(g, 'たいてい本を読みます。')
      expect(matched2?.ok).toBe(true)
      expect(g.state.node).toBe('aoi_perfil')

      // Erro recuperável na leitura do perfil da Mei
      choose(g, visibleChoices(g).find(c => !c.ok)!)
      expect(g.state.node).toBe('aoi_perfil')

      // Fecha L11 respondendo sobre o perfil da Mei via sayFree
      const matched3 = sayFree(g, 'メイさんの趣味は絵です。')
      expect(matched3?.ok).toBe(true)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toContain('aoi:l11')
      expect(g.state.hero.friends.Aoi).toBe(1)

      // 2. Anda até Sora e abre sora_aviso com reação cruzada da flag gravada na L11
      walkVia(g, rotaSoraDeAoi(sora.at))
      expect(g.state.phase).toBe('dialogo')
      expect(g.state.node).toBe('sora_aviso')
      expect(g.state.shown.some(l => l.de.includes('あおいさんから聞きました'))).toBe(true)
      expect(g.state.shown.some(l => l.de.includes('音楽が'))).toBe(true)

      // Erro recuperável na leitura do aviso
      choose(g, visibleChoices(g).find(c => !c.ok)!)
      expect(g.state.node).toBe('sora_aviso')

      // Avança para sora_convite via sayFree
      const matched4 = sayFree(g, '5月8日にお寺で祭りがあります。')
      expect(matched4?.ok).toBe(true)
      expect(g.state.node).toBe('sora_convite')

      // Pergunta de curiosidade em sora_convite
      choose(g, visibleChoices(g).find(c => c.info)!)
      expect(g.state.node).toBe('sora_convite')

      // Aceita convite usando finalidade (V-に行きます) via sayFree
      const matched5 = sayFree(g, 'だんごを食べに行きます。')
      expect(matched5?.ok).toBe(true)
      expect(g.state.node).toBe('sora_mensagem')

      // Responde ao convite por mensagem via sayFree (opção de reagendamento educado)
      const matched6 = sayFree(g, 'すみません、今週はちょっと…。今度行きましょう！')
      expect(matched6?.ok).toBe(true)
      expect(g.state.phase).toBe('explorar')
      expect(g.state.flags).toContain('sora:l12')
      expect(g.state.hero.friends.Sora).toBe(1)
    })
  }

  it('Sora funciona sem pré-requisito da L11 e também reage à escolha de fotografia (l11:hobby:shashin)', () => {
    // Sem falar com Aoi antes: Sora abre normalmente sem menção à Aoi
    const gDireto = newGame(kyoto, kyotoMap, 'A1', { hero: newHero('kyoto') }, rpg)
    const sora = kyoto.npcs.find(n => n.id === 'sora')!
    walkVia(gDireto, rotaSoraDeInicio(sora.at))
    expect(gDireto.state.node).toBe('sora_aviso')
    expect(gDireto.state.shown.some(l => l.de.includes('あおいさんから聞きました'))).toBe(false)

    // Conclui L12 pela opção de aceitar a mensagem
    choose(gDireto, visibleChoices(gDireto).find(c => c.ok && !c.info)!)
    expect(gDireto.state.node).toBe('sora_convite')
    choose(gDireto, visibleChoices(gDireto).find(c => c.ok && !c.info)!)
    expect(gDireto.state.node).toBe('sora_mensagem')
    const aceitar = visibleChoices(gDireto).find(c => c.ok && c.de.includes('3時にお寺に行きます'))!
    choose(gDireto, aceitar)
    expect(gDireto.state.phase).toBe('explorar')
    expect(gDireto.state.flags).toContain('sora:l12')

    // Com flag l11:hobby:shashin: Sora reage falando de fotografia
    const gFoto = newGame(kyoto, kyotoMap, 'A2', { hero: newHero('kyoto') }, rpg)
    const aoi = kyoto.npcs.find(n => n.id === 'aoi')!
    walkVia(gFoto, rotaAoi(aoi.at))
    const foto = visibleChoices(gFoto).find(c => c.set?.includes('l11:hobby:shashin'))!
    choose(gFoto, foto)
    choose(gFoto, visibleChoices(gFoto).find(c => c.ok && !c.info)!)
    choose(gFoto, visibleChoices(gFoto).find(c => c.ok && !c.info)!)
    expect(gFoto.state.flags).toContain('l11:hobby:shashin')

    walkVia(gFoto, rotaSoraDeAoi(sora.at))
    expect(gFoto.state.node).toBe('sora_aviso')
    expect(gFoto.state.shown.some(l => l.de.includes('写真が大好きな'))).toBe(true)
  })

  it('não causa regressão na rota do robô em Kyoto em nenhum nível', () => {
    for (const level of LEVELS) {
      const hero = newHero('kyoto')
      hero.level = 2
      const s = runBot(newGame(kyoto, kyotoMap, level, { hero }, rpg), step)
      expect(s.phase, level).toBe('fim')
      expect(s.hero.items.dango, level).toBe(1)
      expect(s.hero.level, level).toBe(2)
      expect(s.flags, level).not.toContain('aoi:l11')
      expect(s.flags, level).not.toContain('sora:l12')
    }
  })
})

describe('Kyoto L11/L12: revisão (romaji, distratores, produções coerentes, kanji por nível)', () => {
  const novos = ['aoi_hobby', 'aoi_folga', 'aoi_perfil', 'sora_aviso', 'sora_convite', 'sora_mensagem']

  it('romaji «…» em toda fala, escolha e réplica do A1 e em nenhuma do A2/B1', () => {
    for (const lvl of LEVELS) {
      for (const id of novos) {
        const n = kyoto.dialog[lvl][id]
        const pts = [
          ...n.lines.map(l => l.pt),
          ...n.choices.flatMap(c => [c.pt, ...(c.reply ?? []).map(r => r.pt)]),
        ]
        for (const pt of pts) {
          if (lvl === 'A1') expect(pt, `A1 ${id}`).toMatch(/^«[^»]+» \S/)
          else expect(pt, `${lvl} ${id}`).not.toMatch(/[«»]/)
        }
      }
    }
  })

  it('toda escolha errada reformula na boca do morador e nenhum nó novo encerra o jogo', () => {
    for (const lvl of LEVELS) {
      for (const id of novos) {
        const n = kyoto.dialog[lvl][id]
        const erradas = n.choices.filter(c => !c.ok)
        expect(erradas.length, `${lvl} ${id} tem distrator`).toBeGreaterThan(0)
        for (const c of erradas) {
          expect(c.reply?.length, `${lvl} ${id}: "${c.de}"`).toBeGreaterThan(0)
          expect(c.next, `${lvl} ${id}: erro não avança`).toBeUndefined()
        }
        for (const c of n.choices) expect(c.effect, `${lvl} ${id}`).not.toBe('fim')
      }
    }
  })

  it('produções do hobby gravam o hobby que o jogador disse (nada de "本" virar fotografia)', () => {
    for (const lvl of LEVELS) {
      for (const c of kyoto.dialog[lvl].aoi_hobby.choices) {
        if (c.set?.includes('l11:hobby:ongaku')) for (const p of c.producoes ?? []) expect(p).toMatch(/音楽|おんがく/)
        if (c.set?.includes('l11:hobby:shashin')) for (const p of c.producoes ?? []) expect(p).toMatch(/写真|しゃしん/)
      }
    }
    const g = newGame(kyoto, kyotoMap, 'A1', { hero: newHero('kyoto') }, rpg)
    g.state.phase = 'dialogo'
    g.state.node = 'aoi_hobby'
    expect(sayFree(g, 'しゅみはしゃしんです。')?.set).toEqual(['l11:hobby:shashin'])
  })

  it('itens sem forma exigem leitura: o distrator contradiz o perfil, o aviso ou a mensagem', () => {
    for (const lvl of LEVELS) {
      const d = kyoto.dialog[lvl]
      const card = d.aoi_perfil.lines.map(l => l.de).join('\n')
      const errPerfil = d.aoi_perfil.choices.find(c => !c.ok)!
      expect(errPerfil.de).toContain('ゲーム')
      expect(card).toContain('ゲームはあまり好きじゃない')

      const aviso = d.sora_aviso.lines.map(l => l.de).join('\n')
      const errAviso = d.sora_aviso.choices.find(c => !c.ok)!
      expect(errAviso.de).toMatch(/今日.*こうぼう/)
      expect(aviso).toContain('5月8日')
      expect(aviso).toContain('場所：お寺')

      const msg = d.sora_mensagem.lines.map(l => l.de).join('\n')
      const errMsg = d.sora_mensagem.choices.find(c => !c.ok)!
      expect(errMsg.de).toContain('9時')
      expect(msg).toMatch(/3時/)
      expect(msg).not.toContain('9時')
      // Há duas respostas certas à mensagem (aceitar e recusar com educação) e as duas concluem.
      const certas = d.sora_mensagem.choices.filter(c => c.ok && !c.info)
      expect(certas.map(c => c.effect)).toEqual(['fechar', 'fechar'])
      expect(certas.some(c => c.de.includes('行きましょう'))).toBe(true)
      expect(certas.some(c => c.de.includes('今度'))).toBe(true)
    }
  })

  it('formas-chave em todos os níveis: V(ます)に行きます, あまり + negativo, と…で, kanji das datas', () => {
    const textos = (lvl: Level, ids: string[]) => ids.flatMap(id => {
      const n = kyoto.dialog[lvl][id]
      return [...n.lines.map(l => l.de), ...n.choices.flatMap(c => [c.de, ...(c.producoes ?? []), ...(c.reply ?? []).map(r => r.de)])]
    }).join('\n')
    for (const lvl of LEVELS) {
      const l11 = textos(lvl, ['aoi_hobby', 'aoi_folga', 'aoi_perfil'])
      const l12 = textos(lvl, ['sora_aviso', 'sora_convite', 'sora_mensagem'])
      expect(l12, lvl).toMatch(/(聞き|食べ|見|飲み)に行きます/)
      expect(l11, lvl).toMatch(/あまり[^。]*(じゃない|ません)/)
      expect(l11, lvl).toMatch(/友だちと[^。]+で[^。]+ます/)
      for (const k of ['読みます', '聞きます', '見ます', '本', '友だち', '何']) expect(l11, `${lvl} ${k}`).toContain(k)
      for (const k of ['年', '月', '日', '今日', '今週', '今度']) expect(l12, `${lvl} ${k}`).toContain(k)
    }
  })
})
