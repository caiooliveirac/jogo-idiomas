import type { EstadoTarefaSalvo } from './tarefa-estado.ts'
// Conversa livre com moradores (07/12, pedido do Caio): tipos compartilhados por jogo, servidor e testes.
// O modelo escreve as falas; o motor (motor.ts) decide evidência, itens, memória e avanço de percurso.
import type { EvidenciaCurriculo, ItemCurriculo } from '../curriculo.ts'
import type { Level } from '../types.ts'
import type {
  AvaliacaoTurnoTarefa,
  EtapaFazerTarefa,
  FaseTarefa,
  FechamentoEtapaTarefa,
  InstanciaTarefa,
  OpcaoEscolhaTarefa,
  PremioQualidade,
  PremioTarefa,
  ProgressoTarefas,
  ReencontroAgendado,
  ResumoFechamento,
  RotaTipo,
} from './tarefa.ts'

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
  /** Como este morador ensina no aparte do professor: estilo, recurso favorito, tom (opcional). */
  jeitoDeEnsinar?: string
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
  /** O que este morador dá ao jogador para fazer com o idioma (contrato de oportunidade). */
  oportunidades?: Oportunidade[]
  /** Falas de reserva quando a API não responde (conversa local). */
  local: FalasLocais
  /** Montada pelo motor a partir das cenas (ficha-derivada.ts), não escrita à mão. */
  derivada?: boolean
  /** Quando true, a cena roteirizada vem sempre primeiro; sem cena pendente, a conversa livre entra por convite. */
  cenaPrimeiro?: boolean
  /** Gênero gramatical do morador (para escolha de voz e concordância quando não óbvio pelo nome). */
  genero?: 'f' | 'm'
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
  /** Id da missão-tarefa comunicativa vinculada a esta unidade (opcional). */
  tarefaId?: string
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

/** Hook opcional (T-20 / #819): pauta didática de uma conversa (função comunicativa, vocabulário, gramática e variações). Sem efeito quando ausente. */
export interface Pauta {
  /** Identificador opcional da pauta (compatível com `PautaAula`). */
  id?: string
  /** Título opcional da pauta. */
  titulo?: string
  /** Função comunicativa trabalhada (ex.: "descrever objeto perdido", "pedir uma bebida"). */
  funcao: string
  /** Palavras-chave previstas para a situação. */
  palavras?: string[]
  /** Pontos gramaticais ou padrões previstos. */
  gramatica?: string[]
  /** Variações naturais da mesma intenção. */
  variacoes?: string[]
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
  /** O que o aparte do professor já ensinou a este jogador nesta cidade (mais recente primeiro): o modelo não repete. */
  jaEnsinado?: string[]
  /** O que o perfil do idioma (da conta, comum a todos os moradores) pede a ESTE morador agora. */
  adaptacao?: Adaptacao
  /** Turno em conversa por voz: `fala[].orig` vai direto para leitura em voz alta e legenda. */
  modoVoz?: boolean
  /** Aviso objetivo de que o jogador interrompeu a fala anterior do morador antes do fim. */
  interrupcaoAnterior?: string
  /** Enredo com este jogador, como fato do jogo (capítulos vividos, fios abertos): o modelo cita, não inventa. */
  enredo?: string
  /** Pauta didática opcional para a conversa (compatível com #819 e cena-aula T-20 / #846). */
  pauta?: Pauta | string | { id?: string; funcao?: string; titulo?: string }
  /** Fase atual da cena-aula ou conversa guiada (1..5 ou rótulo; ausente em conversas comuns). */
  fase?: FaseAula
  /** Estado detalhado da cena-aula no contexto, quando preenchido. */
  aula?: EstadoAula
  /** Missão-tarefa comunicativa ativa neste turno (execução do obstáculo, fechamento ou reencontro agendado). */
  tarefa?: ContextoTarefa | PedidoTarefaTurno
}

