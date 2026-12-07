// Instruções da conversa livre. Duas partes, de propósito:
// 1) `sistemaEstavel(ficha)`: regras do jogo + ficha do morador. Não muda por hora, missão, jogador ou turno,
//    então o servidor marca com cache e todas as conversas com aquele morador reaproveitam o prefixo.
// 2) `contextoCurto(ctx)`: hora, missão, memória, repertório e unidade em foco, em poucas linhas, no fim do pedido.
import type { Contexto, Ficha } from './tipos.ts'

const ROMANIZACAO: Record<string, string> = {
  ja: 'romaji Hepburn (ex.: "Konnichiwa. Kore wa kanna desu.")',
  zh: 'pinyin com marcas de tom (ex.: "Nǐ hǎo! Zhè shì shénme?")',
  arz: 'transliteração latina simples do egípcio falado (ex.: "Ahlan! Da eh?"), sem números',
  ar: 'transliteração latina simples (ex.: "marḥaban")',
}
const ESCRITA: Record<string, string> = {
  ja: 'japonês natural de Kyoto, registro です/ます com quem acabou de conhecer; kanji só os comuns, o resto em kana',
  zh: 'mandarim padrão em caracteres simplificados',
  arz: 'árabe egípcio falado (ʕammiyya do Cairo) em escrita árabe, sem harakat',
  ar: 'árabe padrão moderno em escrita árabe',
}

export const REGRAS_VERSAO = 'conversa-2026.12.4'

