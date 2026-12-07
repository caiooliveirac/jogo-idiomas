import { describe, expect, it } from 'vitest'
import { kyoto } from '../content/kyoto.ts'
import { kyotoMapa } from '../content/kyoto-mapa.ts'
import { CURRICULOS, itemCurriculo } from '../content/curriculo/index.ts'
import { licao17 } from '../content/kyoto-licoes/licao-17.ts'
import { licao18 } from '../content/kyoto-licoes/licao-18.ts'
import { cobertura, conferirNorte, licoesDe, normalizar, servidoPor, trechosDaCidade } from './curriculo.ts'
import { capituloAtual, choose, glossAgora, newGame, sayFree, step, visibleChoices, walkTo, type Game } from './game.ts'
import { dist, isBlocked } from './map.ts'
import { pontosDoElo } from './elos.ts'
import { LEVELS, type Vec } from './types.ts'
import { renderTrilhaHtml } from '../ui/trilha.ts'

const yamada = licao17.npcs![0]
const mika = licao18.npcs![0]
const data = new Date(2026, 11, 7, 10).getTime()
const falas = (g: Game) => g.state.shown.map(l => l.de).join(' ')
function andar(g: Game, p: Vec, node: string) {
  expect(isBlocked(kyotoMapa, p)).toBe(false)
  walkTo(g, p, v => kyoto.npcs.some(n => dist(n.at, p) > 4 && capituloAtual(g.state, n) && dist(n.at, g.state.player) > 3 && dist(n.at, v) < 3))
  for (let i = 0; i < 4000 && !g.state.node; i++) step(g, 1 / 30)
  expect(g.state.node).toBe(node)
  expect(dist(g.state.player, p)).toBeLessThan(2.7)
}
function certa(g: Game) {
  const c = visibleChoices(g).find(c => c.ok)!
  expect(c).toBeDefined()
  choose(g, c)
}
function erro(g: Game) {
  const antes = g.state.node
  const c = visibleChoices(g).find(c => !c.ok)!
  expect(c.reply?.length).toBeGreaterThan(0)
  choose(g, c)
  expect(g.state.node).toBe(antes)
  expect(g.state.shown).toEqual(c.reply)
}