/** Orientação opcional do Canal 2 (aparte do professor, compatível com `RespostaNpc.ensino` da #819, sem teto de palavras). */
export interface AparteContextoTarefa {
  /** Idioma da nota didática: português claro no A1; idioma-alvo simples no A2/B1. */
  idiomaNota: 'pt' | 'alvo'
  /** Estilo próprio do morador ao ensinar (`Ficha.jeitoDeEnsinar`), quando declarado. */
  jeitoDeEnsinar?: string
  /** Foco didático desta etapa da tarefa. */
  foco?: string
  /** Itens de referência do aparte da tarefa (até 3, sem teto de palavras). */
  itens?: (Fala & { nota: string })[]
}

/** Bloco de contexto dinâmico de missão-tarefa comunicativa enviado ao prompt curto. */
export interface ContextoTarefa {
  id: string
  modo: 'execucao' | 'fechamento' | 'reencontro'
  titulo: string
  nivel: Level
  objetivoObservavel: string
  obstaculo?: string
  etapa?: EtapaFazerTarefa
  fechamentoEtapa?: FechamentoEtapaTarefa
  oferecerEscolha?: boolean
  expressoes?: string[]
  /** Variação ativa dentro de `fazer`, quando `etapa === 'variacao'`. */
  variacao?: {
    elemento: string
    situacao: string
    fala: Fala
    aceita: string[]
  }
  /** Conversa depois do problema ativa no `fechamento` (não encerra cedo; recapitulação no personagem). */
  conversaPosProblema?: {
    assunto: string
    fala: Fala
    expressoesEsperadas: string[]
    respostaEncerramento: Fala
    turnosFeitos: number
    minimoTurnos: number
  }
  /** Ponto de encaixe do Canal 2 (aparte do professor) compatível com a #819. */
  aparte?: AparteContextoTarefa
  reencontro?: {
    id: string
    situacao: string
    fala: Fala
    expressoes: string[]
  }
}

/** Só fatos do idioma (forma, apoio, canal, há quantos dias): nunca o que o jogador contou a outro morador. */
export interface Adaptacao {
  /** Formas que ele já usa sozinho e servem aos assuntos deste morador. */
  util: string[]
  /** Dificuldade ou revisão pertinente: a forma e o porquê. */
  rever: { forma: string; porque: string }[]
  /** Ocasião de novidade: uma forma ainda não encontrada, quando a base daquele assunto já sai sozinha. */
  novidade: { forma: string; pt: string } | null
  /**
   * Pergunta que o morador puxa: fechada para quem ainda não faz sozinho, aberta para quem faz. O motor decide o
   * objetivo e o estilo a partir do perfil da conta; quem escreve a pergunta, na voz do morador, é o modelo.
   * `fala` e `simples` só existem quando a ficha declara exemplos (e servem à conversa local, sem modelo).
   */
  pergunta: { objetivo: string; situacao: string; estilo: 'fechada' | 'aberta'; fala?: Fala; simples?: Fala; porque: string } | null
  /** Objetivos (`can`) que este morador pode ver o jogador cumprir: o modelo cita o id em `resolveu`. */
  objetivos: { id: string; titulo: string }[]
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
  /** Aparte do professor (Canal 2, sem teto de palavras): até 3 itens com variações, explicação de regra/padrão com trocas ou nota cultural/uso real. */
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
  /**
   * Objetivos do contexto que a mensagem do jogador cumpriu, na leitura do morador (mesmo com outras palavras).
   * O motor aceita como intenção resolvida; domínio de uma forma continua exigindo a forma na frase.
   * Opcional: resposta antiga, conversa local ou modelo sem o campo = nenhuma.
   */
  resolveu?: string[]
  /** Marca que o fallback local atingiu o limite ou recusou fingir conversa (consumido pela UI e pelo log). */
  limiteLocal?: boolean
}

/** Origem estruturada de um turno ter caído no modo local (consumida pela UI e pelos logs do servidor). */
export type MotivoLocal = 'sessao' | 'rede' | 'servidor' | 'provedor'

export interface Metricas {
  modelo: string
  latenciaMs: number
  entrada: number
  saida: number
  cacheLeitura: number
  cacheEscrita: number
  custoUsd: number
  origem: 'api' | 'local'
  /** Causa estruturada quando `origem === 'local'`. */
  motivoLocal?: MotivoLocal
  /** Código curto e sanitizado da causa (sem segredos; ex.: `sem-chave`, `teto-diario`, `erro-api`). */
  detalheLocal?: string
}

