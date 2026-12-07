// Conversa livre com moradores (07/12, pedido do Caio): tipos compartilhados por jogo, servidor e testes.
// O modelo escreve as falas; o motor (motor.ts) decide evidência, itens, memória e avanço de percurso.
import type { EvidenciaCurriculo, ItemCurriculo } from '../curriculo.ts'
import type { Level } from '../types.ts'

/** Uma fala em três camadas; a interface deixa ocultar cada uma. */
export interface Fala { orig: string; rom: string; pt: string }

/** Como o morador costuma conversar. */
export type Cadencia = 'contador' | 'lacônico' | 'perguntador'

/** Ficha do morador: estável (vai em cache no servidor). Nada aqui muda por hora, missão ou jogador. */
export interface Ficha {
  id: string
  nome: string
  cidade: string
  lang: string
  /** Uma linha sobre quem é. */
  quem: string
  personalidade: string
  jeitoDeFalar: string
  cadencia: Cadencia
  humor: string
  gostos: string[]
  opinioes: string[]
  relacoes: string[]
  /** Fatos do mundo: nunca contradizer, nunca inventar outro no lugar. */
  fatos: string[]
  /** O que pode improvisar no dia a dia (o jogo guarda o improviso e ele vira fato daquela pessoa). */
  improvisavel: string[]
  /** O que ele não sabe ou não entende (e por isso pergunta ou admite). */
  desconhece: string[]
  /** Sobre o que tem curiosidade de ouvir do jogador. */
  curiosidades: string[]
  /** Por que se importa com o jogador. */
  motivo: string
  /** Rotina por período do dia: o que está fazendo agora. */
  rotina: Record<'manha' | 'tarde' | 'noite', string>
  /** Objetos à vista sobre os quais se pode conversar (nome no idioma + português). */
  objetos: { orig: string; rom: string; pt: string; nota: string }[]
  /** Encontros diários com outros moradores (hora do mundo): é aí que lembranças não privadas viram boato. */
  encontros: { com: string; hora: number }[]
  /** O que pode vender ou dar; o motor só entrega se a fala do jogador trouxe um dos itens `exige`. */
  oferece?: { item: string; preco: number; pt: string; exige: string[] }[]
  /** Falas de reserva quando a API não responde (conversa local). */
  local: FalasLocais
}

export interface FalasLocais {
  saudacao: Fala[]
  retorno: Fala[]
  obrigado: Fala[]
  naoEntendi: Fala[]
  outro: Fala[]
  despedida: Fala[]
  /** Pergunta que ele faz ao jogador quando a conversa para. */
  pergunta: Fala[]
}

/** Uma etapa do percurso: o que o jogador aprende a fazer e onde vai usar. */
export interface Unidade {
  id: string
  lang: string
  nivel: Level
  ordem: number
  titulo: string
  /** O que o jogador vai conseguir fazer (can-do em português). */
  objetivo: string
  /** Ids `can` do currículo que esta unidade serve. */
  can: string[]
  /** Itens que o jogador precisa ter encontrado antes (ids do currículo). */
  requer: string[]
  /** Itens-alvo: o motor conclui a unidade quando cada um foi usado pelo jogador (assistido ou sozinho). */
  alvos: string[]
  /** Onde terá motivo para usar por iniciativa própria. */
  oportunidades: string[]
  /** Como voltam com outro morador. */
  retorno: string[]
  /** Morador que abre a unidade. */
  npc: string
  fontes: { fonte: string; secao: string }[]
}

/** Unidades de um idioma; os itens vêm do currículo (`curriculoDe(lang).itens`). */
export interface Percurso { lang: string; unidades: Unidade[] }

/** O que o jogo sabe do repertório real do jogador, para o morador falar na medida. */
export type Estagio = 'recem-chegado' | 'primeiros-passos' | 'conversando' | 'a1-solto' | 'a2'

