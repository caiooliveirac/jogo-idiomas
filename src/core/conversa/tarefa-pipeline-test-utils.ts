// Fixture de teste: exercita o mesmo pedido compacto, catálogo, turno local, projeção do save e ponte do jogo usados pela UI.
// Nenhuma decisão de rota, prêmio, currículo ou fechamento é simulada aqui.
import type { Game } from '../game.ts'
import { aplicarConclusaoTarefa } from './ponte.ts'
import {
  avaliarTurnoFazer, prepararPedidoTarefa, progressoTarefasVazio, marcarReencontroCumprido,
  type InstanciaTarefa, type EstadoTarefaSalvo, type RotaId,
} from './tarefa-estado.ts'
import { partidaVazia, processarTurno, type DepsTurno } from './turno.ts'
import type { PedidoTarefaTurno } from './tipos.ts'

export async function rodarPipelineLocal(
  g: Game, inst: InstanciaTarefa, rota: RotaId, deps: Omit<DepsTurno, 'modelo'>,
  notar = rota !== 'minima',
) {
  const partida = partidaVazia()
  let seq = 0
  const estado: EstadoTarefaSalvo = {
    id: inst.id, cidade: inst.cidade, lang: inst.lang, fase: 'fazer',
    etapaFazer: 'pedido', iniciadaEm: deps.agora, atualizadaEm: deps.agora,
  }
  g.state.tarefas = progressoTarefasVazio()
  g.state.tarefas.porId[inst.id] = estado
  const enviar = (entrada: string, tarefa: PedidoTarefaTurno, npc = inst.obstaculoNpc) => processarTurno(
    partida, prepararPedidoTarefa({
      turno: `t-${++seq}`, cidade: inst.cidade, npc, entrada, nivel: inst.nivel, hora: 10, tJogo: deps.agora,
      dinheiro: g.state.hero.money, missao: '', revisar: [], camadas: { pt: false, rom: false }, sugestoesMostradas: [],
      tarefa,
    }, [inst]), { ...deps, modelo: async () => null },
  )
  const tarefa = (): PedidoTarefaTurno => ({ id: inst.id, fase: 'fazer', papel: 'obstaculo', estado })
  const abertura = await enviar('', tarefa())
  if (rota === 'minima') estado.apontou = true
  const falaPedido = inst.rotas[rota]!.fala.orig
  const pedido = await enviar(falaPedido, { ...tarefa(), apontou: estado.apontou })
  const avPedido = avaliarTurnoFazer(inst, estado, { entrada: falaPedido, resultadoMotor: pedido.tarefa })
  const falaTroco = notar ? inst.alternativasValidas[0].orig : ''
  const troco = await enviar(falaTroco, { ...tarefa(), semNotar: !notar })
  const avTroco = avaliarTurnoFazer(inst, estado, { entrada: falaTroco, resultadoMotor: troco.tarefa })
  const conclusao = avTroco.conclusao
  const premio = conclusao ? aplicarConclusaoTarefa(g, conclusao, deps.agora) : null
  const reencontros = []
  for (const re of inst.reencontro) {
    const contexto: PedidoTarefaTurno = { id: inst.id, fase: 'reencontro', papel: 'reencontro' }
    const abriu = await enviar('', contexto, re.npc)
    const hesitou = await enviar('?', contexto, re.npc)
    const reagiu = await enviar(inst.rotas.curta!.fala.orig, contexto, re.npc)
    if (reagiu.tarefa?.evento === 'reencontro_consumido') marcarReencontroCumprido(g.state.tarefas!, inst.id, re.npc, deps.agora)
    reencontros.push({ re, abriu, hesitou, reagiu })
  }
  return { abertura, pedido, avPedido, troco, avTroco, conclusao, premio, reencontros, partida }
}
