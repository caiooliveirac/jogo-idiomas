import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'

it('integrar não sobrescreve um GLB registrado nem grava entrada para arquivo inválido', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'integrar-visual-'))
  try {
    const modelos = join(raiz, 'public/modelos')
    mkdirSync(modelos, { recursive: true })
    const origem = join(raiz, 'novo.glb')
    const destino = join(modelos, 'dublin-hapenny-bridge.glb')
    const creditos = join(modelos, 'CREDITOS.md')
    const original = Buffer.from('ativo anterior')
    const linha = `| dublin-hapenny-bridge.glb | origem | ID | ${createHash('sha256').update(original).digest('hex')} |\n`
    writeFileSync(destino, original)
    writeFileSync(creditos, linha)
    writeFileSync(origem, 'arquivo inválido')
    const integrar = (nome: string) => spawnSync(process.execPath,
      [resolve('scripts/visual/integrar.mjs'), origem, nome, 'origem', 'ID', '0'],
      { cwd: raiz, encoding: 'utf8' })
    const conflito = integrar('dublin-hapenny-bridge')
    expect(conflito.status).not.toBe(0)
    expect(conflito.stderr).toContain('conflito')
    expect(readFileSync(destino)).toEqual(original)
    const invalido = integrar('dublin-estacao')
    expect(invalido.status).not.toBe(0)
    expect(existsSync(join(modelos, 'dublin-estacao.glb'))).toBe(false)
    expect(readFileSync(creditos, 'utf8')).toBe(linha)
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})