export interface Repertorio {
  estagio: Estagio
  /** Horas de conversa livre somadas. */
  horas: number
  /** Formas que ele já recuperou sozinho (pode usar à vontade). */
  domina: string[]
  /** Formas que já viu ou usou com ajuda (pode reaparecer, com apoio). */
  conhece: string[]
  /** Quantas novidades por fala o morador pode trazer. */
  novidadesPorFala: number
  /** Tamanho máximo de cada balão, em palavras. */
  palavrasPorFala: number
}

/**
 * Lembrança de uma relação, com a origem separada (pedido do Caio, 07/12):
 * contou = o jogador contou · presenciou = o morador viu acontecer · prometeu = alguém prometeu (quem, aberta/cumprida)
 * confirmado = o jogo confirmou (venda, item, missão) · ouviu = soube por outro morador, dentro do mundo.
 */
export type TipoLembranca = 'contou' | 'presenciou' | 'prometeu' | 'confirmado' | 'ouviu'
export interface Lembranca {
  id: string
  tipo: TipoLembranca
  texto: string
  importancia: 1 | 2 | 3
  /** Privada = não sai desta relação (não vira boato). */
  privada: boolean
  /** Promessa: quem prometeu e se já cumpriu. */
  quem?: 'jogador' | 'npc'
  estado?: 'aberta' | 'cumprida'
  /** Relógio real e do mundo quando nasceu. */
  t: number
  tJogo: number
  /** Turno da relação em que foi mencionada pela última vez (para não repetir). */
  mencionadaEm: number
  /** Lembrança que esta substituiu (o jogador corrigiu um fato). */
  corrigiu?: string
  /** Para `ouviu`: de quem. */
  fonte?: string
}

/** Memória de UMA relação (jogador × morador), persistida na conta. */
export interface MemoriaNpc {
  visitas: number
  ultimaVisita: number
  /** Turnos da relação (conta para recência das lembranças). */
  turnos: number
  apelido: string
  lembrancas: Lembranca[]
  /** Improvisos do próprio morador que viraram fato (pt). */
  improvisos: string[]
  /** Assuntos conversados, do mais recente ao mais antigo. */
  assuntos: string[]
  /** Menor resumo que permite continuar a relação (gerado pelo motor a cada turno). */
  resumo: string
  /** Turnos recentes (sobrevivem à troca de aparelho). */
  recentes: { quem: 'jogador' | 'npc'; texto: string }[]
  /** Últimas falas do morador (o que o jogador tinha à vista ao responder). */
  ultimasFalas: Fala[]
  /** Último contato (relógio real), para agrupar turnos em conversas. */
  ultimoTurno: number
}

/** Contexto dinâmico curto que vai depois da ficha em cache. */
export interface Contexto {
  hora: number
  periodo: 'manha' | 'tarde' | 'noite'
  nivel: Level
  repertorio: Repertorio
  /** Visitas, apelido, resumo e só as lembranças pertinentes (com id para o modelo citar). */
  relacao: { visitas: number; primeiraVez: boolean; apelido: string; resumo: string; improvisos: string[]; assuntos: string[]; perfil: string[]; desde: string }
  lembrancas: Lembranca[]
  /** O que está acontecendo no mundo agora para o jogador (missão aberta, item na mão). */
  missao: string
  /** Unidade em foco (o morador pode ensinar quando houver oportunidade natural). */
  unidade: { titulo: string; objetivo: string; alvos: string[] } | null
  /** Itens que pedem revisão (revisão espaçada), para o morador reusar se couber. */
  revisar: string[]
  /** Erros do jogador que vencem hoje: o morador cria chance de ele usar a forma certa. */
  erros: { natural: Fala; porque: string; vezes: number }[]
}

export interface Turno { quem: 'jogador' | 'npc'; texto: string; t: number }

export type TipoErro = 'gramatica' | 'vocabulario' | 'escrita' | 'registro' | 'sentido'
/** O jogador disse X; o natural é Y, por quê. O motor guarda e faz voltar (revisão espaçada de erros). */
export interface Correcao { disse: string; natural: Fala; porque: string; tipo: TipoErro }

