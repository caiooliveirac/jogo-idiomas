// Ficha derivada: todo morador com cena própria conversa, mesmo sem ficha escrita à mão (sem DOM).
// O motor monta a ficha com o que a cidade já declara: nome, papel, resumo, base de conhecimento, as falas
// da PRIMEIRA cena dele e os balões da cidade. Ficha autoral sempre vence; a derivada é o piso. Não há
// "objetos à vista": o motor não sabe o que está na mão dele (palavra do léxico não é objeto; sem rede a
// conversa local apontava para "um bom-dia"). Capítulos seguintes ficam de fora (podem não ter acontecido com este jogador): o que
// já foi vivido chega por turno, em `enredo`.
import { npcProfileFromMap, type NpcKnowledgeProfile } from '../conhecimento.ts'
import type { CityContent, Line, NpcDef } from '../types.ts'
import type { Fala, Ficha } from './tipos.ts'

const TETO_FALAS = 10
/**
 * Fala de cena como fala da conversa. Kyoto, Cairo e Xi'an escrevem a romanização dentro da tradução do A1
 * («romaji» tradução): aqui ela vai para `rom`, para as camadas da conversa (original/romanização/português)
 * ligarem e desligarem cada parte.
 */
function fala(l: { de: string; pt: string }): Fala {
  const m = /^«([^»]+)»\s*(.+)$/s.exec(l.pt.trim())
  return m ? { orig: l.de, rom: m[1].trim(), pt: m[2].trim() } : { orig: l.de, rom: '', pt: l.pt }
}
const curto = (t: string, n = 140) => (t.length > n ? `${t.slice(0, n - 1)}…` : t)
const pergunta = (l: Line) => /[?？؟]\s*$/.test(l.de)

/**
 * Falas do próprio morador na primeira cena: as que todo jogador ouve (sem condição) e as respostas dele às
 * escolhas sem condição. Fala condicionada a flag é de outro fio e pode não ter acontecido; só entra se não
 * houver nenhuma incondicional.
 */
function falasDaCena(city: CityContent, n: NpcDef): Line[] {
  const cena = n.node ? city.dialog.A1[n.node] : undefined
  if (!cena) return []
  const dele = (ls: readonly Line[]) => ls.filter(l => l.who === n.who && l.de.trim())
  const linhas = dele(cena.lines)
  const livres = [...linhas.filter(l => !l.if), ...dele(cena.choices.filter(c => !c.if).flatMap(c => c.reply ?? []).filter(l => !l.if))]
  const todas = livres.length ? livres : linhas
  return todas.filter((l, i) => todas.findIndex(x => x.de === l.de) === i)
}

/**
 * Ficha montada pelo motor para um morador sem ficha autoral. null = este morador não conversa livre:
 * conduzido por atividade (ela decide quando ele fala) ou sem cena própria de onde tirar a voz.
 */
