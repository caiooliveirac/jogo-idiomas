// Prova ponta a ponta dos gates em cópia temporária, sem tocar no conteúdo real.
import { cpSync, mkdtempSync, rmSync, appendFileSync, readFileSync, writeFileSync, mkdirSync, symlinkSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const execFileAsync = promisify(execFile)

// Cada caso roda o CLI de verdade (node novo + strip de tipos do grafo de conteúdo, ~5–20 s sob
// carga) numa cópia temporária compartilhada; cada `it` restaura o que mutou.
describe('CLI scripts/validar-entrega.mjs em cópia temporária', () => {
  let root = ''
  let modelosTmp = ''
  const read = (file: string) => readFileSync(join(root, file), 'utf8')
  const write = (file: string, data: string | Buffer) => writeFileSync(join(root, file), data)

  beforeAll(() => {
    root = mkdtempSync(join(tmpdir(), 'entrega-20-'))
    for (const file of ['src', 'scripts', '.claude', 'public/voz', 'CLAUDE.md', 'README.md', 'package.json']) {
      cpSync(file, join(root, file), { recursive: true })
    }
    // docs: copia o que os casos editam; evidencias/missoes (21 MB, só leitura) viram symlink.
    const docsTmp = join(root, 'docs')
    mkdirSync(docsTmp)
    for (const entry of readdirSync('docs')) {
      if (entry === 'evidencias' || entry === 'missoes') symlinkSync(resolve('docs', entry), join(docsTmp, entry))
      else cpSync(join('docs', entry), join(docsTmp, entry), { recursive: true })
    }
    modelosTmp = join(root, 'public/modelos')
    mkdirSync(modelosTmp, { recursive: true })
    for (const entry of readdirSync('public/modelos')) {
      if (entry === 'CREDITOS.md') cpSync(join('public/modelos', entry), join(modelosTmp, entry))
      else symlinkSync(resolve('public/modelos', entry), join(modelosTmp, entry))
    }
    mkdirSync(join(root, 'home'))
  }, 60_000)

  afterAll(() => { if (root) rmSync(root, { recursive: true, force: true }) }, 30_000)

  const run = async () => {
    try {
      const r = await execFileAsync(process.execPath, ['scripts/validar-entrega.mjs'], {
        cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, env: { ...process.env, HOME: join(root, 'home') },
      })
      return { status: 0, stdout: r.stdout, stderr: r.stderr }
    } catch (e: any) {
      return { status: typeof e.code === 'number' ? e.code : -1, stdout: String(e.stdout ?? ''), stderr: String(e.stderr ?? '') }
    }
  }
  /** Muta `file`, roda o CLI e restaura sempre. */
  const withFile = async (file: string, mutated: (original: string) => string | Buffer, check: (r: Awaited<ReturnType<typeof run>>) => void) => {
    const original = readFileSync(join(root, file))
    try {
      write(file, mutated(original.toString('utf8')))
      check(await run())
    } finally {
      writeFileSync(join(root, file), original)
    }
  }
  const rejeita = (r: Awaited<ReturnType<typeof run>>, expected: string) => {
    expect(r.status, r.stdout + r.stderr).toBe(1)
    expect(r.stdout).toContain(expected)
  }
  const append = (suffix: string) => (o: string) => o + suffix

  it('aceita o repo válido', async () => {
    const valid = await run()
    expect(valid.status, valid.stdout + valid.stderr).toBe(0)
    expect(valid.stdout).toContain('Checklist de prova no jogo')
    expect(valid.stdout).toContain('strasbourg')
  })

  it('rejeita doc acima do teto', () =>
    withFile('docs/contratos/npc-knowledge.md', append('x'.repeat(2600)), r => rejeita(r, 'ACIMA')))
  it('rejeita referência a teste inexistente em vault-patch', () =>
    withFile('docs/vault-patch.md', append('\n`game.test.ts › teste inexistente`\n'), r => rejeita(r, 'teste não encontrado')))
  it('rejeita referência a teste inexistente em contrato', () =>
    withFile('docs/contratos/npc-knowledge.md', append('\n`game.test.ts › teste inexistente`\n'), r => rejeita(r, 'teste não encontrado')))
  it('rejeita import impuro em content', () =>
    withFile('src/content/world.ts', append("\nimport '../ui/hud.ts'\n"), r => rejeita(r, 'content-impure-import')))
  it('rejeita API paga', () =>
    withFile('src/core/clip.ts', append('\n// https://' + ['api', ['open', 'ai'].join(''), 'com'].join('.') + '\n'), r => rejeita(r, 'paid-api')))

  it('rejeita encomenda sem variante correta distinta', () =>
    withFile('src/content/encomendas/hug-padaria.json', o => {
      const invalidOrder = JSON.parse(o)
      invalidOrder.variants[1].correctOptionId = invalidOrder.variants[0].correctOptionId
      return JSON.stringify(invalidOrder)
    }, r => {
      expect(r.status).toBe(1)
      expect(r.stdout).toContain('[order] hug-padaria: nenhuma variante aponta')
    }))

  // Régua do léxico no roteiro (#1112): nó da semana jogável posto em `antigos` some do `npm run lexico`, não da entrega.
  it('rejeita nó do roteiro isento da régua', () =>
    withFile('scripts/dados/regua-base.json', o => {
      const reguaIsenta = JSON.parse(o)
      reguaIsenta.antigos.freiburg.push('opa_probe')
      return JSON.stringify(reguaIsenta)
    }, r => rejeita(r, '[roteiro:regua] a1-primeiras-marcas/s01: opa_probe: isento da régua')))

  it('rejeita descoberta sem posições distintas da resposta', () =>
    withFile('src/content/descobertas/klara-mapa-kaufhaus.json', o => {
      const invalidDiscovery = JSON.parse(o)
      for (const variant of invalidDiscovery.variants) variant.correctTargetId = invalidDiscovery.targets[0].id
      return JSON.stringify(invalidDiscovery)
    }, r => rejeita(r, '[discovery] klara-mapa-kaufhaus: variants deve cobrir correctTargetId em pelo menos 2 posições distintas')))

  it('rejeita challengeId duplicado', () =>
    withFile('src/content/descobertas/klara-mapa-kaufhaus.json', o => {
      const duplicateChallenge = JSON.parse(o)
      duplicateChallenge.challengeId = JSON.parse(read('src/content/descobertas/camille-orientacao-gare.json')).challengeId
      return JSON.stringify(duplicateChallenge)
    }, r => {
      expect(r.status).toBe(1)
      expect(r.stdout).toContain('[discovery] challengeId em uso:')
    }))

  it('aponta a nota específica do vault-patch acima do teto', () =>
    withFile('docs/vault-patch.md', o => {
      // Mesmo se o total também estourar, o gate deve apontar a nota específica.
      return o.replace(/(## `specs\/pedagogia.md`[^\n]*\n```markdown\n)[\s\S]*?(?=^```)/m, '$1' + 'x'.repeat(1700) + '\n')
    }, r => {
      expect(r.status).toBe(1)
      expect(r.stdout).toContain('ACIMA  patch/specs/pedagogia.md')
    }))

  it('rejeita documento de contrato ausente', async () => {
    const file = 'docs/contratos/npc-knowledge.md'
    const original = readFileSync(join(root, file))
    try {
      rmSync(join(root, file))
      const missing = await run()
      expect(missing.status).toBe(1)
      expect(missing.stdout).toContain('AUSENTE  docs/contratos/npc-knowledge.md')
    } finally {
      writeFileSync(join(root, file), original)
    }
  })

  const kyoto = (o: string) => o.replace("id: 'kyoto',", "id: 'kyoto', modelo: 'kyoto-estacao-inexistente',")

  // Gate anti-placeholder: modelo arquitetônico sem GLB em disco deve falhar.
  it('rejeita modelo sem GLB em disco', () =>
    withFile('src/content/estacoes.ts', kyoto, r => rejeita(r, '[modelos] kyoto-estacao-inexistente.glb ausente')))

  // Gate de rastreabilidade: SHA256 divergente em CREDITOS.md deve falhar.
  it('rejeita SHA256 divergente em CREDITOS.md', () =>
    withFile('public/modelos/CREDITOS.md',
      o => o.replace(/(\|\s*kaufhaus\.glb\s*\|[^\n]*?)[0-9a-f]{64}/i, '$1' + '0'.repeat(64)),
      r => rejeita(r, '[modelos] kaufhaus.glb com SHA256 divergente')))

  // Um arquivo falso com hash correto NÃO é um GLB arquitetônico.
  it('rejeita GLB falso com hash correto', async () => {
    const falsoPath = join(modelosTmp, 'kyoto-estacao-inexistente.glb')
    const falso = Buffer.from('placeholder com SHA correto')
    const creditos = 'public/modelos/CREDITOS.md', estacoes = 'src/content/estacoes.ts'
    const origC = readFileSync(join(root, creditos)), origE = readFileSync(join(root, estacoes))
    try {
      writeFileSync(falsoPath, falso)
      write(creditos, origC.toString('utf8') + `\n| kyoto-estacao-inexistente.glb | teste | teste | ${createHash('sha256').update(falso).digest('hex')} |\n`)
      write(estacoes, kyoto(origE.toString('utf8')))
      rejeita(await run(), '[modelos] kyoto-estacao-inexistente.glb GLB inválido')
    } finally {
      rmSync(falsoPath, { force: true })
      writeFileSync(join(root, creditos), origC)
      writeFileSync(join(root, estacoes), origE)
    }
  })
})
