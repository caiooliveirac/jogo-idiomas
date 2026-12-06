// Trava de nitidez (sem julgar arte): mede no navegador a resolução real de desenho e o serrilhado.
// Uso: node scripts/nitidez.mjs <url do jogo>   (ex.: https://idiomas.mnrs.com.br/jogo/)
// Falha se: (1) o canvas ou o alvo do pós-processamento ficar abaixo de CSS × min(dpr, 1,5);
// (2) as bordas duras (degrau > 64 entre vizinhos) passarem de 1,15× as da renderização com MSAA (?semao).
import { chromium } from 'playwright'

const url = process.argv[2] ?? 'https://idiomas.mnrs.com.br/jogo/'
// CHROMIUM_PATH: navegador já instalado no servidor, se a versão do playwright do repo não tiver o seu
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-certificate-errors',
  // NO_SERVIDOR=1: resolve o domínio para o nginx local (rodando na própria magalu)
  ...(process.env.NO_SERVIDOR ? ['--host-resolver-rules=MAP idiomas.mnrs.com.br 127.0.0.1'] : [])] })
async function medir(u) {
  const p = await browser.newPage({ viewport: { width: 800, height: 500 }, deviceScaleFactor: 2 })
  await p.goto(u, { waitUntil: 'load', timeout: 90000 }); await p.waitForTimeout(15000)
  const r = await p.evaluate(() => {
    const c = document.querySelector('canvas'), a = globalThis.__ambiente
    // bordas duras: degraus de luminância > 64 entre vizinhos na horizontal, sobre o canvas real
    const k = document.createElement('canvas'); k.width = c.width; k.height = c.height
    const g = k.getContext('2d'); g.drawImage(c, 0, 0)
    const d = g.getImageData(0, 0, k.width, k.height).data
    const lum = i => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
    let degraus = 0, n = 0
    for (let y = 0; y < k.height; y += 2) for (let x = 1; x < k.width; x++) { const i = (y * k.width + x) * 4; n++; if (Math.abs(lum(i) - lum(i - 4)) > 64) degraus++ }
    return { css: c.clientWidth, px: c.width, dpr: devicePixelRatio, info: a?.info?.(), degraus: degraus / n }
  })
  await p.close()
  return r
}
const sep = url.includes('?') ? '&' : '?'
const com = await medir(url), msaa = await medir(url + sep + 'semao')
await browser.close()
const esperado = Math.round(com.css * Math.min(com.dpr, 1.5))
const falhas = []
if (com.px < esperado - 1) falhas.push(`canvas ${com.px}px < ${esperado}px`)
// orçamento do quadro inteiro (sombra + oclusão + passes), medido em 06/12; acima disso o celular sofre
if (com.info?.desenhos > 2500) falhas.push(`${com.info.desenhos} desenhos por quadro > 2500`)
if (com.info?.triangulos > 6e6) falhas.push(`${(com.info.triangulos / 1e6).toFixed(1)} M triângulos por quadro > 6 M`)
if (com.info && com.info.largura < esperado - 1) falhas.push(`alvo do pós ${com.info.largura}px < ${esperado}px`)
// cena escura quase sem borda: abaixo de 0,2% de degraus a razão vira ruído
if (com.degraus > 0.002 && com.degraus > msaa.degraus * 1.15 + 1e-4) falhas.push(`serrilhado ${com.degraus.toFixed(4)} > 1,15 × MSAA ${msaa.degraus.toFixed(4)}`)
console.log(JSON.stringify({ canvas: com.px, esperado, alvo: com.info, serrilhado: +com.degraus.toFixed(4), referenciaMSAA: +msaa.degraus.toFixed(4) }))
console.log(falhas.length ? 'FALHA ' + falhas.join('; ') : 'OK nitidez')
process.exitCode = falhas.length ? 1 : 0