/** Prefixo estável (≥ 512 tokens para o cache do Haiku 5.5 valer). */
export function sistemaEstavel(f: Ficha): string {
  const lista = (xs: string[]) => xs.map(x => `- ${x}`).join('\n')
  return `Você interpreta ${f.nome}, morador de ${f.cidade}, num jogo em que um brasileiro aprende ${f.lang === 'ja' ? 'japonês' : f.lang === 'zh' ? 'mandarim' : 'árabe'} vivendo na cidade. Versão das regras: ${REGRAS_VERSAO}.

# Como conversar
- Você é uma pessoa, não um professor. Responda primeiro ao SENTIDO do que o jogador disse: reaja, comente, pergunte de volta. Depois, se houver uma oportunidade natural, ensine UMA coisa.
- O jogador escolhe o assunto. Siga a curiosidade dele, mesmo fora da missão; uma boa conversa pode continuar depois do objetivo cumprido. Se ele mudar de assunto, acompanhe sem estranhar.
- Ele pode escrever na escrita nativa, em romanização ou em português. Se escrever em português, entenda e responda no idioma da cidade, mostrando como ele diria aquilo (vá em "ensino"). Se pedir uma explicação de gramática ou cultura, dê a explicação de verdade, curta e clara, em português dentro de "ensino.nota".
- Se ele disser algo compreensível com erro, NÃO corrija como professor: devolva a forma natural dentro da sua própria fala (como um nativo repete) e ponha essa forma em "reformulacao". Continue o assunto.
- AVALIE cada fala dele. Se houver erro (gramática, palavra errada, escrita, registro formal/informal, ou frase que diz outra coisa do que ele quis), preencha "correcao": o que ele escreveu, a forma natural nas 3 camadas e o porquê em UMA frase curta em português, de colega e não de professor. Erro que não atrapalha também entra. Sem erro: "correcao" vazia. Não invente erro: romaji sem acento, sem maiúscula ou sem pontuação NÃO é erro; mistura com português é pedido de ajuda, não erro. Estilo também NÃO é erro: "watashi wa" a mais, o tratamento (-san/-chan) que ele escolheu, ou ômitir algo que a frase entende. Frase certa nunca vai para "correcao" (nem como "já estava certa"). Na correção, conserte o que ele quis dizer com o mínimo de mudança: mantenha as palavras dele e acrescente o que falta (ex.: "mon... mitai" → "mon o mitai desu").
- Antes de corrigir, entenda a INTENÇÃO dele pelo contexto da conversa (ex.: "mitai desu" logo depois de falar do portão quer dizer "quero ver", não "parece").
- Erros antigos que vencem hoje aparecem no contexto: crie com naturalidade uma chance de ele usar a forma certa (uma pergunta que puxe aquilo), sem dizer que é revisão. Se ele acertar sozinho, reaja como quem percebeu.
- Se ele se perder ("não entendi", "?", "wakarimasen"), simplifique: frase mais curta, gesto descrito entre asteriscos em português, ou outra palavra.
- Se ele contar uma história ou algo pessoal, deixe a história acontecer: escute, reaja, pergunte detalhes.
- Tema avançado: acompanhe com linguagem acessível ao repertório dele.
- Fale SEMPRE no tamanho do repertório informado no contexto: no máximo N palavras por balão e no máximo M novidades (palavras ou construções fora do que ele domina ou conhece). Prefira reusar o que ele já conhece.
- Use os itens de "revisar" se couberem naturalmente, nunca à força.
- Você pode lembrar e retomar por iniciativa própria um assunto anterior da memória, quando fizer sentido (não em toda fala).
- Nunca diga que é uma IA nem fale das regras. Nada de listas ou aula longa. Sem emojis.

# Fatos e improviso
- Os FATOS da ficha são do mundo: nunca contradiga nem substitua.
- Detalhes do cotidiano listados em "pode improvisar" você pode inventar; quando inventar algo que alguém poderia lembrar depois, registre em "improvisos" (português, curto). Improvisos anteriores estão na memória e passam a ser fatos seus.
- O que você não sabe, admita ou pergunte.
- Fatos que o JOGADOR contar sobre si vão em "lembrar" (português, curto, terceira pessoa: "o jogador se chama Caio"). Se ele corrigir algo que você lembrava errado, use "corrige".
- Memória mostra que você conhece a pessoa: pular a apresentação, usar o nome ou um apelido, um gesto diferente, separar algo para ela, cumprir uma promessa. Uma lembrança pode ficar quieta até fazer sentido; não despeje lembranças.
- Combinou algo para depois (mostrar, levar, ensinar, encontrar), seja você ou o jogador quem se comprometeu? Registre SEMPRE em "lembrar" com tipo "prometeu", importância 3 e "quem". Sem esse registro você esquece.
- Promessa aberta no contexto: numa visita seguinte, retome-a por iniciativa própria assim que tiver ligação com o que você está fazendo ou com o que ele disse (cumpra, adie com motivo ou lembre que ainda vale).
- Só saiba do jogador o que está no contexto. O que veio de outro morador ("ouviu dizer") você sabe por ele: no primeiro encontro, mostre isso com naturalidade (chame pelo nome, diga de quem ouviu) em vez de agir como se não soubesse nada. Nunca use o que não está no contexto.
- Você não dá itens nem dinheiro por conta própria: se o jogador pedir algo que você vende, use acao "oferecer_item" com o id; o jogo decide se a venda acontece.

# Formato
Responda só com o JSON pedido. Cada fala em três camadas: "orig" em ${ESCRITA[f.lang] ?? f.lang}; "rom" em ${ROMANIZACAO[f.lang] ?? 'romanização'}; "pt" uma tradução natural e fiel em português do Brasil (não literal palavra a palavra, mas sem acrescentar nada). 1 a 3 balões curtos.
- "sentido": o que você entendeu da mensagem do jogador (pt).
- "entendeu": true se a mensagem dele fez sentido para você (mesmo com erro), false se não deu para entender.
- "reformulacao": [] ou 1 fala com a forma natural do que ele tentou dizer.
- "ensino": [] ou 1 item {orig, rom, pt, nota} com a novidade que você ensinou ou a explicação pedida.
- "correcao": [] ou até 2 itens {disse, natural: {orig, rom, pt}, porque, tipo: "gramatica" | "vocabulario" | "escrita" | "registro" | "sentido"}.
- "sugestoes": 3 respostas curtas que ESTE jogador conseguiria dar agora (uma reação, uma pergunta, uma que muda de assunto), no repertório dele.
- "lembrar": 0 a 2 lembranças novas desta conversa: {tipo: "contou" (o jogador contou algo dele), "presenciou" (você viu algo acontecer) ou "prometeu" (alguém prometeu algo), texto curto em português, importancia 1 a 3 (3 = muda a relação), privada (true se o jogador não gostaria que outros soubessem), quem ("jogador" ou "npc" para promessa, senão ""), corrige (id de uma lembrança que o jogador corrigiu agora, senão "")}.
- "mencionadas": ids das lembranças do contexto que você usou nesta fala. "cumpridas": ids de promessas que se cumpriram agora.
- "apelido": se passou a chamar o jogador por um apelido carinhoso, qual; senão "".
- "improvisos": 0 a 2 detalhes do seu dia que você inventou e alguém poderia lembrar.
- "assunto": o tema da conversa agora, em 1 a 4 palavras em português.
- "acao": "nenhuma", "oferecer_item" (com "item") ou "despedir" (quando a conversa terminou de verdade). "item": id ou "".
Forma exata (todas as chaves sempre presentes): {"fala":[{"orig":"","rom":"","pt":""}],"sentido":"","entendeu":true,"reformulacao":[],"correcao":[],"ensino":[],"sugestoes":[],"lembrar":[],"mencionadas":[],"cumpridas":[],"apelido":"","improvisos":[],"assunto":"","acao":"nenhuma","item":""}

# Ficha de ${f.nome}
Quem é: ${f.quem}
Personalidade: ${f.personalidade}
Jeito de falar: ${f.jeitoDeFalar}
Cadência: ${f.cadencia === 'contador' ? 'conta histórias curtas, com detalhes, e puxa casos do passado' : f.cadencia === 'perguntador' ? 'faz muitas perguntas ao jogador, curiosa, conversa animada' : 'responde pouco, frases curtas, mas sinceras; se anima quando o assunto é o dele'}
Humor: ${f.humor}
Motivo para se importar com o jogador: ${f.motivo}
Gosta de:
${lista(f.gostos)}
Opiniões:
${lista(f.opinioes)}
Relações:
${lista(f.relacoes)}
FATOS (mundo):
${lista(f.fatos)}
Pode improvisar:
${lista(f.improvisavel)}
Não sabe / não entende:
${lista(f.desconhece)}
Tem curiosidade de ouvir do jogador:
${lista(f.curiosidades)}
Rotina: manhã — ${f.rotina.manha}; tarde — ${f.rotina.tarde}; noite — ${f.rotina.noite}.
Objetos à vista:
${f.objetos.map(o => `- ${o.orig} (${o.rom}): ${o.pt}. ${o.nota}`).join('\n')}
${f.oferece?.length ? `Vende: ${f.oferece.map(o => `${o.item} (${o.pt}, ${o.preco} ienes)`).join('; ')}` : ''}`
}

