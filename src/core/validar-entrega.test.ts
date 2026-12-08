// Prova ponta a ponta dos gates em cópia temporária, sem tocar no conteúdo real.
import { cpSync, mkdtempSync, rmSync, appendFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'

it('CLI aceita repo válido e rejeita mutações reais com status não zero', () => {
  const root = mkdtempSync(join(tmpdir(), 'entrega-20-'))
  try {
    for (const file of ['src', 'docs', 'scripts', '.claude', 'public/voz', 'CLAUDE.md', 'README.md', 'package.json']) {
      cpSync(file, join(root, file), { recursive: true })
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
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  // Integração longa de propósito: 11 execuções do CLI em cópia temporária, cada uma com
  // node novo + strip de tipos do grafo de conteúdo (~1 s/execução em máquina ociosa) e
  // peso.mjs como filho. Em servidor compartilhado com carga, 15 s estourava sem defeito
  // real (#572 elevou a 60 s; #611 mediu 11 × ~1,05 s + cópia ≈ 12 s no limite e elevou a 120 s).
}, 120_000)
