# Issue #1091 · Reprodução das provas sem navegador

| Parte | SHA avaliado |
| --- | --- |
| t1 | `1aac2285efa3e9decf2df5ca8eeb08eb9e870229` |
| t2 | `4cfd0efbb18b3623b45c8d7fd0d2df4632bebea7` |
| t3 | `820e2dc1b4cb35149e7d9ae0da68efab0bec858b` |

Base comum `fb3915f672711b3783fd848af41c42d37b153d2d`. Node `v24.23.0`. Os trechos abaixo podem ser extraídos para arquivos temporários e executados da raiz de cada checkout. Use `TZ=Etc/UTC ROTEIRO_AVALIACAO_PARTE=t1 node --experimental-strip-types /tmp/roteiro-1091.mjs`, trocando `t1` pela candidata. Os registros `t*-percurso.jsonl` têm nove casos e uma linha de medidas de HTML cada.

A sondagem injeta as flags de chegada à virada para isolar o efeito de três maneiras de resolver a mesma cena. A visita, o clique, a tentativa, a digitação e o reencontro usam o motor real. Os percursos completos estão nos `src/core/roteiro.test.ts` de cada candidata. `escrita` e `fala` são evidências demonstradas do perfil por idioma. `deltaXP` é XP do RPG. A mediana de HTML usa cinco lotes de 500 renders após 100 de aquecimento, em CPU compartilhada. Mede apenas a geração da string.

## Virada, reencontro e HTML

```js
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const load = (file) => import(pathToFileURL(`${process.cwd()}/${file}`))
const variante = process.env.ROTEIRO_AVALIACAO_PARTE
const { newGame, openDialogNode, choose, sayFree, visibleChoices, clock } = await load('src/core/game.ts')
const { resolveNpcNode } = await load('src/core/storylets.ts')
const { freiburg } = await load('src/content/freiburg.ts')
const { freiburgMapa } = await load('src/content/freiburg-mapa.ts')
const { rpg } = await load('src/content/rpg.ts')
const { world } = await load('src/content/world.ts')
const motor = await load('src/core/roteiro.ts')
const ui = await load('src/ui/trilha.ts')
const roteiro = JSON.parse(readFileSync('src/content/data/roteiro-a1-b1.json', 'utf8'))
const pacote = JSON.parse(readFileSync('src/content/data/freiburg-roteiro-arco1.json', 'utf8'))
const data = new Date(2026, 11, 14, 10).getTime()
const dia = 24 * 60 * 60 * 1000
const cidades = Object.fromEntries(Object.entries(world.cities).map(([id, city]) => [id, city.content]))
const config = {
  t1: { npc: 'opa', virada: 'opa_probe', prova: 'wb:fr:zurueck', carimbo: 'wb:fr:stempel', item: 'wanderbuch-stempel-opa', antes: ['opa:feito', 'wanderbuch', 'padaria', 'sommer:c1', 'seidel:c1', 'wb:fr:offen', 'wb:fr:hug', 'wb:fr:sommer', 'wb:fr:seidel'], npcRitual: 'opa', ritual: 'opa_wort' },
  t2: { npc: 'klara', virada: 'arco1_virada_ohne', prova: 'arco1:virada-demonstrada', carimbo: 'arco1:virada-ok', item: 'wanderbuch-eintrag-markt', antes: ['padaria', 'arco1:aberto', 'arco1:hanna-ok', 'arco1:opa-ok'], npcRitual: 'hanna', ritual: 'arco1_ritual_hanna' },
  t3: { npc: 'jonas', virada: 'roteiro_virada', prova: 'roteiro:virada-prova', carimbo: 'roteiro:carimbo1', item: '', antes: ['hanna:feito', 'roteiro:abriu', 'roteiro:ritual', 'kroko:c1'], npcRitual: 'hanna', ritual: 'roteiro_ritual' },
}[variante]
const pick = (g, condition) => {
  const c = visibleChoices(g).find(condition)
  assert.ok(c, `escolha ausente: ${g.state.node}`)
  choose(g, c)
}
function entra(g) {
  const node = resolveNpcNode(g.state, freiburg, config.npc)
  assert.equal(node, variante === 't2' ? 'arco1_klara_entrada' : config.virada)
  assert.ok(openDialogNode(g, node, config.npc))
  if (variante === 't2') pick(g, c => c.next === config.virada)
  return visibleChoices(g).find(c => c.setIfDemonstrated?.includes(config.prova))
}
function progresso(g) {
  if (variante === 't1') return motor.avaliarRoteiro(roteiro, { flags: g.state.flags, items: g.state.hero.items, agora: data }).marcas
  if (variante === 't2') return motor.avaliarProgressoRoteiro(roteiro, { flagsPorCidade: { freiburg: g.state.flags }, itensHeroi: g.state.hero.items, profile: g.state.profile, agora: data }).carimbosConquistados
  return motor.avaliarProgressoRoteiro(roteiro, { flags: g.state.flags }).carimbos
}
function status(g, inicial) {
  return {
    prova: g.state.flags.includes(config.prova),
    carimbo: g.state.flags.includes(config.carimbo),
    totalPercurso: progresso(g),
    ...config.item ? { item: g.state.hero.items[config.item] ?? 0 } : {},
    deltaXP: g.state.hero.xp - inicial,
    escrita: g.state.profile.de?.escrita?.demonstrado ?? 0,
    fala: g.state.profile.de?.fala?.demonstrado ?? 0,
  }
}
for (const nivel of ['A1', 'A2', 'B1']) {
  for (const cenario of ['clique', 'erro-e-escrita', 'escrita-autonoma']) {
    const g = newGame(freiburg, freiburgMapa, nivel, { now: data }, rpg)
    g.state.flags.push(...config.antes)
    const producao = entra(g)
    assert.ok(producao)
    const antes = g.state.hero.xp
    if (cenario === 'clique') choose(g, producao)
    else {
      if (cenario === 'erro-e-escrita') pick(g, c => !c.ok)
      assert.ok(sayFree(g, producao.producoes[0], 'escrita')?.ok)
    }
    if (g.state.node) pick(g, c => c.ok && !c.info)
    const resultado = status(g, antes)
    g.state.clockBase += dia
    const reencontroVirada = resolveNpcNode(g.state, freiburg, config.npc)
    const ritual = resolveNpcNode(g.state, freiburg, config.npcRitual)
    let ritualDiaSeguinte
    if (ritual === config.ritual) {
      assert.ok(openDialogNode(g, ritual, config.npcRitual))
      pick(g, c => c.ok && !c.info)
      g.state.clockBase += dia
      ritualDiaSeguinte = resolveNpcNode(g.state, freiburg, config.npcRitual)
    }
    console.log(JSON.stringify({ nivel, cenario, ...resultado, reencontroVirada, ritual, ritualDiaSeguinte }))
  }
}

const estado = { flags: [], agora: data, nivel: 'A1' }
const gerar = {
  t1: () => {
    const avaliacao = motor.avaliarRoteiro(roteiro, estado)
    return ui.renderRoteiroHtml(roteiro, avaliacao, motor.recomendarSuporte(roteiro, avaliacao, estado), cidades, 'freiburg')
  },
  t2: () => ui.renderRoteiroParaCidade('de', freiburg, { agora: data, nivelAtual: 'A1' }),
  t3: () => ui.renderRoteiroHtml({ flags: [], lang: 'de' }),
}[variante]
const html = gerar()
for (let i = 0; i < 100; i++) gerar()
const amostras = Array.from({ length: 5 }, () => {
  const inicio = performance.now()
  for (let i = 0; i < 500; i++) gerar()
  return (performance.now() - inicio) / 500
}).sort((a, b) => a - b)
console.log(JSON.stringify({
  htmlRoteiroBytes: Buffer.byteLength(html),
  summaries: [...html.matchAll(/<summary[\s>]/g)].length,
  detailsAbertos: [...html.matchAll(/<details[^>]*\bopen(?:\s|>)/g)].length,
  botoes: [...html.matchAll(/<button[\s>]/g)].length,
  medianaMsPorRender: Number(amostras[2].toFixed(3)),
  mp3Locais: readdirSync('public/voz').filter(f => f.endsWith('.mp3')).sort(),
  dialogosPorNivel: Object.fromEntries(Object.entries(pacote.dialog).map(([nivel, nos]) => [nivel, Object.keys(nos).length])),
}))
```

