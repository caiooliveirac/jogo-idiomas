// Enredo do morador com ESTE jogador, como dado (sem DOM): o que a conversa livre precisa saber da história
// para o modelo citar com naturalidade em vez de inventar. Sai do que o jogo já guarda: capítulos do morador
// (`npcs[].node` e `capitulos`), as falas das cenas vividas e os fios do caderno de viagem (`city.fios`).
// Nada aqui é roteiro: é contexto. Quem escreve a fala é o modelo; quem fecha capítulo continua sendo o jogo.
import { lerCaderno } from '../caderno.ts'
import { has, type Game } from '../game.ts'
import { cenaPendente } from './cena.ts'

/** Texto curto (português) para o contexto do turno; '' quando o morador não tem história com o jogador. */
export function enredoDoMorador(g: Game, npcId: string, teto = 400): string {
  const s = g.state, city = g.city
  const npc = city.npcs.find(n => n.id === npcId)
  if (!npc) return ''
  const nome = city.speakers[npc.who] ?? city.speakers[npcId] ?? npcId
  const cenas = city.dialog[s.level] ?? {}
  const caps = [...(npc.node ? [{ node: npc.node, done: npc.done }] : []), ...(npc.capitulos ?? [])]
  // Ritual diário grava `done@AAAA-MM-DD`: qualquer dia conta como vivido.
  const vivido = (done?: string) => Boolean(done) && (has(s, done) || s.flags.some(f => f.startsWith(`${done}@`)))
  const vividos = caps.filter(c => vivido(c.done))
  const gist = (node: string) => cenas[node]?.lines.find(l => !l.if && l.who === npc.who)?.pt ?? ''
  const partes: string[] = []
  if (caps.length > 1 || vividos.length) partes.push(`Capítulos da história deste morador já vividos com o jogador: ${vividos.length} de ${caps.length}.`)
  const falas = vividos.slice(-2).map(c => gist(c.node)).filter(Boolean)
  if (falas.length) partes.push(`Cenas vividas (o que este morador disse nelas): ${falas.map(f => `«${f}»`).join('; ')}.`)
  // Cena pendente que a conversa pode fechar (cena.ts): o modelo cria a situação; a frase é do jogador.
  const pendente = cenaPendente(g, npcId)
  // Cena sem fim (sem `done`, ex.: a banca da feirante) está sempre disponível: não é "o que falta acontecer".
  const semFim = Boolean(npc.node && !npc.done && !npc.capitulos?.length)
  if (pendente) partes.push(`${semFim ? 'Cena que este morador sempre oferece' : 'Cena que ainda não aconteceu entre vocês'}: o jogo espera que o jogador consiga dizer algo como ${pendente.certas.slice(0, 2).map(c => `«${c.pt}»`).join(' ou ')}. Crie a situação para isso; não dê a frase pronta.`)
  // Fios abertos do caderno: primeiro os que falam deste morador.
  const citado = (t: string) => t.toLowerCase().includes(nome.toLowerCase())
  const abertos = lerCaderno(city.fios ?? [], c => has(s, c)).filter(f => f.atual)
    .sort((a, b) => Number(citado(`${b.titulo} ${b.atual!.objetivo} ${b.atual!.onde ?? ''}`)) - Number(citado(`${a.titulo} ${a.atual!.objetivo} ${a.atual!.onde ?? ''}`)))
    .slice(0, 2).map(f => `${f.titulo}: ${f.atual!.objetivo}${f.atual!.onde ? ` (${f.atual!.onde})` : ''}`)
  if (abertos.length) partes.push(`Em aberto para o jogador na cidade: ${abertos.join('; ')}.`)
  return partes.join(' ').slice(0, teto)
}
