// Metas tangíveis por cidade (pedido do Caio, 07/12): quantos prédios realistas, quantas fachadas figurantes,
// ruas, céu/luz/chão próprios, moradores e missões. `medir` conta o que JÁ está no jogo; `fila` transforma só o
// que falta em itens com id determinístico (cidade-eixo-alvo), que a fila do Mission abre uma única vez.
// Bateu a meta → o item some → ninguém cria mais nada daquele eixo. Sem DOM, sem rede (T-06).
import { casario } from './casario.ts'
import { CANONICAL_KNOWLEDGE, npcProfileFor } from './conhecimento.ts'
import { fichaRica } from './conversa/ficha-rica.ts'
import type { Ficha } from './conversa/tipos.ts'
import type { MapData } from './map.ts'
import type { CityContent } from './types.ts'

export type Eixo = 'marcos' | 'fachadas' | 'kit' | 'ruas' | 'area' | 'ambiente' | 'enfeites' | 'interiores' | 'npcs' | 'conversa' | 'missoes' | 'guia' | 'desafios'
/** Quem produz: `mission` = agentes do Mission só com código e dados; `motor` = precisa de modelo novo do Tripo (motor visual). */
export type Executor = 'mission' | 'motor'
export type Medida = Record<Eixo, number>

export const EIXOS: Record<Eixo, { nome: string; executor: Executor; lote: number; grupo: 'mapa' | 'gente' | 'motor' | 'ambiente'; como: string }> = {
  ambiente: { nome: 'céu, luz e chão próprios', executor: 'mission', lote: 3, grupo: 'ambiente', como: '`MapData.ambiente` com `ceu`, `luz` e `chao` próprios da cidade, lidos por `render/ambiente.ts` (hoje o céu e a luz são os mesmos para todas). Chão: textura livre (ambientCG/Poly Haven, CC0) com procedência em `public/texturas/CREDITOS.md`. Teste que prove que duas cidades montam céu/luz diferentes.' },
  ruas: { nome: 'ruas nomeadas', executor: 'mission', lote: 1, grupo: 'mapa', como: '`MapData.ruas` (nome real, trecho de/até, largura) e o calçamento delas no render; rua nova abre caminho até um marco ou loja que já existe. Nome real da cidade (vault `arte/cidades/<cidade>/rua.json`).' },
  area: { nome: 'área caminhável (m²)', executor: 'mission', lote: 4000, grupo: 'mapa', como: 'Crescer `bounds` com quarteirões novos (casario do kit da cidade), em escala real contra o herói de 1,74 m.' },
  fachadas: { nome: 'fachadas figurantes (casario com o kit da cidade)', executor: 'mission', lote: 8, grupo: 'mapa', como: 'Caixas `kind: \'casa\'` sem `name` nem `modelo`, com `frente` para a rua, preenchidas pelo `kitCasas` da própria cidade (nunca o de outra). Conta cada vaga de `casario()` (core/casario.ts), a mesma que o render enche.' },
  npcs: { nome: 'moradores com corpo do elenco', executor: 'mission', lote: 3, grupo: 'gente', como: 'Morador novo da cidade com `modelo` do elenco (`src/content/<cidade>-elenco.ts`; o `elenco.ts` antigo está congelado), ficha no vault e falas pela régua (skills `jogo-morador`, `jogo-aprender`, `jogo-curso`). Nunca boneco simples.' },
  conversa: { nome: 'moradores com ficha rica na conversa livre', executor: 'mission', lote: 5, grupo: 'gente', como: 'Ganho de Dublin levado ao motor: todo morador com corpo tem ficha autoral que passa em `faltasFichaRica` (src/core/conversa/ficha-rica.ts): quem/personalidade/jeito de falar/jeito de ensinar/humor/motivo, gostos ≥ 4, opiniões ≥ 3, relações ≥ 3 com o elenco, fatos ≥ 5 (reais e do cânone, sem contradizer cenas e preços), improvisável, desconhece, curiosidades, rotina nos 3 períodos, objetos ≥ 3, `oportunidades` ≥ 1 com ids reais do currículo do idioma, `local` completo e `genero`. Modelo: `src/content/conversa/dublin.ts` (14 de 14). Ficha que já existe: COMPLETE só o que falta, sem reescrever o resto (skill `jogo-motor-npc`). Ver quem falta: `npm run metas -- <cidade>` (lista em "já existe") ou `faltasFichaRica`.' },
  missoes: { nome: 'missões (fios do caderno)', executor: 'mission', lote: 2, grupo: 'gente', como: '`npm run novo -- <slug> --npc <id> --cidade <cidade>` e um fio em `CityContent.fios`; norte do currículo nas cenas. Ganchos com vários moradores, sem história linear.' },
  guia: { nome: 'moradores no Guia (perfil de conhecimento)', executor: 'mission', lote: 3, grupo: 'gente', como: 'Ganho de Dublin levado ao motor: todo morador com corpo tem perfil no Guia, para o jogador perguntar fora da missão. Perfil em `src/content/data/conhecimento/<cidade>.json` (`npcs.<id>`: lugar, tom, `knownTopics`, `knownIntents`, `intro`/`dontKnowLine` nos 3 níveis, encaminhamento honesto a outro morador) e, se faltar assunto, intenções `<cidade>:*` com perguntas sugeridas e aliases em pt + idioma da cidade. Modelo: `src/content/data/conhecimento/dublin.json` (14 de 14). Fatos e preços iguais às cenas e às fichas da conversa livre; nada inventado. Teste: `src/core/conhecimento.test.ts` verde.' },
  desafios: { nome: 'desafios pedagógicos com situação', executor: 'mission', lote: 2, grupo: 'gente', como: 'Ganho de Dublin/Freiburg levado ao motor: `CityContent.challenges` (ChallengeDef de core/pedagogia.ts, CHALLENGE_SCHEMA) ancorado numa cena ou fio que JÁ existe, com oportunidades por habilidade e ids do currículo do idioma; e a situação correspondente no pacote `src/content/<cidade>-storylets.json` (storylet com `challengeId`), aplicado por `loadStoryletPack` em `src/content/<cidade>.ts`. Modelo: `src/content/dublin-desafios.ts` + `src/content/dublin-storylets.json`. Nenhum desafio bloqueia por nível; honestidade de modalidade (só marca escuta se houver áudio). Teste da cidade em `src/core/<cidade>-desafios.test.ts`.' },
  marcos: { nome: 'prédios realistas (modelo próprio)', executor: 'motor', lote: 2, grupo: 'motor', como: 'Motor visual (skill `jogo-cidade-visual`): peça `marco`/`loja` no `rua.json`, ≥12 referências, conceito, Tripo multivista, `integrar.mjs`, `modelo` na caixa.' },
  kit: { nome: 'variações do kit de casario', executor: 'motor', lote: 6, grupo: 'motor', como: 'Motor visual: `kit` de 6 casas por grade, Tripo imagem única, `kitCasas` da cidade.' },
  enfeites: { nome: 'enfeites e barracas modelados', executor: 'motor', lote: 3, grupo: 'motor', como: 'Motor visual: placas, lanternas, bancas… `enfeites` do mapa.' },
  interiores: { nome: 'interiores visitáveis', executor: 'motor', lote: 1, grupo: 'motor', como: 'Motor visual: peça `interior` (6 móveis) e `map.interiors`.' },
}

