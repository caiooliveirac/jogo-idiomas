// Recibo de integridade (#1117): `npm run lexico && npm run check && npm run build` fica preso ao conteúdo testado
// (impressão da árvore git sem docs/evidencias/), e `--conferir` diz se ele vale para outro commit (squash, evidência).
// Ponta a ponta num repositório git temporário com etapas falsas; nada toca o repositório real.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import {
  COMANDO, ETAPAS, EXCLUIDOS, VERSAO, conferirRecibo, impressaoDeArvore, impressaoDoCommit, marcasDoLog, semAnsi, sujeira,
} from '../../scripts/integridade.mjs'
import type { Recibo } from '../../scripts/integridade.mjs'

const SCRIPT = resolve('scripts/integridade.mjs')
const arvore = (...linhas: string[]) => linhas.join('\0') + '\0'

describe('impressão da árvore e sujeira', () => {
  const base = ['100644 blob aaa\tsrc/a.ts', '100644 blob bbb\tdocs/roteiro-aprendizado.md', '100644 blob ccc\tdocs/evidencias/issue-1/log.txt']
  const imp = impressaoDeArvore(arvore(...base)).impressao

  it('ignora só docs/evidencias/ e não depende da ordem', () => {
    expect(impressaoDeArvore(arvore(...base)).arquivos).toBe(2)
    expect(impressaoDeArvore(arvore(...[...base].reverse())).impressao).toBe(imp)
    expect(impressaoDeArvore(arvore(...base.slice(0, 2), '100644 blob ddd\tdocs/evidencias/issue-2/r.json')).impressao).toBe(imp)
    expect(imp).toMatch(/^sha256:[0-9a-f]{64}$/)
  })

  it('qualquer mudança de código, doc fora de evidências ou modo de arquivo troca a impressão', () => {
    expect(impressaoDeArvore(arvore('100644 blob aa9\tsrc/a.ts', ...base.slice(1))).impressao).not.toBe(imp)
    expect(impressaoDeArvore(arvore(base[0], '100644 blob bb9\tdocs/roteiro-aprendizado.md', base[2])).impressao).not.toBe(imp)
    expect(impressaoDeArvore(arvore('100755 blob aaa\tsrc/a.ts', ...base.slice(1))).impressao).not.toBe(imp)
    expect(impressaoDeArvore(arvore(...base, '100644 blob eee\tdocs/evidencias.md')).impressao).not.toBe(imp)
  })

  it('sujeira: evidência nova não suja; código, renomeação e arquivo novo sujam', () => {
    expect(sujeira(arvore('?? docs/evidencias/issue-1117/integridade.json'))).toEqual([])
    expect(sujeira(arvore(' M src/core/roteiro.ts', '?? docs/evidencias/x.txt', '?? scripts/novo.mjs'))).toEqual(['src/core/roteiro.ts', 'scripts/novo.mjs'])
    expect(sujeira(arvore('R  src/b.ts', 'src/a.ts', ' M package.json'))).toEqual(['src/b.ts', 'package.json'])
    expect(sujeira('')).toEqual([])
  })
})

