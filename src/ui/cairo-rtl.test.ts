// Cairo de verdade (não sintético): a fala árabe e o campo de resposta saem com dir="rtl";
// a glosa em português (com a romanização «» do A1) fica fora do trecho RTL. Kyoto segue sem RTL.
import { describe, expect, it } from 'vitest'
import { world } from '../content/world.ts'
import { rpg } from '../content/rpg.ts'
import { newGame, step } from '../core/game.ts'
import { newHero } from '../core/rpg.ts'
import { renderBubbleHtml, renderDialogHtml } from './hud.ts'
import type { Level } from '../core/types.ts'

function abrir(cidade: 'cairo' | 'kyoto', npc: string, level: Level) {
  const { content, map } = world.cities[cidade]!
  const g = newGame(content, map, level, { hero: newHero(cidade) }, rpg)
  g.state.player = { ...content.npcs.find(n => n.id === npc)!.at }
  for (let i = 0; i < 20 && g.state.phase !== 'dialogo'; i++) step(g, 0.1)
  return g
}

describe('Cairo: RTL só no texto-alvo', () => {
  it('A1: falas, escolhas, apoio e campo de resposta com dir="rtl"; glosa e romanização fora', () => {
    const g = abrir('cairo', 'hasan', 'A1')
    expect(g.state.phase).toBe('dialogo')
    const html = renderDialogHtml(g)
    expect(html).toMatch(/<span class="de" lang="arz" dir="rtl">[^<]*(<[^>]+>[^<]*)*أنا/)
    expect(html).toContain('<span class="pt">«Ahlan! Ana Ḥasan. Ana maṣri.» Olá! Eu sou o Hasan. Sou egípcio (do Cairo).</span>')
    expect(html).toMatch(/<input name="t"[^>]*lang="arz" dir="rtl">/)
    expect(html).toMatch(/class="escolha" data-c="\d"><span lang="arz" dir="rtl">أنا من البرازيل\. أنا برازيلي\.<\/span><small>/)
    // nenhuma glosa em português dentro de um trecho RTL
    for (const m of html.matchAll(/<(span|strong|p)[^>]*dir="rtl"[^>]*>([\s\S]*?)<\/\1>/g)) expect(m[2].replace(/<[^>]*>/g, '')).not.toMatch(/[A-Za-zÀ-ú]{3,}/)
    const bubble = renderBubbleHtml(g.state.shown[0], g.city, 'sempre')
    expect(bubble).toMatch(/^<b>Ḥasan<\/b> <span lang="arz" dir="rtl">[\s\S]*<\/span><small>«Ahlan/)
  })

  it('A2: tradução escondida continua LTR e fora do RTL', () => {
    const html = renderDialogHtml(abrir('cairo', 'mona', 'A2'))
    expect(html).toContain('lang="arz" dir="rtl"')
    expect(html).toContain('<span class="pt" hidden>Bom dia!</span>')
    expect(html).not.toContain('«')
  })

  it('Kyoto (LTR) não ganha dir="rtl"', () => {
    const html = renderDialogHtml(abrir('kyoto', 'haruto', 'A1'))
    expect(html).not.toContain('dir="rtl"')
  })
})