/** Meta padrão de cidade "pronta para morar": Freiburg (07/12) como régua, com folga para as cidades novas. */
export const META_PADRAO: Medida = {
  marcos: 8, fachadas: 24, kit: 12, ruas: 3, area: 15000, ambiente: 3,
  enfeites: 8, interiores: 3, npcs: 10, conversa: 6, missoes: 8,
  guia: 10, desafios: 8,
}

/** Meta da cidade: a padrão, com `guia` = todos os moradores com corpo (nenhum morador fica mudo no Guia). */
export function metaDaCidade(m: Pick<Medida, 'npcs'> & { conversaRica?: boolean }, base: Medida = META_PADRAO): Medida {
  return { ...base, guia: Math.max(1, m.npcs), ...(m.conversaRica ? { conversa: Math.max(1, m.npcs) } : {}) }
}

/** A régua de ficha rica só vale quando o contrato novo da conversa (#819: `genero` nas fichas) já está no jogo;
 *  antes disso o eixo conta fichas autorais como sempre, para a fila não refazer as fichas que a #819 traz. */
export function reguaRicaAtiva(fichas: Readonly<Record<string, Ficha>>): boolean {
  return Object.values(fichas).some(f => 'genero' in f)
}

export function medir(map: MapData, content: CityContent, fichasConversa: number | Readonly<Record<string, Ficha>> = 0, rica = typeof fichasConversa === 'object' && reguaRicaAtiva(fichasConversa)): Medida & { nomes: Partial<Record<Eixo, string[]>>; conversaRica: boolean } {
  const comModelo = map.boxes.filter(b => b.modelo && !b.parteDe)
  const marcos = [...new Set(comModelo.filter(b => b.kind !== 'barraca').map(b => b.modelo!.nome))]
  const barracas = [...new Set(comModelo.filter(b => b.kind === 'barraca').map(b => b.modelo!.nome))]
  const kit = [...new Set([...(map.kitCasas ?? []), ...map.boxes.flatMap(b => b.kit ?? [])])]
  const fachadas = casario(map).length // as mesmas vagas que o render enche (render/scene.ts)
  const ruas = map.ruas ?? []
  const amb = map.ambiente ?? {}
  const enfeites = [...(map.enfeites ?? []).map(x => x.nome), ...barracas, ...map.props.filter(p => p.modelo).map(p => p.modelo!.nome)]
  const npcs = [...new Set(content.npcs.filter(n => n.modelo).map(n => n.id))]
  const fios = (content.fios ?? []).map(f => f.id)
  const guia = npcs.filter(id => npcProfileFor(CANONICAL_KNOWLEDGE, content.id, id) !== undefined)
  const desafios = (content.challenges ?? []).map(c => c.id)
  const fichas = typeof fichasConversa === 'object' ? fichasConversa : {}
  const conversa = typeof fichasConversa === 'number' ? [] : rica
    ? npcs.filter(id => fichas[id] && fichaRica(fichas[id])) : Object.keys(fichas)
  return {
    marcos: marcos.length, fachadas, kit: kit.length, ruas: ruas.length,
    area: Math.round((map.bounds.maxX - map.bounds.minX) * (map.bounds.maxZ - map.bounds.minZ)), // bounds já em metros de mundo
    ambiente: (['ceu', 'luz', 'chao'] as const).filter(k => amb[k]).length,
    enfeites: enfeites.length, interiores: map.interiors?.length ?? 0, npcs: npcs.length,
    conversa: typeof fichasConversa === 'number' ? fichasConversa : conversa.length, missoes: fios.length, guia: guia.length, desafios: desafios.length,
    nomes: { marcos, kit, ruas: ruas.map(r => r.nome), enfeites, interiores: (map.interiors ?? []).map(i => i.id), npcs, missoes: fios, guia, desafios, ...(rica ? { conversa } : {}) },
    conversaRica: rica,
  }
}