export function fichaDerivada(city: CityContent, n: NpcDef, perfil?: NpcKnowledgeProfile): Ficha | null {
  if (n.atividade || !n.node) return null
  const falas = falasDaCena(city, n)
  if (!falas.length) return null
  // Rótulo do falante pode trazer o papel depois de " · " ("Naoko · vizinha"): o nome é a primeira parte.
  const [nome, ...rotulo] = (city.speakers[n.who] ?? perfil?.name ?? n.id).split(' · ')
  const limites = perfil?.limits ? [perfil.limits].flat() : []
  const texto = falas.map(l => `${l.de} ${l.pt}`).join(' ')
  const outros = Object.entries(city.speakers)
    .filter(([who, rotulo]) => who !== n.who && rotulo && texto.includes(rotulo.replace(/\s*[(（·].*$/, '').trim()))
    .map(([, rotulo]) => rotulo!)
  const perguntas = falas.filter(pergunta)
  const semPonto = (t: string) => t.trim().replace(/[.。]+$/, '')
  const oficio = [perfil?.profession ?? n.role, n.summary].filter((x): x is string => Boolean(x)).map(semPonto)
  const papel = rotulo.length ? `${rotulo.join(' · ')}. ` : ''
  const bye = [city.helpers.bye ? fala({ de: city.helpers.bye, pt: city.helpers.byePt ?? '' }) : fala(falas.at(-1)!)]
  return {
    id: n.id, nome, cidade: city.id, lang: city.lang, derivada: true,
    quem: oficio.length ? `${oficio.join('. ')}.` : `${papel}Mora em ${city.name}; o jogador conhece este morador da cena em que diz: ${curto(falas[0].pt)}`,
    personalidade: perfil?.tone ? `${perfil.tone}; o mesmo temperamento das falas das cenas.` : 'A que aparece nas falas das cenas abaixo: mantenha esse temperamento, sem inventar o oposto.',
    jeitoDeFalar: 'O registro das falas das cenas (mesmo tratamento, formal ou informal, e as mesmas expressões); frases curtas.',
    cadencia: falas.length >= 6 ? 'contador' : falas.length <= 2 ? 'lacônico' : 'perguntador',
    humor: 'O das cenas; discreto.',
    gostos: ['O próprio ofício e o lugar onde passa o dia.'],
    opinioes: ['Só as que aparecem nas cenas; as demais se formam na conversa e ficam valendo depois.'],
    relacoes: outros.length ? outros.map(o => `Conhece ${o} (fala dessa pessoa na própria cena).`) : ['Vizinhos e fregueses do lugar; sem parente declarado (não invente).'],
    fatos: [
      ...(perfil?.place ? [`Fica em: ${perfil.place}.`] : []),
      ...falas.slice(0, TETO_FALAS).map(l => `Disse ao jogador na própria cena: «${curto(l.de)}» (${curto(l.pt)})`),
    ],
    improvisavel: ['Detalhes do dia de trabalho e do movimento da rua.', 'Pequenas preferências (comida, clima, horário).', 'Como foi o dia até agora.'],
    desconhece: [...limites, 'Português: só entende o idioma da cidade.', 'O que não está nas cenas nem nesta ficha sobre a cidade: admite que não sabe e sugere perguntar a outro morador.'],
    curiosidades: ['De onde o jogador vem.', 'O que ele veio fazer na cidade.', 'O que ele já consegue dizer no idioma.'],
    motivo: 'Já conversou com o jogador numa cena da cidade e gosta de quem tenta falar o idioma daqui.',
    rotina: { manha: `no ponto de sempre${perfil?.place ? ` (${perfil.place})` : ''}, começando o dia`, tarde: 'no mesmo ponto, no movimento da tarde', noite: 'encerrando o dia, com mais tempo para conversar' },
    objetos: [],
    encontros: [],
    // Sem rede, ele repete a própria cena: é o que o jogo sabe dele sem o modelo.
    local: {
      saudacao: [fala(falas[0])],
      retorno: [fala(falas[0])],
      obrigado: [fala(falas.at(-1)!)],
      naoEntendi: [fala(city.barks.A1.wie_bitte)],
      outro: [fala(falas[1] ?? falas[0])],
      despedida: bye,
      pergunta: (perguntas.length ? perguntas : [falas[0]]).map(fala),
    },
  }
}

/**
 * Todas as fichas de uma cidade: as autorais como estão, mais uma derivada para cada morador que ainda não
 * tem. É o registro único que jogo e servidor consultam (os dois precisam chegar à mesma ficha).
 */
export function fichasDaCidade(city: CityContent, autorais: Readonly<Record<string, Ficha>> = {}, perfis: Readonly<Record<string, NpcKnowledgeProfile>> = {}): Record<string, Ficha> {
  const out: Record<string, Ficha> = {}
  for (const n of city.npcs) {
    if (autorais[n.id] || out[n.id]) continue
    const perfil = npcProfileFromMap(perfis, city.id, n.id)
    const f = fichaDerivada(city, n, perfil)
    if (f) out[n.id] = f
  }
  return { ...out, ...autorais }
}
