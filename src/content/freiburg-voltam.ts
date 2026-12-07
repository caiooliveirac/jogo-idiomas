// Palavras que voltam (`rev:`) e ecos rotativos dos moradores de Freiburg nos três níveis (A1/A2/B1).
// Só dados puros (T-06): mesclado nos nós repetíveis existentes em `freiburg.ts`, sem reescrever falas antigas.
// Cada linha/escolha só entra nos níveis em que a palavra-alvo já faz parte do nível (nunca cria semente nova).
// Em cada visita, os ecos usam combinações mutuamente exclusivas de dia/semana/período ou flags de história,
// mostrando no máximo 1–2 falas curtas extras por conversa.
import type { Choice, FlagCond, Level, Line, Speaker } from '../core/types.ts'

export interface Acrescimo {
  lines: Line[]
  choices?: Choice[]
}

type NivelFala = Partial<Record<Level, [de: string, pt: string]>>
type NivelEscolha = Partial<Record<Level, {
  de: string
  pt: string
  producoes: string[]
  reply: [de: string, pt: string]
}>>

function fala(n: Level, who: Speaker, cond: FlagCond, t: NivelFala): Line[] {
  const par = t[n]
  return par ? [{ who, if: cond, de: par[0], pt: par[1] }] : []
}

function escolha(n: Level, who: Speaker, cond: FlagCond, e: NivelEscolha): Choice[] {
  const item = e[n]
  if (!item) return []
  return [{
    de: item.de,
    pt: item.pt,
    if: cond,
    ok: true,
    info: true,
    producoes: item.producoes,
    reply: [{ who, de: item.reply[0], pt: item.reply[1] }],
  }]
}

