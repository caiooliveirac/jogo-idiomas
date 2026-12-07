// Contraponto da revisão #381: obstáculos NO MEIO da faixa, entre as linhas de amostragem
// do validador antigo (passo 0,5 m × 5 frações transversais). Rodar: node docs/evidencias/issue-381/contraponto.mjs
// Antes da correção (sobreposição por amostragem): os dois casos devolviam [] — rua aprovada com banco/árvore no meio.
// Depois (sobreposição exata SAT/círculo-retângulo em core/ruas.ts): rua-sobre-solido / rua-sobre-prop.
import { validarRuas } from '../../../src/core/ruas.ts'
import { isBlocked } from '../../../src/core/map.ts'
const base = { bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, ground: '#000', boxes: [], props: [], water: [], branchOk: [], branchWrong: [], anchors: { start: { x: 0, z: 0 }, hug: { x: 0, z: 0 }, lena: { x: 0, z: 0 }, lenaWait: { x: 0, z: 0 }, decoys: [], clumps: [] }, labels: [] }
// banco (1,55 × 0,42 m) a 0,9 m do eixo; linhas transversais a cada 1,75 m (largura 7)
const m1 = { ...base, props: [{ x: 5, z: 0.9, kind: 'banco' }], ruas: [{ nome: 'Beco do Banco', de: { x: 0, z: 0 }, ate: { x: 10, z: 0 }, largura: 7 }] }
console.log('banco no meio da faixa de 7 m → erros:', JSON.stringify(validarRuas(m1)))
console.log('  o ponto (5, 0.9) é caminhável?', !isBlocked(m1, { x: 5, z: 0.9 }))
// árvore r=0,6 a 1,25 m do eixo; linhas a cada 2,5 m (largura 10); raio+margem = 0,96 < 1,25
const m2 = { ...base, props: [{ x: 5, z: 1.25, kind: 'arvore', r: 0.6 }], ruas: [{ nome: 'Rua da Árvore', de: { x: 0, z: 0 }, ate: { x: 10, z: 0 }, largura: 10 }] }
console.log('árvore no meio da faixa de 10 m → erros:', JSON.stringify(validarRuas(m2)))
console.log('  o ponto (5, 1.25) é caminhável?', !isBlocked(m2, { x: 5, z: 1.25 }))