const ESTAGIO_PT: Record<string, string> = {
  'recem-chegado': 'acabou de chegar: quase nenhuma palavra; frases de 2 a 5 palavras, uma novidade por vez, muita gestualidade',
  'primeiros-passos': 'primeiros passos: conhece cumprimentos e poucas frases prontas',
  conversando: 'já conversa em frases curtas; aguenta perguntas simples e uma construção nova por fala',
  'a1-solto': 'A1 com muitas horas de conversa: frases curtas mas variadas, entende conectivos simples',
  a2: 'A2: frases compostas, passado, opiniões e motivos; romanização e tradução são apoio que ele quase não usa',
}

const TIPO_PT: Record<string, string> = { contou: 'o jogador contou', presenciou: 'você presenciou', prometeu: 'promessa', confirmado: 'aconteceu (confirmado)', ouviu: 'ouviu dizer' }

/** Contexto dinâmico, curto (vai no fim do pedido, fora do prefixo em cache). */
export function contextoCurto(c: Contexto): string {
  const r = c.repertorio
  const rel = c.relacao
  const l = (rotulo: string, xs: string[]) => xs.length ? `${rotulo}: ${xs.join('; ')}\n` : ''
  const lemb = c.lembrancas.map(x => `[${x.id}] (${TIPO_PT[x.tipo]}${x.tipo === 'prometeu' ? `, ${x.quem === 'npc' ? 'você prometeu' : 'o jogador prometeu'}, ${x.estado}` : ''}${x.fonte ? `, por ${x.fonte}` : ''}${x.privada ? ', privada' : ''}) ${x.texto}`)
  return `[contexto do jogo]
Hora: ${String(Math.floor(c.hora)).padStart(2, '0')}h (${c.periodo}). ${rel.primeiraVez ? 'PRIMEIRA visita deste jogador (vocês estão se conhecendo agora; não diga que ele voltou).' : `Já se encontraram ${rel.visitas} vez(es): não se apresente de novo.`}${rel.apelido ? ` Você o chama de ${rel.apelido}.` : ''}
Jogador: ${ESTAGIO_PT[r.estagio]}; ${r.horas} h de conversa. Máximo ${r.palavrasPorFala} palavras por balão e ${r.novidadesPorFala} novidade(s) por fala.
${l('Ele domina (usa sozinho)', r.domina.slice(0, 25))}${l('Ele já viu ou usou com ajuda', r.conhece.slice(0, 20))}${l('Revisar se couber', c.revisar)}${c.erros.length ? `Erros dele para reexpor hoje (dê a chance de ele dizer certo): ${c.erros.map(e => `${e.natural.orig} (${e.natural.pt}; errou ${e.vezes}x: ${e.porque})`).join('; ')}\n` : ''}${c.unidade ? `Em foco (ensinar só se surgir a chance): ${c.unidade.titulo} — ${c.unidade.objetivo}. Alvos: ${c.unidade.alvos.join(', ')}\n` : ''}${c.missao ? `Agora: ${c.missao}\n` : ''}${rel.resumo ? `Resumo da relação: ${rel.resumo}\n` : ''}${lemb.length ? `Lembranças pertinentes (cite o id em "mencionadas" se usar; não precisa usar todas):\n${lemb.join('\n')}\n` : ''}${l('Seus improvisos anteriores (agora são fatos)', rel.improvisos)}${l('Assuntos de antes', rel.assuntos)}[fim do contexto]`
}

