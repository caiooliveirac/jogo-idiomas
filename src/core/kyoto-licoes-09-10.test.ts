// Kyoto · lições 9 e 10 do Irodori A1 (kyoto-licoes/licao-09.ts e licao-10.ts): o monge Kōsei (horários, quadro,
// combinar o dia) e o Ren da loja de ferramentas (bilhete, pedir emprestado, confirmar instrução, conferir lista).
// Cobre: caminho completo nos 3 níveis com fala livre (sayFree), erro que reformula sem travar, leitura que decide
// (o A1 não entrega a resposta em português), cobertura dos 17 itens, romaji só no A1 e lugar livre no mapa.
import { describe, expect, it } from 'vitest'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { licao09 } from '../content/kyoto-licoes/licao-09.ts'
import { licao10 } from '../content/kyoto-licoes/licao-10.ts'
import { world } from '../content/world.ts'
import { cobertura, licoesDe, servidoPor, trechosDaCidade } from './curriculo.ts'
import { choose, has, newGame, openDialogNode, sayFree, TALK_RADIUS, visibleChoices } from './game.ts'
import { isBlocked } from './map.ts'
import { LEVELS, type Level } from './types.ts'

const { content: kyoto, map } = world.cities.kyoto!
const L9 = ['ja.can.falar-horario-de-dormir-e-acordar', 'ja.can.entender-agenda-do-dia', 'ja.can.ler-quadro-de-agenda', 'ja.can.combinar-dia',
  'ja.gram.ni-tempo', 'ja.gram.kara-made-tempo', 'ja.gram.ga-ii-desu', 'ja.esc.kanji-a1-l09']
const L10 = ['ja.can.entender-instrucoes-curtas', 'ja.can.confirmar-instrucao', 'ja.can.ler-bilhete', 'ja.can.pedir-emprestado', 'ja.can.conferir-lista',
  'ja.gram.te-kudasai', 'ja.gram.desu-ne-confirmar', 'ja.gram.pedir-emprestado', 'ja.esc.kanji-a1-l10']
const NOS = [...Object.keys(licao09.dialog.A1), ...Object.keys(licao10.dialog.A1)]
const DOCUMENTOS = ['keiji', 'memo', 'risuto']

const abrir = (nivel: Level, no: string, quem: string, flags: string[] = []) => {
  const g = newGame(kyoto, map, nivel)
  for (const f of flags) g.state.flags.push(f)
  expect(openDialogNode(g, no, quem)).toBe(true)
  return g
}
const errada = (g: ReturnType<typeof newGame>) => visibleChoices(g).find(c => !c.ok)!
/** Escolhe uma errada: o nó não muda, o morador reformula e a resposta certa continua na lista. */
const errar = (g: ReturnType<typeof newGame>, forma: RegExp) => {
  const no = g.state.node
  const e = errada(g)
  choose(g, e)
  expect(g.state.node).toBe(no)
  expect(g.state.phase).toBe('dialogo')
  expect(e.reply!.map(l => l.de).join('')).toMatch(forma)
  expect(visibleChoices(g).some(c => c.ok && !c.info)).toBe(true)
}

