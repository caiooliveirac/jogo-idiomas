// Prova de postura dos clipes NOVOS dos figurantes (#592) nos próprios esqueletos da multidão,
// com os mesmos critérios de src/render/elenco.test.ts (rosto, pernas, pé no chão).
import { postura } from '../../../scripts/postura.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
const ref = JSON.parse(readFileSync('scripts/referencia-clipes.json', 'utf8'))
const mulherNovos = ['Texting_Walk_inplace', 'Female_Crouch_Pick_Fruit_Basket_Stand', 'Female_Bend_Over_Pick_Up_Inspect', 'Shrug', 'Agree_Gesture', 'Wave_One_Hand', 'Confused_Scratch', 'Stand_and_Chat']
const plano = [
  ['base_m', 'anim/variacoes', ['Idle_4', 'Idle_9', 'Idle_12', 'Idle_15', 'Walking_with_Phone']],
  ['base_m', 'anim/heroi', ['Thoughtful_Walk', 'Shrug', 'Agree_Gesture', 'Big_Wave_Hello']],
  ['base_m', 'anim/homem', ['Confident_Strut', 'Hand_on_Hip_Gesture', 'Stand_and_Chat']],
  ['base_m', 'anim/acoes', ['Proud_Strut', 'Stylish_Walk']],
  ['fig_trabalhador', 'anim/variacoes', ['Idle_4', 'Idle_9', 'Idle_12', 'Idle_15', 'Walking_with_Phone']],
  ['fig_trabalhador', 'anim/heroi', ['Thoughtful_Walk', 'Shrug', 'Agree_Gesture', 'Big_Wave_Hello']],
  ['fig_trabalhador', 'anim/homem', ['Confident_Strut', 'Hand_on_Hip_Gesture', 'Stand_and_Chat']],
  ['fig_trabalhador', 'anim/acoes', ['Proud_Strut', 'Stylish_Walk']],
  ['fig_estudante', 'anim/variacoes', ['Idle_4', 'Idle_9', 'Idle_12', 'Idle_15', 'Walking_with_Phone']],
  ['fig_estudante', 'anim/heroi', ['Thoughtful_Walk', 'Shrug', 'Agree_Gesture', 'Big_Wave_Hello']],
  ['fig_estudante', 'anim/homem', ['Confident_Strut', 'Hand_on_Hip_Gesture', 'Stand_and_Chat']],
  ['fig_estudante', 'anim/acoes', ['Proud_Strut', 'Stylish_Walk']],
  ['keller', 'anim/mulher', mulherNovos],
  ['fig_turista', 'anim/mulher', mulherNovos],
  ['fig_senhora', 'anim/mulher', mulherNovos],
  ['kid_boy', 'anim/lena', ['Big_Wave_Hello']],
  ['kid_boy', 'anim/crianca', ['Confused_Scratch']],
]
let falhas = 0, medidos = 0
const linhas = []
for (const [modelo, pac, nomes] of plano) {
  const r = await postura(modelo, pac, nomes)
  const rp = ref[pac.split('/')[1]]
  for (const n of nomes) {
    const a = rp[n], b = r[n]
    if (!a || !b) { linhas.push(`FALTA ${modelo} ${pac} ${n}`); falhas++; continue }
    medidos++
    const problemas = []
    if (a.rostoGraus <= 90 && b.rostoGraus - a.rostoGraus > (a.rostoGraus > 60 ? 45 : 20)) problemas.push(`rosto ${a.rostoGraus.toFixed(0)}→${b.rostoGraus.toFixed(0)}`)
    if (b.separacaoPernas < a.separacaoPernas * 0.6) problemas.push(`pernas ${a.separacaoPernas.toFixed(2)}→${b.separacaoPernas.toFixed(2)}`)
    if (b.peMaisBaixoM[0] < Math.min(-0.02, a.peMaisBaixoM[0] - 0.01)) problemas.push(`afunda ${b.peMaisBaixoM[0].toFixed(3)}`)
    if (b.peMaisBaixoM[1] > a.peMaisBaixoM[1] + 0.03) problemas.push(`flutua ${b.peMaisBaixoM[1].toFixed(3)}`)
    if (problemas.length) { falhas++; linhas.push(`FAIL ${modelo} ${n}: ${problemas.join('; ')}`) }
    else linhas.push(`ok   ${modelo} ${n}: rosto ${a.rostoGraus.toFixed(0)}→${b.rostoGraus.toFixed(0)} pernas ${b.separacaoPernas.toFixed(2)} pé ${b.peMaisBaixoM.map(x => x.toFixed(2)).join('/')}`)
  }
}
linhas.push('excluídos pela postura: Catching_Breath em fig_trabalhador (rosto 56→99) e Finger_Wag_No em kid_boy (rosto 37→65) — removidos de corposFigurantes')
linhas.push(`\n${medidos} clipes medidos, ${falhas} falhas`)
writeFileSync('docs/evidencias/issue-592/postura-figurantes.txt', linhas.join('\n') + '\n')
console.log(linhas.slice(-5).join('\n'))
process.exit(falhas ? 1 : 0)
