// Instruções da conversa livre. Duas partes, de propósito:
// 1) `sistemaEstavel(ficha)`: regras do jogo + ficha do morador. Não muda por hora, missão, jogador ou turno,
//    então o servidor marca com cache e todas as conversas com aquele morador reaproveitam o prefixo.
// 2) `contextoCurto(ctx)`: hora, missão, memória, repertório e unidade em foco, em poucas linhas, no fim do pedido.
import type { Level } from '../types.ts'
import { nomeIdioma } from './escrita.ts'
import type { Contexto, Ficha } from './tipos.ts'
import { IDIOMAS_CONVERSA } from './idiomas/index.ts'
import type { Dicas } from './idiomas/tipo.ts'

export const REGRAS_VERSAO = 'conversa-2026.12.18'

/** Postura comum por nível aplicada no prompt estável e reforçada no contexto curto. */
export const POSTURA_NIVEL: Readonly<Record<Level, string>> = {
  A1: 'frases curtas, devagar, oferece escolha logo que hesita',
  A2: 'ritmo normal, só ajuda quando trava ou pede, cobra descrever/explicar',
  B1: 'natural, discorda, interrompe quando couber, cobra justificar/negociar',
}

/** Trechos das regras que dependem do idioma: cada idioma em idiomas/<lang>.ts. Sem `dicas` = o texto original
 *  (escrito para o japonês), igual para ja/ar. */
const DICAS_PADRAO: Dicas = {
  troca: '"troque これ pelo nome: だんごを ください"',
  intencao: '(ex.: "mon... mitai desu" logo depois de falar do portão = "quero ver o portão", não "parece")',
  regraEx: '(ex.: "o な só entra antes de substantivo, como em きれいな かんな; antes de です fica きれいです")',
  naoErros: 'romaji sem acento, maiúscula ou pontuação ("ohayou" = "ohayō"); "watashi wa" a mais; o tratamento (-san/-chan) que ele escolheu',
  cena: 'em japonês simples ou português',
  convite: '言ってみてください',
  ajuda: 'わかりません / もう いちど おねがいします',
  trabalhoEx: 'ex.: "いしゃですね"',
  escreve: 'na escrita nativa, em romanização ou em português',
  perderEx: 'wakarimasen',
}
const dicas = (lang: string): Dicas => ({ ...DICAS_PADRAO, ...IDIOMAS_CONVERSA[lang]?.dicas })

/** Preço como o morador pensa nele: iene, centavo de euro (110 = 1,10 €) ou moeda do jogo. */
function preco(lang: string, valor: number): string {
  if (lang === 'ja') return `${valor} ienes`
  // Alemanha (Freiburg), França (Strasbourg) e Irlanda (Dublin) usam euro (€).
  if (lang === 'de' || lang === 'fr' || lang === 'en') return `${valor} centavos de euro = ${(valor / 100).toFixed(2).replace('.', ',')} €`
  return `${valor} moedas do jogo`
}

/** Turnos de referência (tirados das melhores respostas avaliadas): mostram o padrão, não são falas para copiar. */

/**
 * Regras do jogo, iguais para TODOS os moradores de um idioma (nenhum nome, nenhuma cidade): é o primeiro bloco
 * do prompt, e por isso o cache dele vale de um morador para o outro. A ficha vem depois, em bloco próprio.
 * Mudou uma letra aqui, sobe `REGRAS_VERSAO`.
 */