describe('Kyoto · lição 9 (Kōsei): horários, agenda, quadro e combinar o dia', () => {
  for (const nivel of LEVELS) it(`${nivel}: do bom-dia ao domingo combinado, errando uma vez em cada cena e respondendo com as próprias palavras`, () => {
    const g = abrir(nivel, 'kosei_oi', 'kosei')
    errar(g, /時に起きます/)
    expect(sayFree(g, '6時半に起きます。')?.next).toBe('kosei_agenda')
    expect(g.state.node).toBe('kosei_agenda')
    errar(g, /6時/)
    expect(sayFree(g, '6時から7時までですね。')?.next).toBe('kosei_quadro')
    errar(g, /曜日/)
    expect(sayFree(g, '日曜日がいいです。')?.next).toBe('kosei_neru')
    errar(g, /時(ごろ)?に寝ます/)
    expect(sayFree(g, '10時ごろ寝ます。')).toBeTruthy()
    expect(g.state.phase).toBe('explorar')
    expect(has(g.state, 'kosei:oi')).toBe(true)
  })

  it('a agenda decide: hora errada dita livremente reformula em vez de passar (empate fica com a errada)', () => {
    const g = abrir('A1', 'kosei_oi', 'kosei')
    sayFree(g, '7時に起きます。')
    expect(g.state.node).toBe('kosei_agenda')
    for (const t of ['8時に来ます。', '7時に来ます。']) { sayFree(g, t); expect(g.state.node).toBe('kosei_agenda') }
    sayFree(g, '6時に来ます。')
    expect(g.state.node).toBe('kosei_quadro')
    for (const t of ['月曜日がいいです。', '金曜日がいいです。']) { sayFree(g, t); expect(g.state.node).toBe('kosei_quadro') }
  })

  it('o quadro é lido: o monge não diz o dia livre e o A1 mostra só romaji no quadro (sem o português)', () => {
    for (const nivel of LEVELS) {
      const q = licao09.dialog[nivel].kosei_quadro
      expect(q.lines.filter(l => l.who === 'kosei').map(l => l.de).join('')).not.toMatch(/日曜日/)
      expect(q.lines.filter(l => l.who === 'keiji').map(l => l.de).join('')).toMatch(/日曜日：――/)
    }
    for (const l of licao09.dialog.A1.kosei_quadro.lines.filter(l => l.who === 'keiji')) expect(l.pt).toMatch(/^«[^»]+»$/)
    const ag = licao09.dialog.A1.kosei_agenda
    expect(ag.lines.map(l => l.de).join('')).not.toMatch(/6時に来/)
  })
})

describe('Kyoto · lição 10 (Ren): bilhete, pedir emprestado, instrução e lista', () => {
  for (const nivel of LEVELS) it(`${nivel}: lê o bilhete, pede a plaina, confirma a hora, acha a folha que falta e confirma a entrega`, () => {
    const g = abrir(nivel, 'ren_oi', 'ren')
    errar(g, /メモ/)
    expect(sayFree(g, 'かんなをかりてもいいですか？')?.next).toBe('ren_kazu')
    // Pedir para repetir e perguntar quantas: respondem e somem, sem contar erro nem mudar de cena.
    for (const c of visibleChoices(g).filter(c => c.info)) choose(g, c)
    expect(g.state.node).toBe('ren_kazu')
    errar(g, /9時/)
    expect(sayFree(g, '朝9時ですね。')?.next).toBe('ren_lista')
    errar(g, /三枚|紙/)
    expect(sayFree(g, '紙をもう一枚ください。')?.next).toBe('ren_fim')
    errar(g, /1時半/)
    expect(sayFree(g, '1時半ですね。')).toBeTruthy()
    expect(g.state.phase).toBe('explorar')
    expect(has(g.state, 'ren:kanna')).toBe(true)
  })

  it('quem já combinou o domingo com o Kōsei ouve o Ren lembrar da limpeza; quem não, não', () => {
    const fala = (flags: string[]) => abrir('A2', 'ren_fim', 'ren', flags).state.shown.map(l => l.de).join('')
    expect(fala(['kosei:oi'])).toMatch(/日曜日のそうじ/)
    expect(fala([])).not.toMatch(/日曜日のそうじ/)
  })

  it('bilhete e lista decidem a ação: o A1 não traduz para o português, e o Ren não diz o que pedir nem o que falta', () => {
    for (const no of ['ren_oi', 'ren_lista', 'ren_fim'])
      for (const l of licao10.dialog.A1[no].lines.filter(l => DOCUMENTOS.includes(l.who))) expect(l.pt, no).toMatch(/^«[^»]+»$/)
    for (const nivel of LEVELS) {
      expect(licao10.dialog[nivel].ren_oi.lines.filter(l => l.who === 'ren').map(l => l.de).join('')).not.toMatch(/かんな/)
      expect(licao10.dialog[nivel].ren_lista.lines.filter(l => l.who === 'ren').map(l => l.de).join('')).not.toMatch(/三枚/)
      expect(licao10.dialog[nivel].ren_fim.lines.filter(l => l.who === 'ren').map(l => l.de).join('')).not.toMatch(/1時半/)
    }
  })

  it('pedir emprestado errado (pregos, chá) reformula; a forma かして/かりて vale com as próprias palavras', () => {
    for (const t of ['かんなをかしてください。', 'かんなを二つかりてもいいですか？']) {
      const g = abrir('B1', 'ren_oi', 'ren')
      expect(sayFree(g, t)?.next).toBe('ren_kazu')
    }
    const g = abrir('A1', 'ren_oi', 'ren')
    sayFree(g, 'おちゃをください。')
    expect(g.state.node).toBe('ren_oi')
  })
})