/** Ajudas do assistente usadas antes de enviar este turno (retrocompatível: ausente = só `sugestoesMostradas`). */
export interface AjudasDoTurno {
  /** Exposições à forma linguística (traduzir, falta_palavra, comeco, parecido, ensaiar, naturalidade). */
  exposicoes: { funcao: string; texto: string }[]
  /** Consultas apenas de intenção em português (entender, ideias): nunca bloqueiam recuperação autônoma. */
  intencoesConsultadas?: string[]
}

/** Pedido de um turno ao servidor. O servidor identifica a conta pela sessão e monta o resto. */
export interface PedidoTurno {
  /** Id único do turno (gerado no aparelho); repetir o mesmo id devolve o mesmo resultado, sem novo registro. */
  turno: string
  /** ID do último limite local que esta tentativa substitui (não reusa o ID para chamar o modelo). */
  retoma?: string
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
  /** Ajudas usadas neste turno: separa consulta de intenção de exposição à forma linguística. */
  ajudasDoTurno?: AjudasDoTurno
  /** Como a frase foi produzida (padrão: escrita; voz só quando o aparelho de fato ouviu). */
  canal?: 'escrita' | 'fala'
  /** Turno em conversa por voz: a exposição de escuta das falas do NPC só é confirmada após reprodução real. */
  modoVoz?: boolean
  /** O jogador interrompeu o turno anterior deste NPC antes do fim da fala. */
  interrompeu?: { turno: string; falasOuvidas: number; trechoOuvido?: string }
  /** Enredo do morador com este jogador (enredo.ts), montado pelo jogo a partir dos capítulos e fios. */
  enredo?: string
  /** Objetivos (`can`) que a cidade declara para este morador (`npcs[].curriculo`). */
  assuntos?: string[]
  /** O aparelho vai tocar a voz do morador (som ligado): o servidor adianta o áudio das falas. */
  voz?: boolean
  /** Contexto de missão-tarefa comunicativa (Fase 3 execução ou Fase 5 reencontro). */
  tarefa?: PedidoTarefaTurno
  /** Id da pauta da cena-aula ativa (opcional; ausente = conversa livre comum). */
  pautaId?: string
  /** Nó/beat atual da árvore roteirizada que ancora a cena-aula. */
  beatAtual?: string
  /** true quando os beats da árvore desta cena-aula já foram resolvidos pelo jogo. */
  beatResolvido?: boolean
}

export interface PedidoTarefaTurno {
  id: string
  /** Modo da avaliação no motor (`execucao`, `fechamento` ou `reencontro`); quando omitido, deriva de `fase`. */
  modo?: 'execucao' | 'fechamento' | 'reencontro'
  /** Fase atual enviada pela UI/API (`gancho`, `mentor`, `fazer`, `fechamento`, `reencontro`). */
  fase?: Exclude<FaseTarefa, 'concluida'>
  /** Subetapa ativa enviada pela UI (`variacao` em `fazer` ou `conversa_pos_problema` em `fechamento`). */
  subetapa?: 'variacao' | 'conversa_pos_problema'
  papel?: 'gancho' | 'mentor' | 'obstaculo' | 'reencontro'
  rota?: RotaTipo
  etapaFazer?: EtapaFazerTarefa
  fechamentoEtapa?: FechamentoEtapaTarefa
  /** Instância da tarefa (opcional quando passada via `deps.tarefas`). */
  instancia?: InstanciaTarefa
  /** Estado/progresso das tarefas para avaliação determinística no turno. */
  progresso?: ProgressoTarefas
  /** Estado compacto do save; instância e falas vêm do catálogo confiável. */
  estado?: EstadoTarefaSalvo
  /** Gesto de apontar usado na rota mínima. */
  apontou?: boolean
  /** O jogador selecionou uma escolha guiada. */
  usouEscolha?: boolean
  /** O jogador optou por encerrar sem notar o troco errado. */
  semNotar?: boolean
  /** Encerramento voluntário da conversa depois do problema no fechamento (ninguém trava). */
  encerrarFechamento?: boolean
  objetivo?: string
  expressoes?: string[]
  variacao?: {
    elemento?: string
    tipo?: 'cor' | 'quantidade' | 'horario' | 'item' | 'outro'
    situacao?: string
    descricaoPt?: string
    fala?: Fala
    aceita?: string[]
  }
  conversaPosProblema?: {
    assunto?: string
    situacaoPt?: string
    fala?: Fala
    abertura?: Fala
    expressoesEsperadas?: string[]
    expressoesAlvo?: string[]
    minimoTurnos?: number
  }
  /** Id explícito do reencontro agendado, quando `modo === 'reencontro'`. */
  reencontroId?: string
  /** Contexto leve de reencontro enviado pela UI/servidor (`TarefaTurno`). */
  reencontro?: {
    tarefaId: string
    npc: string
    situacao?: string
    expressao?: string
    fala?: Fala
  }
}