describe('Kyoto · Irodori 17 e 18', () => {
  it('declara os 22 itens e oferece produção para os 19 com forma', () => {
    const cur = CURRICULOS.ja
    expect(conferirNorte(kyoto, cur)).toEqual([])
    const serv = servidoPor(kyoto)
    for (const [licao, n] of [[licao17, 9], [licao18, 10]] as const) {
      const itens = licoesDe(cur).find(l => l.id === licao.licao)!.itens
      expect(itens).toHaveLength(11)
      const prefixo = licao.npcs![0].id
      const trechos = trechosDaCidade(kyoto).filter(t => t.onde.startsWith('kyoto/' + prefixo + '_'))
      const cob = cobertura(cur, trechos)
      for (const id of itens) {
        expect(serv.get(id)?.some(s => s.startsWith('kyoto/' + prefixo + '_')), id).toBe(true)
        if (itemCurriculo(id)?.formas?.length) expect(cob.find(c => c.item === id)?.jogadorDiz, id).toBe(true)
      }
      expect(itens.filter(id => itemCurriculo(id)?.formas?.length)).toHaveLength(n)
    }
  })

  it('Trilha indica os moradores das duas lições, inclusive nós filhos', () => {
    const html = renderTrilhaHtml(CURRICULOS.ja, {}, kyoto)
    for (const [licao, nome] of [[licao17, 'Yamada-san (やまだ)'], [licao18, 'Mika (みか)']] as const) {
      const bloco = html.split(`data-licao="${licao.licao}"`)[1].split('</li>')[0]
      expect(bloco).toMatch(/Onde praticar:/)
      expect(bloco).toContain(nome)
    }
  })

  it('Yamada-san e Mika têm ids únicos e ficam longe dos outros moradores de Kyoto', () => {
    expect(kyoto.npcs.filter(n => n.id === yamada.id)).toHaveLength(1)
    expect(kyoto.npcs.filter(n => n.id === mika.id)).toHaveLength(1)
    const outros = kyoto.npcs.filter(n => n.id !== yamada.id && n.id !== mika.id)
    for (const novo of [yamada, mika]) {
      expect(isBlocked(kyotoMapa, novo.at), novo.id).toBe(false)
      for (const outro of outros) {
        expect(dist(novo.at, outro.at), `${novo.id} × ${outro.id}`).toBeGreaterThan(4)
      }
    }
    expect(dist(yamada.at, mika.at)).toBeGreaterThan(4)
  })

  describe.each(LEVELS)('%s', level => {
    it('caminha, lê, corrige, escreve, encontra Mika e volta outro dia sem glosa', () => {
      const g = newGame(kyoto, kyotoMapa, level, { now: data })
      andar(g, yamada.at, 'yamada_oi')
      expect(falas(g)).toContain('お寺はあそこ')
      erro(g)
      certa(g)
      expect(g.state.node).toBe('yamada_post')
      erro(g)
      certa(g)
      expect(g.state.node).toBe('yamada_ame')
      certa(g)
      expect(g.state.node).toBe('yamada_preco')
      erro(g)
      certa(g)
      expect(g.state.node).toBe('yamada_mensagem')
      expect(sayFree(g, 'おちゃを飲みました。おいしかったです。')?.ok).toBe(true)
      expect(g.state.node).toBeNull()
      expect(g.state.bubble?.line.de).toContain('みかさん')
      expect(g.state.flags).toContain('yamada:mensagem')
      expect(capituloAtual(g.state, yamada)).toBeNull()

      andar(g, mika.at, 'mika_oi')
      expect(falas(g)).toMatch(/お寺の(話|メッセージ)、ありがとう/)
      erro(g)
      certa(g)
      certa(g)
      expect(g.state.node).toBe('mika_ryoko')
      erro(g)
      certa(g)
      expect(g.state.node).toBe('mika_plano')
      erro(g)
      certa(g)
      expect(g.state.flags).toContain('mika:onsen')
      expect(g.state.node).toBe('mika_post')
      expect(sayFree(g, 'お寺に行きました。それから、だんごを食べました。楽しかったです。')?.ok).toBe(true)
      expect(g.state.node).toBeNull()
      expect(capituloAtual(g.state, mika)).toBeNull()

      g.state.jogoBase += 86400000
      andar(g, yamada.at, 'yamada_volta')
      certa(g)
      expect(g.state.node).toBe('yamada_semglosa')
      expect(glossAgora(g)).not.toBe('sempre')
      const eloAntes = pontosDoElo(g.state, 'ja')
      expect(sayFree(g, 'お寺に行きました。')?.ok).toBe(true)
      expect(g.state.evidence.at(-1)?.producaoPropria).toBe(true)
      expect(pontosDoElo(g.state, 'ja')).toBeGreaterThan(eloAntes)
      expect(g.state.node).toBeNull()
      andar(g, mika.at, 'mika_volta')
      expect(falas(g)).toMatch(/温泉/)
      certa(g)
      expect(g.state.node).toBe('mika_semglosa')
      expect(glossAgora(g)).not.toBe('sempre')
      const eloAntesMika = pontosDoElo(g.state, 'ja')
      expect(sayFree(g, 'お寺へ行きたいです。')?.ok).toBe(true)
      expect(g.state.evidence.at(-1)?.producaoPropria).toBe(true)
      expect(pontosDoElo(g.state, 'ja')).toBeGreaterThan(eloAntesMika)
    })

    it('Mika funciona antes de Yamada-san, e reage à Mei', () => {
      const g = newGame(kyoto, kyotoMapa, level, { now: data })
      g.state.flags.push('mei:oi')
      andar(g, mika.at, 'mika_oi')
      expect(falas(g)).toMatch(/お寺[はい、]*好きですか/)
      expect(falas(g)).toMatch(/メイさんに(もう)?会いましたね/)
      expect(falas(g)).not.toMatch(/お寺の(話|メッセージ)、ありがとう/)
    })
  })

  const nos = (level: (typeof LEVELS)[number]) =>
    Object.entries(kyoto.dialog[level]).filter(([id]) => /^(yamada|mika)_/.test(id))

  it('todo erro reformula com uma forma do item na boca do morador', () => {
    for (const level of LEVELS) for (const [id, no] of nos(level)) {
      const formas = (no.curriculo ?? []).flatMap(c => itemCurriculo(c)?.formas ?? []).flatMap(f => f.split(/[〜~]/u)).map(normalizar).filter(f => [...f].length > 1)
      for (const c of no.choices.filter(c => !c.ok)) {
        const fala = normalizar((c.reply ?? []).map(r => r.de).join(''))
        expect(formas.some(f => fala.includes(f)), `${level} ${id}: ${c.de}`).toBe(true)
      }
    }
  })

  it('romaji só no A1, e A2/B1 não são cópia do A1', () => {
    for (const level of LEVELS) for (const [id, no] of nos(level)) {
      if (no.semGlosa) continue
      for (const l of [...no.lines, ...no.choices.flatMap(c => c.reply ?? [])])
        expect(l.pt.startsWith('«'), `${level} ${id}: ${l.pt}`).toBe(level === 'A1')
    }
    const falasDe = (level: (typeof LEVELS)[number]) => nos(level).flatMap(([, n]) => n.lines.map(l => l.de))
    const [a1, a2, b1] = LEVELS.map(falasDe)
    const diferentes = (x: string[], y: string[]) => x.filter((t, i) => t !== y[i]).length / x.length
    expect(diferentes(a1, a2)).toBeGreaterThan(0.5)
    expect(diferentes(a1, b1)).toBeGreaterThan(0.7)
    const tamanho = (xs: string[]) => xs.join('').length
    expect(tamanho(a2)).toBeGreaterThan(tamanho(a1))
    expect(tamanho(b1)).toBeGreaterThan(tamanho(a2))
  })

  it('recusar o convite da Mika também segue, e ela lembra o que foi combinado', () => {
    const g = newGame(kyoto, kyotoMapa, 'A2', { now: data })
    andar(g, mika.at, 'mika_oi')
    certa(g); certa(g); certa(g)
    expect(g.state.node).toBe('mika_plano')
    const recusa = visibleChoices(g).find(c => c.ok && !c.set?.length)!
    expect(recusa.de).toContain('でも')
    choose(g, recusa)
    expect(g.state.node).toBe('mika_post')
    expect(g.state.flags).not.toContain('mika:onsen')
    certa(g)
    expect(g.state.node).toBeNull()
    g.state.jogoBase += 86400000
    // Afasta-se e volta: o morador só abre a conversa quando o herói chega perto de novo.
    const longe = { x: mika.at.x + 6, z: mika.at.z }
    expect(isBlocked(kyotoMapa, longe)).toBe(false)
    g.state.player = { ...longe }
    andar(g, mika.at, 'mika_volta')
    expect(falas(g)).toContain('今度の予定は')
    expect(falas(g)).not.toMatch(/温泉/)
  })
})
