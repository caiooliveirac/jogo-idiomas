// `npm run novo` (scripts/novo.mjs): registra a missão na cidade nos dois formatos de `dialog` (issue #318).
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const script = new URL('../../scripts/novo.mjs', import.meta.url).pathname
const dirs: string[] = []
function rodar(cidade: string, fonte: string, ...extra: string[]) {
  const dir = mkdtempSync(join(tmpdir(), 'novo-'))
  dirs.push(dir)
  mkdirSync(join(dir, 'src/content'), { recursive: true })
  mkdirSync(join(dir, 'src/core'), { recursive: true })
  writeFileSync(join(dir, `src/content/${cidade}.ts`), fonte)
  const out = execFileSync(process.execPath, [script, 'cha-quente', '--npc', 'laoma', '--cidade', cidade, ...extra], { cwd: dir, encoding: 'utf8' })
  return { out, src: readFileSync(join(dir, `src/content/${cidade}.ts`), 'utf8'), dir }
}
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }) })

describe('npm run novo: registro dos níveis', () => {
  it('padrão comOpcoesExtras continua igual (Freiburg/Strasbourg)', () => {
    const { src } = rodar('freiburg', `import { comOpcoesExtras } from './opcoes-extras.ts'
export const freiburg = { memoria: ['lena:'], dialog: { A1: comOpcoesExtras({ ...A1, ...HUG.A1 }, 'A1', X), A2: comOpcoesExtras({ ...A2, ...HUG.A2 }, 'A2', X), B1: comOpcoesExtras({ ...B1, ...HUG.B1 }, 'B1', X) } }
`)
    expect(src).toContain("import { CHA_QUENTE } from './freiburg-cha-quente.ts'")
    for (const L of ['A1', 'A2', 'B1']) expect(src).toContain(`...HUG.${L}, ...CHA_QUENTE.${L} }, '${L}', X)`)
    expect(src).toContain("memoria: ['cha:', 'lena:']")
  })

  it('padrão comOpcoesExtras com wrapper interno (Strasbourg depois do PR #407)', () => {
    const { src } = rodar('strasbourg', `import { comOpcoesExtras } from './opcoes-extras.ts'
export const strasbourg = { memoria: ['gravure:'], dialog: { A1: comOpcoesExtras(comFiosNovos('A1', { ...comDedicatoria('A1', A1), ...HENRI.A1, ...PROVA_HENRI.A1 }), 'A1', X), A2: comOpcoesExtras(comFiosNovos('A2', { ...comDedicatoria('A2', A2), ...HENRI.A2, ...PROVA_HENRI.A2 }), 'A2', X), B1: comOpcoesExtras(comFiosNovos('B1', { ...comDedicatoria('B1', B1), ...HENRI.B1, ...PROVA_HENRI.B1 }), 'B1', X) } }
`)
    for (const L of ['A1', 'A2', 'B1']) expect(src).toContain(`...PROVA_HENRI.${L}, ...CHA_QUENTE.${L} }), '${L}', X)`)
    expect(src).toContain("memoria: ['cha:', 'gravure:']")
  })

  it('dialog literal com objetos vazios e com spreads (Xi\'an)', () => {
    const { src } = rodar('xian', `import type { Level } from '../core/types.ts'
const A = { a: { lines: [{ who: 'x', de: '你好 }', pt: '' }], choices: [] } }
export const xian = {
  memoria: [],
  dialog: {
    A1: { ...A, b: { lines: [], choices: [] }, },
    A2: {},
    B1: { ...LAOMA.B1 }
  },
}
`)
    expect(src).toContain("A1: { ...A, b: { lines: [], choices: [] }, ...CHA_QUENTE.A1 },")
    expect(src).toContain('A2: { ...CHA_QUENTE.A2 },')
    expect(src).toContain('B1: { ...LAOMA.B1, ...CHA_QUENTE.B1 }')
    expect(src).toContain("memoria: ['cha:'],")
  })

  it('--seco não escreve nada e nível que não é literal falha com aviso', () => {
    const fonte = `export const c = { dialog: { A1: {}, A2: {}, B1: {} } }\n`
    const { out, src } = rodar('xian', fonte, '--seco')
    expect(out).toContain('[seco]')
    expect(src).toBe(fonte)
    expect(() => rodar('kyoto', `export const k = { dialog: Object.fromEntries([]) }\n`)).toThrow()
  })
})
