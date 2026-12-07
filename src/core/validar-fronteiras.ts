// Auditoria estática de fronteiras de produção: imports, referências de rede e dependências pagas.
// Sem dependência de FS: o chamador fornece o texto de cada arquivo.
import type { WorldIssue } from './validar-storylets.ts'

// Segmentados para que o detector não conte seus próprios termos como referências.
const paid = [['open', 'ai'], ['eleven', 'labs'], ['anthro', 'pic'], ['gem', 'ini'], ['generative', 'language']].map(p => p.join(''))
export function paidReferences(source: string) {
  const lower = source.toLowerCase()
  return paid.filter(name => lower.includes(name))
}

const globals = [
  ['docu', 'ment'], ['win', 'dow'], ['local', 'Storage'], ['session', 'Storage'], ['navi', 'gator'],
  ['loca', 'tion'], ['fet', 'ch'], ['XMLHttp', 'Request'], ['Web', 'Socket'], ['Event', 'Source'],
  ['HTML', 'Element'], ['HTML', 'AudioElement'], ['Audio', 'Context'], ['Audio'], ['pro', 'cess'],
]
const forbiddenGlobal = new RegExp(`\\b(?:${globals.map(p => p.length === 1 ? p[0] : p.join('')).join('|')})\\b`)

export function validateModuleBoundary(file: string, source: string, kind: 'core' | 'content'): WorldIssue[] {
  const issues: WorldIssue[] = []
  const add = (code: string, message: string) => issues.push({ scope: file, code, message })
  const stripped = source.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\/\*[\s\S]*?\*\/|\/\/[^\n]*)/g,
    (match, literal) => literal ? match : ' ')
  const modules = /(?:^|[;\n])\s*(?:import|export)\s+(?:(type)\s+)?([^;'"\x60]*?\bfrom\s*|\s*)(['"])([^'"]+)\3/g
  for (const match of stripped.matchAll(modules)) {
    const [, typeOnly, clause, , target] = match
    const local = /^\.\/(?!\.\.)[\w/-]+\.(?:ts|json)$/.test(target) && !target.includes('/../')
    // Submódulos do núcleo (ex.: core/conversa/*.ts, main) podem importar irmãos do núcleo um nível acima.
    const parentCore = kind === 'core' && /(?:^|\/)core\/[\w-]+\/[\w.-]+$/.test(file) && /^\.\.\/[\w-]+\.ts$/.test(target)
    const data = /^\.\.\/content\/data\/[\w/-]+\.json$/.test(target) || target === '../content/escala.ts'
    const core = /^(?:\.\.\/)+core\/(?:[\w-]+\/)?[\w-]+\.ts$/.test(target)
    const name = target.split('/').at(-1)
    const schema = name === 'pedagogia.ts' &&
      /^\{\s*CHALLENGE_SCHEMA(?:\s*,\s*type\s+\w+)*\s*,?\s*\}\s*from\s*$/.test(clause.trim())
    const loader = name === 'storylets.ts' &&
      /^\{\s*(?:loadStoryletPack|loadCityPack)(?:\s*,\s*type\s+\w+)*\s*,?\s*\}\s*from\s*$/.test(clause.trim())
    if (!(kind === 'core' ? local || data || parentCore : local || (core && (typeOnly || schema || loader)))) add('impure-import', target)
  }
  const code = stripped.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, ' ')
  if (/\b(?:import\s*\(|require\s*\()/.test(code)) add('impure-import', 'importação dinâmica/require')
  const forbidden = code.match(forbiddenGlobal)
  if (forbidden) add('impure-global', forbidden[0])
  for (const name of paidReferences(source)) add('paid-api', name)
  return issues
}
