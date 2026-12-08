// Bootstrap mínimo: nada de three aqui. O cartão de chegada já está pintado em index.html (#663);
// se o motor 3D não baixar (rede caiu no meio), o mesmo cartão vira a recuperação com "Tentar novamente".
import { boot, carregarMotor } from './ui/boot-motor.ts'

boot().entryMs = performance.now()
if (new URLSearchParams(location.search).get('calibracao') === '1') {
  void import('./calibracao-ui.ts')
} else {
  void carregarMotor(() => import('./main.ts'), document.querySelector<HTMLElement>('#transicao'), () => location.reload())
}