describe('marcas do log e conferência do recibo', () => {
  it('lê os portões do log real (sem cores)', () => {
    const log = '\u001b[32mNós novos: dentro da régua.\u001b[0m\n Test Files  336 passed (336)\n      Tests  5968 passed | 1 expected fail | 4 skipped (5973)\n' +
      'Roteiro roteiro-de-a1-b1 validado: 3 arcos · 12 semanas · régua do léxico estrita nas semanas jogáveis · erros: 0\n=== VALIDAÇÃO DE ENTREGA: PASS ===\n✓ built in 2.16s\n✓ built in 809ms\n'
    expect(semAnsi('\u001b[1m\u001b[32mok\u001b[39m\u001b[22m')).toBe('ok')
    expect(marcasDoLog(log)).toEqual({
      lexico: 'dentro da régua', arquivosDeTeste: 336, testes: 5968, testesFalhos: 0,
      roteiro: 'Roteiro roteiro-de-a1-b1 validado: 3 arcos · 12 semanas · régua do léxico estrita nas semanas jogáveis · erros: 0',
      entrega: 'PASS', builds: 2,
    })
    expect(marcasDoLog('      Tests  3 failed | 5965 passed (5968)').testesFalhos).toBe(3)
  })

  const verde = (imp: string): Partial<Recibo> => ({
    versao: VERSAO, comando: COMANDO, excluidos: [...EXCLUIDOS], impressao: imp, exit: 0, limpoAntes: true, limpoDepois: true,
    etapas: ETAPAS.map(etapa => ({ etapa, exit: 0, segundos: 1 })),
  })

  it('só vale verde, completo e na mesma árvore', () => {
    expect(COMANDO).toBe('npm run lexico && npm run check && npm run build')
    expect(conferirRecibo(verde('sha256:x'), 'sha256:x')).toEqual([])
    expect(conferirRecibo(verde('sha256:x'), 'sha256:y').join()).toContain('impressão da árvore')
    expect(conferirRecibo({ ...verde('sha256:x'), etapas: [{ etapa: 'check', exit: 0, segundos: 1 }] }, 'sha256:x').join()).toContain('etapas rodadas: check')
    expect(conferirRecibo({ ...verde('sha256:x'), exit: 1, etapas: [{ etapa: 'lexico', exit: 0, segundos: 1 }, { etapa: 'check', exit: 1, segundos: 1 }] }, 'sha256:x'))
      .toEqual(expect.arrayContaining(['npm run check saiu 1', 'exit=1']))
    expect(conferirRecibo({ ...verde('sha256:x'), excluidos: ['docs/', 'src/'] }, 'sha256:x').join()).toContain('exclusões')
    expect(conferirRecibo({ ...verde('sha256:x'), limpoDepois: false }, 'sha256:x')).toEqual(['a execução alterou arquivos versionados'])
    expect(conferirRecibo(null, 'sha256:x').length).toBeGreaterThan(3)
  })
})