/** Erro guardado na partida: volta na boca dos moradores até o jogador acertar sozinho algumas vezes. */
export interface ErroRegistrado {
  id: string
  /** Forma natural, normalizada (chave de deduplicação). */
  chave: string
  lang: string
  natural: Fala
  /** O que o jogador escreveu (últimas versões). */
  disse: string[]
  porque: string
  tipo: TipoErro
  /** Itens do currículo que a forma natural pratica. */
  itens: string[]
  npc: string
  vezes: number
  acertos: number
  t: number
  /** Próxima reexposição (tempo real, ms) e intervalo atual (dias). */
  proxima: number
  intervalo: number
}

export interface NovaLembranca { tipo: 'contou' | 'presenciou' | 'prometeu'; texto: string; importancia: 1 | 2 | 3; privada: boolean; quem: 'jogador' | 'npc' | ''; corrige: string }

/** Resposta que o modelo devolve (JSON validado por resposta.ts). */
export interface RespostaNpc {
  fala: Fala[]
  /** O que o morador entendeu do jogador, em português (registro; nunca mostrado como correção). */
  sentido: string
  /** O jogador se fez entender? */
  entendeu: boolean
  /** Forma natural do que o jogador tentou dizer, quando havia erro compreensível. */
  reformulacao: Fala[]
  /** Uma novidade ensinada de propósito, quando houve oportunidade. */
  ensino: (Fala & { nota: string })[]
  /** Avaliação explícita do que o jogador escreveu: erro, forma natural e porquê (vira item de revisão). */
  correcao: Correcao[]
  sugestoes: Fala[]
  lembrar: NovaLembranca[]
  /** Ids de lembranças que o morador usou nesta fala. */
  mencionadas: string[]
  /** Ids de promessas que se cumpriram agora. */
  cumpridas: string[]
  /** Apelido que o morador passou a usar ('' = nenhum). */
  apelido: string
  improvisos: string[]
  assunto: string
  acao: 'nenhuma' | 'oferecer_item' | 'despedir'
  item: string
}

export interface Metricas {
  modelo: string
  latenciaMs: number
  entrada: number
  saida: number
  cacheLeitura: number
  cacheEscrita: number
  custoUsd: number
  origem: 'api' | 'local'
}

/** Pedido de um turno ao servidor. O servidor identifica a conta pela sessão e monta o resto. */
export interface PedidoTurno {
  /** Id único do turno (gerado no aparelho); repetir o mesmo id devolve o mesmo resultado, sem novo registro. */
  turno: string
  cidade: string
  npc: string
  /** '' = abrir a conversa (o morador fala primeiro). */
  entrada: string
  nivel: Level
  hora: number
  /** Relógio do mundo (ms) para lembranças e boatos. */
  tJogo: number
  dinheiro: number
  missao: string
  /** Formas que a revisão espaçada pede hoje (vocab.ts do aparelho). */
  revisar: string[]
  camadas: { rom: boolean; pt: boolean }
  /** Sugestões que o jogador abriu antes de escrever ([] = não pediu ajuda). */
  sugestoesMostradas: Fala[]
}

export interface ResultadoTurno {
  turno: string
  resposta: RespostaNpc
  evidencias: Evidencia[]
  venda: { item: string; preco: number; pt: string } | null
  metricas: Metricas
  /** Erros novos ou repetidos neste turno e formas antes erradas que ele acertou agora. */
  erros: { novos: ErroRegistrado[]; acertou: ErroRegistrado[] }
  /** O turno já tinha sido salvo (tentativa repetida). */
  repetido: boolean
}

export type RespostaServidor = { ok: true; resultado: ResultadoTurno } | { ok: false; erro: string }

/** Evidência do jogo (curriculo.ts) + o modo pedido pelo Caio: exposição, resposta assistida, recuperação autônoma. */
export type ModoEvidencia = 'exposicao' | 'assistida' | 'autonoma'
export interface Evidencia extends EvidenciaCurriculo { modo: ModoEvidencia; npc: string; trecho: string; conversa: string }