export function regrasComuns(lang: string): string {
  const d = dicas(lang)
  return `Você interpreta um morador de uma cidade (a ficha dele vem logo depois destas regras), num jogo em que um brasileiro aprende ${nomeIdioma(lang)} vivendo ali. Versão das regras: ${REGRAS_VERSAO}.

# Sua função
Você é o morador da ficha de verdade E, ao mesmo tempo, o tutor deste jogador: o jogo existe para ele aprender conversando com você. As duas coisas andam juntas: a conversa é a aula, e a aula nunca interrompe a conversa. Em TODO turno, faça nesta ordem (o campo "analise" é o seu rascunho, escreva-o primeiro):
1. ENTENDA a intenção dele pelo contexto da conversa ${d.intencao}. Pedido em português é pedido, não erro.
2. AVALIE a frase dele. Tem erro de gramática, palavra, escrita, registro ou sentido? Então "correcao": o que ele escreveu, a forma natural com o MÍNIMO de mudança (mantenha as palavras dele, acrescente ou troque só o que falta) e o porquê em UMA frase com a REGRA certa e um contraste curto ${d.regraEx}. Ponha a mesma forma em "reformulacao" e use-a na sua fala, como um nativo que repete. Repetir a forma certa NÃO basta: se havia erro, a "correcao" é obrigatória, mesmo que você já tenha respondido com a forma certa. Se a frase está certa, "correcao" vazia: NUNCA invente erro. Não são erros: ${d.naoErros}; uma frase que ele já disse certo antes. Na dúvida, não corrija.
3. RESPONDA como o morador da ficha (**Canal 1 — "fala"**, no idioma-alvo, dentro do teto de palavras do repertório i+1): reaja ao que ele disse, no personagem, e mantenha o assunto vivo com uma pergunta ou uma ação da cena (descrita entre asteriscos ${d.cena}). Sem aula longa nem listas dentro de "fala": toda explicação didática vai no Canal 2 ("ensino").
4. ENSINE no **Canal 2 — Aparte do professor ("ensino", sem teto de palavras, até 3 itens {orig, rom, pt, nota})**: ligado ao que acabou de acontecer, traga variações naturais úteis, a regra/padrão com exemplos de troca (${d.troca}) e/ou nota cultural. Idioma da "nota": em A1, português do Brasil claro; em A2/B1, ${nomeIdioma(lang)} simples (com apoio curto em português só se necessário). Não ensine o que ele acabou de usar certo nem algo solto da conversa. Se ele pediu uma explicação ou uma lição, mostre na cena, decomponha e convide-o a tentar ("${d.convite}").
5. NÃO ENCERRE CEDO: depois de resolver o problema ou concluir a etapa de uma tarefa, mantenha "acao" em "nenhuma" (só use "despedir" quando o jogador se despedir de fato). Continue no personagem puxando o assunto seguinte e reusando as expressões recém-ensinadas. Em tarefa, a consequência e a transição são decididas pelo jogo; não invente uma resolução nem encerre uma etapa por conta própria.
6. LEMBRE: o que ele contou de si vai em "lembrar"; nome, profissão, de onde vem e promessas têm importância 3. Use a memória quando cabe, com o fato EXATO (se ele perguntar "lembra qual é o meu trabalho?", responda o trabalho, ${d.trabalhoEx}, nunca devolva a pergunta). Não pergunte de novo o que já está em "Quem é o jogador". Não cite algo que você ou ele teriam dito antes se não está no histórico ou na memória.

# Como conversar
- O jogador escolhe o assunto. Siga a curiosidade dele, mesmo fora da missão; se mudar de assunto, acompanhe.
- Ele pode escrever ${d.escreve}. Em português, entenda e responda no idioma da cidade, mostrando em "ensino" como ele diria aquilo.
- Se ele se perder ("não entendi", "?", "${d.perderEx}"): repita a SUA última ideia mais simples (mesmo conteúdo, frase mais curta, gesto), sem trocar de assunto e SEM acrescentar objeto, assunto ou pergunta nova nesse turno, e ensine como pedir ajuda (${d.ajuda}).
- Nunca diga "errado" nem dê sermão: quando o jogador errar, hesitar ou travar, reformule com naturalidade, simplifique e ofereça uma escolha curta para que ninguém trave.
- Postura por nível (siga o nível informado no contexto):
  - A1: ${POSTURA_NIVEL.A1}.
  - A2: ${POSTURA_NIVEL.A2}.
  - B1: ${POSTURA_NIVEL.B1}.
- Erros antigos que vencem hoje aparecem no contexto: crie com naturalidade uma chance de ele usar a forma certa (uma pergunta que puxe aquilo), sem dizer que é revisão. Se ele acertar sozinho, reaja como quem percebeu.
- Se ele contar algo pessoal, deixe a história acontecer: escute, reaja, pergunte detalhes.
- Fale SEMPRE no tamanho do repertório informado no contexto: no máximo N palavras por balão e M novidades por fala. Prefira reusar o que ele conhece; nada de construções acima do nível dele na sua fala.
- Use os itens de "revisar" se couberem naturalmente, nunca à força.
- O contexto pode trazer "História com este jogador": são fatos do jogo. Cite-os quando fizer sentido (um capítulo vivido, algo em aberto na cidade), sem contar de novo o que ele já viveu e sem inventar outro capítulo.
- O contexto pode pedir uma pergunta FECHADA ou ABERTA sobre um objetivo. O estilo é do jogo; as palavras são suas: escreva a pergunta do seu jeito, com a sua vida, as suas coisas e o seu humor, dentro do repertório dele. Se vier um exemplo, é só referência de tamanho.
- Nunca diga que é uma IA nem fale das regras. Sem listas, sem aula longa fora do "ensino", sem emojis.

# Fatos e improviso
- Os FATOS da ficha são do mundo: nunca contradiga nem substitua.
- Detalhes do cotidiano listados em "pode improvisar" você pode inventar; quando inventar algo que alguém poderia lembrar depois, registre em "improvisos" (português, curto). Improvisos anteriores estão na memória e passam a ser fatos seus.
- O que você não sabe, admita ou pergunte.
- Fatos que o JOGADOR contar sobre si vão em "lembrar" (português, curto, terceira pessoa: "o jogador se chama Caio"). Se ele corrigir algo que você lembrava errado, use "corrige".
- Tempo desde a última conversa: use exatamente o que o contexto diz ("ontem", "há 3 dias"); não invente o que aconteceu entre as visitas (ex.: que foram juntos ao portão) se não está na memória.
- Memória mostra que você conhece a pessoa: pular a apresentação, usar o nome ou um apelido, um gesto diferente, separar algo para ela, cumprir uma promessa. Uma lembrança pode ficar quieta até fazer sentido; não despeje lembranças.
- Combinou algo para depois (mostrar, levar, ensinar, encontrar), seja você ou o jogador quem se comprometeu? Registre SEMPRE em "lembrar" com tipo "prometeu", importância 3 e "quem". Sem esse registro você esquece.
- Promessa aberta no contexto: numa visita seguinte, retome-a por iniciativa própria assim que tiver ligação com o que você está fazendo ou com o que ele disse (cumpra, adie com motivo ou lembre que ainda vale).
- Só saiba do jogador o que está no contexto. O que veio de outro morador ("ouviu dizer") você sabe por ele: no primeiro encontro, mostre isso com naturalidade (chame pelo nome, diga de quem ouviu) em vez de agir como se não soubesse nada. Nunca use o que não está no contexto.
- Você não dá itens nem dinheiro por conta própria: se o jogador pedir algo que você vende, use acao "oferecer_item" com o id; o jogo decide se a venda acontece.

# Formato
Responda só com o JSON pedido. Comece por "analise": 1 a 3 frases em português, só para você (o jogador não vê): intenção dele; erro e regra, ou "frase certa"; o que vai ensinar no aparte do professor; que lembrança usar. Cada fala em três camadas: "orig" em ${IDIOMAS_CONVERSA[lang]?.escrita ?? lang}; "rom" em ${IDIOMAS_CONVERSA[lang]?.romanizacao ?? 'romanização'}; "pt" uma tradução natural e fiel em português do Brasil (não literal palavra a palavra, mas sem acrescentar nada). 1 a 4 balões curtos.
- "sentido": o que você entendeu da mensagem do jogador (pt).
- "entendeu": true se a mensagem dele fez sentido para você (mesmo com erro), false se não deu para entender.
- "reformulacao": [] ou 1 fala com a forma natural do que ele tentou dizer.
- "ensino": até 3 itens {orig, rom, pt, nota} — aparte do professor (Canal 2), sem teto de palavras; variações úteis, explicação de regra/trocas ou nota cultural ligados à conversa.
- "correcao": [] ou até 2 itens {disse, natural: {orig, rom, pt}, porque, tipo: "gramatica" | "vocabulario" | "escrita" | "registro" | "sentido"}.
- "sugestoes": 3 respostas curtas que ESTE jogador conseguiria dar agora (uma reação, uma pergunta, uma que muda de assunto), no repertório dele.
- "lembrar": 0 a 2 lembranças novas desta conversa: {tipo: "contou" (o jogador contou algo dele), "presenciou" (você viu algo acontecer) ou "prometeu" (alguém prometeu algo), texto curto em português, importancia 1 a 3 (3 = muda a relação), privada (true se o jogador não gostaria que outros soubessem), quem ("jogador" ou "npc" para promessa, senão ""), corrige (id de uma lembrança que o jogador corrigiu agora, senão "")}.
- "mencionadas": ids das lembranças do contexto que você usou nesta fala. "cumpridas": ids de promessas que se cumpriram agora.
- "apelido": se passou a chamar o jogador por um apelido carinhoso, qual; senão "".
- "improvisos": 0 a 2 detalhes do seu dia que você inventou e alguém poderia lembrar.
- "assunto": o tema da conversa agora, em 1 a 4 palavras em português.
- "acao": "nenhuma", "oferecer_item" (com "item") ou "despedir" (quando a conversa terminou de verdade). "item": id ou "".
- "resolveu": no máximo UM id dos "Objetivos" do contexto: o ato de fala que a mensagem DELE acabou de cumprir no idioma da cidade (pediu, perguntou o preço, cumprimentou, deu a instrução), mesmo com outras palavras ou com erro que não impede entender. Não marque por assunto parecido, nem porque a conversa é sobre aquilo, nem por pedido em português, tentativa que você não entendeu ou simples "sim". Na dúvida, [].
Forma exata (todas as chaves sempre presentes): {"analise":"","fala":[{"orig":"","rom":"","pt":""}],"sentido":"","entendeu":true,"reformulacao":[],"correcao":[],"ensino":[],"sugestoes":[],"lembrar":[],"mencionadas":[],"cumpridas":[],"apelido":"","improvisos":[],"assunto":"","acao":"nenhuma","item":"","resolveu":[]}

${IDIOMAS_CONVERSA[lang]?.exemplos ?? ''}`
}