/** `zona`: zona do repositório (zonas.json) em que a missão trabalha; o Mission Control roda uma missão por zona de cidade. */
export interface ItemFila { id: string; titulo: string; corpo: string; grupo: string; zona: string; executor: Executor; cidade: string; eixo: Eixo; alvo: number }

/** Próximo lote de cada eixo que falta, em ordem de prioridade (o que está mais perto de fechar primeiro). */
export function faltas(cidade: string, nomeCidade: string, m: ReturnType<typeof medir>, alvo: Medida = metaDaCidade(m)): ItemFila[] {
  const out: ItemFila[] = []
  for (const eixo of Object.keys(EIXOS) as Eixo[]) {
    const def = EIXOS[eixo], tem = m[eixo], meta = alvo[eixo]
    if (tem >= meta) continue
    const proximo = Math.min(meta, tem + def.lote)
    const grupo = def.grupo === 'ambiente' ? 'ambiente' : `${cidade}:${def.grupo}`
    const ja = m.nomes[eixo]?.length ? `\n\nJá existe (NÃO refazer, NÃO substituir): ${m.nomes[eixo]!.join(', ')}.` : ''
    out.push({
      id: `${cidade}-${eixo}-${proximo}`, cidade, eixo, alvo: proximo, grupo, zona: `cidade:${cidade}`, executor: def.executor,
      titulo: `${nomeCidade}: ${def.nome} de ${tem} para ${proximo} (meta ${meta})`,
      corpo: `Meta tangível de ${nomeCidade}, eixo **${def.nome}**: hoje ${tem}, este lote leva a **${proximo}** (meta final ${meta}).${ja}\n\n` +
        `Como: ${def.como}\n\n` +
        `Zona: **cidade:${cidade}** (zonas.json). Arquivo novo desta cidade leva o nome dela (\`src/content/${cidade}-*.ts\`, teste em \`src/**/${cidade}-*.test.ts\`, elenco em \`src/content/${cidade}-elenco.ts\`); não acrescente bloco desta cidade em arquivo compartilhado. ` +
        `Mudar motor (src/core, render, ui, server) ou arquivo comum só se for indispensável, com a menor mudança possível e o motivo no PR (outras cidades rodam em paralelo). Conferir: \`npm run zonas -- --base origin/main --zona cidade:${cidade}\`.\n\n` +
        `Passos: 1) \`npm run metas -- ${cidade}\` para ver o estado; 2) confira \`gh pr list\` e não duplique PR aberto da mesma cidade; ` +
        `3) produza SÓ o que falta para chegar a ${proximo}, sem mexer no que já existe; 4) \`npm run metas -- ${cidade}\` deve mostrar ${eixo} ≥ ${proximo}; 5) \`npm run check\`.\n\n` +
        `Aceite: \`npm run metas -- ${cidade} --eixo ${eixo} --minimo ${proximo}\` sai 0, e \`npm run check\` verde. Bateu o número: pare (o próximo lote é outra missão, aberta sozinha). ` +
        `Julgamento visual é do Caio: nada de navegador para avaliar arte; deixe no PR a rota para ele olhar.`,
    })
  }
  return out.sort((a, b) => (m[b.eixo] / alvo[b.eixo]) - (m[a.eixo] / alvo[a.eixo]))
}