/** Confirmação de escuta real em modo voz: só balões reproduzidos sem corte geram evidência `canal: 'escuta'`. */
export interface PedidoEscutaTurno {
  turno: string
  cidade: string
  npc: string
  indicesOuvidos: number[]
  cortada?: boolean
  trechoOuvido?: string
}

export interface ResultadoEscutaTurno {
  turno: string
  evidencias: Evidencia[]
  repetido: boolean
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
  /** Resultado autoritativo da missão-tarefa comunicativa neste turno, quando ativa. */
  tarefa?: ResultadoTarefaTurno
  /** Estado da cena-aula neste turno (presente somente em cena-aula com pauta). */
  aula?: EstadoAula
}

export interface ResultadoTarefaTurno {
  id: string
  modo: 'execucao' | 'fechamento' | 'reencontro'
  fase: FaseTarefa
  etapa?: EtapaFazerTarefa
  fechamentoEtapa?: FechamentoEtapaTarefa
  evento?: AvaliacaoTurnoTarefa['evento'] | 'reencontro_disparado' | 'reencontro_consumido' | 'sem_notar'
  rotaDetectada?: RotaTipo
  concluiu?: boolean
  qualidade?: PremioQualidade
  premio?: PremioTarefa
  fechamento?: ResumoFechamento
  /** Aparte do professor entregue neste turno (Canal 2, compatível com `RespostaNpc.ensino` da #819). */
  aparte?: (Fala & { nota: string })[]
  assistido: boolean
  escolhas?: OpcaoEscolhaTarefa[]
  falaNpc?: Fala
  reencontro?: ReencontroAgendado | null
  progresso?: ProgressoTarefas
}

export type RespostaServidor = { ok: true; resultado: ResultadoTurno } | { ok: false; erro: string }

/** Evidência do jogo (curriculo.ts) + o modo pedido pelo Caio: exposição, resposta assistida, recuperação autônoma. */
export type ModoEvidencia = 'exposicao' | 'assistida' | 'autonoma'
/** De onde veio a tentativa: conversa livre, cena de missão, prática do Caderno ou revisão espaçada. */
export type OrigemEvidencia = 'conversa' | 'missao' | 'caderno' | 'revisao'
/** Modalidade real da ação do jogador (digitar não é falar; tocar numa opção não é escrever). */
export type CanalEvidencia = 'leitura' | 'escuta' | 'fala' | 'escrita' | 'escolha'
export interface Evidencia extends EvidenciaCurriculo {
  modo: ModoEvidencia; npc: string; trecho: string; conversa: string
  /** Identidade estável (reenvio não duplica). Registro antigo não tem: `idEvidencia` deriva do que ele guarda. */
  id?: string
  /** Tentativa = uma ação do jogador (turno, resposta de prática, escolha de cena); agrupa as evidências dela. */
  tentativa?: string
  /** Idioma, quando o item não é id do currículo (`v:` palavra do vocabulário, `x:` variante, `m:` missão). */
  lang?: string
  origem?: OrigemEvidencia
  canal?: CanalEvidencia
  /** Objetivo comunicativo (id `can`) que a situação pedia e se a intenção se resolveu (com esta ou outra expressão). */
  objetivo?: string
  resolveu?: boolean
  /** O que o jogador fez (ouviu, leu, escolheu, escreveu, falou, revelou, copiou). */
  acao?: string
  /** Pista ou sugestão que estava à vista quando ele agiu. */
  pista?: string
  /** Forma natural que o morador devolveu para a frase do jogador (reformulação), quando houve. */
  natural?: string
  /** Rótulo e sentido de item fora do currículo (palavra do vocabulário, variante do jogador). */
  rotulo?: string
  pt?: string
  /** Quem reconheceu a intenção: ausente = o motor achou a forma na frase; 'modelo' = o morador entendeu o pedido. */
  juiz?: 'modelo'
}

