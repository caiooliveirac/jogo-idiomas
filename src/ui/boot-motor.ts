// Bootstrap do motor 3D (#663): carrega src/main.ts e, se o chunk não baixar, mostra a recuperação no
// próprio cartão de chegada. Sem three e sem CSS: entra no mesmo chunk pequeno de src/entry.ts.
import { CARTOES_CHEGADA, ERRO_MOTOR_3D, renderTransicaoHtml } from './transicao-html.ts'

export type Boot = { htmlCardMs?: number; entryMs?: number; motorMs?: number; falhasMotor?: number }
export const boot = (): Boot => ((globalThis as { __fbBoot?: Boot }).__fbBoot ??= {})

/** Mostra a falha do motor dentro de #transicao; o botão tenta o import de novo e, falhando outra vez, recarrega. */
export function mostrarFalhaMotor(el: HTMLElement, tentar: () => void): void {
  const destino = CARTOES_CHEGADA[el.dataset.cidade ?? ''] ?? CARTOES_CHEGADA.freiburg
  delete el.dataset.pre
  el.hidden = false
  el.classList.remove('saindo')
  el.setAttribute('aria-busy', 'false')
  if (typeof document !== 'undefined') document.body.dataset.transicao = 'erro'
  el.innerHTML = renderTransicaoHtml({ destino, erro: ERRO_MOTOR_3D })
  const b = el.querySelector<HTMLButtonElement>('[data-transicao="tentar"]')
  b?.addEventListener('click', ev => { ev.stopPropagation(); b.disabled = true; tentar() }, { once: true })
  b?.focus()
}

export function carregarMotor(importar: () => Promise<unknown>, el: HTMLElement | null, recarregar: () => void): Promise<boolean> {
  return importar().then(() => { boot().motorMs = performance.now(); return true }, () => {
    const b = boot()
    b.falhasMotor = (b.falhasMotor ?? 0) + 1
    if (!el) return false
    // 2ª falha seguida: alguns navegadores guardam o import que falhou; recarregar a página resolve.
    mostrarFalhaMotor(el, () => { if (b.falhasMotor! > 1) recarregar(); else void carregarMotor(importar, el, recarregar) })
    return false
  })
}