describe('Kyoto · lições 9 e 10 no currículo e na cidade', () => {
  it('os 17 itens estão declarados em cenas destas lições e os com forma são ditos pelo jogador', () => {
    const serv = servidoPor(kyoto)
    for (const id of [...L9, ...L10]) {
      expect(itemCurriculo(id), id).toBeTruthy()
      expect((serv.get(id) ?? []).some(o => NOS.some(n => o === `kyoto/${n}`)), id).toBe(true)
    }
    const cob = new Map(cobertura(CURRICULOS.ja, trechosDaCidade(kyoto)).map(c => [c.item, c]))
    for (const id of [...L9, ...L10]) {
      const c = cob.get(id)!
      if (c.semForma) continue
      expect(c.onde.some(o => NOS.some(n => o === `kyoto/${n}`)), id).toBe(true)
      expect(c.jogadorDiz, id).toBe(true)
    }
    // As formas-chave pedidas pela missão aparecem em produções do jogador.
    const ditas = LEVELS.flatMap(n => NOS.flatMap(no => kyoto.dialog[n][no].choices.flatMap(c => [c.de, ...(c.producoes ?? [])]))).join('|')
    for (const f of ['かしてください', 'かりてもいいですか', '日曜日がいいです', '時に起きます', '時に寝ます', 'ごろ', 'から', 'まで', '曜日', '時半', '枚', 'ですね'])
      expect(ditas, f).toContain(f)
  })

  it('as lições 9 e 10 estão na trilha com itens e moradores', () => {
    const ids = licoesDe(CURRICULOS.ja).map(l => l.id)
    expect(ids).toEqual(expect.arrayContaining([licao09.licao, licao10.licao]))
    const serv = servidoPor(kyoto)
    expect(serv.get('ja.can.combinar-dia')).toContain('kyoto/morador:kosei')
    expect(serv.get('ja.can.pedir-emprestado')).toContain('kyoto/morador:ren')
  })

  it('romaji «…» só no A1, sem fim de jogo, e toda cena tem resposta certa com produção', () => {
    for (const nivel of LEVELS) for (const no of NOS) {
      const node = kyoto.dialog[nivel][no]
      const pts = [...node.lines, ...node.choices.flatMap(c => c.reply ?? [])].map(l => l.pt)
      for (const pt of pts) nivel === 'A1' ? expect(pt, `${no}: ${pt}`).toMatch(/^«/) : expect(pt, `${no}: ${pt}`).not.toMatch(/«/)
      expect(node.choices.some(c => c.effect === 'fim'), no).toBe(false)
      expect(node.choices.some(c => c.ok && !c.info && c.producoes?.length), no).toBe(true)
      for (const c of node.choices.filter(c => !c.ok)) expect(c.reply?.length, `${no}: ${c.de}`).toBeGreaterThan(0)
      // A fala de saída (effect sem next) vira um balão só, com a 1ª fala e sem olhar `if`: tem de ser uma, incondicional.
      for (const c of node.choices.filter(c => c.effect && !c.next)) expect((c.reply ?? []).every(l => !l.if) && (c.reply ?? []).length <= 1, `${no}: ${c.de}`).toBe(true)
    }
  })

  it('Kōsei e Ren ficam em chão livre, longe dos outros moradores e do início', () => {
    for (const npc of [...licao09.npcs!, ...licao10.npcs!]) {
      expect(isBlocked(map, npc.at), npc.id).toBe(false)
      for (const r of [1, -1]) for (const eixo of ['x', 'z'] as const) expect(isBlocked(map, { ...npc.at, [eixo]: npc.at[eixo] + r * TALK_RADIUS }), `${npc.id} ${eixo}`).toBe(false)
      for (const outro of kyoto.npcs.filter(o => o.id !== npc.id)) expect(Math.hypot(npc.at.x - outro.at.x, npc.at.z - outro.at.z), `${npc.id}×${outro.id}`).toBeGreaterThan(2 * TALK_RADIUS)
      for (const pr of map.props) expect(Math.hypot(npc.at.x - pr.x, npc.at.z - pr.z), `${npc.id}×${pr.kind}`).toBeGreaterThan(1.5)
      expect(Math.hypot(npc.at.x - map.anchors.start.x, npc.at.z - map.anchors.start.z)).toBeGreaterThan(2 * TALK_RADIUS)
    }
  })
})