function montar(n: Level): Record<string, Acrescimo> {
  const L = (who: Speaker, cond: FlagCond, t: NivelFala) => fala(n, who, cond, t)
  const C = (who: Speaker, cond: FlagCond, e: NivelEscolha) => escolha(n, who, cond, e)

  // ── 1. Frau Hug (`hug_dia`) ──────────────────────────────────────────────────────────────────────────────
  // Cuidado: em segunda 9h sem flags nem rev: (`rev.test.ts`), nenhuma fala ativa pode conter Tüte ou Brot.
  const hug_dia: Acrescimo = {
    lines: [
      // Falas `rev:` (palavras-alvo que voltam na boca da padeira)
      ...L('hug', 'rev:brezel', {
        A1: ['Die Brezel ist heute ganz frisch!', 'O pretzel hoje está bem fresquinho!'],
        A2: ['Die frischen Brezeln sind gerade fertig und noch warm.', 'Os pretzels frescos acabaram de ficar prontos e ainda estão quentes.'],
        B1: ['Die Brezeln sind gerade erst aus dem Ofen gekommen, noch richtig warm.', 'Os pretzels acabaram de sair do forno, ainda bem quentinhos.'],
      }),
      ...L('hug', 'rev:bäckerei', {
        A1: ['Unsere Bäckerei ist schon früh voll!', 'Nossa padaria já fica cheia cedo!'],
        A2: ['Heute war in der Bäckerei schon ab sieben viel los.', 'Hoje a padaria já estava bem movimentada desde as sete.'],
        B1: ['In meiner Bäckerei riecht es morgens immer zuerst nach frischem Brot.', 'Na minha padaria, de manhã sempre cheira primeiro a pão fresco.'],
      }),
      ...L('hug', 'rev:nusszopf', {
        A1: ['Heute gibt es wieder Nusszopf!', 'Hoje tem trança de nozes de novo!'],
        A2: ['Für den Kaffee am Nachmittag habe ich frischen Nusszopf da.', 'Para o café da tarde eu tenho trança de nozes fresquinha.'],
        B1: ['Wenn Sie später Besuch haben: Ein Stück Nusszopf passt immer zum Kaffee.', 'Se receber visita mais tarde: um pedaço de Nusszopf combina sempre com café.'],
      }),
      ...L('hug', 'rev:enkelin', {
        A1: ['Meine Enkelin Lena kommt bald vorbei.', 'Minha neta Lena passa aqui logo.'],
        A2: ['Meine Enkelin Lena hat mir heute früh schon geholfen.', 'Minha neta Lena já me ajudou hoje bem cedo.'],
        B1: ['Meine Enkelin Lena fragt fast jeden Tag, ob Sie schon da waren.', 'Minha neta Lena pergunta quase todo dia se você já passou aqui.'],
      }),
      ...L('hug', 'rev:oma', {
        A1: ['Meine Oma war auch immer hier.', 'Minha avó também estava sempre aqui.'],
        A2: ['Schon meine Oma stand hier jeden Morgen.', 'Já a minha avó ficava aqui toda manhã.'],
        B1: ['Schon meine Oma hat dieses Rezept für unsere Bäckerei geschrieben.', 'Já a minha avó escreveu esta receita para a nossa padaria.'],
      }),
      ...L('hug', 'rev:bäcker', {
        A1: ['Ein guter Bäcker steht früh auf!', 'Um bom padeiro acorda cedo!'],
        A2: ['Ein guter Bäcker steht jeden Morgen schon vor fünf Uhr auf.', 'Um bom padeiro acorda toda manhã já antes das cinco.'],
        B1: ['Als Bäcker steht man jeden Morgen um vier Uhr auf, auch im Winter.', 'Como padeiro a gente acorda todo dia às quatro da manhã, até no inverno.'],
      }),
      ...L('hug', 'rev:laugenstange', {
        B1: ['Die Laugenstangen sind heute besonders frisch und warm, wollen Sie eine probieren?', 'As Laugenstangen hoje estão especialmente frescas e quentes, quer provar uma?'],
      }),
      ...L('hug', 'rev:beutel', {
        B1: ['Haben Sie heute Ihren eigenen Beutel dabei, oder brauchen Sie Papier?', 'Você trouxe a sua própria sacola hoje, ou precisa de papel?'],
      }),
      ...L('hug', 'rev:duzen', {
        A1: ['Gute Nachbarn duzen sich hier oft.', 'Bons vizinhos se tratam por "du" aqui com frequência.'],
        A2: ['Hier am Platz duzen sich viele Nachbarn schon lange.', 'Aqui na praça muitos vizinhos já se tratam por "du" há tempos.'],
        B1: ['In Freiburg duzen sich gute Nachbarn oft erst nach ein paar Wochen.', 'Em Freiburg bons vizinhos muitas vezes só passam a se tratar por "du" depois de algumas semanas.'],
      }),
      ...L('hug', 'rev:süß', {
        A2: ['Soll es heute mal etwas Süßes zum Kaffee sein?', 'Hoje vai ser algo doce para o café?'],
        B1: ['Am Nachmittag fragen fast alle Kunden nach etwas Süßem zum Tee.', 'À tarde quase todos os clientes pedem algo doce para o chá.'],
      }),
      ...L('hug', 'rev:danke', {
        A1: ['Danke für Ihren Besuch heute!', 'Obrigada pela sua visita hoje!'],
        A2: ['Danke, dass Sie fast jeden Tag bei mir sind!', 'Obrigada por passar aqui quase todo dia!'],
        B1: ['Danke, dass Sie immer so freundlich sind, das macht den Morgen schön.', 'Obrigada por ser sempre tão gentil, isso deixa a manhã mais bonita.'],
      }),
      ...L('hug', 'rev:morgen', {
        A1: ['Kommen Sie morgen wieder her?', 'Você volta aqui amanhã?'],
        A2: ['Morgen früh mache ich wieder besonders früh auf.', 'Amanhã cedo vou abrir especialmente cedo de novo.'],
        B1: ['Morgen bekommen wir neue Ware, dann riecht der ganze Platz danach.', 'Amanhã recebemos mercadoria nova, e a praça inteira vai ficar com o cheiro.'],
      }),
      // Ecos de história na voz da Frau Hug (exigem flags de progresso e semanas distintas: no máximo 1 por visita)
      ...L('hug', ['pao:gemessen', 'semana:0'], {
        A1: ['Das Maß stimmt! Herr Doktor hatte recht.', 'A medida está certa! O senhor doutor tinha razão.'],
        A2: ['Seit der Doktor das Maß geprüft hat, ist hier wieder Ruhe.', 'Desde que o doutor conferiu a medida, voltou a paz por aqui.'],
        B1: ['Seit der Doktor das alte Maß geprüft hat, spricht niemand mehr über kleine Brezeln.', 'Desde que o doutor conferiu a medida antiga, ninguém mais fala de pretzels pequenos.'],
      }),
      ...L('hug', ['pao:aufgeklaert', 'semana:1'], {
        A1: ['Im Archiv gibt es alte Bilder.', 'No arquivo há imagens antigas.'],
        A2: ['Der Doktor hat im Archiv noch ein Bild von meiner Oma gefunden.', 'O doutor achou no arquivo mais uma foto da minha avó.'],
        B1: ['Der Doktor hat im Archiv sogar eine alte Rechnung aus unserer Bäckerei gefunden.', 'O doutor achou no arquivo até uma conta antiga da nossa padaria.'],
      }),
      ...L('hug', ['boot:fertig', 'semana:3'], {
        A1: ['Ihr Boot ist fertig! Sehr schön!', 'Seu barco está pronto! Muito bonito!'],
        A2: ['Opa Vogt sagt, Ihr Boot aus der Werkstatt ist super geworden.', 'O vovô Vogt diz que o seu barco da oficina ficou ótimo.'],
        B1: ['Opa Vogt hat mir erzählt, dass Ihr Boot aus der Werkstatt richtig gut geworden ist.', 'O vovô Vogt me contou que o seu barco da oficina ficou muito bem feito.'],
      }),
    ],
    choices: [
      ...C('hug', 'rev:enkelin', {
        A1: {
          de: 'Wie geht es Ihrer Enkelin?', pt: 'Como vai a sua neta?',
          producoes: ['Wie geht es deiner Enkelin?', 'Ist Ihre Enkelin da?'],
          reply: ['Gut! Meine Enkelin lernt viel.', 'Bem! Minha neta estuda bastante.'],
        },
        A2: {
          de: 'Wie geht es Ihrer Enkelin Lena?', pt: 'Como vai a sua neta Lena?',
          producoes: ['Wie geht es deiner Enkelin?', 'Kommt Ihre Enkelin heute?'],
          reply: ['Sehr gut! Meine Enkelin kommt heute Nachmittag zu mir.', 'Muito bem! Minha neta vem me ver hoje à tarde.'],
        },
        B1: {
          de: 'Wie geht es Ihrer Enkelin Lena denn heute?', pt: 'Como vai a sua neta Lena hoje?',
          producoes: ['Wie geht es deiner Enkelin?', 'Ist Ihre Enkelin heute an der Uni?'],
          reply: ['Ihr geht es gut, danke! Meine Enkelin schaut heute Abend kurz vorbei.', 'Ela está bem, obrigada! Minha neta passa rapidinho hoje à noite.'],
        },
      }),
      ...C('hug', 'rev:oma', {
        A1: {
          de: 'War Ihre Oma auch hier?', pt: 'Sua avó também ficava aqui?',
          producoes: ['War deine Oma hier?', 'Hatte Ihre Oma die Bäckerei?'],
          reply: ['Ja, meine Oma hat hier alles angefangen.', 'Sim, minha avó começou tudo aqui.'],
        },
        A2: {
          de: 'Hat Ihre Oma diese Bäckerei eröffnet?', pt: 'Sua avó abriu esta padaria?',
          producoes: ['War das die Bäckerei Ihrer Oma?', 'Hat deine Oma hier gebacken?'],
          reply: ['Ja, meine Oma hat diese Bäckerei vor vielen Jahren eröffnet.', 'Sim, minha avó abriu esta padaria há muitos anos.'],
        },
        B1: {
          de: 'Hat Ihre Oma diese Bäckerei damals aufgebaut?', pt: 'Sua avó montou esta padaria naquela época?',
          producoes: ['Hatte Ihre Oma diese Bäckerei?', 'Hat Ihre Oma das Rezept geschrieben?'],
          reply: ['Ja, meine Oma war hier bekannt, alle kauften bei ihr.', 'Sim, minha avó era conhecida aqui, todo mundo comprava com ela.'],
        },
      }),
      ...C('hug', 'rev:duzen', {
        A1: {
          de: 'Duzen sich Freunde hier?', pt: 'Amigos se tratam por "du" aqui?',
          producoes: ['Können wir uns duzen?', 'Duzen sich alle hier?'],
          reply: ['Ja, unter Freunden duzen wir uns!', 'Sim, entre amigos nos tratamos por "du"!'],
        },
        A2: {
          de: 'Duzen sich hier viele Leute?', pt: 'Muita gente se trata por "du" aqui?',
          producoes: ['Kann man sich hier duzen?', 'Duzen wir uns?'],
          reply: ['Unter Freunden ja, da duzen wir uns gern.', 'Entre amigos sim, a gente gosta de se tratar por "du".'],
        },
        B1: {
          de: 'Ab wann darf man sich hier eigentlich duzen?', pt: 'A partir de quando se pode usar "du" aqui, afinal?',
          producoes: ['Wann darf man sich duzen?', 'Duzen sich die Nachbarn hier?'],
          reply: ['Meistens schlägt die ältere Person vor, dass man sich duzen kann.', 'Em geral a pessoa mais velha propõe que passem a se tratar por "du".'],
        },
      }),
      ...C('hug', 'rev:süß', {
        A2: {
          de: 'Haben Sie heute etwas Süßes?', pt: 'A senhora tem algo doce hoje?',
          producoes: ['Ich möchte etwas Süßes.', 'Gibt es etwas Süßes?'],
          reply: ['Ja, der Nusszopf ist heute wunderbar süß!', 'Sim, a trança de nozes hoje está maravilhosamente doce!'],
        },
        B1: {
          de: 'Was haben Sie heute Süßes im Angebot?', pt: 'O que a senhora tem de doce hoje?',
          producoes: ['Ich hätte gern etwas Süßes.', 'Gibt es heute etwas Süßes?'],
          reply: ['Der Nusszopf ist süß und weich, genau richtig für den Nachmittag.', 'A trança de nozes é doce e macia, perfeita para a tarde.'],
        },
      }),
    ],
  }

  // ── 2. Frau Yilmaz (`yilmaz_dia`) ────────────────────────────────────────────────────────────────────────
  const yilmaz_dia: Acrescimo = {
    lines: [
      ...L('yilmaz', 'rev:apfel', {
        A1: ['Die Äpfel sind heute schön rot!', 'As maçãs hoje estão bem vermelhas!'],
        A2: ['Schauen Sie mal, die roten Äpfel sind ganz frisch vom Hof.', 'Olhe só, as maçãs vermelhas vieram fresquinhas da fazenda.'],
        B1: ['Diese roten Äpfel kommen direkt vom Hof, sie schmecken heute besonders gut.', 'Estas maçãs vermelhas vêm direto da fazenda, hoje estão especialmente gostosas.'],
      }),
      ...L('yilmaz', 'rev:birne', {
        A1: ['Eine Birne ist gut am Morgen!', 'Uma pera vai bem de manhã!'],
        A2: ['Möchten Sie heute auch eine frische Birne probieren?', 'Quer provar também uma pera fresca hoje?'],
        B1: ['Wenn Sie frisches Obst mögen, nehmen Sie heute unbedingt eine Birne mit.', 'Se você gosta de fruta fresca, leve sem falta uma pera hoje.'],
      }),
      ...L('yilmaz', 'rev:traube', {
        A1: ['Heute habe ich auch Trauben da!', 'Hoje também tenho uvas aqui!'],
        A2: ['Schauen Sie, frische Trauben aus der Region habe ich auch.', 'Olhe, também tenho uvas frescas da região.'],
        B1: ['Die Trauben aus dem Süden sind diese Woche endlich reif und ganz frisch.', 'As uvas do sul finalmente amadureceram esta semana e estão bem frescas.'],
      }),
      ...L('yilmaz', 'rev:markt', {
        A1: ['Der Markt ist heute sehr voll!', 'A feira hoje está bem cheia!'],
        A2: ['Heute Morgen ist auf dem Markt richtig viel los.', 'Hoje de manhã a feira está bem movimentada.'],
        B1: ['Auf dem Markt kennt man nach ein paar Wochen fast jedes Gesicht.', 'Na feira, depois de algumas semanas, a gente já conhece quase todo rosto.'],
      }),
      ...L('yilmaz', 'rev:nebenan', {
        A1: ['Herr Meier arbeitet gleich nebenan.', 'O Herr Meier trabalha logo ao lado.'],
        A2: ['Herr Meier verkauft seinen Käse gleich nebenan an seinem Stand.', 'O Herr Meier vende o queijo dele logo ao lado, na banca dele.'],
        B1: ['Falls Sie Käse suchen: Herr Meier steht wie immer gleich nebenan.', 'Se estiver procurando queijo: o Herr Meier está como sempre logo ao lado.'],
      }),
      ...L('yilmaz', 'rev:zwanzig', {
        A1: ['Zwei Äpfel kosten einen Euro zwanzig.', 'Duas maçãs custam um euro e vinte.'],
        A2: ['Für zwei Stück macht das wie immer einen Euro zwanzig.', 'Por duas unidades dá um euro e vinte, como sempre.'],
        B1: ['Zwei Äpfel machen genau einen Euro zwanzig, das bleibt bei mir immer gleich.', 'Duas maçãs dão exatamente um euro e vinte, comigo o preço não muda.'],
      }),
      ...L('yilmaz', 'rev:saft', {
        A1: ['Aus den Äpfeln macht man Saft!', 'Das maçãs se faz suco!'],
        A2: ['Aus diesen Äpfeln machen wir am Wochenende frischen Saft.', 'Com estas maçãs fazemos suco fresco no fim de semana.'],
        B1: ['Wenn Äpfel zu weich werden, machen wir daraus einfach einen guten Saft.', 'Quando as maçãs ficam macias demais, simplesmente fazemos um bom suco com elas.'],
      }),
      // Ecos rotativos (seg–sáb × par/ímpar: no máximo 1 fala extra por visita)
      ...L('yilmaz', ['dia:seg', 'semana:par'], {
        A1: ['Brauchen Sie heute eine Tüte?', 'Você precisa de um saquinho hoje?'],
        A2: ['Soll ich die Früchte in eine Tüte legen?', 'Quer que eu coloque as frutas num saquinho?'],
        B1: ['Brauchen Sie eine Tüte für das Obst, oder reicht Ihre Tasche?', 'Precisa de um saquinho para as frutas, ou a sua bolsa dá conta?'],
      }),
      ...L('yilmaz', ['dia:seg', 'semana:impar'], {
        A1: ['Da drüben ist die Bäckerei!', 'Logo ali do outro lado fica a padaria!'],
        A2: ['Da drüben vor der Bäckerei warten schon viele Leute.', 'Ali do outro lado, diante da padaria, já há muita gente esperando.'],
        B1: ['Schauen Sie mal da drüben vor der Bäckerei, da stehen die Leute schon Schlange.', 'Olhe ali do outro lado diante da padaria, as pessoas já estão na fila.'],
      }),
      ...L('yilmaz', ['dia:ter', 'semana:par'], {
        A1: ['Die Kiste mit Äpfeln ist schwer!', 'A caixa com maçãs está pesada!'],
        A2: ['Heute früh habe ich drei Kisten Früchte aus dem Wagen geholt.', 'Hoje cedo tirei três caixas de frutas do carro.'],
        B1: ['Jeden Dienstag bringe ich vier schwere Kisten voller Obst auf den Platz.', 'Toda terça-feira trago quatro caixas pesadas cheias de frutas para a praça.'],
      }),
      ...L('yilmaz', ['dia:qua', 'semana:par'], {
        B1: ['Immer mehr Kunden bringen ihren eigenen Beutel zum Markt mit, das gefällt mir.', 'Cada vez mais clientes trazem a própria sacola para a feira, eu gosto disso.'],
      }),
      ...L('yilmaz', ['dia:qui', 'semana:par'], {
        A1: ['Die Äpfel sind rot und gut!', 'As maçãs estão vermelhas e boas!'],
        A2: ['Heute sehen die roten Äpfel in der Sonne besonders toll aus.', 'Hoje as maçãs vermelhas ficam especialmente bonitas ao sol.'],
        B1: ['In der Sonne am Morgen sehen die roten Äpfel fast aus wie gemalt.', 'No sol da manhã as maçãs vermelhas parecem quase pintadas.'],
      }),
      ...L('yilmaz', ['dia:sex', 'semana:impar'], {
        A1: ['Frau Hug hat gute Sachen in der Bäckerei!', 'A Frau Hug tem coisas boas na padaria!'],
        A2: ['Vor der Arbeit hole ich mir oft etwas aus der Bäckerei.', 'Antes do trabalho costumo pegar algo na padaria.'],
        B1: ['Vor dem Markt hole ich mir immer noch schnell etwas aus der Bäckerei.', 'Antes da feira sempre passo rapidinho para pegar algo na padaria.'],
      }),
      ...L('yilmaz', ['dia:sab', 'semana:par'], {
        A1: ['Am Samstag sage ich oft: Tschüss!', 'No sábado eu digo muito: tchau!'],
        A2: ['Am Samstag rufen am Ende alle Kunden freundlich: Tschüss!', 'No sábado no fim todos os clientes dizem simpáticos: tchau!'],
        B1: ['Nach dem Markt am Samstag rufen wir alle laut über den Platz: Tschüss, bis Montag!', 'Depois da feira no sábado todos gritamos alto pela praça: tchau, até segunda!'],
      }),
      ...L('yilmaz', ['dia:sab', 'semana:impar'], {
        A1: ['Am Samstag kaufe ich einen Nusszopf!', 'No sábado eu compro uma trança de nozes!'],
        A2: ['Am Samstag kaufe ich nach dem Markt immer einen Nusszopf.', 'No sábado, depois da feira, sempre compro uma trança de nozes.'],
        B1: ['Nach dem Markt am Samstag teile ich mir mit meiner Familie einen Nusszopf.', 'Depois da feira no sábado, divido uma trança de nozes com a minha família.'],
      }),
    ],
    choices: [
      ...C('yilmaz', 'rev:markt', {
        A1: {
          de: 'Ist der Markt jeden Tag?', pt: 'A feira é todo dia?',
          producoes: ['Wann ist der Markt?', 'Gibt es den Markt morgen?'],
          reply: ['Der Markt ist von Montag bis Samstag!', 'A feira é de segunda a sábado!'],
        },
        A2: {
          de: 'Ist der Markt hier jeden Morgen?', pt: 'A feira aqui é toda manhã?',
          producoes: ['Wann ist der Markt hier?', 'Gibt es den Markt am Sonntag?'],
          reply: ['Von Montag bis Samstag ist Markt, nur am Sonntag nicht.', 'De segunda a sábado tem feira, só no domingo não.'],
        },
        B1: {
          de: 'Findet der Markt hier wirklich fast jeden Tag statt?', pt: 'A feira aqui acontece mesmo quase todo dia?',
          producoes: ['Wann findet der Markt statt?', 'Ist der Markt jeden Tag offen?'],
          reply: ['Ja, von Montag bis Samstag am Morgen ist Markt, nur am Sonntag bleibt der Platz leer.', 'Sim, de segunda a sábado de manhã tem feira, só no domingo a praça fica vazia.'],
        },
      }),
      ...C('yilmaz', 'rev:nebenan', {
        A1: {
          de: 'Wer ist nebenan?', pt: 'Quem fica ao lado?',
          producoes: ['Ist Herr Meier nebenan?', 'Was gibt es nebenan?'],
          reply: ['Gleich nebenan ist Herr Meier mit Käse.', 'Logo ao lado está o Herr Meier com queijo.'],
        },
        A2: {
          de: 'Was verkauft Ihr Nachbar nebenan?', pt: 'O que o seu vizinho ao lado vende?',
          producoes: ['Wer steht nebenan?', 'Gibt es Käse nebenan?'],
          reply: ['Nebenan verkauft Herr Meier den besten Käse am Platz.', 'Ao lado o Herr Meier vende o melhor queijo da praça.'],
        },
        B1: {
          de: 'Was gibt es eigentlich am Stand nebenan?', pt: 'O que tem na banca ao lado, afinal?',
          producoes: ['Wer arbeitet nebenan?', 'Verkauft Herr Meier nebenan Käse?'],
          reply: ['Nebenan steht Herr Meier mit seinem Käse und seiner Meinung zum Wetter.', 'Ao lado fica o Herr Meier com o queijo e a opinião dele sobre o tempo.'],
        },
      }),
      ...C('yilmaz', 'rev:zwanzig', {
        A1: {
          de: 'Kostet das einen Euro zwanzig?', pt: 'Isso custa um euro e vinte?',
          producoes: ['Ein Euro zwanzig?', 'Macht das zwanzig Cent?'],
          reply: ['Genau! Ein Euro zwanzig für zwei Äpfel.', 'Exatamente! Um euro e vinte por duas maçãs.'],
        },
        A2: {
          de: 'Macht das heute wieder einen Euro zwanzig?', pt: 'Dá um euro e vinte de novo hoje?',
          producoes: ['Kostet das einen Euro zwanzig?', 'Sind das zwanzig Cent mehr?'],
          reply: ['Genau, einen Euro zwanzig wie immer am Morgen.', 'Exato, um euro e vinte como sempre de manhã.'],
        },
        B1: {
          de: 'Bleibt der Preis bei einem Euro zwanzig?', pt: 'O preço continua em um euro e vinte?',
          producoes: ['Kostet es immer noch einen Euro zwanzig?', 'Macht das einen Euro zwanzig?'],
          reply: ['Ja, genau einen Euro zwanzig, für meine guten Kunden immer fair.', 'Sim, exatamente um euro e vinte, para os meus bons clientes sempre justo.'],
        },
      }),
    ],
  }

  // ── 3. Herr Meier (`meier_dia`) ──────────────────────────────────────────────────────────────────────────
  const meier_dia: Acrescimo = {
    lines: [
      ...L('meier', 'rev:käse', {
        A1: ['Der Käse ist heute sehr gut!', 'O queijo hoje está muito bom!'],
        A2: ['Dieser Käse kommt direkt aus den Bergen hinter Freiburg.', 'Este queijo vem direto das montanhas atrás de Freiburg.'],
        B1: ['Der alte Käse aus den Bergen ist diese Woche besonders kräftig geworden.', 'O queijo curado das montanhas ficou especialmente forte esta semana.'],
      }),
      ...L('meier', 'rev:schneien', {
        A1: ['Im Winter schneit es am Berg!', 'No inverno neva na montanha!'],
        A2: ['Wenn es oben schneit, ist es hier am Stand schön frisch.', 'Quando neva lá em cima, aqui na banca fica bem fresquinho.'],
        B1: ['Oben auf dem Schauinsland schneit es oft, während hier unten noch Sonne ist.', 'Lá em cima no Schauinsland costuma nevar, enquanto aqui embaixo ainda faz sol.'],
      }),
      ...L('meier', 'rev:gewinnen', {
        A1: ['Am Samstag wollen wir gewinnen!', 'No sábado queremos ganhar!'],
        A2: ['Am Samstag muss der SC Freiburg endlich wieder gewinnen!', 'No sábado o SC Freiburg finalmente tem que ganhar de novo!'],
        B1: ['Wenn wir am Samstag gewinnen, gebe ich in der Weinstube eine Runde aus.', 'Se a gente ganhar no sábado, pago uma rodada na Weinstube.'],
      }),
      ...L('meier', 'rev:rennen', {
        A1: ['Die Kinder lieben das Rennen!', 'As crianças adoram a corrida!'],
        A2: ['Das kleine Rennen im Bächle macht den Kindern immer Spaß.', 'A corridinha no Bächle sempre diverte as crianças.'],
        B1: ['Beim Rennen im Bächle schauen sogar die Leute vom Markt gern zu.', 'Na corrida do Bächle até o pessoal da feira gosta de assistir.'],
      }),
      ...L('meier', 'rev:stammtisch', {
        A1: ['Am Donnerstag ist wieder Stammtisch.', 'Na quinta tem Stammtisch de novo.'],
        A2: ['Kommen Sie am Donnerstag auch an unseren Stammtisch?', 'Você vem na quinta também para o nosso Stammtisch?'],
        B1: ['Ohne unseren Stammtisch am Donnerstag würde mir in der Woche etwas fehlen.', 'Sem o nosso Stammtisch de quinta-feira me faltaria algo na semana.'],
      }),
      ...L('meier', 'rev:wanderbuch', {
        A1: ['Haben Sie Ihr Wanderbuch dabei?', 'Você está com o seu caderno de viagem?'],
        A2: ['Zeigen Sie mir irgendwann mal Ihr volles Wanderbuch!', 'Me mostre algum dia o seu caderno de viagem cheio!'],
        B1: ['Ihr Wanderbuch hat bestimmt schon einige Geschichten aus unserer Stadt gesammelt.', 'Seu caderno de viagem com certeza já reuniu várias histórias da nossa cidade.'],
      }),
      ...L('meier', 'rev:stempel', {
        A1: ['Wie viele Stempel haben Sie schon?', 'Quantos carimbos você já tem?'],
        A2: ['Ein guter Stempel im Buch ist eine schöne Erinnerung.', 'Um bom carimbo no caderno é uma bela lembrança.'],
        B1: ['Früher sammelte mein Opa auf jeder Reise einen neuen Stempel von der Stadt.', 'Antigamente meu avô colecionava em cada viagem um carimbo novo da cidade.'],
      }),
      // Ecos rotativos (seg–sáb × par/ímpar: no máximo 1 por visita)
      ...L('meier', ['dia:seg', 'semana:par'], {
        A1: ['Am Montag ist der Markt ruhig.', 'Na segunda-feira a feira é calma.'],
        A2: ['Am Montag beginnt der Markt immer ganz entspannt.', 'Na segunda-feira a feira sempre começa bem tranquila.'],
        B1: ['Am Montag ist der Markt noch ruhig, da kann man in Ruhe reden.', 'Na segunda-feira a feira ainda está calma, dá para conversar com tranquilidade.'],
      }),
      ...L('meier', ['dia:ter', 'semana:par'], {
        A1: ['Heute nehme ich eine Birne nebenan.', 'Hoje eu pego uma pera ao lado.'],
        A2: ['Gleich hole ich mir eine süße Birne bei Frau Yilmaz.', 'Daqui a pouco vou pegar uma pera doce com a Frau Yilmaz.'],
        B1: ['Zum Käse passt eine Birne von Frau Yilmaz einfach am besten.', 'Com queijo, uma pera da Frau Yilmaz é simplesmente o que melhor combina.'],
      }),
      ...L('meier', ['dia:qua', 'semana:impar'], {
        A1: ['Soll der Käse in eine Tüte?', 'O queijo vai num saquinho?'],
        A2: ['Ich lege den Käse gern in eine Tüte für Sie.', 'Eu coloco o queijo num saquinho para você com prazer.'],
        B1: ['Soll ich den Käse noch in eine extra Tüte tun, wegen dem Geruch?', 'Quer que eu coloque o queijo num saquinho extra, por causa do cheiro?'],
      }),
      ...L('meier', ['dia:qui', 'semana:impar'], {
        A1: ['Ein Kamm hat viele Zähne! Haha!', 'Um pente tem muitos dentes! Haha!'],
        A2: ['Letzte Woche wusste ich die Antwort nicht: ein Kamm! Haha!', 'Semana passada não sabia a resposta: um pente! Haha!'],
        B1: ['Martina lacht noch heute, weil ich bei ihrem Kamm so lange überlegt habe.', 'A Martina ri até hoje porque demorei tanto para pensar no pente dela.'],
      }),
      ...L('meier', ['dia:sex', 'semana:par'], {
        A1: ['Martina kennt immer ein neues Rätsel.', 'A Martina sempre conhece uma adivinha nova.'],
        A2: ['Martina hat mir gestern Abend schon wieder ein Rätsel gestellt.', 'Ontem à noite a Martina me fez outra adivinha de novo.'],
        B1: ['In der Weinstube stellt Martina fast jede Woche ein neues Rätsel für uns.', 'Na Weinstube a Martina faz quase toda semana uma adivinha nova para nós.'],
      }),
      ...L('meier', ['dia:sex', 'semana:impar'], {
        A1: ['In der Weinstube sage ich: Prost!', 'Na Weinstube eu digo: saúde!'],
        A2: ['Nach einer langen Woche sage ich in der Weinstube gern: Prost!', 'Depois de uma semana longa eu gosto de dizer na Weinstube: saúde!'],
        B1: ['Am Abend in der Weinstube sitzen und Prost sagen, das ist echtes Freiburg.', 'Sentar à noite na Weinstube e dizer saúde, isso é Freiburg de verdade.'],
      }),
      ...L('meier', ['dia:sab', 'semana:par'], {
        A1: ['Nach dem Markt esse ich Kuchen!', 'Depois da feira eu como bolo!'],
        A2: ['Am Samstag hole ich mir später ein Stück Kuchen bei Selin.', 'No sábado mais tarde eu pego um pedaço de bolo na Selin.'],
        B1: ['Nach dem Markt am Samstag gehe ich gern auf ein Stück Kuchen ins Café.', 'Depois da feira no sábado eu gosto de ir comer um pedaço de bolo no café.'],
      }),
      ...L('meier', ['hug:du', 'semana:par'], {
        A1: ['Frau Hug und Sie duzen sich! Schön!', 'A Frau Hug e você se tratam por "du"! Que bom!'],
        A2: ['Frau Hug und Sie duzen sich jetzt? Wie schön!', 'A Frau Hug e você agora se tratam por "du"? Que bonito!'],
        B1: ['Ich habe gehört, Sie und Frau Hug duzen sich jetzt — das ist eine Ehre!', 'Ouvi dizer que você e a Frau Hug agora se tratam por "du" — isso é uma honra!'],
      }),
    ],
    choices: [
      ...C('meier', 'rev:schneien', {
        A1: {
          de: 'Schneit es oft hier?', pt: 'Neva muito aqui?',
          producoes: ['Schneit es im Winter?', 'Hat es geschneit?'],
          reply: ['Hier wenig, am Berg schneit es oft.', 'Aqui pouco, na montanha neva muito.'],
        },
        A2: {
          de: 'Schneit es in Freiburg oft im Winter?', pt: 'Neva muito em Freiburg no inverno?',
          producoes: ['Hat es oben geschneit?', 'Schneit es am Schauinsland?'],
          reply: ['In der Stadt selten, aber am Berg schneit es schon früh.', 'Na cidade raramente, mas na montanha neva cedo.'],
        },
        B1: {
          de: 'Schneit es hier unten in der Altstadt eigentlich oft?', pt: 'Neva com frequência aqui embaixo no centro antigo?',
          producoes: ['Schneit es oft im Winter?', 'Hat es am Berg geschneit?'],
          reply: ['Unten in der Stadt nur manchmal, aber am Schauinsland schneit es richtig viel.', 'Embaixo na cidade só às vezes, mas no Schauinsland neva muito mesmo.'],
        },
      }),
      ...C('meier', 'rev:gewinnen', {
        A1: {
          de: 'Kann Freiburg am Samstag gewinnen?', pt: 'O Freiburg pode ganhar no sábado?',
          producoes: ['Wir gewinnen!', 'Wird Freiburg gewinnen?'],
          reply: ['Klar! Am Samstag gewinnen wir bestimmt!', 'Claro! No sábado a gente ganha com certeza!'],
        },
        A2: {
          de: 'Glauben Sie, wir gewinnen am Samstag?', pt: 'O senhor acha que a gente ganha no sábado?',
          producoes: ['Wird der SC gewinnen?', 'Ich glaube, wir gewinnen!'],
          reply: ['Na klar! Zu Hause gewinnen wir fast immer!', 'Mas é claro! Em casa a gente ganha quase sempre!'],
        },
        B1: {
          de: 'Glauben Sie wirklich, dass Freiburg am Samstag gewinnen kann?', pt: 'O senhor acha mesmo que o Freiburg pode ganhar no sábado?',
          producoes: ['Wer wird gewinnen?', 'Ich hoffe, Freiburg wird gewinnen!'],
          reply: ['Natürlich! Mit ein bisschen Glück gewinnen wir ganz klar zwei zu eins.', 'Claro! Com um pouco de sorte vencemos tranquilo por dois a um.'],
        },
      }),
    ],
  }

  // ── 4. Herr Hoffmann (`hoffmann_dia`) ────────────────────────────────────────────────────────────────────
  const hoffmann_dia: Acrescimo = {
    lines: [
      ...L('hoffmann', 'rev:schieber', {
        A1: ['Der Schieber am Bächle ist sauber.', 'A comporta do Bächle está limpa.'],
        A2: ['Heute Morgen habe ich den Schieber am Bächle geprüft.', 'Hoje de manhã conferi a comporta do Bächle.'],
        B1: ['Früh am Morgen schaue ich immer kurz nach dem Schieber am Bächle.', 'Bem cedo de manhã sempre dou uma olhada na comporta do Bächle.'],
      }),
      ...L('hoffmann', 'rev:putzen', {
        A1: ['Früh am Morgen putze ich hier.', 'Bem cedo de manhã eu limpo aqui.'],
        A2: ['Vor sieben Uhr putze ich immer kurz vor meinem Stand.', 'Antes das sete eu sempre limpo rapidinho na frente da minha banca.'],
      }),
      ...L('hoffmann', 'rev:aufmachen', {
        A1: ['Um sieben mache ich hier auf.', 'Às sete eu abro aqui.'],
        A2: ['Ich muss den Stand jeden Morgen genau um sieben aufmachen.', 'Tenho que abrir a banca toda manhã exatamente às sete.'],
        B1: ['Jeden Morgen um sieben mache ich den Stand auf, und die ersten Kinder warten schon.', 'Toda manhã às sete eu abro a banca, e as primeiras crianças já estão esperando.'],
      }),
      ...L('hoffmann', 'rev:schubsen', {
        A2: ['Bitte nicht schubsen, sage ich den Kindern am Bächle.', 'Por favor não empurrem, eu digo às crianças no Bächle.'],
        B1: ['Am Bächle sage ich den Kindern immer: Nicht schubsen, sonst fällt jemand rein!', 'No Bächle sempre digo às crianças: não empurrem, senão alguém cai dentro!'],
      }),
      ...L('hoffmann', 'rev:beschuldigen', {
        A2: ['Man darf niemanden ohne Grund beschuldigen.', 'Não se deve acusar ninguém sem motivo.'],
        B1: ['Ich habe gelernt: Man sollte niemanden zu schnell beschuldigen, erst fragen.', 'Eu aprendi: não se deve acusar ninguém rápido demais, primeiro perguntar.'],
      }),
      ...L('hoffmann', 'rev:sich entschuldigen', {
        A1: ['Sich entschuldigen ist immer richtig.', 'Pedir desculpas é sempre certo.'],
        A2: ['Wenn man einen Fehler macht, muss man sich entschuldigen.', 'Quando a gente comete um erro, tem que pedir desculpas.'],
        B1: ['Sich ehrlich zu entschuldigen ist manchmal schwer, aber danach geht es allen besser.', 'Pedir desculpas com sinceridade às vezes é difícil, mas depois todos ficam melhor.'],
      }),
      ...L('hoffmann', 'rev:richtig', {
        A1: ['Die Größe ist heute ganz richtig.', 'O tamanho hoje está bem certo.'],
        A2: ['Alles frisch und genau richtig gemacht heute!', 'Tudo fresco e feito no ponto certo hoje!'],
        B1: ['Wenn die Temperatur im Ofen stimmt, werden die Brezeln genau richtig braun.', 'Quando a temperatura do forno está boa, os pretzels ficam dourados na medida certa.'],
      }),
      ...L('hoffmann', 'rev:doktor', {
        A1: ['Der Doktor kommt oft am Morgen.', 'O doutor vem muito de manhã.'],
        A2: ['Herr Doktor Lenz kauft hier oft vor dem Archiv ein.', 'O doutor Lenz costuma comprar aqui antes de ir ao arquivo.'],
        B1: ['Unser Doktor Lenz weiß wirklich zu jedem Haus am Platz eine Geschichte.', 'O nosso doutor Lenz sabe mesmo uma história de cada casa da praça.'],
      }),
      // Ecos rotativos (seg–sáb × par/ímpar: no máximo 1 por visita)
      ...L('hoffmann', ['dia:seg', 'semana:impar'], {
        A1: ['Mein Vater war auch schon Bäcker.', 'Meu pai também já era padeiro.'],
        A2: ['Schon mein Vater war Bäcker hier auf dem Markt.', 'Já o meu pai era padeiro aqui na feira.'],
        B1: ['Schon mein Großvater war Bäcker hier in der Stadt, das liegt in der Familie.', 'Já o meu avô era padeiro aqui na cidade, está na família.'],
      }),
      ...L('hoffmann', ['dia:ter', 'semana:par'], {
        A1: ['Hier, eine Tüte für Ihre Brezel!', 'Aqui, um saquinho para o seu pretzel!'],
        A2: ['Soll ich die kleine Brezel in eine Tüte legen?', 'Quer que eu coloque o pretzel pequeno num saquinho?'],
        B1: ['Für die Schule lege ich Mia ihre Brezel immer warm in eine Tüte.', 'Para a escola eu sempre coloco o pretzel da Mia quentinho num saquinho.'],
      }),
      ...L('hoffmann', ['dia:ter', 'semana:impar'], {
        A1: ['Heute muss ich meine Brezeln selbst liefern.', 'Hoje tenho que entregar meus pretzels eu mesmo.'],
        A2: ['Früher konnte Nico meine Brezeln mit dem Fahrrad liefern.', 'Antes o Nico conseguia entregar meus pretzels de bicicleta.'],
        B1: ['Seit Nico sein Fahrrad mit Kaffee hat, muss ich meine Brezeln wieder selbst liefern.', 'Desde que o Nico tem a bicicleta de café, voltei a entregar meus pretzels eu mesmo.'],
      }),
      ...L('hoffmann', ['dia:qua', 'semana:par'], {
        A1: ['Morgens arbeite ich mit Hilfe von Mia.', 'De manhã eu trabalho com a ajuda da Mia.'],
        A2: ['Vor der Schule ist Mia mir oft eine kleine Hilfe am Stand.', 'Antes da escola a Mia costuma me dar uma ajuda rápida na banca.'],
        B1: ['Am Wochenende arbeitet Mia gern mit, ihre Hilfe macht mich richtig stolz.', 'No fim de semana a Mia gosta de trabalhar junto, a ajuda dela me deixa orgulhoso.'],
      }),
      ...L('hoffmann', ['dia:qui', 'semana:par'], {
        A1: ['Gleich nebenan stehen viele schöne Sachen.', 'Logo ao lado há muitas coisas bonitas.'],
        A2: ['Hier nebenan gibt es immer tolle frische Früchte.', 'Aqui ao lado sempre tem ótimas frutas frescas.'],
        B1: ['Wenn wir zusammen auf dem Markt arbeiten, hilft man sich nebenan sofort aus.', 'Quando trabalhamos juntos na feira, a gente se ajuda logo ali ao lado na hora.'],
      }),
      ...L('hoffmann', ['dia:sex', 'semana:impar'], {
        A1: ['Das Gitter am Bächle ist frei.', 'A grade do Bächle está livre.'],
        A2: ['Ich habe heute früh das Gitter unten am Bächle kontrolliert.', 'Hoje cedo eu conferi a grade lá embaixo no Bächle.'],
        B1: ['Vor dem Rennen am Samstag schaue ich immer, ob das Gitter am Bächle frei ist.', 'Antes da corrida de sábado sempre vejo se a grade do Bächle está livre.'],
      }),
      ...L('hoffmann', ['dia:sab', 'semana:par'], {
        A1: ['Am Samstag ist der Markt groß!', 'No sábado a feira é grande!'],
        A2: ['Am Samstag ist der ganze Markt voller Familien und Kinder.', 'No sábado a feira inteira fica cheia de famílias e crianças.'],
        B1: ['Am Samstag auf dem Markt arbeiten ist anstrengend, aber die Stimmung ist wunderbar.', 'Trabalhar no sábado na feira cansa, mas o clima é maravilhoso.'],
      }),
      ...L('hoffmann', ['dia:sab', 'semana:impar'], {
        B1: ['Am Samstag fragen manche sogar nach einer Laugenstange, die mache ich aber nicht.', 'No sábado alguns até perguntam por Laugenstange, mas eu não faço.'],
      }),
    ],
    choices: [
      ...C('hoffmann', 'rev:putzen', {
        A1: {
          de: 'Putzen Sie jeden Tag hier?', pt: 'O senhor limpa aqui todo dia?',
          producoes: ['Putzen Sie am Morgen?', 'Muss man das Bächle putzen?'],
          reply: ['Ja, ich putze jeden Morgen kurz!', 'Sim, eu limpo rapidinho toda manhã!'],
        },
        A2: {
          de: 'Putzen Sie auch das Bächle am Morgen?', pt: 'O senhor também limpa o Bächle de manhã?',
          producoes: ['Wer muss das Bächle putzen?', 'Putzen Sie jeden Tag?'],
          reply: ['Manchmal helfe ich mit beim Putzen, damit das Wasser sauber bleibt.', 'Às vezes eu ajudo a limpar, para a água continuar limpa.'],
        },
      }),
      ...C('hoffmann', 'rev:schubsen', {
        A2: {
          de: 'Darf man die Boote am Bächle schubsen?', pt: 'Pode empurrar os barcos no Bächle?',
          producoes: ['Kann ich mein Boot schubsen?', 'Wer hat geschubst?'],
          reply: ['Nur wenn das Boot hängt, darf man es leicht schubsen!', 'Só quando o barco prende é que se pode dar um empurrãozinho!'],
        },
        B1: {
          de: 'Wann darf man sein Boot beim Rennen eigentlich schubsen?', pt: 'Quando se pode empurrar o barco na corrida, afinal?',
          producoes: ['Darf man das Boot schubsen?', 'Muss man es bei Blättern schubsen?'],
          reply: ['Nur wenn es an Blättern hängen bleibt, sonst schubst man nicht.', 'Só quando ele prende nas folhas, senão não se empurra.'],
        },
      }),
      ...C('hoffmann', 'rev:beschuldigen', {
        A2: {
          de: 'Soll man niemanden schnell beschuldigen?', pt: 'Não se deve acusar ninguém rápido demais?',
          producoes: ['Man darf niemanden beschuldigen.', 'Ich beschuldige niemanden.'],
          reply: ['Genau, erst reden und niemanden falsch beschuldigen.', 'Exato, primeiro conversar e não acusar ninguém injustamente.'],
        },
        B1: {
          de: 'Sie meinen, man sollte niemanden ohne Beweis beschuldigen?', pt: 'O senhor quer dizer que não se deve acusar ninguém sem prova?',
          producoes: ['Man sollte niemanden beschuldigen.', 'Erst fragen, nicht beschuldigen.'],
          reply: ['Genau! Lieber zweimal fragen, als jemanden falsch zu beschuldigen.', 'Exato! Melhor perguntar duas vezes do que acusar alguém injustamente.'],
        },
      }),
      ...C('hoffmann', 'rev:sich entschuldigen', {
        A1: {
          de: 'Entschuldigung! Alles gut jetzt?', pt: 'Com licença! Tudo bem agora?',
          producoes: ['Ich möchte mich entschuldigen.', 'Es ist gut, sich zu entschuldigen.'],
          reply: ['Ja! Nach einer Entschuldigung ist alles gut.', 'Sim! Depois de um pedido de desculpas fica tudo bem.'],
        },
        A2: {
          de: 'Ist es schwer, sich zu entschuldigen?', pt: 'É difícil pedir desculpas?',
          producoes: ['Man muss sich entschuldigen.', 'Entschuldigung, Herr Hoffmann!'],
          reply: ['Am Anfang ja, aber sich entschuldigen hilft immer.', 'No começo sim, mas pedir desculpas sempre ajuda.'],
        },
        B1: {
          de: 'Finden Sie auch, dass es Mut braucht, sich zu entschuldigen?', pt: 'O senhor também acha que pedir desculpas exige coragem?',
          producoes: ['Sich zu entschuldigen ist wichtig.', 'Ich entschuldige mich, wenn ich mich irre.'],
          reply: ['Auf jeden Fall! Wer sich entschuldigt, zeigt echte Größe.', 'Com certeza! Quem pede desculpas mostra grandeza de verdade.'],
        },
      }),
      ...C('hoffmann', 'rev:doktor', {
        A1: {
          de: 'Kommt der Doktor oft hierher?', pt: 'O doutor vem muito aqui?',
          producoes: ['Wo ist der Doktor?', 'Kauft der Doktor Brezeln?'],
          reply: ['Ja, der Doktor mag meine kleinen Brezeln!', 'Sim, o doutor gosta dos meus pretzels pequenos!'],
        },
        A2: {
          de: 'Kommt der Doktor heute auch auf den Markt?', pt: 'O doutor também vem à feira hoje?',
          producoes: ['War der Doktor schon hier?', 'Kommt Herr Doktor Lenz?'],
          reply: ['Meistens kommt der Doktor gegen neun Uhr vorbei.', 'Em geral o doutor passa por volta das nove horas.'],
        },
        B1: {
          de: 'Schaut der Doktor heute noch an Ihrem Stand vorbei?', pt: 'O doutor ainda passa na sua banca hoje?',
          producoes: ['Kommt der Doktor heute?', 'Kauft der Doktor wieder Brezeln?'],
          reply: ['Fast sicher, der Doktor holt sich fast jeden Morgen eine kleine Brezel.', 'Quase certo, o doutor pega um pretzel pequeno quase toda manhã.'],
        },
      }),
    ],
  }

  // ── 5. Selin (`selin_dia`) ───────────────────────────────────────────────────────────────────────────────
  const selin_dia: Acrescimo = {
    lines: [
      ...L('selin', 'rev:café', {
        A1: ['Im Café ist es heute schön warm!', 'No café hoje está bem quentinho!'],
        A2: ['Heute am Morgen war unser kleines Café schon richtig voll.', 'Hoje de manhã nosso pequeno café já estava bem cheio.'],
        B1: ['In unserem Café sitzen morgens Studenten und Nachbarn alle am selben Tisch.', 'No nosso café de manhã estudantes e vizinhos sentam todos na mesma mesa.'],
      }),
      ...L('selin', 'rev:tee', {
        A1: ['Heute trinken viele Gäste heißen Tee!', 'Hoje muitos clientes tomam chá quente!'],
        A2: ['Bei diesem Wetter bestellen viele Gäste lieber einen heißen Tee.', 'Com este tempo muitos clientes preferem pedir um chá quente.'],
        B1: ['Wenn der kalte Wind vom Münster kommt, läuft der heiße Tee bei uns am besten.', 'Quando o vento frio vem do Münster, o chá quente é o que mais sai aqui.'],
      }),
      ...L('selin', 'rev:arbeiten', {
        A1: ['Zusammen arbeiten macht mehr Spaß!', 'Trabalhar junto é mais divertido!'],
        A2: ['Zu zweit arbeiten geht im Café viel schneller als allein.', 'Trabalhar em dupla no café vai muito mais rápido do que sozinha.'],
        B1: ['Mit dir zusammen zu arbeiten macht selbst an einem vollen Samstag richtig Spaß.', 'Trabalhar junto com você é divertido até num sábado lotado.'],
      }),
      ...L('selin', 'rev:hilfe', {
        A1: ['Deine Hilfe ist heute super!', 'Sua ajuda hoje é ótima!'],
        A2: ['Danke für deine Hilfe, allein schaffe ich das kaum.', 'Obrigada pela sua ajuda, sozinha quase não dou conta.'],
        B1: ['Ohne deine Hilfe wäre ich heute bei so vielen Gästen verloren gewesen.', 'Sem a sua ajuda hoje eu estaria perdida com tantos clientes.'],
      }),
      ...L('selin', 'rev:noch einmal', {
        A1: ['Sag es gern noch einmal!', 'Pode dizer mais uma vez!'],
        A2: ['Wenn es zu laut ist, frage ich den Gast einfach noch einmal.', 'Quando está barulhento demais, simplesmente pergunto ao cliente mais uma vez.'],
        B1: ['Keine Sorge, im Café bitten sogar wir manchmal: Können Sie das noch einmal sagen?', 'Não se preocupe, no café até nós às vezes pedimos: pode dizer isso mais uma vez?'],
      }),
      ...L('selin', 'rev:langsamer', {
        A1: ['Manche Gäste sprechen schnell. Bitte langsamer!', 'Alguns clientes falam rápido. Mais devagar, por favor!'],
        A2: ['Wenn jemand zu schnell bestellt, sag einfach: Bitte etwas langsamer!', 'Se alguém pedir rápido demais, diga simplesmente: um pouco mais devagar, por favor!'],
        B1: ['Bei neuen Gästen sage ich selbst manchmal ruhig: Sprechen Sie bitte etwas langsamer.', 'Com clientes novos eu mesma digo às vezes com calma: fale um pouco mais devagar, por favor.'],
      }),
      ...L('selin', 'rev:platz', {
        A1: ['Am Fenster ist noch ein Platz!', 'Na janela ainda tem um lugar!'],
        A2: ['Schau mal, draußen in der Sonne ist noch ein Platz frei.', 'Olha, lá fora no sol ainda tem um lugar livre.'],
        B1: ['Unser bester Platz ist am Fenster mit Blick direkt auf das Münster.', 'Nosso melhor lugar é na janela com vista direto para o Münster.'],
      }),
      // Ecos rotativos (7 dias × par/ímpar: no máximo 1 fala extra por visita)
      ...L('selin', ['dia:seg', 'semana:par'], {
        A1: ['Heute habe ich frischen Kuchen da!', 'Hoje tenho bolo fresco aqui!'],
        A2: ['Am Montag starten wir immer mit ganz frischem Kuchen.', 'Na segunda sempre começamos com bolo bem fresco.'],
        B1: ['Am Montag früh riecht das ganze Café nach unserem frischen Kuchen.', 'Na segunda cedo o café inteiro fica cheirando ao nosso bolo fresco.'],
      }),
      ...L('selin', ['dia:ter', 'semana:impar'], {
        A1: ['Nico fährt mit dem Fahrrad vorbei.', 'O Nico passa de bicicleta aqui perto.'],
        A2: ['Gerade kam Nico mit seinem Fahrrad am Café vorbei.', 'Agora mesmo o Nico passou de bicicleta pelo café.'],
        B1: ['Nico lacht mich jedes Mal an, wenn er mit dem Fahrrad zum Café kommt.', 'O Nico sorri para mim toda vez que chega de bicicleta ao café.'],
      }),
      ...L('selin', ['dia:qua', 'semana:par'], {
        A1: ['Die Milch ist heute ganz frisch.', 'O leite hoje está bem fresco.'],
        A2: ['Wir haben heute extra viel frische Milch für den Kaffee.', 'Hoje temos bastante leite fresco extra para o café.'],
        B1: ['Am Mittwoch brauchen wir immer doppelt so viel Milch für alle Bestellungen.', 'Na quarta sempre precisamos do dobro de leite para todos os pedidos.'],
      }),
      ...L('selin', ['dia:qui', 'semana:impar'], {
        A1: ['Die Bäckerei Hug ist gleich da!', 'A padaria Hug fica logo ali!'],
        A2: ['Viele Gäste kommen direkt aus der Bäckerei zu uns ins Café.', 'Muitos clientes vêm direto da padaria para o nosso café.'],
        B1: ['Viele unserer Gäste holen sich erst etwas in der Bäckerei und kommen dann hierher.', 'Muitos dos nossos clientes pegam primeiro algo na padaria e depois vêm para cá.'],
      }),
      ...L('selin', ['dia:sex', 'semana:par'], {
        A1: ['Manche bringen einen Nusszopf mit!', 'Alguns trazem uma trança de nozes!'],
        A2: ['Am Freitag fragen alle nach Kaffee und einem Stück Nusszopf.', 'Na sexta todo mundo pede café e um pedaço de trança de nozes.'],
        B1: ['Am Freitag bringen manche Nachbarn sogar ihren Nusszopf von Frau Hug zum Tee mit.', 'Na sexta alguns vizinhos até trazem a trança de nozes da Frau Hug para o chá.'],
      }),
      ...L('selin', ['dia:sab', 'semana:impar'], {
        A1: ['Gleich nebenan ist viel Musik!', 'Logo ao lado tem muita música!'],
        A2: ['Am Samstag ist nebenan am Platz immer richtig viel los.', 'No sábado aqui ao lado na praça sempre tem muita movimentação.'],
        B1: ['Am Samstag höre ich nebenan die Stimmen vom Markt bis hinter den Tisch.', 'No sábado ouço aqui ao lado as vozes da feira até atrás do balcão.'],
      }),
      ...L('selin', ['dia:dom', 'semana:par'], {
        A1: ['Montags liefert Herr Hoffmann uns frische Brezeln.', 'Às segundas o Herr Hoffmann nos entrega pretzels frescos.'],
        B1: ['Am Sonntag fragen manche nach einer Laugenstange, aber wir haben lieber Kuchen.', 'No domingo alguns perguntam por Laugenstange, mas nós preferimos servir bolo.'],
      }),
    ],
    choices: [
      ...C('selin', 'rev:café', {
        A1: {
          de: 'Ist das Café jeden Tag offen?', pt: 'O café abre todo dia?',
          producoes: ['Wann ist das Café offen?', 'Ich mag dein Café!'],
          reply: ['Ja! Das Café ist jeden Tag offen.', 'Sim! O café abre todo dia.'],
        },
        A2: {
          de: 'Hast du das Café auch am Sonntag offen?', pt: 'Você abre o café também no domingo?',
          producoes: ['Ist das Café jeden Tag offen?', 'Ich mag dieses Café sehr.'],
          reply: ['Ja, am Sonntag ist es im Café besonders schön!', 'Sim, no domingo o café fica especialmente agradável!'],
        },
        B1: {
          de: 'Wie lange bleibt das Café unter der Woche offen?', pt: 'Até que horas o café fica aberto durante a semana?',
          producoes: ['Wann macht das Café zu?', 'Ist das Café jeden Tag geöffnet?'],
          reply: ['Das Café bleibt bis zum frühen Abend offen, danach gehe ich heim.', 'O café fica aberto até o comecinho da noite, depois vou para casa.'],
        },
      }),
      ...C('selin', 'rev:arbeiten', {
        A1: {
          de: 'Arbeitest du gern hier?', pt: 'Você gosta de trabalhar aqui?',
          producoes: ['Ich arbeite gern mit dir!', 'Wie lange arbeitest du?'],
          reply: ['Ja, ich arbeite sehr gern hier!', 'Sim, eu gosto muito de trabalhar aqui!'],
        },
        A2: {
          de: 'Arbeitest du gern hier im Café?', pt: 'Você gosta de trabalhar aqui no café?',
          producoes: ['Ich arbeite gern mit dir.', 'Wie lange arbeitest du heute?'],
          reply: ['Total gern! Hier arbeiten macht wegen der Gäste viel Spaß.', 'Adoro! Trabalhar aqui é muito divertido por causa dos clientes.'],
        },
        B1: {
          de: 'Arbeitest du eigentlich jeden Tag hier im Café?', pt: 'Você trabalha todo dia aqui no café, afinal?',
          producoes: ['Ich arbeite gern hier.', 'Wie viele Stunden arbeitest du?'],
          reply: ['Fast jeden Tag, und zusammen arbeiten macht den Tag viel leichter.', 'Quase todo dia, e trabalhar junto deixa o dia bem mais leve.'],
        },
      }),
    ],
  }

  // ── 6. Nico (`nico_dia`) ─────────────────────────────────────────────────────────────────────────────────
  const nico_dia: Acrescimo = {
    lines: [
      ...L('nico', 'rev:kette', {
        A1: ['Die Kette läuft wieder ganz leicht!', 'A corrente está rodando bem leve de novo!'],
        A2: ['Seit Frau Sommer geholfen hat, läuft die Kette perfekt.', 'Desde que a Frau Sommer ajudou, a corrente roda perfeitamente.'],
        B1: ['Die Kette hat seit dem Besuch in der Werkstatt keinen einzigen Ton mehr gemacht, super!', 'A corrente não fez mais nenhum barulho desde a visita à oficina, ótimo!'],
      }),
      ...L('nico', 'rev:werkzeug', {
        A1: ['Ich habe jetzt immer Werkzeug dabei.', 'Agora eu sempre carrego ferramenta.'],
        A2: ['Seit letzter Woche habe ich kleines Werkzeug in der Kiste.', 'Desde a semana passada eu carrego ferramentas pequenas na caixa.'],
        B1: ['In meiner Kiste liegt jetzt immer kleines Werkzeug, für alle Fälle unterwegs.', 'Na minha caixa agora sempre tem ferramentas pequenas, para qualquer emergência no caminho.'],
      }),
      ...L('nico', 'rev:liefern', {
        A1: ['Früher musste ich immer Brezeln liefern.', 'Antes eu sempre tinha que entregar pretzels.'],
        A2: ['Früher musste ich liefern, heute mache ich meinen eigenen Kaffee!', 'Antes eu tinha que fazer entregas, hoje faço o meu próprio café!'],
        B1: ['Ich liefere jetzt keine Brezeln mehr für Herrn Hoffmann, sondern bringe heißen Kaffee direkt zum Platz.', 'Agora não entrego mais pretzels do Herr Hoffmann, levo café quente direto para a praça.'],
      }),
      ...L('nico', 'rev:reparieren', {
        A1: ['Frau Sommer kann alles reparieren!', 'A Frau Sommer sabe consertar tudo!'],
        A2: ['Wenn am Fahrrad etwas kaputt ist, kann ich es selbst reparieren.', 'Quando algo quebra na bicicleta, eu mesmo consigo consertar.'],
        B1: ['Frau Sommer hat mir gezeigt, wie ich kleine Sachen am Rad selbst reparieren kann.', 'A Frau Sommer me ensinou como consertar eu mesmo coisas pequenas na bicicleta.'],
      }),
      ...L('nico', 'rev:vorsicht', {
        A1: ['Vorsicht! Der Kaffee ist sehr heiß!', 'Cuidado! O café está muito quente!'],
        A2: ['Vorsicht beim Trinken, der Kaffee ist gerade frisch gemacht!', 'Cuidado ao beber, o café acabou de ser feito!'],
        B1: ['Vorsicht am Bächle beim Laufen mit Kaffee, sonst bist du plötzlich im Wasser!', 'Cuidado no Bächle andando com café, senão de repente você está na água!'],
      }),
      ...L('nico', 'rev:kurve', {
        A2: ['In der engen Kurve am Kaufhaus fahre ich immer langsam.', 'Na curva estreita perto do Kaufhaus eu sempre vou devagar.'],
        B1: ['Mit der schweren Kiste vorn muss ich in jeder Kurve besonders vorsichtig fahren.', 'Com a caixa pesada na frente eu preciso andar bem cuidadoso em cada curva.'],
      }),
      ...L('nico', 'rev:links', {
        A1: ['Gleich links hinter dem Platz stehe ich!', 'Logo à esquerda atrás da praça eu fico!'],
        A2: ['Wenn du vom Münster links gehst, findest du mich schnell.', 'Se você for à esquerda a partir do Münster, me acha rápido.'],
        B1: ['Einmal links am Fischbrunnen vorbei, da mache ich meistens meine längste Pause.', 'Passando à esquerda da Fischbrunnen, ali eu geralmente faço a minha pausa mais longa.'],
      }),
      ...L('nico', 'rev:drüben', {
        A1: ['Da drüben steht heute Herr Meier.', 'Ali do outro lado está o Herr Meier hoje.'],
        A2: ['Da drüben bei Frau Hug habe ich mir heute eine Brezel geholt.', 'Ali do outro lado na Frau Hug eu peguei um pretzel hoje.'],
        B1: ['Schau mal da drüben in der Sonne, dort stehen schon meine nächsten Kunden.', 'Olha ali do outro lado no sol, já estão esperando meus próximos clientes.'],
      }),
      ...L('nico', 'rev:geradeaus', {
        A2: ['Immer geradeaus am Münster entlang, das ist mein bester Weg!', 'Sempre em frente ao longo do Münster, esse é o meu melhor caminho!'],
      }),
      // Ecos rotativos (7 dias × par/ímpar: no máximo 1 por visita)
      ...L('nico', ['dia:seg', 'semana:par'], {
        A1: ['Mein Fahrrad ist heute sehr schnell!', 'Minha bicicleta hoje está muito rápida!'],
        A2: ['Mit dem Fahrrad bin ich morgens schneller als jeder Bus.', 'De bicicleta de manhã eu sou mais rápido que qualquer ônibus.'],
        B1: ['Mit dem Fahrrad durch die Altstadt fahren ist der beste Start in die Woche.', 'Andar de bicicleta pelo centro antigo é o melhor começo de semana.'],
      }),
      ...L('nico', ['dia:ter', 'semana:impar'], {
        A1: ['Die Kiste von Herrn Vogt hält!', 'A caixa do Herr Vogt aguenta firme!'],
        A2: ['Die neue Kiste aus Holz passt perfekt auf mein Rad.', 'A caixa nova de madeira encaixa perfeitamente na minha bicicleta.'],
        B1: ['Alle fragen mich nach der schönen Kiste aus Holz, die Herr Vogt gebaut hat.', 'Todo mundo me pergunta pela bela caixa de madeira que o Herr Vogt fez.'],
      }),
      ...L('nico', ['dia:qua', 'semana:impar'], {
        A1: ['Heute habe ich zwanzig Kaffee verkauft!', 'Hoje já vendi vinte cafés!'],
        A2: ['Schon zwanzig Kaffee heute Morgen, das läuft richtig gut!', 'Já vinte cafés hoje de manhã, está indo muito bem!'],
        B1: ['Über zwanzig Tassen vor Mittag — bald brauche ich eine größere Flasche!', 'Mais de vinte xícaras antes do meio-dia — logo vou precisar de uma garrafa maior!'],
      }),
      ...L('nico', ['dia:qui', 'semana:par'], {
        A1: ['Manchmal trinke ich auch Tee bei Selin.', 'Às vezes também tomo chá na Selin.'],
        A2: ['Wenn ich Pause mache, hole ich mir Tee im Café bei Selin.', 'Quando faço pausa, pego um chá no café da Selin.'],
        B1: ['Nach meiner Runde trinke ich manchmal gemütlich einen Tee im Café von Selin.', 'Depois da minha volta eu às vezes tomo calmamente um chá no café da Selin.'],
      }),
      ...L('nico', ['dia:sex', 'semana:par'], {
        A1: ['Danke für deine Hilfe letzte Woche!', 'Valeu pela sua ajuda na semana passada!'],
        A2: ['Ohne deine Hilfe hätte ich dieses Fahrrad mit Kaffee gar nicht.', 'Sem a sua ajuda eu nem teria esta bicicleta de café.'],
        B1: ['Ich vergesse nicht, wie viel mir deine Hilfe beim Start bedeutet hat.', 'Eu não esqueço o quanto a sua ajuda significou para mim no começo.'],
      }),
      ...L('nico', ['dia:sab', 'semana:impar'], {
        A1: ['Das Krokodil im Kanal darf niemand füttern!', 'Ninguém pode alimentar o crocodilo no canal!'],
        A2: ['Heute habe ich am Kanal das Schild gesehen: Krokodil nicht füttern!', 'Hoje vi a placa no canal: não alimentar o crocodilo!'],
        B1: ['Auf meiner Runde am Kanal lache ich immer über das Schild: bitte nicht füttern!', 'Na minha volta pelo canal sempre rio da placa: por favor, não alimente!'],
      }),
      ...L('nico', ['dia:dom', 'semana:par'], {
        A1: ['Sonntag fahre ich kurz, dann Tschüss!', 'Domingo eu rodo um pouco, depois tchau!'],
        A2: ['Am Sonntag fahre ich nur kurz über den Platz, dann sage ich: Tschüss!', 'No domingo só passo rapidinho pela praça e depois digo: tchau!'],
        B1: ['Am Sonntag höre ich früher auf, grüße noch schnell alle Nachbarn am Platz und rufe: Tschüss!', 'No domingo paro mais cedo, cumprimento rapidinho os vizinhos na praça e digo: tchau!'],
      }),
    ],
    choices: [
      ...C('nico', 'rev:kette', {
        A1: {
          de: 'Ist die Kette wieder gut?', pt: 'A corrente está boa de novo?',
          producoes: ['Läuft die Kette gut?', 'Ist die Kette fest?'],
          reply: ['Ja, die Kette ist fest und sauber!', 'Sim, a corrente está firme e limpa!'],
        },
        A2: {
          de: 'Hält die Kette jetzt ohne Probleme?', pt: 'A corrente agora aguenta sem problemas?',
          producoes: ['Läuft die Kette wieder?', 'Ist die Kette repariert?'],
          reply: ['Super! Die Kette hat keinen Ärger mehr gemacht.', 'Ótimo! A corrente não deu mais problema nenhum.'],
        },
        B1: {
          de: 'Macht die Kette auf den Steinen gar keinen Ärger mehr?', pt: 'A corrente não dá mais problema nenhum nas pedras?',
          producoes: ['Läuft die Kette jetzt gut?', 'Hält die Kette gut?'],
          reply: ['Überhaupt nicht! Die Kette läuft leise, auch über alle Steine.', 'De jeito nenhum! A corrente roda silenciosa, até sobre todas as pedras.'],
        },
      }),
      ...C('nico', 'rev:werkzeug', {
        A1: {
          de: 'Hast du dein Werkzeug dabei?', pt: 'Você está com a sua ferramenta?',
          producoes: ['Wo ist dein Werkzeug?', 'Hast du Werkzeug?'],
          reply: ['Ja, mein Werkzeug ist hier drin!', 'Sim, minha ferramenta está aqui dentro!'],
        },
        A2: {
          de: 'Hast du jetzt eigenes Werkzeug dabei?', pt: 'Agora você carrega ferramenta própria?',
          producoes: ['Wo ist das Werkzeug?', 'Hast du Werkzeug im Rad?'],
          reply: ['Klar, das Werkzeug liegt direkt unter der Kiste.', 'Claro, a ferramenta fica logo embaixo da caixa.'],
        },
        B1: {
          de: 'Wo hast du das ganze Werkzeug am Fahrrad verstaut?', pt: 'Onde você guardou toda a ferramenta na bicicleta?',
          producoes: ['Hast du Werkzeug dabei?', 'Wo liegt dein Werkzeug?'],
          reply: ['Das Werkzeug passt genau in ein kleines Fach unter meiner Kiste.', 'A ferramenta cabe direitinho num compartimento pequeno embaixo da minha caixa.'],
        },
      }),
      ...C('nico', 'rev:reparieren', {
        A1: {
          de: 'Kannst du das Rad reparieren?', pt: 'Você sabe consertar a bicicleta?',
          producoes: ['Wer kann das reparieren?', 'Kannst du alles reparieren?'],
          reply: ['Kleine Sachen kann ich jetzt selbst reparieren!', 'Coisas pequenas agora eu mesmo sei consertar!'],
        },
        A2: {
          de: 'Kannst du dein Fahrrad jetzt selbst reparieren?', pt: 'Agora você consegue consertar sua bicicleta sozinho?',
          producoes: ['Kannst du das reparieren?', 'Hilft Frau Sommer beim Reparieren?'],
          reply: ['Kleine Sachen ja, sonst hilft Frau Sommer beim Reparieren.', 'Coisas pequenas sim, senão a Frau Sommer ajuda a consertar.'],
        },
        B1: {
          de: 'Lernst du bei Frau Sommer noch mehr zu reparieren?', pt: 'Você está aprendendo a consertar mais coisas com a Frau Sommer?',
          producoes: ['Kannst du das Fahrrad reparieren?', 'Reparierst du jetzt selbst?'],
          reply: ['Ja, sie erklärt mir gern, wie man alte Teile richtig repariert.', 'Sim, ela gosta de me explicar como consertar peças antigas direito.'],
        },
      }),
      ...C('nico', 'rev:vorsicht', {
        A1: {
          de: 'Vorsicht, der Kaffee ist heiß!', pt: 'Cuidado, o café está quente!',
          producoes: ['Vorsicht am Bächle!', 'Vorsicht, bitte!'],
          reply: ['Genau! Immer Vorsicht, Kaffee ist heiß!', 'Isso mesmo! Sempre cuidado, café está quente!'],
        },
        A2: {
          de: 'Vorsicht beim Fahren am Bächle!', pt: 'Cuidado ao pedalar perto do Bächle!',
          producoes: ['Vorsicht in der Kurve!', 'Immer Vorsicht!'],
          reply: ['Keine Sorge, am Bächle fahre ich immer mit Vorsicht!', 'Não se preocupe, perto do Bächle eu sempre pedalo com cuidado!'],
        },
        B1: {
          de: 'Vorsicht auf den nassen Steinen, Nico!', pt: 'Cuidado nas pedras molhadas, Nico!',
          producoes: ['Vorsicht am Bächle!', 'Fahr mit Vorsicht!'],
          reply: ['Danke! Mit Vorsicht kommt jede Tasse sicher an.', 'Valeu! Com cuidado toda xícara chega inteira.'],
        },
      }),
      ...C('nico', 'rev:kurve', {
        A2: {
          de: 'Welche Kurve ist hier am engsten?', pt: 'Qual curva aqui é a mais estreita?',
          producoes: ['Vorsicht in der Kurve!', 'Ist die Kurve schwer?'],
          reply: ['Die Kurve am Kaufhaus, da fahre ich ganz langsam.', 'A curva perto do Kaufhaus, ali eu vou bem devagar.'],
        },
        B1: {
          de: 'Welche Kurve in der Altstadt ist mit dem Rad am schwersten?', pt: 'Qual curva do centro antigo é a mais difícil de bicicleta?',
          producoes: ['Ist die Kurve am Kaufhaus eng?', 'Welche Kurve meinst du?'],
          reply: ['Ganz klar die Kurve beim Kaufhaus, besonders wenn Markt ist.', 'Sem dúvida a curva perto do Kaufhaus, especialmente quando tem feira.'],
        },
      }),
      ...C('nico', 'rev:links', {
        A1: {
          de: 'Fährst du jetzt links weiter?', pt: 'Você segue à esquerda agora?',
          producoes: ['Geht es links zum Markt?', 'Ist der Platz links?'],
          reply: ['Ja, ich fahre links am Münster vorbei.', 'Sim, vou à esquerda passando pelo Münster.'],
        },
        A2: {
          de: 'Fährst du nachher wieder links Richtung Brunnen?', pt: 'Depois você vai à esquerda de novo rumo à fonte?',
          producoes: ['Geht es hier links weiter?', 'Stehst du links vom Münster?'],
          reply: ['Genau, links am Fischbrunnen warten schon die Leute vom Markt.', 'Exato, à esquerda da Fischbrunnen já está esperando o pessoal da feira.'],
        },
        B1: {
          de: 'Fährst du auf deiner Runde erst links am Münster vorbei?', pt: 'Na sua volta você passa primeiro à esquerda do Münster?',
          producoes: ['Geht deine Runde links rum?', 'Fährst du links weiter?'],
          reply: ['Ja, immer zuerst links herum, dann habe ich die Sonne im Gesicht.', 'Sim, sempre primeiro pela esquerda, assim fico com o sol no rosto.'],
        },
      }),
      ...C('nico', 'rev:drüben', {
        A1: {
          de: 'Wer steht da drüben?', pt: 'Quem está ali do outro lado?',
          producoes: ['Ist Frau Hug da drüben?', 'Da drüben ist der Markt!'],
          reply: ['Da drüben ist die Bäckerei von Frau Hug!', 'Ali do outro lado fica a padaria da Frau Hug!'],
        },
        A2: {
          de: 'Hast du da drüben schon Kaffee verkauft?', pt: 'Você já vendeu café ali do outro lado?',
          producoes: ['Was ist da drüben los?', 'Stehst du später da drüben?'],
          reply: ['Ja, da drüben vor der Bäckerei war heute Morgen viel los.', 'Sim, ali do outro lado diante da padaria estava bem movimentado hoje de manhã.'],
        },
        B1: {
          de: 'Stellst du dein Fahrrad nachher wieder da drüben ab?', pt: 'Você vai estacionar sua bicicleta ali do outro lado depois?',
          producoes: ['Stehst du später da drüben?', 'Was passiert da drüben?'],
          reply: ['Genau, da drüben im Schatten bleibe ich bis zum frühen Nachmittag.', 'Exato, ali do outro lado na sombra fico até o comecinho da tarde.'],
        },
      }),
      ...C('nico', 'rev:geradeaus', {
        A2: {
          de: 'Geht es geradeaus zum Kornhaus?', pt: 'É em frente para o Kornhaus?',
          producoes: ['Immer geradeaus, oder?', 'Geht es geradeaus weiter?'],
          reply: ['Ja, einfach geradeaus, dann stehst du direkt davor!', 'Sim, só seguir em frente e você já fica bem diante dele!'],
        },
      }),
    ],
  }

  // ── 7. Frau Sommer (`sommer_auftrag`) ────────────────────────────────────────────────────────────────────
  const sommer_auftrag: Acrescimo = {
    lines: [
      ...L('sommer', 'rev:werkstatt', {
        A1: ['Willkommen zurück in meiner Werkstatt!', 'Bem-vindo de volta à minha oficina!'],
        A2: ['In meiner Werkstatt gibt es jeden Nachmittag etwas Neues.', 'Na minha oficina tem sempre algo novo toda tarde.'],
        B1: ['In einer alten Werkstatt wie dieser riecht man Holz, Öl und Geschichte zugleich.', 'Numa oficina antiga como esta a gente sente cheiro de madeira, óleo e história ao mesmo tempo.'],
      }),
      ...L('sommer', 'rev:uhr', {
        A1: ['Jede Uhr braucht ihre eigene Zeit.', 'Cada relógio precisa do seu próprio tempo.'],
        A2: ['Eine gute Uhr läuft noch nach hundert Jahren ganz genau.', 'Um bom relógio ainda funciona certinho depois de cem anos.'],
        B1: ['Wenn man eine alte Uhr genau hört, merkt man sofort, wo das Problem liegt.', 'Quando a gente escuta bem um relógio antigo, percebe na hora onde está o problema.'],
      }),
      ...L('sommer', 'rev:holz', {
        A1: ['Das Holz hier ist sehr alt.', 'A madeira aqui é muito antiga.'],
        A2: ['Altes Holz braucht Zeit, genau wie eine alte Uhr.', 'Madeira antiga precisa de tempo, exatamente como um relógio antigo.'],
        B1: ['Gutes Holz wirft man nie weg; Herr Vogt sieht das genauso.', 'Madeira boa nunca se joga fora; o Herr Vogt pensa igual.'],
      }),
      ...L('sommer', 'rev:messen', {
        A1: ['Erst messen, dann arbeiten!', 'Primeiro medir, depois trabalhar!'],
        A2: ['Einmal zu viel messen ist besser als einmal zu wenig.', 'Medir uma vez a mais é melhor do que uma vez a menos.'],
        B1: ['Wer genau misst, spart am Ende die Hälfte der Arbeit in der Werkstatt.', 'Quem mede direitinho economiza no final metade do trabalho na oficina.'],
      }),
      ...L('sommer', 'rev:markieren', {
        A1: ['Wir markieren die Stelle ganz genau.', 'Nós marcamos o ponto bem certinho.'],
        A2: ['Nach dem Messen markiere ich jeden Punkt ganz genau.', 'Depois de medir eu marco cada ponto bem certinho.'],
        B1: ['Wenn man sauber markiert, sitzt später jedes kleine Teil am richtigen Ort.', 'Quando se marca com capricho, depois cada pecinha encaixa no lugar certo.'],
      }),
      ...L('sommer', 'rev:bauen', {
        A1: ['Hier bauen wir Dinge mit Ruhe.', 'Aqui construímos coisas com calma.'],
        A2: ['Mit den Händen etwas bauen macht den Kopf ganz frei.', 'Construir algo com as mãos deixa a cabeça bem livre.'],
        B1: ['Etwas Eigenes zu bauen gibt ein Gefühl, das kein neues Ding ersetzen kann.', 'Construir algo próprio dá uma sensação que nenhuma coisa nova substitui.'],
      }),
      ...L('sommer', 'rev:malen', {
        A1: ['Am Ende malen wir das Holz an.', 'No final pintamos a madeira.'],
        A2: ['Vor dem Malen muss das Holz ganz trocken und sauber sein.', 'Antes de pintar a madeira precisa estar bem seca e limpa.'],
        B1: ['Schauen Sie, dieses kleine Schild habe ich gestern noch von Hand gemalt.', 'Olhe, esta plaquinha eu ainda pintei à mão ontem.'],
      }),
      ...L('sommer', 'rev:zimmermann', {
        A1: ['Der Zimmermann Joris war sehr gut.', 'O carpinteiro Joris era muito bom.'],
        A2: ['Joris, der Zimmermann, hat mir eine Karte aus Straßburg geschickt.', 'O Joris, o carpinteiro, me mandou um cartão de Estrasburgo.'],
        B1: ['Ein guter Zimmermann wie Joris findet in jeder Stadt schnell eine offene Tür.', 'Um bom carpinteiro como o Joris acha rápido uma porta aberta em qualquer cidade.'],
      }),
      ...L('sommer', 'rev:boot', {
        A1: ['Fährt Ihr Boot gut im Wasser?', 'Seu barco navega bem na água?'],
        A2: ['Haben Sie Ihr eigenes Boot schon im Bächle probiert?', 'Você já testou o seu próprio barco no Bächle?'],
        B1: ['Ein selbst gebautes Boot schwimmt im Bächle immer ein bisschen besser als andere.', 'Um barco construído por si mesmo navega no Bächle sempre um pouco melhor que os outros.'],
      }),
      ...L('sommer', 'rev:rot', {
        A1: ['Die rote Farbe ist fast leer!', 'A tinta vermelha está quase acabando!'],
        A2: ['Für die Boote wünschen sich die Kinder am liebsten rote Farbe.', 'Para os barcos as crianças preferem sempre tinta vermelha.'],
        B1: ['Rot sieht man im Wasser vom Bächle eben schon von weitem am besten.', 'O vermelho é o que melhor se enxerga de longe na água do Bächle.'],
      }),
      ...L('sommer', 'rev:segel', {
        A2: ['Ein kleines Segel fängt den Wind auf dem Bächle gut ein.', 'Uma vela pequena pega bem o vento no Bächle.'],
        B1: ['Wenn das Segel richtig sitzt, fährt das Boot fast von allein durch das Wasser.', 'Quando a vela fica bem presa, o barco anda quase sozinho pela água.'],
      }),
      ...L('sommer', 'rev:weiß', {
        A2: ['Für das Segel nehme ich am liebsten ein weißes Stück Stoff.', 'Para a vela eu prefiro usar um pedaço branco de tecido.'],
        B1: ['Ein weißes Segel auf einem roten Boot erkennt man auf der ganzen Straße.', 'Uma vela branca num barco vermelho se reconhece pela rua inteira.'],
      }),
      ...L('sommer', 'rev:tempel', {
        A1: ['Alte Tempel in Japan sind aus Holz.', 'Templos antigos no Japão são de madeira.'],
        A2: ['Alte Tempel in Japan sind ganz aus Holz gebaut — das finde ich schön.', 'Templos antigos no Japão são construídos todos de madeira — eu acho isso bonito.'],
        B1: ['In Japan stehen alte Tempel ganz aus Holz, die seit vielen Jahrhunderten halten.', 'No Japão há templos antigos feitos inteiramente de madeira que resistem há muitos séculos.'],
      }),
      // Ecos rotativos (7 dias × par/ímpar ou flags de progresso: no máximo 1–2 extras por visita)
      ...L('sommer', ['dia:seg', 'semana:par'], {
        A1: ['Das Werkzeug liegt immer am Platz.', 'A ferramenta fica sempre no lugar.'],
        A2: ['Am Montag lege ich zuerst das ganze Werkzeug auf den Tisch.', 'Na segunda eu primeiro coloco toda a ferramenta na mesa.'],
        B1: ['Wenn jedes Werkzeug an seinem festen Ort liegt, findet man es sogar am Abend.', 'Quando cada ferramenta está no seu lugar fixo, a gente acha até à noite.'],
      }),
      ...L('sommer', ['dia:ter', 'semana:impar'], {
        A1: ['Opa Vogt war heute kurz da.', 'O vovô Vogt passou rapidinho hoje.'],
        A2: ['Opa Vogt hat heute wieder nach seinem alten Tisch geschaut.', 'O vovô Vogt veio dar uma olhada na velha bancada dele hoje de novo.'],
        B1: ['Opa Vogt bringt manchmal noch kleine Stücke Holz aus seinem Keller mit.', 'O vovô Vogt às vezes ainda traz pedacinhos de madeira do porão dele.'],
      }),
      ...L('sommer', ['dia:qua', 'semana:par'], {
        A1: ['Bei Uhren arbeiten wir immer langsamer.', 'Com relógios trabalhamos sempre mais devagar.'],
        A2: ['Hier gilt: Je langsamer man arbeitet, desto besser wird die Uhr.', 'Aqui vale a regra: quanto mais devagar se trabalha, melhor fica o relógio.'],
        B1: ['Bei feinen Teilen sage ich immer: Gehen wir lieber etwas langsamer vor.', 'Com peças delicadas eu sempre digo: vamos prosseguir um pouco mais devagar.'],
      }),
      ...L('sommer', ['dia:qui', 'semana:par'], {
        A1: ['Heute repariere ich zwei alte Uhren.', 'Hoje conserto dois relógios antigos.'],
        A2: ['Donnerstags repariere ich meist die ältesten Stücke der Woche.', 'Às quintas eu costumo consertar as peças mais antigas da semana.'],
        B1: ['Es macht mir Freude, Dinge zu reparieren, die andere längst aufgegeben hätten.', 'Me dá alegria consertar coisas que outros já teriam abandonado há muito tempo.'],
      }),
      ...L('sommer', ['dia:sex', 'semana:impar'], {
        A1: ['Schauen wir die Uhr noch einmal an!', 'Vamos olhar o relógio mais uma vez!'],
        A2: ['Vor dem Wochenende schaue ich jede Uhr noch einmal genau an.', 'Antes do fim de semana eu olho cada relógio mais uma vez com cuidado.'],
        B1: ['Ich höre jede fertige Uhr noch einmal ab, bevor ich den Kunden anrufe.', 'Eu escuto cada relógio pronto mais uma vez antes de ligar para o cliente.'],
      }),
      ...L('sommer', ['dia:sab', 'semana:par'], {
        A1: ['Danke für Ihre Hilfe heute!', 'Obrigada pela sua ajuda hoje!'],
        A2: ['Am Samstag freue ich mich besonders über Hilfe in der Werkstatt.', 'No sábado eu fico especialmente feliz com ajuda na oficina.'],
        B1: ['Mit Ihrer Hilfe schaffe ich am Samstag sogar noch eine kleine Arbeit extra.', 'Com a sua ajuda no sábado consigo terminar até um trabalhinho extra.'],
      }),
      ...L('sommer', ['dia:dom', 'semana:impar'], {
        A1: ['Am Sonntag säge ich nicht.', 'No domingo eu não serro.'],
        A2: ['Am Sonntag säge ich nicht, die Nachbarn wollen Ruhe haben.', 'No domingo não serro, os vizinhos querem descansar.'],
        B1: ['Am Sonntag bleibt die Säge liegen, da arbeite ich nur an ganz ruhigen Dingen.', 'No domingo a serra fica quieta, só trabalho em coisas bem silenciosas.'],
      }),
      ...L('sommer', ['nico:kaffeerad', 'semana:par'], {
        A1: ['Die Kette und Kiste von Nico sind gut!', 'A corrente e a caixa do Nico ficaram boas!'],
        A2: ['Die Kette von Nico läuft gut, und die Kiste hält super!', 'A corrente do Nico roda bem, e a caixa aguenta muito bem!'],
        B1: ['Nico kam vorhin vorbei: seine Kette läuft rund und die Kiste sitzt ganz fest.', 'O Nico passou há pouco: a corrente dele roda lisinha e a caixa está bem firme.'],
      }),
      ...L('sommer', ['mosaik:c2', 'semana:impar'], {
        A1: ['Mein alter Schlüssel passt noch genau.', 'Minha chave antiga ainda encaixa certinho.'],
        A2: ['Schauen Sie, wie beim Bild am Boden: ein alter Schlüssel!', 'Olhe, como na figura do chão: uma chave antiga!'],
        B1: ['Die alte Tür meiner Werkstatt hat noch den gleichen schweren Schlüssel wie vor hundert Jahren.', 'A porta antiga da minha oficina ainda tem a mesma chave pesada de cem anos atrás.'],
      }),
    ],
    choices: [
      ...C('sommer', 'rev:bauen', {
        A1: {
          de: 'Was bauen Sie diese Woche?', pt: 'O que a senhora constrói esta semana?',
          producoes: ['Was bauen Sie heute?', 'Kann man hier etwas bauen?'],
          reply: ['Wir bauen einen kleinen Tisch aus Holz.', 'Estamos construindo uma mesinha de madeira.'],
        },
        A2: {
          de: 'Was bauen Sie gerade in der Werkstatt?', pt: 'O que a senhora está construindo agora na oficina?',
          producoes: ['Bauen Sie wieder ein Boot?', 'Was bauen Sie aus Holz?'],
          reply: ['Gerade bauen wir eine kleine Kiste aus Holz für eine Uhr.', 'Agora estamos construindo uma caixinha de madeira para um relógio.'],
        },
        B1: {
          de: 'Bauen Sie neben den Uhren auch noch andere Dinge aus Holz?', pt: 'Além dos relógios, a senhora também constrói outras coisas de madeira?',
          producoes: ['Was bauen Sie gerade?', 'Bauen Sie manchmal neue Boote?'],
          reply: ['Manchmal bauen wir hier kleine Kisten oder Boote, das habe ich von Herrn Vogt gelernt.', 'Às vezes construímos aqui caixas pequenas ou barcos, aprendi isso com o Herr Vogt.'],
        },
      }),
      ...C('sommer', 'rev:zimmermann', {
        A1: {
          de: 'Schreibt der Zimmermann Joris manchmal?', pt: 'O carpinteiro Joris escreve às vezes?',
          producoes: ['Wo ist der Zimmermann?', 'Wie geht es dem Zimmermann?'],
          reply: ['Ja, dem Zimmermann geht es sehr gut!', 'Sim, o carpinteiro está muito bem!'],
        },
        A2: {
          de: 'Haben Sie wieder etwas vom Zimmermann gehört?', pt: 'A senhora teve notícias do carpinteiro de novo?',
          producoes: ['Wie geht es dem Zimmermann Joris?', 'Schreibt der Zimmermann aus Straßburg?'],
          reply: ['Ja, der Zimmermann arbeitet gut und gern in Straßburg.', 'Sim, o carpinteiro trabalha bem e com gosto em Estrasburgo.'],
        },
        B1: {
          de: 'Hat der Zimmermann Joris Ihnen noch einmal aus Straßburg geschrieben?', pt: 'O carpinteiro Joris escreveu para a senhora mais uma vez de Estrasburgo?',
          producoes: ['Wie geht es dem Zimmermann?', 'Haben Sie Post vom Zimmermann?'],
          reply: ['Ja, der Zimmermann lässt alle hier auf dem Platz herzlich grüßen.', 'Sim, o carpinteiro mandou um abraço carinhoso a todos aqui na praça.'],
        },
      }),
      ...C('sommer', 'rev:segel', {
        A2: {
          de: 'Kann man ein neues Segel machen?', pt: 'Dá para fazer uma vela nova?',
          producoes: ['Braucht mein Boot ein Segel?', 'Wie macht man ein Segel?'],
          reply: ['Klar, ein kleines Segel machen wir in fünf Minuten.', 'Claro, uma vela pequena a gente faz em cinco minutos.'],
        },
        B1: {
          de: 'Wie groß sollte das Segel für ein kleines Boot sein?', pt: 'Qual deve ser o tamanho da vela para um barquinho?',
          producoes: ['Welches Segel passt zum Boot?', 'Machen Sie auch ein Segel?'],
          reply: ['Nicht zu groß: ein leichtes Segel hält das Boot schön gerade.', 'Não muito grande: uma vela leve mantém o barco bem reto.'],
        },
      }),
      ...C('sommer', 'rev:weiß', {
        A2: {
          de: 'Passt ein weißes Segel zu jedem Boot?', pt: 'Uma vela branca combina com qualquer barco?',
          producoes: ['Ich mag das weiße Segel.', 'Ist weiße Farbe da?'],
          reply: ['Ja, ein weißes Segel sieht immer sauber und schön aus.', 'Sim, uma vela branca fica sempre limpa e bonita.'],
        },
        B1: {
          de: 'Nehmen die meisten Kinder lieber ein weißes Segel?', pt: 'A maioria das crianças prefere uma vela branca?',
          producoes: ['Ich finde das weiße Segel schön.', 'Passt ein weißes Segel gut?'],
          reply: ['Fast alle wählen ein weißes Segel, weil man es im Wasser sofort sieht.', 'Quase todas escolhem uma vela branca, porque se vê na hora na água.'],
        },
      }),
      ...C('sommer', 'rev:nagel', {
        A1: {
          de: 'Geht das wirklich ohne Nagel?', pt: 'Funciona mesmo sem prego?',
          producoes: ['Ganz ohne Nagel!', 'Baut man ohne Nagel?'],
          reply: ['Ja! Gutes Holz hält ohne Nagel.', 'Sim! Madeira boa aguenta sem prego.'],
        },
        A2: {
          de: 'Hält das Holz wirklich ohne einen Nagel?', pt: 'A madeira aguenta mesmo sem um prego?',
          producoes: ['Ganz ohne Nagel!', 'Wie hält das ohne Nagel?'],
          reply: ['Ja, wenn das Holz genau passt, hält es auch ohne Nagel.', 'Sim, quando a madeira encaixa certinho, ela aguenta mesmo sem prego.'],
        },
        B1: {
          de: 'Hält eine Kiste aus Holz wirklich ganz ohne Nagel?', pt: 'Uma caixa de madeira aguenta mesmo sem nenhum prego?',
          producoes: ['Wie hält Holz ohne Nagel?', 'Ganz ohne einen Nagel!'],
          reply: ['Ja, wenn jedes Stück genau passt, braucht man keinen einzigen Nagel.', 'Sim, quando cada peça encaixa certinho, não se precisa de um único prego.'],
        },
      }),
    ],
  }

  // ── 8. Martina Seidel (`seidel_abend`) ───────────────────────────────────────────────────────────────────
  const seidel_abend: Acrescimo = {
    lines: [
      ...L('seidel', 'rev:weinstube', {
        A1: ['In der Weinstube ist es sehr schön!', 'Na Weinstube é muito agradável!'],
        A2: ['Am Abend kommen in der Weinstube alle Geschichten zusammen.', 'À noite na Weinstube todas as histórias se encontram.'],
        B1: ['Unsere Weinstube ist abends wie das Wohnzimmer der ganzen Nachbarschaft.', 'Nossa Weinstube à noite é como a sala de estar da vizinhança inteira.'],
      }),
      ...L('seidel', 'rev:prost', {
        A1: ['Auf einen guten Abend: Prost!', 'Por uma boa noite: saúde!'],
        A2: ['Auf die Freunde hier in Freiburg: Prost!', 'Aos amigos aqui em Freiburg: saúde!'],
        B1: ['Wenn alle Gläser voll sind, rufen wir hier laut: Prost auf Freiburg!', 'Quando todos os copos estão cheios, gritamos alto aqui: saúde a Freiburg!'],
      }),
      ...L('seidel', 'rev:rätsel', {
        A1: ['Mögen Sie kleine Rätsel am Abend?', 'Você gosta de pequenas adivinhas à noite?'],
        A2: ['Für den nächsten Donnerstag suche ich schon ein neues Rätsel.', 'Para a próxima quinta já estou procurando uma adivinha nova.'],
        B1: ['Herr Meier denkt noch immer an mein letztes Rätsel vom Stammtisch.', 'O Herr Meier ainda está pensando na minha última adivinha do Stammtisch.'],
      }),
      ...L('seidel', 'rev:zahn', {
        A1: ['Ein Kamm hat viele kleine Zähne!', 'Um pente tem muitos dentinhos!'],
        A2: ['Zähne wie ein Krokodil, aber ganz aus Stein — lustig, oder?', 'Dentes como de crocodilo, mas todo de pedra — engraçado, né?'],
        B1: ['Wussten Sie, dass sogar das Krokodil aus Stein am Kanal richtige Zähne hat?', 'Sabia que até o crocodilo de pedra no canal tem dentes de verdade?'],
      }),
      ...L('seidel', 'rev:beißen', {
        A1: ['Keine Angst, ein Kamm beißt nicht!', 'Sem medo, pente não morde!'],
        A2: ['Keine Sorge, das Krokodil im Kanal beißt niemanden.', 'Não se preocupe, o crocodilo do canal não morde ninguém.'],
        B1: ['Jonas erzählt jedem Gast, dass das Krokodil nur beißt, wenn man es vergisst.', 'O Jonas conta para cada visitante que o crocodilo só morde se a gente esquecer dele.'],
      }),
      ...L('seidel', 'rev:kamm', {
        A1: ['Die Antwort im Rätsel war: Kamm!', 'A resposta da adivinha era: pente!'],
        A2: ['Herr Meier hat jetzt immer einen kleinen Kamm in der Tasche.', 'O Herr Meier agora carrega sempre um pentinho no bolso.'],
        B1: ['Seit dem letzten Rätsel bringt Herr Meier aus Spaß einen Kamm zum Stammtisch mit.', 'Desde a última adivinha o Herr Meier traz por brincadeira um pente para o Stammtisch.'],
      }),
      ...L('seidel', 'rev:krokodil', {
        A1: ['Alle Gäste suchen das Krokodil!', 'Todos os visitantes procuram o crocodilo!'],
        A2: ['Fast jeden Abend fragen Gäste hier nach dem Krokodil am Kanal.', 'Quase toda noite clientes perguntam aqui pelo crocodilo do canal.'],
        B1: ['Kaum jemand glaubt am Anfang, dass mitten in Freiburg ein Krokodil liegt.', 'Quase ninguém acredita no começo que no meio de Freiburg há um crocodilo.'],
      }),
      ...L('seidel', 'rev:füttern', {
        A1: ['Man darf das Krokodil nicht füttern!', 'Não se pode alimentar o crocodilo!'],
        A2: ['Die Kinder lachen immer über das Schild: Bitte nicht füttern!', 'As crianças sempre riem da placa: por favor, não alimente!'],
        B1: ['Manche Gäste legen aus Spaß ein Stück Brot hin, obwohl man nicht füttern soll.', 'Alguns clientes deixam de brincadeira um pedaço de pão, embora não se deva alimentar.'],
      }),
      // Ecos rotativos (seg, ter, qua, sex, sab, dom × par/ímpar: no máximo 1–2 por visita)
      ...L('seidel', ['dia:seg', 'semana:par'], {
        A1: ['Die Oma von Frau Hug kam oft.', 'A avó da Frau Hug vinha muito.'],
        A2: ['Meine Oma und die Oma von Frau Hug waren früher oft hier.', 'Minha avó e a avó da Frau Hug vinham muito aqui antigamente.'],
        B1: ['Früher kannte hier noch jede Oma die ganze Geschichte unserer alten Weinstube.', 'Antigamente aqui toda avó ainda conhecia a história inteira da nossa velha Weinstube.'],
      }),
      ...L('seidel', ['dia:seg', 'semana:impar'], {
        A1: ['Schön! Kommen Sie morgen noch einmal!', 'Que bom! Volte amanhã mais uma vez!'],
        A2: ['Wenn es Ihnen gefällt, schauen Sie diese Woche noch einmal vorbei.', 'Se gostar, passe aqui mais uma vez esta semana.'],
        B1: ['Die Geschichte vom Doktor müssen wir uns diese Woche noch einmal anhören.', 'A história do doutor nós precisamos ouvir mais uma vez esta semana.'],
      }),
      ...L('seidel', ['dia:ter', 'semana:par'], {
        A1: ['Der Doktor war kurz auf einen Tee!', 'O doutor passou rapidinho para um chá!'],
        A2: ['Herr Doktor Lenz war eben hier und hat einen heißen Tee getrunken.', 'O doutor Lenz esteve aqui agora há pouco e tomou um chá quente.'],
        B1: ['Doktor Lenz schaut am Dienstag oft auf einen Tee vorbei und liest die Zeitung.', 'O doutor Lenz passa muito na terça para um chá e lê o jornal.'],
      }),
      ...L('seidel', ['dia:ter', 'semana:impar'], {
        A1: ['Unser Wein kommt von guten Trauben.', 'Nosso vinho vem de uvas boas.'],
        A2: ['Für den neuen Wein brauchen wir süße Trauben aus den Bergen.', 'Para o vinho novo precisamos de uvas doces das montanhas.'],
        B1: ['Jede Flasche hier erinnert an die reifen Trauben aus den Bergen rund um Freiburg.', 'Cada garrafa aqui lembra as uvas maduras das montanhas em volta de Freiburg.'],
      }),
      ...L('seidel', ['dia:qua', 'semana:par'], {
        A1: ['Frau Sommer schaut auf die Uhr.', 'A Frau Sommer olha para o relógio.'],
        A2: ['Unsere alte Uhr an der Wand hat Frau Sommer wieder repariert.', 'A Frau Sommer consertou de novo o nosso relógio antigo da parede.'],
        B1: ['Immer wenn unsere große Uhr schlägt, wissen alle Gäste: gleich kommt die nächste Runde.', 'Sempre que o nosso relógio grande bate, todos os clientes sabem: já vem a próxima rodada.'],
      }),
      ...L('seidel', ['dia:qua', 'semana:impar'], {
        A1: ['Frau Hug liebt ihre Enkelin sehr!', 'A Frau Hug ama muito a neta dela!'],
        A2: ['Frau Hug ist so stolz auf ihre Enkelin Lena.', 'A Frau Hug tem tanto orgulho da neta dela, a Lena.'],
        B1: ['Frau Hug erzählt hier am Tisch so gern von ihrer Enkelin Lena und dem Bächle.', 'A Frau Hug gosta tanto de contar aqui à mesa sobre a neta Lena e o Bächle.'],
      }),
      ...L('seidel', ['dia:sex', 'semana:par'], {
        A1: ['Selin hat mir ein Stück Kuchen gebracht!', 'A Selin me trouxe um pedaço de bolo!'],
        A2: ['Heute Nachmittag hat mir Selin ein Stück Kuchen aus dem Café gebracht.', 'Hoje à tarde a Selin me trouxe um pedaço de bolo do café.'],
        B1: ['Selin bringt mir am Freitag manchmal ein Stück Kuchen vorbei, wenn im Café etwas bleibt.', 'A Selin às vezes me traz um pedaço de bolo na sexta quando sobra algo no café.'],
      }),
      ...L('seidel', ['dia:sex', 'semana:impar'], {
        A1: ['Unser Saft aus Äpfeln ist frisch!', 'Nosso suco de maçã está fresquinho!'],
        A2: ['Heute haben wir frischen Saft aus Äpfeln und Birnen vom Markt.', 'Hoje temos suco fresco de maçãs e peras da feira.'],
        B1: ['Wenn Sie keinen Wein möchten: unser Saft aus Äpfeln und Birnen ist heute wunderbar.', 'Se não quiser vinho: nosso suco de maçãs e peras hoje está maravilhoso.'],
      }),
      ...L('seidel', ['dia:sab', 'semana:par'], {
        A1: ['Nach dem Markt kommt Frau Yilmaz.', 'Depois da feira vem a Frau Yilmaz.'],
        A2: ['Frau Yilmaz bringt mir am Samstag oft süße Birnen für die Küche.', 'No sábado a Frau Yilmaz costuma me trazer peras doces para a cozinha.'],
        B1: ['Nach einem langen Tag bringt mir Frau Yilmaz oft noch ein paar Birnen für den Abend.', 'Depois de um dia longo a Frau Yilmaz costuma me trazer ainda umas peras para a noite.'],
      }),
      ...L('seidel', ['dia:dom', 'semana:par'], {
        A1: ['Heute ist jeder Platz noch frei!', 'Hoje todo lugar ainda está livre!'],
        A2: ['Am Sonntag am Abend können Sie den schönsten Platz wählen.', 'No domingo à noite você pode escolher o lugar mais bonito.'],
        B1: ['Am Sonntag ist es ruhig am Platz, da sitzen wir gern noch lange zusammen.', 'No domingo a praça fica calma, e gostamos de ficar sentados juntos até tarde.'],
      }),
      ...L('seidel', ['boot:fertig', 'semana:0'], {
        A1: ['Sie haben Ihr Boot angemalt! Super!', 'Você pintou o seu barco! Demais!'],
        A2: ['Mia sagt, Sie haben Ihr Boot richtig schön angemalt!', 'A Mia disse que você pintou o seu barco muito bonito!'],
        B1: ['Mia hat mir stolz erzählt, dass Sie Ihr eigenes Boot gebaut und angemalt haben.', 'A Mia me contou toda orgulhosa que você construiu e pintou o seu próprio barco.'],
      }),
      ...L('seidel', ['lena:verdade', 'semana:2'], {
        A2: ['Gut, dass niemand mehr Jonas ohne Grund beschuldigt!', 'Que bom que ninguém mais acusa o Jonas sem motivo!'],
        B1: ['Alle sind froh, dass niemand mehr den armen Jonas für das Boot beschuldigt.', 'Todos estão felizes que ninguém mais acusa o pobre Jonas pelo barco.'],
      }),
      ...L('seidel', ['hug:du', 'semana:impar'], {
        A1: ['Sie und Frau Hug duzen sich? Toll!', 'Você e a Frau Hug se tratam por "du"? Que legal!'],
        A2: ['Sie und Frau Hug duzen sich jetzt? Dann gehören Sie zu uns!', 'Você e a Frau Hug agora se tratam por "du"? Então você já é dos nossos!'],
        B1: ['Wenn Frau Hug jemanden duzen möchte, heißt das: Sie sind hier wirklich angekommen.', 'Quando a Frau Hug quer tratar alguém por "du", significa que você chegou aqui de verdade.'],
      }),
    ],
    choices: [
      ...C('seidel', 'rev:rätsel', {
        A1: {
          de: 'Haben Sie heute ein Rätsel?', pt: 'A senhora tem uma adivinha hoje?',
          producoes: ['Noch ein Rätsel, bitte!', 'Ich mag Rätsel!'],
          reply: ['Das nächste Rätsel gibt es am Donnerstag!', 'A próxima adivinha sai na quinta!'],
        },
        A2: {
          de: 'Haben Sie schon ein neues Rätsel für Donnerstag?', pt: 'A senhora já tem uma adivinha nova para quinta?',
          producoes: ['Erzählen Sie ein Rätsel!', 'Ich mag Ihre Rätsel.'],
          reply: ['Ja, aber mein neues Rätsel sage ich erst am Stammtisch!', 'Sim, mas a minha nova adivinha só digo no Stammtisch!'],
        },
        B1: {
          de: 'Können Sie mir schon ein kleines Rätsel verraten?', pt: 'A senhora já pode me contar uma pequena adivinha?',
          producoes: ['Haben Sie ein neues Rätsel?', 'Ich liebe Ihre Rätsel!'],
          reply: ['Nein, mein Rätsel bleibt streng geheim bis Donnerstag am Abend!', 'Não, minha adivinha continua segredo absoluto até quinta à noite!'],
        },
      }),
      ...C('seidel', 'rev:zahn', {
        A1: {
          de: 'Hat das Krokodil große Zähne?', pt: 'O crocodilo tem dentes grandes?',
          producoes: ['Welche Zähne meinen Sie?', 'Viele Zähne!'],
          reply: ['Ja, Zähne aus Stein! Das ist nicht schlimm.', 'Sim, dentes de pedra! Isso não faz mal.'],
        },
        A2: {
          de: 'Hat das Krokodil am Kanal wirklich Zähne?', pt: 'O crocodilo do canal tem dentes mesmo?',
          producoes: ['Wie viele Zähne hat es?', 'Zähne aus Stein!'],
          reply: ['Ja, spitze Zähne aus Stein — aber ganz still.', 'Sim, dentes pontudos de pedra — mas bem quietinhos.'],
        },
        B1: {
          de: 'Zeigt das Krokodil im Kanal eigentlich seine Zähne?', pt: 'O crocodilo do canal mostra os dentes, afinal?',
          producoes: ['Hat das Krokodil Zähne?', 'Man sieht seine Zähne!'],
          reply: ['Allerdings, man sieht seine Zähne deutlich, wenn das Wasser klar ist.', 'Com certeza, vê-se bem os dentes dele quando a água está limpa.'],
        },
      }),
      ...C('seidel', 'rev:füttern', {
        A1: {
          de: 'Darf man das Krokodil füttern?', pt: 'Pode alimentar o crocodilo?',
          producoes: ['Bitte nicht füttern!', 'Niemand darf es füttern.'],
          reply: ['Nein! Auf dem Schild steht: nicht füttern!', 'Não! Na placa está escrito: não alimente!'],
        },
        A2: {
          de: 'Versuchen Leute manchmal, das Krokodil zu füttern?', pt: 'As pessoas às vezes tentam alimentar o crocodilo?',
          producoes: ['Bitte nicht füttern!', 'Darf man es füttern?'],
          reply: ['Nur zum Spaß! Alle wissen: bitte nicht füttern!', 'Só de brincadeira! Todo mundo sabe: por favor, não alimente!'],
        },
        B1: {
          de: 'Hat wirklich schon mal jemand versucht, das Krokodil zu füttern?', pt: 'Alguém já tentou de verdade alimentar o crocodilo?',
          producoes: ['Man darf es nicht füttern.', 'Bitte nicht füttern!'],
          reply: ['Ein paar Kinder wollten ihm mal Brezel geben, aber nicht füttern bleibt Regel!', 'Algumas crianças quiseram dar pretzel para ele, mas não alimentar continua sendo regra!'],
        },
      }),
    ],
  }

  // ── 9. Stammtisch (`seidel_qui`, vozes de `vogt` e `seidel`) ──────────────────────────────────────────────
  const seidel_qui: Acrescimo = {
    lines: [
      ...L('vogt', 'rev:opa', {
        A1: ['Als Opa bin ich sehr stolz!', 'Como avô eu sou muito orgulhoso!'],
        A2: ['Meine Enkelin sagt immer: Opa, erzähl noch eine Geschichte!', 'Minha neta sempre diz: vovô, conta mais uma história!'],
        B1: ['Als Opa freut man sich über jeden Abend, an dem die ganze Familie zusammen am Tisch sitzt.', 'Como avô a gente se alegra com cada noite em que a família inteira senta junta.'],
      }),
      ...L('vogt', 'rev:trick', {
        A1: ['Jeder Mensch kennt einen guten Trick!', 'Todo mundo conhece um bom truque!'],
        A2: ['Für das Bächle habe ich damals einen alten Trick gelernt.', 'Para o Bächle eu aprendi naquela época um truque antigo.'],
        B1: ['Ein alter Trick ersetzt keine Arbeit, aber im richtigen Moment hilft er enorm.', 'Um truque antigo não substitui o trabalho, mas na hora certa ajuda demais.'],
      }),
      ...L('vogt', 'rev:schreiner', {
        A1: ['Ich war lange Schreiner hier!', 'Fui marceneiro aqui por muito tempo!'],
        A2: ['Als Schreiner kennt man gutes Holz sofort.', 'Como marceneiro a gente conhece madeira boa na hora.'],
        B1: ['Ein Schreiner vergisst nie das erste Stück aus Holz, das er selbst gebaut hat.', 'Um marceneiro nunca esquece a primeira peça de madeira que construiu sozinho.'],
      }),
      ...L('vogt', 'rev:meins', {
        A1: ['Das Glas ist meins, das ist deins!', 'Esse copo é meu, aquele é seu!'],
        A2: ['Pass auf beim Glas: das linke ist meins, das rechte deins!', 'Cuidado com o copo: o da esquerda é meu, o da direita é seu!'],
        B1: ['Bei uns am Stammtisch weiß jeder sofort, welches Glas meins und welches deins ist.', 'Aqui no nosso Stammtisch todo mundo sabe na hora qual copo é meu e qual é seu.'],
      }),
      // Ecos rotativos por semana (semana:0..3 -> no máximo 1 fala extra por visita)
      ...L('seidel', ['semana:0', 'rennen:mia'], {
        A1: ['Mia wollte unbedingt gewinnen! Super!', 'A Mia queria muito ganhar! Demais!'],
        A2: ['Mia redet noch immer vom Rennen und vom Gewinnen.', 'A Mia ainda fala da corrida e de ganhar.'],
        B1: ['Seit dem Rennen am Samstag glaubt Mia, sie kann jetzt jedes Spiel gewinnen.', 'Desde a corrida de sábado a Mia acha que agora pode ganhar qualquer jogo.'],
      }),
      ...L('vogt', 'semana:1', {
        A1: ['Der Zimmermann Joris erinnert mich an früher.', 'O carpinteiro Joris me lembra de antigamente.'],
        A2: ['Der junge Zimmermann Joris ist genau wie wir früher auf der Walz.', 'O jovem carpinteiro Joris é exatamente como nós antigamente na Walz.'],
        B1: ['Als der Zimmermann Joris hier war, dachte ich sofort an meine eigenen Jahre auf der Walz.', 'Quando o carpinteiro Joris esteve aqui, pensei logo nos meus próprios anos de Walz.'],
      }),
      ...L('vogt', 'semana:2', {
        A1: ['Die Kiste von Nico habe ich gern gebaut!', 'Eu construí a caixa do Nico com prazer!'],
        A2: ['Die Kiste für Nico war eine schöne Arbeit aus gutem Holz.', 'A caixa para o Nico foi um belo trabalho de boa madeira.'],
        B1: ['Die kleine Kiste für das Fahrrad von Nico war an einem Nachmittag fertig, gute alte Arbeit.', 'A caixinha para a bicicleta do Nico ficou pronta numa tarde, bom trabalho à moda antiga.'],
      }),
      ...L('seidel', 'semana:3', {
        A1: ['Guter Wein am Abend! Prost!', 'Bom vinho à noite! Saúde!'],
        A2: ['Wenn es oben kalt ist, heben wir hier das Glas: Prost!', 'Quando lá em cima faz frio, levantamos o copo aqui: saúde!'],
        B1: ['Nach einem kalten Sonntag am Berg schmeckt es hier doppelt so gut — Prost!', 'Depois de um domingo frio na montanha fica duas vezes mais gostoso aqui — saúde!'],
      }),
    ],
    choices: [
      ...C('vogt', 'rev:trick', {
        A1: {
          de: 'Verraten Sie mir Ihren Trick?', pt: 'O senhor me conta o seu truque?',
          producoes: ['Wie geht der Trick?', 'Ist das ein guter Trick?'],
          reply: ['Mein Trick: vorne ist das Boot leicht!', 'Meu truque: na frente o barco é leve!'],
        },
        A2: {
          de: 'Was war Ihr Trick für das Boot?', pt: 'Qual era o seu truque para o barco?',
          producoes: ['Wie geht Ihr Trick?', 'Verraten Sie mir den Trick?'],
          reply: ['Mein Trick ist für die Kurve: vorne schön leicht!', 'Meu truque é para a curva: bem leve na frente!'],
        },
        B1: {
          de: 'Verraten Sie uns am Stammtisch endlich Ihren alten Trick?', pt: 'O senhor finalmente conta o seu velho truque aqui no Stammtisch?',
          producoes: ['Wie funktioniert der Trick?', 'Was ist Ihr Trick?'],
          reply: ['Na gut: Mein Trick ist für die Kurve, das Boot muss vorne leicht sein!', 'Tá bom: meu truque é para a curva, o barco tem que ser leve na frente!'],
        },
      }),
      ...C('vogt', 'rev:schreiner', {
        A1: {
          de: 'Waren Sie lange Schreiner?', pt: 'O senhor foi marceneiro por muito tempo?',
          producoes: ['Sind Sie Schreiner?', 'Waren Sie Schreiner?'],
          reply: ['Ja! Ein Schreiner liebt gutes Holz.', 'Sim! Um marceneiro ama boa madeira.'],
        },
        A2: {
          de: 'Waren Sie lange als Schreiner tätig?', pt: 'O senhor trabalhou muito tempo como marceneiro?',
          producoes: ['Sind Sie Schreiner?', 'Ein guter Schreiner!'],
          reply: ['Viele Jahre als Schreiner, und kein einziger Tag war langweilig.', 'Muitos anos como marceneiro, e nenhum dia foi entediante.'],
        },
        B1: {
          de: 'Was hat Ihnen als Schreiner am meisten Freude gemacht?', pt: 'O que mais lhe deu alegria como marceneiro?',
          producoes: ['Wie war die Arbeit als Schreiner?', 'Waren Sie gern Schreiner?'],
          reply: ['Als Schreiner sieht man am Abend sofort, was die eigenen Hände geschaffen haben.', 'Como marceneiro a gente vê à noite na hora o que as próprias mãos criaram.'],
        },
      }),
      ...C('vogt', 'rev:meins', {
        A1: {
          de: 'Ist das Glas meins oder deins?', pt: 'Esse copo é meu ou seu?',
          producoes: ['Das ist meins!', 'Das da ist deins!'],
          reply: ['Haha, das volle Glas ist deins, das leere meins!', 'Haha, o copo cheio é seu, o vazio é meu!'],
        },
        A2: {
          de: 'Warte mal: welches Glas ist meins?', pt: 'Espera aí: qual copo é meu?',
          producoes: ['Das linke ist meins.', 'Ist das meins oder deins?'],
          reply: ['Das hier am Tisch ist deins, das andere ist meins!', 'Este aqui na mesa é seu, o outro é meu!'],
        },
        B1: {
          de: 'Ich komme durcheinander: welches Glas ist meins und welches deins?', pt: 'Estou me confundindo: qual copo é meu e qual é seu?',
          producoes: ['Welches ist meins?', 'Das ist deins, das ist meins!'],
          reply: ['Kein Problem: das mit dem Saft ist deins, der Wein ist meins!', 'Sem problema: o de suco é seu, o vinho é meu!'],
        },
      }),
    ],
  }

  // ── 10. Dr. Lenz (`lenz_sonntag`) ────────────────────────────────────────────────────────────────────────
  const lenz_sonntag: Acrescimo = {
    lines: [
      ...L('lenz', 'rev:archiv', {
        A1: ['Im Archiv liegen sehr alte Bücher.', 'No arquivo ficam livros muito antigos.'],
        A2: ['Ab Montag bin ich wieder den ganzen Tag im Archiv.', 'A partir de segunda volto a ficar o dia todo no arquivo.'],
        B1: ['Im Archiv finde ich fast jede Woche eine alte Notiz über unsere Altstadt.', 'No arquivo eu acho quase toda semana uma anotação antiga sobre o nosso centro antigo.'],
      }),
      ...L('lenz', 'rev:maß', {
        A1: ['Das alte Maß hängt am Münster!', 'A medida antiga fica no Münster!'],
        A2: ['Am Münster sieht man das alte Maß für Brot noch genau.', 'No Münster ainda se vê direitinho a medida antiga de pão.'],
        B1: ['Das alte Maß in der Wand vom Münster stammt noch aus dem Mittelalter.', 'A medida antiga na parede do Münster ainda é da Idade Média.'],
      }),
      ...L('lenz', 'rev:stein', {
        A1: ['Die Steine am Boden sind alt.', 'As pedras no chão são antigas.'],
        A2: ['Die kleinen Steine in den Straßen kommen fast alle aus dem Rhein.', 'As pedrinhas nas ruas vêm quase todas do Reno.'],
        B1: ['Jeder Stein am Münster erzählt, wer diese Stadt vor Jahrhunderten erbaut hat.', 'Cada pedra do Münster conta quem construiu esta cidade há séculos.'],
      }),
      ...L('lenz', 'rev:schlüssel', {
        A1: ['Ich habe den Schlüssel vom Archiv.', 'Eu tenho a chave do arquivo.'],
        A2: ['Diesen schweren Schlüssel zum Archiv trage ich immer bei mir.', 'Esta chave pesada do arquivo eu carrego sempre comigo.'],
        B1: ['Der alte Schlüssel zum Archiv ist fast so schwer wie ein kleines Stück Eisen.', 'A chave antiga do arquivo é quase tão pesada quanto um pedaço de ferro.'],
      }),
      ...L('lenz', 'rev:schild', {
        A1: ['Jedes Schild am Platz erklärt etwas.', 'Cada placa na praça explica algo.'],
        A2: ['Lesen Sie mal das kleine Schild an der Wand vom Münster!', 'Leia a plaquinha na parede do Münster!'],
        B1: ['Ein gutes Schild am richtigen Haus spart vielen Besuchern einen ganzen Führer.', 'Uma boa placa na casa certa poupa a muitos visitantes um guia inteiro.'],
      }),
      // Ecos rotativos (semana:0..3 × manha/tarde: no máximo 1 fala extra por visita)
      ...L('lenz', ['semana:0', 'periodo:manha'], {
        A1: ['Früher kam jeder Bäcker hier vorbei.', 'Antigamente todo padeiro passava aqui.'],
        A2: ['Früher musste jeder Bäcker in Freiburg sein Brot prüfen lassen.', 'Antigamente todo padeiro em Freiburg tinha que deixar conferir seu pão.'],
        B1: ['Im Mittelalter musste jeder Bäcker in Freiburg sein Brot nach dem Maß prüfen lassen.', 'Na Idade Média todo padeiro em Freiburg tinha que deixar conferir seu pão pela medida.'],
      }),
      ...L('lenz', ['semana:0', 'periodo:tarde'], {
        A1: ['Die große Uhr schlägt später wieder.', 'O relógio grande bate mais tarde de novo.'],
        A2: ['Hören Sie die alte Uhr am Münster? Gleich ist es drei.', 'Ouve o relógio antigo no Münster? Já vão dar três horas.'],
        B1: ['Am Sonntag am Nachmittag hört man die große Uhr vom Münster über den ganzen Platz.', 'No domingo à tarde ouve-se o relógio grande do Münster pela praça inteira.'],
      }),
      ...L('lenz', ['semana:1', 'periodo:manha'], {
        A1: ['Die Straße heißt heute noch genauso!', 'A rua ainda se chama igual hoje!'],
        A2: ['Wissen Sie, wie dieser alte Weg hier heißt?', 'Sabe como este caminho antigo aqui se chama?'],
        B1: ['Viele kleine Straßen hier heißen seit vielen hundert Jahren noch genau gleich.', 'Muitas ruazinhas aqui se chamam exatamente igual há muitos séculos.'],
      }),
      ...L('lenz', ['semana:1', 'periodo:tarde'], {
        A1: ['Ich lese alte Texte oft noch einmal.', 'Eu leio textos antigos muitas vezes de novo.'],
        A2: ['Gute alte Seiten lese ich am Sonntag gern noch einmal in Ruhe.', 'Páginas antigas boas eu gosto de ler mais uma vez com calma no domingo.'],
        B1: ['Manchmal muss ich eine alte Schrift noch einmal lesen, bis ich jedes Wort verstehe.', 'Às vezes preciso ler um escrito antigo mais uma vez até entender cada palavra.'],
      }),
      ...L('lenz', ['semana:2', 'periodo:manha'], {
        A1: ['Im Buch markiere ich wichtige Jahre.', 'No livro eu marco anos importantes.'],
        A2: ['In meinen Büchern markiere ich jedes alte Datum mit einem Blatt.', 'Nos meus livros eu marco cada data antiga com uma folha.'],
        B1: ['Auf meiner alten Karte der Stadt markiere ich alle Häuser, die vor 1500 gebaut wurden.', 'No meu mapa antigo da cidade eu marco todas as casas construídas antes de 1500.'],
      }),
      ...L('lenz', ['semana:2', 'periodo:tarde'], {
        A1: ['Das Krokodil aus Stein nicht füttern!', 'Não alimentar o crocodilo de pedra!'],
        A2: ['Das Schild am Kanal ist lustig: Stein kann man nicht füttern!', 'A placa no canal é engraçada: pedra não se pode alimentar!'],
        B1: ['Selbst im Archiv lachen wir über das Schild: Ein Krokodil aus Stein füttern!', 'Até no arquivo a gente ri da placa: alimentar um crocodilo de pedra!'],
      }),
      ...L('lenz', ['semana:3', 'periodo:manha'], {
        A1: ['Die Geschichte ist oft ein Rätsel!', 'A história muitas vezes é uma adivinha!'],
        A2: ['Jedes alte Buch ist für mich wie ein spannendes Rätsel.', 'Cada livro antigo é para mim como uma adivinha empolgante.'],
        B1: ['Geschichte ist im Grunde ein großes Rätsel, das man Stück für Stück löst.', 'História é no fundo uma grande adivinha que se resolve pedaço por pedaço.'],
      }),
    ],
    choices: [
      ...C('lenz', 'rev:archiv', {
        A1: {
          de: 'Ist das Archiv groß?', pt: 'O arquivo é grande?',
          producoes: ['Was liegt im Archiv?', 'Wo ist das Archiv?'],
          reply: ['Ja, im Archiv stehen tausend alte Bücher!', 'Sim, no arquivo há mil livros antigos!'],
        },
        A2: {
          de: 'Darf man das Archiv auch besuchen?', pt: 'A gente também pode visitar o arquivo?',
          producoes: ['Wann ist das Archiv offen?', 'Was gibt es im Archiv?'],
          reply: ['Unter der Woche ist das Archiv offen, kommen Sie gern!', 'Durante a semana o arquivo fica aberto, venha quando quiser!'],
        },
        B1: {
          de: 'Was ist das älteste Stück in Ihrem Archiv?', pt: 'Qual é a peça mais antiga no seu arquivo?',
          producoes: ['Was gibt es im Archiv?', 'Wie alt ist das Archiv?'],
          reply: ['Im Archiv liegen Urkunden aus der Zeit, als die Stadt ganz jung war.', 'No arquivo há documentos da época em que a cidade era bem jovem.'],
        },
      }),
      ...C('lenz', 'rev:maß', {
        A1: {
          de: 'Ist das Maß am Münster echt?', pt: 'A medida no Münster é verdadeira?',
          producoes: ['Wo ist das Maß?', 'Stimmt das Maß noch?'],
          reply: ['Ja! Das Maß im Stein ist ganz echt.', 'Sim! A medida na pedra é bem verdadeira.'],
        },
        A2: {
          de: 'Stimmt das alte Maß am Münster noch heute?', pt: 'A medida antiga no Münster ainda vale hoje?',
          producoes: ['Wo genau ist das Maß?', 'Ist das Maß aus Stein?'],
          reply: ['Ja, das Maß im Stein zeigt noch immer genau die alte Größe.', 'Sim, a medida na pedra ainda mostra exatamente o tamanho antigo.'],
        },
        B1: {
          de: 'Warum hat man das Maß damals direkt am Münster angebracht?', pt: 'Por que colocaram a medida direto no Münster naquela época?',
          producoes: ['Wo ist das alte Maß?', 'Wozu diente das Maß?'],
          reply: ['Weil jeder auf dem Markt sofort das richtige Maß prüfen konnte!', 'Porque todo mundo na feira podia conferir a medida certa na hora!'],
        },
      }),
    ],
  }

  return {
    hug_dia,
    yilmaz_dia,
    meier_dia,
    hoffmann_dia,
    selin_dia,
    nico_dia,
    sommer_auftrag,
    seidel_abend,
    seidel_qui,
    lenz_sonntag,
  }
}

export const VOLTAM_FREIBURG: Record<Level, Record<string, Acrescimo>> = {
  A1: montar('A1'),
  A2: montar('A2'),
  B1: montar('B1'),
}