## Carimbo de Estrasburgo por escolha legada na t2

Execute da raiz da t2 com `TZ=Etc/UTC node --experimental-strip-types /tmp/marco-legado-1091.mjs`. A primeira linha percorre o diálogo real de Henri no modo guiado. As três seguintes isolam as flags no avaliador para identificar o que cada uma sozinha libera.

```js
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const load = path => import(pathToFileURL(`${process.cwd()}/${path}`))
const { newGame, openDialogNode, choose, visibleChoices } = await load('src/core/game.ts')
const { resolveNpcNode } = await load('src/core/storylets.ts')
const { strasbourg } = await load('src/content/strasbourg.ts')
const { strasbourgMapa } = await load('src/content/strasbourg-mapa.ts')
const { rpg } = await load('src/content/rpg.ts')
const { avaliarProgressoRoteiro } = await load('src/core/roteiro.ts')
const roteiro = JSON.parse(readFileSync('src/content/data/roteiro-a1-b1.json', 'utf8'))
const agora = new Date(2026, 11, 14, 10).getTime()
const jogo = newGame(strasbourg, strasbourgMapa, 'A1', { now: agora }, rpg)
jogo.state.flags.push('pista:strassburg')
const no = resolveNpcNode(jogo.state, strasbourg, 'henri')
assert.equal(no, 'henri_oi')
assert.ok(openDialogNode(jogo, no, 'henri'))
const carta = visibleChoices(jogo).find(c => c.set?.includes('pista:henri'))
assert.ok(carta)
choose(jogo, carta)
const percurso = avaliarProgressoRoteiro(roteiro, {
  flagsPorCidade: { strasbourg: jogo.state.flags },
  itensHeroi: jogo.state.hero.items,
  profile: jogo.state.profile,
  agora,
})
const resumo = resultado => resultado.semanas.filter(s => s.carimboConquistado).map(s => ({ semana: s.numero, viradaConcluida: s.viradaConcluida }))
console.log(JSON.stringify({ no, escolha: carta.de, flags: jogo.state.flags, perfilFr: jogo.state.profile.fr, semanasCarimbadas: resumo(percurso) }))
for (const [cidade, flag] of [['strasbourg', 'henri:c2'], ['strasbourg', 'pista:henri'], ['freiburg', 'mosaik:c2']]) {
  const isolado = avaliarProgressoRoteiro(roteiro, { flagsPorCidade: { [cidade]: [flag] }, agora })
  console.log(JSON.stringify({ cidade, flag, semanasCarimbadas: resumo(isolado) }))
}
```
