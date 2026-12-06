// Gerador de missão (o "editor interno"): cria o esqueleto e liga a encanação, para o agente gastar token só nas falas.
// Uso: npm run novo -- <slug> --npc <id> [--who <speaker>] [--cidade freiburg] [--prefixo <flag>] [--seco]
// Cria src/content/<cidade>-<slug>.ts (A1/A2/B1 com marcadores PREENCHER), src/core/<slug>.test.ts (falha enquanto
// houver PREENCHER) e registra import, spreads A1/A2/B1 e prefixo de memória em src/content/<cidade>.ts.
// Não posiciona morador nem mexe no mapa: imprime a linha do NPC para colar (posição pede `npm run fatia`/mapa).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d }
const slug = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')))
const npc = opt('npc')
if (!slug || !npc || !/^[a-z][a-z0-9-]*$/.test(slug)) {
  console.error('uso: npm run novo -- <slug-minusculo> --npc <id> [--who <speaker>] [--cidade freiburg] [--prefixo <flag>] [--seco]')
  process.exit(1)
}
const cidade = opt('cidade', 'freiburg')
const who = opt('who', npc)
const pre = opt('prefixo', slug.split('-')[0])
const seco = args.includes('--seco')
const flag = `${pre}:${slug}` // flag própria da missão: não colide com o `done` de quem já existe
const CONST = slug.toUpperCase().replace(/-/g, '_')
const no = `${npc}_${slug.replace(/-/g, '_')}`
const conteudo = `src/content/${cidade}-${slug}.ts`
const teste = `src/core/${slug}.test.ts`
const cidadeTs = `src/content/${cidade}.ts`
const exportName = cidade

for (const f of [conteudo, teste]) if (existsSync(f)) { console.error(`já existe: ${f}`); process.exit(1) }
if (!existsSync(cidadeTs)) { console.error(`cidade sem arquivo: ${cidadeTs}`); process.exit(1) }

const P = 'PREENCHER'
const content = `// Missão "${P}: título" (vault specs/${slug}.md). Gancho: ${P}. Fato real (se houver): ${P}.
// Só dados (T-06). Flags \`${pre}:*\` ficam na memória da cidade. Falas passam por \`npm run lexico\` (skill jogo-aprender).
import type { Dialog, DialogNode, Level, Line } from '../core/types.ts'

type Txt = Record<Level, [de: string, pt: string]>

function cenas(n: Level): Dialog {
  const diz = (w: Line['who'], t: Txt, cond?: Line['if']): Line => ({ who: w, de: t[n][0], pt: t[n][1], ...(cond ? { if: cond } : {}) })
  const por = <T,>(a1: T, a2: T, b1: T): T => (n === 'A1' ? a1 : n === 'A2' ? a2 : b1)

  const ${no}: DialogNode = {
    lines: [
      diz('${who}', { A1: ['${P}', '${P}'], A2: ['${P}', '${P}'], B1: ['${P}', '${P}'] }),
    ],
    choices: [
      { // errada: reformula, nunca trava (T-09)
        de: por('${P}', '${P}', '${P}'), pt: '${P}', ok: false,
        reply: [diz('${who}', { A1: ['${P}', '${P}'], A2: ['${P}', '${P}'], B1: ['${P}', '${P}'] })],
      },
      { // certa: grava a flag que alguém vai lembrar (npm run consequencias)
        de: por('${P}', '${P}', '${P}'), pt: '${P}', ok: true, producoes: ['${P}'],
        set: ['${flag}'], effect: 'fechar',
        reply: [diz('${who}', { A1: ['${P}', '${P}'], A2: ['${P}', '${P}'], B1: ['${P}', '${P}'] })],
      },
    ],
  }

  return { ${no} }
}

export const ${CONST}: Record<Level, Dialog> = { A1: cenas('A1'), A2: cenas('A2'), B1: cenas('B1') }
`

const test = `// Gerado por \`npm run novo\`: falha enquanto o conteúdo tiver ${P}. Acrescente aqui os aceites da spec (T-13).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ${CONST} } from '../content/${cidade}-${slug}.ts'
import { ${exportName} } from '../content/${cidade}.ts'
import { LEVELS } from './types.ts'

describe('missão ${slug}', () => {
  it('não tem ${P} sobrando', () => {
    expect(readFileSync(new URL('../content/${cidade}-${slug}.ts', import.meta.url), 'utf8')).not.toContain('${P}')
  })
  it('mesmos nós em A1/A2/B1, registrados na cidade, cada um com saída certa', () => {
    const ids = Object.keys(${CONST}.A1).sort()
    for (const n of LEVELS) {
      expect(Object.keys(${CONST}[n]).sort()).toEqual(ids)
      for (const id of ids) {
        expect(${exportName}.dialog[n][id]).toBeDefined()
        expect(${CONST}[n][id].choices.some(c => c.ok && !c.info)).toBe(true)
      }
    }
  })
  it('o morador abre o nó', () => {
    const m = ${exportName}.npcs.find(x => x.id === '${npc}')
    expect(m).toBeDefined()
    expect([m!.node, ...(m!.capitulos ?? []).map(c => c.node)]).toContain('${no}')
  })
})
`

let src = readFileSync(cidadeTs, 'utf8')
if (src.includes(`'${flag}'`)) { console.error(`flag já usada em ${cidadeTs}: ${flag}; troque o slug ou --prefixo`); process.exit(1) }
const antes = src
const imports = [...src.matchAll(/^import .*$/gm)]
const ultimo = imports[imports.length - 1]
src = src.slice(0, ultimo.index + ultimo[0].length) + `\nimport { ${CONST} } from './${cidade}-${slug}.ts'` + src.slice(ultimo.index + ultimo[0].length)
for (const L of ['A1', 'A2', 'B1']) {
  const re = new RegExp(`(\\.\\.\\.[A-Z_0-9]+\\.${L})(\\s*\\},\\s*'${L}')`)
  if (!re.test(src)) { console.error(`não achei onde somar ${L} em ${cidadeTs}; registre à mão: ...${CONST}.${L}`); process.exit(1) }
  src = src.replace(re, `$1, ...${CONST}.${L}$2`)
}
if (!src.includes(`'${pre}:'`)) src = src.replace(/(memoria:\s*\[)/, `$1'${pre}:', `)

const npcLinha = `{ id: '${npc}', who: '${who}', at: { x: ${P}, z: ${P} }, node: '${no}', done: '${flag}' }`
if (seco) {
  console.log(`[seco] criaria ${conteudo} e ${teste}; ${cidadeTs} mudaria ${src.length - antes.length} caracteres`)
} else {
  writeFileSync(conteudo, content)
  writeFileSync(teste, test)
  writeFileSync(cidadeTs, src)
  console.log(`criado ${conteudo}\ncriado ${teste}\nregistrado em ${cidadeTs} (import, A1/A2/B1, memória '${pre}:')`)
}
console.log(`
Falta (só o que pede julgamento):
1. Spec no vault: specs/${slug}.md pelo _modelo.md (aceite = nomes dos testes em ${teste}).
2. Morador: morador novo → em npcs de ${cidadeTs}:  ${npcLinha}
   morador existente → em capitulos dele:  { node: '${no}', if: '<flag>', done: '${flag}' }
   Se '${who}' for falante novo, some em speakers.
3. Trocar cada ${P} pelas falas (skill jogo-aprender; palavras: npm run lexico -- --mapa) e alguém lembrar '${flag}' (npm run consequencias).
4. npm test -- ${slug} até verde, depois npm run check.`)
