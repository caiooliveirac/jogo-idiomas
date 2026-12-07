// Métricas de diversidade dos figurantes de Freiburg (#592), sem navegador.
import { multidao, ondeEsta } from '../../../src/core/multidao.ts'
import { multidaoFreiburg as c } from '../../../src/content/multidao-freiburg.ts'
import { freiburgMapa as mapa } from '../../../src/content/freiburg-mapa.ts'
import { writeFileSync } from 'node:fs'
const L = []
const em = (h) => new Date(2026, 11, 7, h, 20).getTime()
for (const h of [9, 10, 12, 15, 18]) {
  const fs = multidao(c, mapa, em(h)).filter(f => f.papel !== 'ciclista')
  const ap = fs.map(f => f.aparencia)
  const clones = fs.slice(1).filter((f, i) => f.aparencia.modeloIdx === fs[i].aparencia.modeloIdx && f.aparencia.paletaIdx === fs[i].aparencia.paletaIdx).length
  const paletas = new Set(ap.map(a => a.paletaIdx)).size
  const jeitos = new Set(ap.map(a => a.jeito)).size
  const alt = ap.map(a => a.escalaAltura), lar = ap.map(a => a.escalaLargura), rit = ap.map(a => a.ritmo)
  const dif = (xs) => (Math.max(...xs) - Math.min(...xs)).toFixed(3)
  // fase de entrada: 10:20 vs 10:45 (mesma hora, instantes diferentes do relógio do mundo)
  let faseDif = 0
  for (const f of fs) {
    const p1 = ondeEsta(f, 1200), p2 = ondeEsta(f, 2700)
    if (Math.hypot(p1.pos.x - p2.pos.x, p1.pos.z - p2.pos.z) > 0.5 || p1.gesto !== p2.gesto) faseDif++
  }
  // paradas longas que alternam gestos e miram o lugar
  let longas = 0, alternam = 0, miram = 0
  for (const f of fs) for (const tr of f.trechos) {
    if (tr.parada.dur >= 12 && tr.parada.gestos.length > 1) {
      longas++
      const gs = new Set()
      for (let u = 0; u < tr.parada.dur; u += 0.5) gs.add(tr.parada.gestos[Math.floor(u / (5 / f.aparencia.ritmo)) % tr.parada.gestos.length])
      if (gs.size >= 2) alternam++
    }
    if (tr.parada.olharPara) miram++
  }
  L.push(`hora ${h}h: ${fs.length} figurantes | paletas distintas ${paletas}/8 | jeitos ${jeitos} | clones consecutivos ${clones} | altura Δ${dif(alt)} largura Δ${dif(lar)} ritmo Δ${dif(rit)} | fase 10:20≠10:45: ${faseDif}/${fs.length} | paradas longas ${longas} (alternam ${alternam}) | trechos com olharPara ${miram}`)
}
const a = multidao(c, mapa, em(10)), b = multidao(c, mapa, em(10))
L.push(`determinismo: ${JSON.stringify(a) === JSON.stringify(b) ? 'OK (mesma hora, mesmas pessoas/rotas/aparências)' : 'FALHOU'}`)
writeFileSync('docs/evidencias/issue-592/diversidade.txt', L.join('\n') + '\n')
console.log(L.join('\n'))
