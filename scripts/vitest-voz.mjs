// globalSetup do vitest (zonas, 07/12/2026): public/voz/manifest.json é gerado a partir de
// public/voz/manifest/<cidade>.json; junta antes dos testes que o leem, mesmo com `npx vitest` direto.
// Também garante public/perfis-assets.json atualizado via scan rápido de cabeçalhos (--indice).
import { execFileSync } from 'node:child_process'

export default function () {
  execFileSync(process.execPath, ['scripts/vozes.mjs', '--juntar'], { stdio: 'ignore' })
  execFileSync(process.execPath, ['scripts/assets-mobile.mjs', '--indice'], { stdio: 'ignore' })
}