/**
 * Contrato de oportunidade (vault `specs/oportunidade`, 07/12): o que este morador dá ao jogador para fazer
 * com o idioma, com exemplos escritos. É OPCIONAL: sem ela, o motor deriva objetivo e estilo dos assuntos do
 * morador (`npcs[].curriculo`, o que ele vende) e o modelo escreve a pergunta. Com ela, o morador ganha uma
 * situação com nome no Caderno, fala própria na conversa local e alternativas reconhecidas sem modelo.
 */
export interface Oportunidade {
  /** Situação em português, como aparece no Caderno ("Pedir uma bebida"). */
  situacao: string
  /** Objetivo curricular (id `can`). */
  objetivo: string
  /** Motivo narrativo: por que este morador puxa isso. */
  motivo: string
  /** Ação observável: itens cujas formas, ditas pelo jogador, mostram a expressão em uso. */
  expressoes: string[]
  /**
   * Exemplos da pergunta fechada (quem ainda não faz sozinho) e aberta (quem já faz). O estilo quem decide é o
   * motor e a pergunta quem escreve é o modelo; os exemplos dão o tom e são a fala da conversa local.
   */
  fechada: Fala
  aberta: Fala
  /** Alternativas válidas conhecidas: resolvem a intenção sem a expressão-alvo, mesmo sem modelo para julgar. */
  alternativas: Fala[]
  /** Ocasião de reencontro: onde isso volta, com outra pessoa ou em outro dia. */
  reencontro: string
}

/** Fase da cena-aula em 5 tempos (T-20 / #846). */
export type FaseAula = 1 | 2 | 3 | 4 | 5 | 'situacao' | 'modelo' | 'tentativa' | 'variacao' | 'fechamento' | (string & {})

/** Item de recapitulação da cena-aula (3–6 itens salvos no Caderno e na revisão espaçada). */
export interface ItemCadernoAula {
  orig: string
  rom?: string
  pt: string
  nota?: string
  /** Id opcional do item curricular associado. */
  item?: string
}

/**
 * Pauta didática de uma cena-aula (dado da cidade, T-20 / #846).
 * Opcional: cidades e cenas sem pauta preservam 100% do fluxo anterior.
 */
export interface PautaAula {
  id: string
  npc: string
  /** Nó de abertura da cena roteirizada associada (aceita `node` ou `noInicial`). */
  node?: string
  noInicial?: string
  /** Lista explícita de nós/beats da árvore cobertos por esta pauta. */
  beats?: string[]
  /** Flag que indica conclusão da cena/pauta para este jogador. */
  done?: string
  concluidaQuando?: string | readonly string[]
  /** Função comunicativa trabalhada na aula. */
  funcao?: string
  titulo?: string
  /** Vocabulário previsto pela pauta (10–15 palavras). */
  palavras?: readonly (string | { orig: string; pt: string; rom?: string })[]
  /** Pontos de gramática trabalhados (1–2). */
  gramatica?: readonly string[]
  /** Variações de registro ou formas alternativas. */
  variacoes?: readonly (string | { orig: string; pt: string; registro?: string })[]
  /** Itens de recapitulação sugeridos para o Caderno (3–6). */
  itensCaderno?: readonly ItemCadernoAula[]
}

/** Estado da cena-aula devolvido no turno (UI + ponte com o Caderno). */
export interface EstadoAula {
  pautaId: string
  fase: FaseAula
  numeroFase?: 1 | 2 | 3 | 4 | 5
  rotuloFase?: string
  beatAtual?: string
  beatResolvido?: boolean
  concluida?: boolean
  recapitulacao?: string
  itensCaderno?: ItemCadernoAula[]
}
