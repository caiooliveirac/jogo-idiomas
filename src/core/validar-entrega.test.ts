// Prova ponta a ponta dos gates em cópia temporária, sem tocar no conteúdo real.
import { cpSync, mkdtempSync, rmSync, appendFileSync, readFileSync, writeFileSync, mkdirSync, symlinkSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'

it('CLI aceita repo válido e rejeita mutações reais com status não zero', () => {
  const root = mkdtempSync(join(tmpdir(), 'entrega-20-'))
  try {
    for (const file of ['src', 'docs', 'scripts', '.claude', 'public/voz', 'CLAUDE.md', 'README.md', 'package.json']) {
      cpSync(file, join(root, file), { recursive: true })
    }
    const modelosTmp = join(root, 'public/modelos')
    mkdirSync(modelosTmp, { recursive: true })
    for (const entry of readdirSync('public/modelos')) {
      if (entry === 'CREDITOS.md') cpSync(join('public/modelos', entry), join(modelosTmp, entry))
      else symlinkSync(resolve('public/modelos', entry), join(modelosTmp, entry))
    }
    const home = join(root, 'home')
    mkdirSync(home)
    const run = () => spawnSync(process.execPath, ['scripts/validar-entrega.mjs'], {
      cwd: root, encoding: 'utf8', env: { ...process.env, HOME: home },
    })
    const valid = run()
    expect(valid.status, valid.stdout + valid.stderr).toBe(0)
    expect(valid.stdout).toContain('Checklist de prova no jogo')
    expect(valid.stdout).toContain('strasbourg')
    const mutate = (file: string, suffix: string, expected: string) => {
      const path = join(root, file)
      const original = readFileSync(path)
      appendFileSync(path, suffix)
      const result = run()
      expect(result.status, result.stdout + result.stderr).toBe(1)
      expect(result.stdout).toContain(expected)
      writeFileSync(path, original)
    }
    mutate('docs/contratos/npc-knowledge.md', 'x'.repeat(2600), 'ACIMA')
    mutate('docs/vault-patch.md', '\n`game.test.ts › teste inexistente`\n', 'teste não encontrado')
    mutate('docs/contratos/npc-knowledge.md', '\n`game.test.ts › teste inexistente`\n', 'teste não encontrado')
    mutate('src/content/world.ts', "\nimport '../ui/hud.ts'\n", 'content-impure-import')
    mutate('src/core/clip.ts', '\n// https://' + ['api', ['open', 'ai'].join(''), 'com'].join('.') + '\n', 'paid-api')
    const orderFile = join(root, 'src/content/encomendas/hug-padaria.json')
    const originalOrder = readFileSync(orderFile, 'utf8')
    const invalidOrder = JSON.parse(originalOrder)
    invalidOrder.variants[1].correctOptionId = invalidOrder.variants[0].correctOptionId
    writeFileSync(orderFile, JSON.stringify(invalidOrder))
    const invalid = run()
    expect(invalid.status).toBe(1)
    expect(invalid.stdout).toContain('[order] hug-padaria: nenhuma variante aponta')
    writeFileSync(orderFile, originalOrder)
    // Régua do léxico no roteiro (#1112): nó da semana jogável posto em `antigos` some do `npm run lexico`, não da entrega.
    const reguaFile = join(root, 'scripts/dados/regua-base.json')
    const originalRegua = readFileSync(reguaFile, 'utf8')
    const reguaIsenta = JSON.parse(originalRegua)
    reguaIsenta.antigos.freiburg.push('opa_probe')
    writeFileSync(reguaFile, JSON.stringify(reguaIsenta))
    const isento = run()
    expect(isento.status, isento.stdout + isento.stderr).toBe(1)
    expect(isento.stdout).toContain('[roteiro:regua] a1-primeiras-marcas/s01: opa_probe: isento da régua')
    writeFileSync(reguaFile, originalRegua)
    const discoveryFile = join(root, 'src/content/descobertas/klara-mapa-kaufhaus.json')
    const originalDiscovery = readFileSync(discoveryFile, 'utf8')
    const invalidDiscovery = JSON.parse(originalDiscovery)
    for (const variant of invalidDiscovery.variants) variant.correctTargetId = invalidDiscovery.targets[0].id
    writeFileSync(discoveryFile, JSON.stringify(invalidDiscovery))
    const invalidDiscoveryResult = run()
    expect(invalidDiscoveryResult.status, invalidDiscoveryResult.stdout + invalidDiscoveryResult.stderr).toBe(1)
    expect(invalidDiscoveryResult.stdout).toContain('[discovery] klara-mapa-kaufhaus: variants deve cobrir correctTargetId em pelo menos 2 posições distintas')
    writeFileSync(discoveryFile, originalDiscovery)
    const duplicateChallenge = JSON.parse(originalDiscovery)
    duplicateChallenge.challengeId = JSON.parse(readFileSync(join(root, 'src/content/descobertas/camille-orientacao-gare.json'), 'utf8')).challengeId
    writeFileSync(discoveryFile, JSON.stringify(duplicateChallenge))
    const idCollision = run()
    expect(idCollision.status).toBe(1)
    expect(idCollision.stdout).toContain('[discovery] challengeId em uso:')
    writeFileSync(discoveryFile, originalDiscovery)
    const patch = join(root, 'docs/vault-patch.md')
    const originalPatch = readFileSync(patch, 'utf8')
    const oversizedBlock = originalPatch.replace(/(## `specs\/pedagogia.md`[^\n]*\n```markdown\n)[\s\S]*?(?=^```)/m, '$1' + 'x'.repeat(1700) + '\n')
    // Mesmo se o total também estourar, o gate deve apontar a nota específica.
    writeFileSync(patch, oversizedBlock)
    const block = run()
    expect(block.status).toBe(1)
    expect(block.stdout).toContain('ACIMA  patch/specs/pedagogia.md')
    writeFileSync(patch, originalPatch)
    const path = join(root, 'docs/contratos/npc-knowledge.md')
    rmSync(path)
    const missing = run()
    expect(missing.status).toBe(1)
    expect(missing.stdout).toContain('AUSENTE  docs/contratos/npc-knowledge.md')
    cpSync('docs/contratos/npc-knowledge.md', path)

    // Gate anti-placeholder: modelo arquitetônico sem GLB em disco deve falhar.
    const estacoesPath = join(root, 'src/content/estacoes.ts')
    const originalEstacoes = readFileSync(estacoesPath, 'utf8')
    writeFileSync(estacoesPath, originalEstacoes.replace("id: 'kyoto',", "id: 'kyoto', modelo: 'kyoto-estacao-inexistente',"))
    const missingGlb = run()
    expect(missingGlb.status, missingGlb.stdout + missingGlb.stderr).toBe(1)
    expect(missingGlb.stdout).toContain('[modelos] kyoto-estacao-inexistente.glb ausente')
    writeFileSync(estacoesPath, originalEstacoes)

    // Gate de rastreabilidade: SHA256 divergente em CREDITOS.md deve falhar.
    const creditosTmp = join(modelosTmp, 'CREDITOS.md')
    const originalCreditos = readFileSync(creditosTmp, 'utf8')
    writeFileSync(creditosTmp, originalCreditos.replace(/(\|\s*kaufhaus\.glb\s*\|[^\n]*?)[0-9a-f]{64}/i, '$1' + '0'.repeat(64)))
    const badSha = run()
    expect(badSha.status, badSha.stdout + badSha.stderr).toBe(1)
    expect(badSha.stdout).toContain('[modelos] kaufhaus.glb com SHA256 divergente')
    writeFileSync(creditosTmp, originalCreditos)

    // Um arquivo falso com hash correto NÃO é um GLB arquitetônico.
    const falso = Buffer.from('placeholder com SHA correto')
    writeFileSync(join(modelosTmp, 'kyoto-estacao-inexistente.glb'), falso)
    appendFileSync(creditosTmp, `\n| kyoto-estacao-inexistente.glb | teste | teste | ${createHash('sha256').update(falso).digest('hex')} |\n`)
    writeFileSync(estacoesPath, originalEstacoes.replace("id: 'kyoto',", "id: 'kyoto', modelo: 'kyoto-estacao-inexistente',"))
    const fakeGlb = run()
    expect(fakeGlb.status, fakeGlb.stdout + fakeGlb.stderr).toBe(1)
    expect(fakeGlb.stdout).toContain('[modelos] kyoto-estacao-inexistente.glb GLB inválido')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  // Integração longa de propósito: 11 execuções do CLI em cópia temporária, cada uma com
  // node novo + strip de tipos do grafo de conteúdo (~1 s/execução em máquina ociosa) e
  // peso.mjs como filho. Em servidor compartilhado com carga, 15 s estourava sem defeito
  // real (#572 elevou a 60 s; #611 mediu 11 × ~1,05 s + cópia ≈ 12 s no limite e elevou a 120 s).
}, 120_000)