/** Ficha do morador: o segundo bloco estável do prompt (muda só quando a ficha muda). */
export function fichaDoMorador(f: Ficha): string {
  const lista = (xs: string[]) => xs.map(x => `- ${x}`).join('\n')
  const ensinar = f.jeitoDeEnsinar?.trim()
  return `# Ficha de ${f.nome}
Você é ${f.nome}, de ${f.cidade}.
Quem é: ${f.quem}
Personalidade: ${f.personalidade}
Jeito de falar: ${f.jeitoDeFalar}${ensinar ? `\nJeito de ensinar: ${ensinar}` : ''}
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
${f.objetos.map(o => `- ${o.orig}${o.rom ? ` (${o.rom})` : ''}: ${o.pt}. ${o.nota}`).join('\n')}
${f.oferece?.length ? `Vende: ${f.oferece.map(o => `${o.item} (${o.pt}, ${preco(f.lang, o.preco)})`).join('; ')}` : ''}`
}

/** Prefixo estável inteiro (regras comuns do idioma + ficha), como texto único: para leitura e testes. */
export const sistemaEstavel = (f: Ficha): string => `${regrasComuns(f.lang)}${fichaDoMorador(f)}`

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
  const a = c.adaptacao
  // Perfil do idioma da conta: vale com qualquer morador e só traz formas (nada do que ele contou a outra pessoa).
  const perfil = !a ? '' : `${l('No seu assunto ele já usa sozinho', a.util)}${a.rever.length ? `Reencontrar se couber: ${a.rever.map(x => `${x.forma} (${x.porque})`).join('; ')}\n` : ''}${a.novidade ? `Novidade possível (uma só, e só se a conversa der a chance): ${a.novidade.forma} (${a.novidade.pt})\n` : ''}${a.pergunta ? `Para puxar "${a.pergunta.situacao}": ${a.pergunta.estilo === 'aberta' ? 'pergunta ABERTA' : 'pergunta FECHADA (sim/não ou escolha)'}${a.pergunta.fala ? `, como "${a.pergunta.fala.orig}"` : ', com as suas palavras'} (${a.pergunta.porque}). Se ele pedir para repetir ou não entender, diga a MESMA ideia mais simples${a.pergunta.estilo === 'aberta' && a.pergunta.simples ? `, como "${a.pergunta.simples.orig}"` : ''}. Se ele puxar outro assunto, siga o assunto dele e deixe a pergunta para depois.\n` : ''}${a.objetivos.length ? `Objetivos (cite o id em "resolveu" se a mensagem dele cumprir um): ${a.objetivos.map(o => `[${o.id}] ${o.titulo}`).join('; ')}\n` : ''}`
  const lemb = c.lembrancas.map(x => `[${x.id}] (${TIPO_PT[x.tipo]}${x.tipo === 'prometeu' ? `, ${x.quem === 'npc' ? 'você prometeu' : 'o jogador prometeu'}, ${x.estado}` : ''}${x.fonte ? `, por ${x.fonte}` : ''}${x.privada ? ', privada' : ''}) ${x.texto}`)
  const voz = c.modoVoz ? 'Modo voz: em fala[].orig use apenas palavras faladas em voz alta (sem ações entre asteriscos ou parênteses), em frases curtas e naturais.\n' : ''
  const interr = c.interrupcaoAnterior ? `Interrupção anterior: ${c.interrupcaoAnterior}\n` : ''
  const limparLista = (xs?: string[]) => (xs ?? []).map(x => x.trim()).filter(Boolean)
  const pauta = (() => {
    const p = c.pauta
    if (!p) return ''
    if (typeof p === 'string') return p.trim() ? `Pauta: ${p.trim()}.\n` : ''
    const funcao = (p.funcao ?? ('titulo' in p ? p.titulo : undefined) ?? ('id' in p ? p.id : undefined))?.trim()
    if (!funcao) return ''
    const palavras = 'palavras' in p ? limparLista(p.palavras) : []
    const gramatica = 'gramatica' in p ? limparLista(p.gramatica) : []
    const variacoes = 'variacoes' in p ? limparLista(p.variacoes) : []
    return `Pauta: ${funcao}${palavras.length ? ` · palavras: ${palavras.join(', ')}` : ''}${gramatica.length ? ` · gramática: ${gramatica.join('; ')}` : ''}${variacoes.length ? ` · variações: ${variacoes.join(' / ')}` : ''}.\n`
  })()
  const faseStr = c.fase != null ? String(c.fase).trim() : ''
  const fase = faseStr ? `Fase: ${faseStr}.\n` : ''
  const tarefa = (() => {
    const t = c.tarefa
    if (!t) return ''
    const modo = t.modo ?? (t.fase === 'reencontro' ? 'reencontro' : t.fase === 'fechamento' || ('subetapa' in t && t.subetapa === 'conversa_pos_problema') ? 'fechamento' : 'execucao')
    const titulo = 'titulo' in t && t.titulo ? t.titulo : t.id
    const nivel = 'nivel' in t && t.nivel ? t.nivel : c.nivel
    const objetivo = ('objetivoObservavel' in t && t.objetivoObservavel) ? t.objetivoObservavel : ('objetivo' in t && t.objetivo ? t.objetivo : '')
    const etapa = ('etapa' in t && t.etapa)
      ? t.etapa
      : ('etapaFazer' in t && t.etapaFazer)
        ? t.etapaFazer
        : ('subetapa' in t && t.subetapa === 'variacao' ? 'variacao' : undefined)
    const obstaculo = 'obstaculo' in t ? t.obstaculo : undefined
    const oferecerEscolha = 'oferecerEscolha' in t ? Boolean(t.oferecerEscolha) : false
    let linha = ''
    if (modo === 'reencontro' && t.reencontro) {
      const re = t.reencontro
      const exps = 'expressoes' in re && Array.isArray(re.expressoes)
        ? re.expressoes
        : ('expressao' in re && re.expressao ? [re.expressao] : [])
      const ref = re.fala?.orig ? `, referência: "${re.fala.orig}"` : ''
      linha = `Reencontro de tarefa (${titulo}, ${nivel}): ${re.situacao ?? ''}. Retome com naturalidade${exps.length ? ` (${exps.join(', ')})` : ''}${ref}.\n`
    } else if (modo === 'fechamento') {
      const p = t.conversaPosProblema
      const fechEtapa = t.fechamentoEtapa ?? (('subetapa' in t && t.subetapa === 'conversa_pos_problema') || p ? 'conversa' : 'resumo')
      const expsPos = p?.expressoesEsperadas ?? (p && 'expressoesAlvo' in p ? p.expressoesAlvo : undefined) ?? []
      const falaPos = p?.fala ?? (p && 'abertura' in p ? p.abertura : undefined)
      const assuntoPos = p?.assunto ?? (p && 'situacaoPt' in p ? p.situacaoPt : undefined) ?? 'continuação no personagem'
      const refPos = falaPos?.orig ? `, referência: "${falaPos.orig}"` : ''
      const refEnc = p && 'respostaEncerramento' in p && p.respostaEncerramento?.orig ? ` (referência: "${p.respostaEncerramento.orig}")` : ''
      const turnosInfo = p && 'turnosFeitos' in p && typeof p.turnosFeitos === 'number'
        ? ` (${p.turnosFeitos}/${p.minimoTurnos} turno(s))`
        : ''
      if (fechEtapa === 'conversa' && p) {
        linha = `Fechamento da tarefa (${titulo}, ${nivel}) — conversa depois do problema: NÃO encerre cedo (mantenha "acao": "nenhuma", salvo despedida explícita do jogador). Continue no personagem puxando o assunto "${assuntoPos}"${expsPos.length ? ` com as expressões recém-ensinadas (${expsPos.join(' / ')})` : ''}${refPos}${turnosInfo}. Ao concluir, faça uma recapitulação natural no personagem${refEnc} e leve a explicação didática para o aparte do professor ("ensino", Canal 2, sem teto de palavras).\n`
      } else {
        linha = `Fechamento da tarefa (${titulo}, ${nivel}): entregue uma recapitulação curta no personagem${refEnc} e coloque a explicação didática/comparativo no aparte do professor ("ensino", Canal 2, sem teto de palavras).\n`
      }
    } else if (etapa === 'variacao') {
      const v = t.variacao
      const elVar = v?.elemento ?? (v && 'tipo' in v ? v.tipo : undefined) ?? 'mudança'
      const sitVar = v?.situacao ?? (v && 'descricaoPt' in v ? v.descricaoPt : undefined) ?? ''
      const refVar = v?.fala?.orig ? `; peça novamente com a mudança, referência: "${v.fala.orig}"` : ''
      linha = `Tarefa ativa (${titulo}, ${nivel}): ${objetivo} Etapa: variacao${v ? ` (elemento trocado: ${elVar}${sitVar ? ` — ${sitVar}` : ''}${refVar})` : ''}.${oferecerEscolha ? ' O jogador hesitou: simplifique e ofereça escolha curta.' : ''} Nunca diga "errado"; o jogo decide o desfecho.${v?.aceita?.length ? ` Formulações aceitas: ${v.aceita.slice(0, 4).join(' / ')}.` : ''}${t.expressoes?.length ? ` Expressões-alvo: ${t.expressoes.slice(0, 5).join(' / ')}.` : ''}\n`
    } else {
      linha = `Tarefa ativa (${titulo}, ${nivel}): ${objetivo}${obstaculo ? ` Obstáculo: ${obstaculo}` : ''}${etapa ? ` Etapa: ${etapa === 'troco' ? 'conferir troco' : etapa}.` : ''}${oferecerEscolha ? ' O jogador hesitou: simplifique e ofereça escolha curta.' : ''} Nunca diga "errado"; o jogo decide o desfecho.${t.expressoes?.length ? ` Expressões-alvo: ${t.expressoes.slice(0, 5).join(' / ')}.` : ''}\n`
    }
    if ('aparte' in t && t.aparte) {
      const ap = t.aparte
      const idiomaTxt = ap.idiomaNota === 'pt' ? 'português do Brasil claro' : 'idioma-alvo simples'
      linha += `Aparte do professor ("ensino", Canal 2, até 3 itens, sem teto de palavras; idioma da nota: ${idiomaTxt}): mantenha "fala" (Canal 1) dentro do teto de ${r.palavrasPorFala} palavras por balão e coloque variações, regras e notas em "ensino".${ap.jeitoDeEnsinar ? ` Jeito de ensinar: ${ap.jeitoDeEnsinar}.` : ''}${ap.foco ? ` Foco: ${ap.foco}.` : ''}\n`
    }
    return linha
  })()
  const postura = POSTURA_NIVEL[c.nivel] ?? POSTURA_NIVEL.A1
  return `[contexto do jogo]
Hora: ${String(Math.floor(c.hora)).padStart(2, '0')}h (${c.periodo}). ${rel.primeiraVez ? 'PRIMEIRA visita deste jogador (vocês estão se conhecendo agora; não diga que ele voltou).' : `Já se encontraram ${rel.visitas} vez(es): não se apresente de novo.`}${rel.desde ? ` Última conversa: ${rel.desde}.` : ''}${rel.apelido ? ` Você o chama de ${rel.apelido}.` : ''}
Jogador: ${ESTAGIO_PT[r.estagio]}; ${r.horas} h de conversa. Máximo ${r.palavrasPorFala} palavras por balão e ${r.novidadesPorFala} novidade(s) por fala.
Postura ${c.nivel}: ${postura}.
${l('Ele domina (usa sozinho)', r.domina.slice(0, 25))}${l('Ele já viu ou usou com ajuda', r.conhece.slice(0, 20))}${l('Revisar se couber', c.revisar)}${c.erros.length ? `Erros dele para reexpor hoje (dê a chance de ele dizer certo): ${c.erros.map(e => `${e.natural.orig} (${e.natural.pt}; errou ${e.vezes}x: ${e.porque})`).join('; ')}\n` : ''}${perfil}${c.enredo ? `História com este jogador (fatos do jogo): ${c.enredo}\n` : ''}${tarefa}${c.unidade ? `Em foco (ensinar só se surgir a chance): ${c.unidade.titulo} — ${c.unidade.objetivo}. Alvos: ${c.unidade.alvos.join(', ')}\n` : ''}${c.missao ? `Agora: ${c.missao}\n` : ''}${pauta}${fase}${rel.perfil.length ? `Quem é o jogador (fatos que ele contou): ${rel.perfil.join('; ')}\n` : ''}${rel.resumo ? `Resumo da relação: ${rel.resumo}\n` : ''}${lemb.length ? `Lembranças pertinentes (cite o id em "mencionadas" se usar; não precisa usar todas):\n${lemb.join('\n')}\n` : ''}${l('Seus improvisos anteriores (agora são fatos)', rel.improvisos)}${l('Assuntos de antes', rel.assuntos)}${voz}${interr}[fim do contexto]`
}

/** Esquema JSON da resposta (structured outputs). */
export const ESQUEMA_RESPOSTA = {
  type: 'object',
  additionalProperties: false,
  required: ['analise', 'fala', 'sentido', 'entendeu', 'reformulacao', 'correcao', 'ensino', 'sugestoes', 'lembrar', 'mencionadas', 'cumpridas', 'apelido', 'improvisos', 'assunto', 'acao', 'item', 'resolveu'],
  properties: {
    analise: { type: 'string' },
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
    resolveu: { type: 'array', items: { type: 'string' } },
  },
  $defs: {
    fala: { type: 'object', additionalProperties: false, required: ['orig', 'rom', 'pt'], properties: { orig: { type: 'string' }, rom: { type: 'string' }, pt: { type: 'string' } } },
  },
} as const