describe('CLI ponta a ponta num repositório temporário', () => {
  const dir = mkdtempSync(join(tmpdir(), 'integridade-'))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))
  const git = (...a: string[]) => execFileSync('git', ['-c', 'user.name=teste', '-c', 'user.email=teste@exemplo.invalid', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8' }).trim()
  const cli = (args: string[], env: Record<string, string> = {}) => {
    const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env } })
    return { status: r.status, out: r.stdout + r.stderr }
  }
  const recibo = (pasta: string): Recibo => JSON.parse(readFileSync(join(dir, pasta, 'integridade.json'), 'utf8'))
  const etapaFalsa = (nome: string, linhas: string[]) =>
    `if (process.env.INTEG_FALHA === '${nome}') { console.log('falhou ${nome}'); process.exit(1) }\n` +
    (nome === 'check' ? `if (process.env.INTEG_SUJA) require('node:fs').appendFileSync('src/a.txt', 'x')\n` : '') +
    linhas.map(l => `console.log(${JSON.stringify(l)})`).join('\n') + '\n'

  mkdirSync(join(dir, 'e'))
  mkdirSync(join(dir, 'src'))
  mkdirSync(join(dir, 'docs/evidencias/velho'), { recursive: true })
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'integ', private: true, scripts: Object.fromEntries(ETAPAS.map(e => [e, `node e/${e}.cjs`])) }))
  writeFileSync(join(dir, 'e/lexico.cjs'), etapaFalsa('lexico', ['Nós novos: dentro da régua.']))
  writeFileSync(join(dir, 'e/check.cjs'), etapaFalsa('check', [' Test Files  2 passed (2)', '      Tests  5 passed (5)', '=== VALIDAÇÃO DE ENTREGA: PASS ===']))
  writeFileSync(join(dir, 'e/build.cjs'), etapaFalsa('build', ['✓ built in 1ms']))
  writeFileSync(join(dir, 'src/a.txt'), 'a\n')
  writeFileSync(join(dir, 'docs/evidencias/velho/log.txt'), 'velho\n')
  git('init', '-q')
  git('add', '-A')
  git('commit', '-qm', 'base')

  it('verde: grava recibo e log presos à impressão do commit; vale depois de commit só de evidência e de squash', () => {
    const r = cli(['--saida', 'docs/evidencias/r1'])
    expect(r.status, r.out).toBe(0)
    const rec = recibo('docs/evidencias/r1')
    expect(rec).toMatchObject({ ok: true, exit: 0, limpoAntes: true, limpoDepois: true, comando: COMANDO, sha: git('rev-parse', 'HEAD') })
    expect(rec.impressao).toBe(impressaoDoCommit('HEAD', dir).impressao)
    expect(rec.etapas.map(e => [e.etapa, e.exit])).toEqual(ETAPAS.map(e => [e, 0]))
    expect(rec.marcas).toMatchObject({ lexico: 'dentro da régua', testes: 5, arquivosDeTeste: 2, entrega: 'PASS', builds: 1 })
    const log = readFileSync(join(dir, 'docs/evidencias/r1/integridade.txt'), 'utf8')
    expect(log.split('\n')[0]).toContain(rec.sha.slice(0, 8))
    expect(log.trimEnd().split('\n').at(-1)).toBe('exit=0')

    expect(cli(['--conferir', 'docs/evidencias/r1/integridade.json']).out).toContain('recibo VALE para HEAD')
    git('add', '-A')
    git('commit', '-qm', 'só evidência')
    expect(cli(['--conferir', 'docs/evidencias/r1/integridade.json']).status).toBe(0)
    const squash = git('commit-tree', 'HEAD^{tree}', '-m', 'squash')
    const c = cli(['--conferir', 'docs/evidencias/r1/integridade.json', '--ref', squash])
    expect(c.status, c.out).toBe(0)
  })

  it('mudança de código depois do recibo: não vale e diz o que mudou', () => {
    writeFileSync(join(dir, 'src/a.txt'), 'b\n')
    git('commit', '-qam', 'código')
    const r = cli(['--conferir', 'docs/evidencias/r1/integridade.json'])
    expect(r.status, r.out).toBe(1)
    expect(r.out).toContain('recibo NÃO vale')
    expect(r.out).toMatch(/mudou desde [0-9a-f]{8} \(1\): src\/a\.txt/)
  })

  it('árvore suja fora de evidências: recusa sem rodar nada', () => {
    writeFileSync(join(dir, 'src/b.txt'), 'novo\n')
    const r = cli(['--saida', 'docs/evidencias/r2'])
    expect(r.status).toBe(2)
    expect(r.out).toContain('src/b.txt')
    expect(existsSync(join(dir, 'docs/evidencias/r2'))).toBe(false)
    rmSync(join(dir, 'src/b.txt'))
  })

  it('check vermelho: para no &&, recibo vermelho que a conferência recusa', () => {
    const r = cli(['--saida', 'docs/evidencias/r3'], { INTEG_FALHA: 'check' })
    expect(r.status).toBe(1)
    const rec = recibo('docs/evidencias/r3')
    expect(rec.ok).toBe(false)
    expect(rec.etapas.map(e => [e.etapa, e.exit])).toEqual([['lexico', 0], ['check', 1]])
    const c = cli(['--conferir', 'docs/evidencias/r3/integridade.json'])
    expect(c.status).toBe(1)
    expect(c.out).toContain('npm run check saiu 1')
  })

  it('etapa que altera arquivo versionado deixa o recibo vermelho mesmo com exit 0 em tudo', () => {
    const r = cli(['--saida', 'docs/evidencias/r4'], { INTEG_SUJA: '1' })
    expect(r.status).toBe(1)
    const rec = recibo('docs/evidencias/r4')
    expect(rec).toMatchObject({ ok: false, exit: 0, limpoDepois: false, sujeiraDepois: ['src/a.txt'] })
    expect(readFileSync(join(dir, 'docs/evidencias/r4/integridade.txt'), 'utf8')).toContain('alterou arquivos versionados: src/a.txt')
  })
})