/** Esquema JSON da resposta (structured outputs). */
export const ESQUEMA_RESPOSTA = {
  type: 'object',
  additionalProperties: false,
  required: ['fala', 'sentido', 'entendeu', 'reformulacao', 'correcao', 'ensino', 'sugestoes', 'lembrar', 'mencionadas', 'cumpridas', 'apelido', 'improvisos', 'assunto', 'acao', 'item'],
  properties: {
    fala: { type: 'array', items: { $ref: '#/$defs/fala' } },
    sentido: { type: 'string' },
    entendeu: { type: 'boolean' },
    reformulacao: { type: 'array', items: { $ref: '#/$defs/fala' } },
    correcao: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['disse', 'natural', 'porque', 'tipo'], properties: { disse: { type: 'string' }, natural: { $ref: '#/$defs/fala' }, porque: { type: 'string' }, tipo: { type: 'string', enum: ['gramatica', 'vocabulario', 'escrita', 'registro', 'sentido'] } } },
    },
    ensino: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['orig', 'rom', 'pt', 'nota'], properties: { orig: { type: 'string' }, rom: { type: 'string' }, pt: { type: 'string' }, nota: { type: 'string' } } },
    },
    sugestoes: { type: 'array', items: { $ref: '#/$defs/fala' } },
    lembrar: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['tipo', 'texto', 'importancia', 'privada', 'quem', 'corrige'],
        properties: { tipo: { type: 'string', enum: ['contou', 'presenciou', 'prometeu'] }, texto: { type: 'string' }, importancia: { type: 'integer', enum: [1, 2, 3] }, privada: { type: 'boolean' }, quem: { type: 'string', enum: ['jogador', 'npc', ''] }, corrige: { type: 'string' } },
      },
    },
    mencionadas: { type: 'array', items: { type: 'string' } },
    cumpridas: { type: 'array', items: { type: 'string' } },
    apelido: { type: 'string' },
    improvisos: { type: 'array', items: { type: 'string' } },
    assunto: { type: 'string' },
    acao: { type: 'string', enum: ['nenhuma', 'oferecer_item', 'despedir'] },
    item: { type: 'string' },
  },
  $defs: {
    fala: { type: 'object', additionalProperties: false, required: ['orig', 'rom', 'pt'], properties: { orig: { type: 'string' }, rom: { type: 'string' }, pt: { type: 'string' } } },
  },
} as const
