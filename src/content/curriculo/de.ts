// Currículo de alemão (Freiburg). Sequência principal: Netzwerk neu A1 (2019) e A2 (2020), Ernst Klett Sprachen.
// Cruzamento: Goethe-Zertifikat A1: Start Deutsch 1 e Goethe-Zertifikat A2 (Wortlisten e Durchführungsbestimmungen).
// O exame do Goethe-Institut define seções e listas de vocabulário, mas não amarra itens a capítulos de livro:
// toda associação capítulo/item ↔ seção do exame é leitura nossa (`interpretacao: true`); só a estrutura e os tempos
// oficiais da prova levam `interpretacao: false`. Fontes conferidas na web em 07/12/2026.
// Títulos em português são nossos; formas em alemão são expressões comuns do idioma, não texto das fontes.
import type { CurriculoIdioma, RefExame } from '../../core/curriculo.ts'
import type { Skill } from '../../core/pedagogia.ts'
import { item, montar, type Licao } from './_montar.ts'

const goethe = (nivel: 'A1' | 'A2', secao: string, nota?: string): RefExame => ({
  exame: 'Goethe', nivel, secao, interpretacao: true, ...(nota ? { nota } : {}),
})

const exameCan = (nivel: 'A1' | 'A2') => (h: Skill[]): RefExame[] => {
  const r: RefExame[] = []
  if (h.includes('fala')) r.push(goethe(nivel, 'Sprechen'))
  if (h.includes('escuta')) r.push(goethe(nivel, 'Hören'))
  if (h.includes('leitura')) r.push(goethe(nivel, 'Lesen'))
  if (h.includes('escrita')) r.push(goethe(nivel, 'Schreiben'))
  return r
}

// Netzwerk neu A1 (Kursbuch, 1. Auflage 2019, ISBN 978-3-12-607156-7): 12 capítulos (Kapitel 1–12).
// Sumário conferido via DNB (d-nb.info/1186401486/04 e d-nb.info/1183131631/04).
const a1: Licao[] = [
  { secao: 'Kapitel 1 (Guten Tag!)', can: [
    ['cumprimentar', 'fe', 'Cumprimentar conforme a hora do dia (informal e formal)', ['Hallo', 'Guten Morgen', 'Guten Tag', 'Guten Abend', 'Willkommen'], undefined, true],
    ['despedir-se', 'fe', 'Despedir-se ao sair ou encerrar uma conversa', ['Tschüss', 'Auf Wiedersehen', 'Bis morgen', 'Bis Donnerstag', 'Bis Samstag', 'Gute Reise'], undefined, true],
    ['apresentar-se', 'fe', 'Apresentar-se, apresentar outra pessoa e perguntar o nome', ['Ich bin', 'Ich heiße', 'Wie heißt', 'Das ist meine Tochter', 'Kennen wir uns', 'Schön, Sie kennenzulernen'], undefined, true],
    ['perguntar-como-esta', 'fe', 'Perguntar como alguém está e responder', ['Wie geht es', 'Gut, danke', 'es geht mir', 'geht es mir nicht gut'], undefined, true],
    ['falar-de-paises-e-linguas', 'fe', 'Falar de origem, países e línguas que fala ou aprende', ['Woher kommst du', 'Woher kommen Sie', 'Ich lerne Deutsch', 'Aus Kyoto', 'aus Japan', 'Dein Deutsch', 'Ihr Deutsch'], undefined, true],
    ['contar-ate-vinte', 'fe', 'Entender e dizer números básicos e pequenas contagens', ['zwanzig', 'ein Euro', 'zwei Äpfel', 'zwei Birnen', 'zwei Kaffee', 'drei Bilder', 'eins zu eins', 'zwei zu null'], undefined, true],
    ['soletrar-e-passar-contato', 'few', 'Soletrar o nome e passar telefone ou e-mail'],
  ], gram: [
    ['perguntas-w', 'Perguntas com palavra interrogativa (Wer, Was, Wo, Woher, Wie)', ['Wer bist du', 'Wer hat', 'Wer sitzt', 'Was machst du', 'Was machen Sie', 'Was ist', 'Wo ist', 'Woher kommst', 'Wie heißt', 'Wie geht es']],
    ['verbo-posicao-2', 'Ordem da frase declarativa e conjugação regular no presente (ich, du, Sie)', ['Ich bin', 'Ich habe', 'Ich lerne', 'Ich arbeite', 'Ich wohne', 'Ich komme', 'Ich suche', 'Ich sehe']],
  ] },
  { secao: 'Kapitel 2 (Freunde, Kollegen und ich)', can: [
    ['falar-de-hobbys', 'fe', 'Falar de passatempos, gostos e atividades de tempo livre', ['Ich liebe', 'Spielen wir', 'Ich baue', 'Ich fahre Fahrrad', 'Viel Spaß'], undefined, true],
    ['combinar-encontro-simples', 'fe', 'Combinar um encontro simples e aceitar ou recusar com educação', ['Ja, gern', 'Nein, danke', 'Heute nicht', 'Ich komme', 'Morgen wieder', 'Gehen wir zusammen'], undefined, true],
    ['dizer-dias-da-semana', 'fe', 'Nomear os dias da semana e situar compromissos neles', ['am Donnerstag', 'am Samstag', 'am Sonntag', 'Donnerstag', 'Samstag', 'Sonntag', 'jeden Tag'], undefined, true],
    ['falar-de-trabalho-e-profissao', 'fe', 'Falar de profissão, ofício e trabalho no dia a dia', ['Ich arbeite', 'Arbeiten Sie', 'Ich bin Schreiner', 'Zimmermann', 'Bäcker', 'Werkstatt', 'arbeiten'], undefined, true],
    ['preencher-formulario-basico', 'lw', 'Ler e preencher formulário simples com dados pessoais'],
  ], gram: [
    ['pergunta-sim-nao', 'Pergunta de sim ou não (verbo na 1ª posição)', ['Haben Sie', 'Hast du', 'Arbeiten Sie', 'Sind die Brezeln', 'Ist dein Boot', 'Ist es gefährlich', 'Ist es schlimm', 'Ist Kyoto weit', 'Bleibst du', 'Siehst du', 'Duzen hier alle']],
    ['artigo-definido-plural', 'Artigo definido (der, die, das) e plural básico dos substantivos', ['das Boot', 'die Brezel', 'die Brezeln', 'die Bäckerei', 'die Werkstatt', 'der Markt', 'das Fahrrad', 'die Kette', 'das Krokodil']],
    ['haben-e-sein-presente', 'Verbos haben e sein no presente', ['Ich bin', 'Du bist', 'Sie sind', 'Ich habe', 'Hast du', 'Haben Sie', 'hat eine Werkstatt', 'hat Platz']],
  ] },
  { secao: 'Kapitel 3 (In Hamburg)', can: [
    ['nomear-lugares-na-cidade', 'fe', 'Nomear prédios, lojas e lugares comuns da cidade', ['Bäckerei', 'Weinstube', 'Werkstatt', 'Münster', 'Markt', 'Café', 'Archiv', 'Kanal', 'Schlossberg'], undefined, true],
    ['perguntar-e-dar-caminho', 'fe', 'Perguntar onde fica um lugar e entender ou dar indicações de caminho', ['Entschuldigung', 'Wo ist', 'geradeaus', 'nebenan', 'im Süden', 'drüben', 'Durch das', 'am Kanal', 'am Münster'], undefined, true],
    ['falar-de-transporte', 'fe', 'Nomear meios de transporte e deslocamentos pela cidade', ['Fahrrad', 'Ich fahre Fahrrad', 'mit dem Zug', 'mit dem Bus', 'die Straßenbahn'], undefined, true],
    ['perguntar-sobre-coisas', 'fe', 'Perguntar o que algo é ou quem faz algo', ['Was ist das', 'Was ist da drin', 'Was steht auf', 'Was siehst du', 'Wie alt ist das'], undefined, true],
    ['meses-e-estacoes', 'fe', 'Nomear meses e estações do ano', ['im Winter', 'im Sommer', 'im Frühling', 'im Herbst', 'im Januar']],
  ], gram: [
    ['artigo-indefinido-e-negacao', 'Artigo indefinido (ein, eine) e negação com kein / keine', ['eine Brezel, bitte', 'möchte eine Brezel', 'baue ein Boot', 'hat eine Werkstatt', 'sucht eine Werkstatt', 'ein Schlüssel', 'ein Buch', 'eine Traube', 'Kein Nagel', 'Keine Sorge']],
    ['imperativo-sie', 'Imperativo formal com Sie para convidar, orientar ou pedir', ['Probieren Sie', 'Setzen Sie sich', 'Sagen Sie', 'Fragen Sie', 'Erzählen Sie', 'Zeigen Sie', 'Rufen Sie']],
    ['adjetivo-com-sein', 'Predicado com sein + adjetivo (descrever qualidades)', ['ist richtig', 'ist kaputt', 'ist sehr alt', 'Du bist schnell', 'ist voll', 'ist kalt', 'ist weit', 'ist schlimm', 'ist berühmt']],
  ] },
  { secao: 'Kapitel 4 (Guten Appetit!)', can: [
    ['fazer-compras-de-alimentos', 'fe', 'Fazer compras na padaria ou no mercado e perguntar o preço', ['Eine Brezel, bitte', 'kleine Brezel, bitte', 'Zwei Brezeln, bitte', 'Zwei, bitte', 'Einen Nusszopf, bitte', 'Zwei Äpfel, bitte', 'Zwei Birnen, bitte', 'Ein Stück', 'eine Tüte, bitte', 'Was kostet', 'Was kostet das', 'Wie viel kostet', 'Ein Euro', 'Billiger, bitte'], undefined, true],
    ['pedir-comida-e-bebida', 'fe', 'Pedir comida e bebida em café, padaria ou restaurante', ['Was möchten Sie', 'Ich möchte', 'hätte gern', 'Einen Saft, bitte', 'Einen Kaffee', 'Zwei Kaffee', 'Einen Tee', 'einen Kuchen', 'Mit Milch', 'Ohne Milch'], undefined, true],
    ['falar-de-preferencias-alimentares', 'fe', 'Dizer de que comidas e bebidas gosta ou não gosta', ['Ich liebe Äpfel', 'Ich liebe Bergkäse', 'Ich möchte etwas essen', 'ganz frisch', 'Nur probieren'], undefined, true],
    ['conversar-a-mesa', 'fe', 'Reagir à mesa, oferecer e agradecer por comida ou bebida', ['Guten Appetit', 'Prost', 'Danke schön', 'Ja, bitte', 'Nein, danke'], undefined, true],
  ], gram: [
    ['acusativo-basico', 'Acusativo com artigos e verbos transitivos (haben, brauchen, suchen, möchten)', ['einen Saft', 'einen Kaffee', 'einen Kuchen', 'einen Tee', 'einen Schlüssel', 'einen Stempel', 'einen Trick', 'braucht eine Kiste', 'eine Tüte, bitte']],
    ['moegen-e-moechten', 'Verbos mögen e möchten para expressar gosto e pedidos educados', ['Was möchten Sie', 'Ich möchte', 'möchte gern', 'mag ich', 'mögen Sie']],
  ] },
  { secao: 'Kapitel 5 (Alltag und Familie)', can: [
    ['entender-e-dizer-horas', 'fe', 'Perguntar, entender e dizer as horas e a duração', ['Wie spät ist es', 'Wie lange dauert', 'Wie lange brauchen Sie', 'Wie lange waren Sie', 'Seit wann'], undefined, true],
    ['falar-da-rotina-diaria', 'fe', 'Descrever o dia a dia e hábitos recorrentes', ['jeden Tag', 'morgens', 'abends', 'Wie immer', 'Heute ist', 'Am Berg'], undefined, true],
    ['falar-da-familia', 'fe', 'Apresentar membros da família e relações de parentesco', ['Meine Enkelin', 'Opa Vogt', 'Papa hat', 'Papa kommt', 'meine Oma', 'für Kinder', 'in der Schule'], undefined, true],
    ['marcar-compromisso-e-desculpar-se', 'fe', 'Marcar um encontro ou pedir desculpas por atraso ou engano', ['Entschuldigung', 'entschuldigen', 'Tut mir leid', 'Keine Sorge'], undefined, true],
  ], gram: [
    ['tempo-am-um-von-bis', 'Expressões de tempo com am, um, von … bis, seit', ['am Donnerstag', 'am Samstag', 'am Sonntag', 'Bis morgen', 'Bis Donnerstag', 'Bis Samstag', 'Seit wann', 'Seit 1120']],
    ['artigos-possessivos', 'Artigos possessivos no nominativo e acusativo (mein, dein, Ihr)', ['Mein Boot', 'Meine Enkelin', 'Meine Brezeln', 'meine Werkstatt', 'Mein Fahrrad', 'Mein Fuß', 'Dein Deutsch', 'dein Boot', 'Ihr Deutsch', 'Ihre Enkelin']],
    ['verbos-modais-basicos', 'Verbos modais müssen, können, wollen com verbo principal no fim (Satzklammer)', ['Kann ich helfen', 'Kannst du', 'Können Sie', 'Sie kann', 'Was will', 'Er will', 'Ich muss', 'müssen wir']],
  ] },
  { secao: 'Kapitel 6 (Zeit mit Freunden)', can: [
    ['dizer-datas-e-aniversarios', 'fe', 'Entender e dizer datas e falar de aniversários ou eventos', ['am ersten', 'Geburtstag', 'Heute ist das Rennen', 'Morgen ist Stammtisch', 'Morgen ist das Rennen']],
    ['escrever-e-entender-convite', 'lw', 'Entender ou escrever convite curto para encontro ou festa'],
    ['pagar-e-pedir-a-conta', 'fe', 'Pedir e pagar no café, bar ou padaria', ['Hier, ein Euro', 'Ein Euro zehn', 'Sie zahlen', 'Für dich gratis', 'Die Rechnung, bitte', 'Das stimmt nicht', 'Das ist nicht richtig', 'Das ist falsch', 'Noch vierzig Cent'], undefined, true],
    ['contar-um-evento', 'fe', 'Falar sobre um evento ou encontro que aconteceu', ['Das Rennen war toll', 'Schön, dass Sie', 'war heute', 'waren Sie']],
  ], gram: [
    ['verbos-separaveis', 'Verbos separáveis (aufmachen, einkaufen, mitkommen, anfangen)', ['aufmachen', 'mache auf', 'fängt an', 'kaufe ein', 'komm mit']],
    ['pronomes-acusativo-e-fuer', 'Pronomes pessoais no acusativo (mich, dich, Sie) e preposição für + acusativo', ['Für dich', 'für mich', 'für Sie', 'für Kinder', 'für mein Boot', 'für Brot', 'dich zu sehen']],
    ['praeteritum-haben-e-sein', 'Pretérito de haben e sein (war, waren, hatte, hattest)', ['war es nicht', 'Ich war im', 'war heute', 'waren Sie', 'Das Rennen war', 'war am Fahrrad', 'Du hattest recht']],
  ] },
  { secao: 'Kapitel 7 (Arbeitsalltag)', can: [
    ['falar-do-dia-de-trabalho', 'few', 'Falar ou escrever sobre o cotidiano de trabalho e tarefas', ['Arbeiten Sie lange', 'Was machen wir zuerst', 'Erst messen', 'Erst öffnen', 'ohne Kaffee arbeite ich nicht']],
    ['localizar-com-dativo', 'fe', 'Indicar onde pessoas ou lugares ficam usando preposições de lugar', ['in der Weinstube', 'in der Werkstatt', 'in der Schule', 'im Café', 'im Archiv', 'im Kanal', 'am Münster', 'am Bächle', 'auf dem Schild', 'auf dem Markt', 'Vor der Bäckerei'], undefined, true],
    ['puxar-conversa-curta', 'fe', 'Fazer conversa breve e cordial no cotidiano (small talk)', ['Schön, dich zu sehen', 'Da sind Sie ja', 'Wie immer', 'Nur Hallo sagen', 'Du bist auch neu hier'], undefined, true],
    ['responder-carta-ou-mensagem', 'lw', 'Ler e responder carta ou bilhete curto'],
  ], gram: [
    ['conectores-und-oder-aber', 'Conectar frases com und, oder e aber', ['und einen Kuchen', 'und eine Brezel', 'Mit Milch oder ohne', 'oder nicht', 'aber danke', 'Aber du baust', 'Aber es ist']],
    ['dativo-com-mit-e-lugar', 'Artigo no dativo, preposição mit + dativo e preposições locativas com dativo', ['Mit Äpfeln', 'mit Kaffee', 'mit Milch', 'in der Weinstube', 'in der Werkstatt', 'am Wasser', 'aus Holz', 'aus Stein', 'aus dem Rhein', 'vom Markt']],
  ] },
  { secao: 'Kapitel 8 (Fit und gesund)', can: [
    ['nomear-partes-do-corpo', 'fe', 'Nomear partes do corpo e comentar um incômodo físico', ['Mein Fuß', 'der Zahn', 'tut weh', 'Kopfschmerzen'], undefined, true],
    ['falar-de-saude-e-conselhos', 'fe', 'Dizer que não se sente bem, desejar melhoras e entender orientações', ['heute geht es mir nicht gut', 'Gute Besserung', 'Ist das schlimm', 'zum Arzt'], undefined, true],
    ['dar-e-entender-instrucoes', 'fe', 'Dar e entender instruções, avisos e pedidos diretos', ['Bitte ruhig', 'Vorsicht', 'Frag Frau', 'Frag in der Weinstube', 'Such drei', 'Komm, ich zeige', 'Bitte nicht füttern'], undefined, true],
  ], gram: [
    ['imperativo-du-ihr-sie', 'Imperativo nas formas du, ihr e Sie', ['Frag Frau', 'Frag in der Weinstube', 'Such drei', 'Schau mal', 'Komm, ich zeige', 'Probieren Sie', 'Setzen Sie sich']],
    ['modais-sollen-duerfen', 'Verbos modais sollen e (nicht) dürfen para orientação, permissão e proibição', ['Darf ich', 'darf nicht', 'nicht füttern', 'soll ich', 'sollen wir']],
  ] },
  { secao: 'Kapitel 9 (Meine Wohnung)', can: [
    ['descrever-moradia-e-espaco', 'felw', 'Descrever moradia, cômodos, espaço ou o que há em um lugar', ['hat Platz', 'wie zu Hause', 'die Wohnung', 'das Zimmer', 'im Kanal wohnt']],
    ['expressar-agrado-e-desagrado', 'fe', 'Expressar agrado, admiração ou desagrado sobre algo', ['Wie schön', 'Super', 'Toll', 'das schönste', 'Gefällt mir'], undefined, true],
    ['nomear-cores', 'fe', 'Nomear cores e perguntar qual cor alguém prefere', ['Welche Farbe', 'Das rote', 'Das grüne', 'Rot, bitte', 'Blau, bitte', 'Grün, bitte', 'wird weiß'], undefined, true],
  ], gram: [
    ['preposicoes-duplas-dativo', 'Preposições de lugar (in, an, auf, vor, neben, über, unter) com dativo', ['in der Tüte', 'im Bächle', 'im Kanal', 'am Kanal', 'am Münster', 'auf dem Schild', 'Vor der Bäckerei']],
    ['in-com-acusativo', 'Preposição in / auf com acusativo para direção e movimento', ['auf den Schlossberg', 'in die Stadt', 'in die Bäckerei']],
  ] },
  { secao: 'Kapitel 10 (Studium und Beruf)', can: [
    ['contar-o-que-fez-no-passado', 'fe', 'Contar o que fez e relatar acontecimentos no passado (Perfekt)', ['Du hast Lena geholfen', 'Ich habe es gewusst', 'Ich habe etwas gefunden', 'hat das Boot gemacht', 'hat alles erzählt', 'hat die Kette repariert', 'zusammen gearbeitet', 'Du hast gewonnen'], undefined, true],
    ['perguntar-sobre-trabalho-e-estudos', 'fe', 'Perguntar sobre estudos, universidade e experiências de trabalho', ['an der Uni', 'Wo haben Sie das gelernt', 'Was bauen Sie', 'Waren Sie auf der Walz']],
    ['telefonar-e-confirmar-detalhes', 'fe', 'Fazer perguntas de confirmação e pedir para repetir ou falar mais devagar', ['noch einmal', 'langsamer', 'Wie bitte', 'Was bedeutet'], undefined, true],
  ], gram: [
    ['perfekt-regulares-e-ieren', 'Perfekt com haben e particípio II regular e terminado em -ieren', ['hat das Boot gemacht', 'hat die Kette repariert', 'zusammen gearbeitet', 'Du hast gesagt', 'Du hast gefragt', 'hat viel Kaffee verkauft', 'hat alles erzählt', 'hat es geschneit']],
    ['perfekt-irregulares-e-sein', 'Perfekt com particípios irregulares e auxiliar sein', ['hast Lena geholfen', 'habe es gewusst', 'habe etwas gefunden', 'hat die Brezel gemessen', 'Du hast gewonnen', 'bin gegangen', 'bin gefahren']],
  ] },
  { secao: 'Kapitel 11 (Die Jacke gefällt mir!)', can: [
    ['comprar-e-escolher-itens', 'fe', 'Escolher produtos em loja ou feira, perguntar opções e pedir orientação', ['Welche Farbe', 'eine kleine, bitte', 'Was kauft man hier', 'Ich brauche', 'braucht eine Kiste'], undefined, true],
    ['pedir-informacao-e-ajuda', 'fe', 'Pedir ajuda ou informação a um morador ou atendente', ['Hilfe', 'Entschuldigung', 'Kann ich helfen', 'Können Sie Mia helfen', 'Ich suche Herrn Vogt', 'Ich hole es'], undefined, true],
    ['entender-elogios-e-reagir', 'fe', 'Entender elogios e responder com naturalidade', ['Dein Deutsch ist super', 'Ihr Deutsch ist besser', 'Das steht dir gut', 'Danke schön']],
  ], gram: [
    ['welcher-e-dieser', 'Interrogativo welcher / welche / welches e demonstrativo dieser / diese / dieses', ['Welche Farbe', 'welches Boot', 'dieser Platz', 'diese Brezel']],
    ['pronomes-pessoais-dativo', 'Pronomes pessoais no dativo (mir, dir, Ihnen) com verbos como helfen, zeigen, gehören', ['geht es mir', 'hat mir', 'Zeigen Sie mir', 'ich zeige es dir', 'Wie geht es Ihnen', 'Wem gehört']],
  ] },
  { secao: 'Kapitel 12 (Ab in den Urlaub!)', can: [
    ['falar-de-viagem-e-destinos', 'fe', 'Falar de destinos de viagem, passeios e despedir-se de viajantes', ['Ich gehe nach Straßburg', 'Morgen fliege ich nach Kyoto', 'Gute Reise', 'Ist Kyoto weit', 'die ganze Stadt'], undefined, true],
    ['falar-do-tempo-e-clima', 'fe', 'Perguntar e comentar o tempo e as condições climáticas', ['Das Wetter', 'Sonne', 'Regen', 'Im Winter ist es kalt', 'Es hat geschneit', 'Am Berg hat es geschneit'], undefined, true],
    ['escrever-cartao-ou-relato-curto', 'lw', 'Ler e escrever cartão-postal ou relato curto de viagem'],
  ], gram: [
    ['pronome-man', 'Pronome impessoal man ("a gente / se") para regras e costumes', ['Dort sieht man', 'Man heiratet in Freiburg', 'Was kauft man hier', 'Sagt man in Japan']],
    ['conector-denn-e-interrogativos', 'Perguntas nos casos (Wer, Wen, Wem, Was) e explicação com denn', ['Wem gehört', 'Wer hat', 'Was passiert', 'denn es ist']],
  ] },
]

// Netzwerk neu A2 (Kursbuch, 1. Auflage 2020, ISBN 978-3-12-607164-2): 12 capítulos (Kapitel 1–12).
// Sumário conferido via DNB (d-nb.info/1207098051/04).
const a2: Licao[] = [
  { secao: 'Kapitel 1 (Und was machst du?)', can: [
    ['relatar-passado-e-justificar', 'fe', 'Relatar acontecimentos passados e justificar escolhas com weil', ['weil ich', 'weil es', 'Ich habe es gewusst', 'Heute erzähle ich']],
    ['apresentar-lugar-ou-restaurante', 'fel', 'Entender e apresentar informações sobre um café, taberna ou restaurante', ['Willkommen in der Weinstube', 'Wo gibt es Kaffee und Kuchen', 'Stammtisch ist am Donnerstag']],
  ], gram: [
    ['oracao-com-weil', 'Oração subordinada causal com weil (verbo conjugado no final)', ['weil ich', 'weil es', 'weil sie', 'weil er']],
    ['genitivo-com-nome', 'Genitivo com nome próprio (Lenas Boot, Annas Tag)', ['Lenas Boot', 'Mias Boot', 'Freiburgs']],
  ] },
  { secao: 'Kapitel 2 (Nach der Schulzeit)', can: [
    ['falar-de-escola-e-experiencias', 'fe', 'Falar sobre escola, formação e experiências anteriores', ['in der Schule', 'Wo haben Sie das gelernt', 'Waren Sie auf der Walz']],
    ['dar-opiniao-simples', 'fe', 'Expressar opinião simples sobre experiências e fatos', ['Ich sage: Sonne', 'Ich sage: Regen', 'Ich sage: eins zu eins', 'Ich sage: zwei zu null', 'Du hattest recht', 'Ich finde']],
  ], gram: [
    ['modais-no-praeteritum', 'Verbos modais no pretérito (konnte, musste, wollte, durfte)', ['konnte nicht', 'musste ich', 'wollte ich', 'durfte nicht']],
    ['possessivo-no-dativo', 'Artigos possessivos no dativo (mit meinem, in ihrer)', ['mit meinem', 'in meiner', 'bei meinem', 'zu ihrer']],
  ] },
  { secao: 'Kapitel 3 (Immer online?)', can: [
    ['fazer-comparacoes', 'fe', 'Comparar objetos, pessoas e qualidades', ['schneller als', 'Ich bin schneller', 'sind die Brezeln kleiner', 'Ihr Deutsch ist besser', 'Das schönste'], undefined, true],
    ['opinar-sobre-midia-e-filmes', 'felw', 'Expressar opinião sobre filmes, textos ou conteúdos digitais', ['Ich glaube, dass', 'Ich finde, dass']],
  ], gram: [
    ['comparativo-e-superlativo', 'Comparativo e superlativo dos adjetivos e comparações com als e wie', ['schneller als', 'Ich bin schneller', 'kleiner', 'ist besser', 'Das schönste', 'wie Haruto', 'wie Herr Meier']],
    ['oracao-com-dass', 'Oração subordinada completiva com dass', ['Schön, dass Sie', 'Ich glaube, dass', 'Ich weiß, dass', 'dass sie']],
  ] },
  { secao: 'Kapitel 4 (Große und kleine Gefühle)', can: [
    ['parabenizar-e-expressar-emocoes', 'fe', 'Dar parabéns, agradecer e expressar alegria, alívio ou preocupação', ['Herzlichen Glückwunsch', 'Das bringt Glück', 'Keine Sorge', 'Wie schön', 'Oh nein', 'Schön, dass Sie'], undefined, true],
    ['falar-de-festas-e-tradicoes', 'felw', 'Falar sobre festas, costumes locais e eventos comunitários', ['Stammtisch', 'Man heiratet in Freiburg', 'Das bringt Glück']],
  ], gram: [
    ['oracao-com-wenn', 'Oração condicional ou temporal com wenn', ['wenn du', 'wenn Sie', 'wenn man', 'wenn es']],
    ['verbos-reflexivos', 'Verbos reflexivos no cotidiano (sich setzen, sich entschuldigen, sich freuen)', ['Setzen Sie sich', 'sich entschuldigen', 'Ich freue mich', 'fühle mich']],
  ] },
  { secao: 'Kapitel 5 (Leben in der Stadt)', can: [
    ['fazer-pedido-cortes', 'fe', 'Fazer pedidos educados em serviços, lojas ou repartições', ['Könnten Sie', 'Könntest du', 'Hätten Sie', 'Darf ich die Form sehen'], undefined, true],
    ['descrever-a-cidade', 'fe', 'Descrever bairros, marcos históricos e a vida na cidade', ['die ganze Stadt', 'Seit 1120', 'auf den Schlossberg', 'Am Münster', 'Vor der Bäckerei']],
  ], gram: [
    ['konjunktiv-ii-koennte', 'Konjunktiv II de cortesia com könnte / hätte', ['Könnten Sie', 'Könntest du', 'hätte gern', 'Hätten Sie']],
    ['adjetivo-apos-artigo-definido', 'Declinação do adjetivo após o artigo definido (das rote Boot, die kleine Brezel)', ['Das rote', 'Das grüne', 'Die kleine Brezel', 'die ganze Stadt', 'das schönste Fahrrad']],
    ['preposicao-ohne-acusativo', 'Preposição ohne + acusativo em contraste com mit + dativo', ['Ohne Milch', 'Ohne Kaffee', 'Ohne Nagel']],
  ] },
  { secao: 'Kapitel 6 (Arbeitswelten)', can: [
    ['comprar-bilhete-e-tratar-viagem', 'fe', 'Tirar dúvidas sobre passagens, horários e viagens de trem', ['Wann fährt', 'eine Fahrkarte', 'nach Straßburg', 'am Bahnhof'], undefined, true],
    ['falar-de-planos-profissionais', 'few', 'Falar de planos de trabalho, encomendas e atividades profissionais', ['Ich suche eine Werkstatt', 'Ich brauche eine Kiste', 'hat viel Kaffee verkauft']],
  ], gram: [
    ['adjetivo-apos-artigo-indefinido', 'Declinação do adjetivo após artigo indefinido (eine kleine Brezel, ein eigenes Boot)', ['Eine kleine Brezel für Kinder', 'eine kleine Brezel', 'eine alte Form', 'meine alte Form', 'ein eigenes Boot', 'ein neues']],
    ['verbo-werden', 'Verbo werden para mudança de estado ou futuro simples', ['alles wird weiß', 'ich werde', 'es wird kalt']],
  ] },
  { secao: 'Kapitel 7 (Ganz schön mobil)', can: [
    ['dar-e-entender-rotas-detalhadas', 'fe', 'Dar e compreender direções detalhadas em deslocamentos urbanos', ['Durch das Martinstor', 'dann am Kanal', 'Im Süden, beim Bächle', 'Da, im Süden', 'geradeaus'], undefined, true],
    ['falar-de-mobilidade-e-trajetos', 'fe', 'Falar de vantagens e imprevistos ao se locomover de bicicleta ou trem', ['Mein Fahrrad ist kaputt', 'Ich fahre Fahrrad', 'Wie viele Lieferungen']],
  ], gram: [
    ['perguntas-indiretas', 'Perguntas indiretas com palavra interrogativa e com ob', ['Ich weiß nicht, ob', 'Können Sie mir sagen, wo', 'weißt du, wann']],
    ['preposicoes-de-trajeto', 'Preposições de trajeto e orientação (durch, an … vorbei, bis zu, gegenüber)', ['Durch das Martinstor', 'beim Bächle', 'am Kanal', 'bis zum']],
  ] },
  { secao: 'Kapitel 8 (Gelernt ist gelernt!)', can: [
    ['falar-de-aprendizagem-e-duvidas', 'fe', 'Falar de dificuldades ao aprender, pedir e dar conselhos práticos', ['Ich lerne Deutsch', 'Ich weiß es nicht mehr', 'Heute ohne Hilfe', 'Ihr Deutsch ist besser']],
    ['apresentar-um-tema-curto', 'fe', 'Explicar passo a passo como algo funciona ou como fazer algo', ['Erst messen, dann markieren', 'Erst öffnen, dann schauen', 'Opa Vogt hat mir einen Trick gezeigt']],
  ], gram: [
    ['konjunktiv-ii-sollte', 'Konjunktiv II com sollte para dar conselhos', ['Du solltest', 'Sie sollten', 'man sollte']],
    ['was-fuer-ein', 'Interrogativo Was für ein(e)? para perguntar que tipo de algo é', ['Was ist das für ein Brief', 'Was für ein', 'Was für eine']],
  ] },
  { secao: 'Kapitel 9 (Sportlich, sportlich)', can: [
    ['falar-de-esporte-e-competicoes', 'fe', 'Comentar jogos, corridas, placares e expressar torcida ou entusiasmo', ['Am Samstag spielt der SC Freiburg', 'eins zu eins', 'zwei zu null', 'Ein Rennen', 'Los, Freitag, los', 'Du hast gewonnen']],
    ['propor-atividades-e-reagir', 'fe', 'Fazer propostas de atividade, aceitar ou sugerir alternativa', ['Spielen wir', 'Messen wir eine Brezel', 'Sagen wir doch du', 'Ja! Los!']],
  ], gram: [
    ['deshalb-e-trotzdem', 'Conectores deshalb (consequência) e trotzdem (contraste)', ['deshalb bin ich', 'deshalb habe ich', 'trotzdem gehe ich']],
    ['verbos-dativo-e-acusativo', 'Verbos com objeto no dativo e no acusativo (geben, zeigen, schenken, erzählen)', ['Zeigen Sie mir etwas', 'hat mir das Schiffle gezeigt', 'hat mir einen Trick gezeigt', 'ich zeige es dir', 'Sagen Sie es Herrn Meier', 'Sagen Sie es Lena', 'du baust mir ein Boot']],
  ] },
  { secao: 'Kapitel 10 (Zusammen leben)', can: [
    ['pedir-favor-e-resolver-mal-entendido', 'fe', 'Pedir um favor, esclarecer mal-entendidos e pedir desculpas', ['Kannst du helfen', 'Können Sie Mia helfen', 'Jonas war es nicht', 'Es war der Schieber', 'sich entschuldigen']],
    ['falar-de-vizinhos-e-animais', 'fe', 'Conversar sobre vizinhos, convivência e animais no entorno', ['Im Kanal wohnt ein Krokodil', 'Beißt es', 'Ich füttere es nicht', 'Ist es gefährlich']],
  ], gram: [
    ['verbos-posicao-e-direcao', 'Verbos de posição e direção (stehen/stellen, sitzen/setzen, liegen/legen)', ['Setzen Sie sich', 'Wer sitzt am Stammtisch', 'sitzen alle hier', 'Was steht auf dem Schild']],
    ['oracao-com-als-e-wenn', 'Orações temporais no passado e no presente com als e wenn', ['als ich ankam', 'als ich jung war', 'als wir kamen', 'wenn man']],
  ] },
  { secao: 'Kapitel 11 (Wie die Zeit vergeht!)', can: [
    ['falar-de-tempo-e-planos', 'fe', 'Falar sobre disponibilidade, planos conjuntos e desejos', ['Bleibst du lange hier', 'Dann komme ich jeden Tag', 'Morgen spielen wir wieder', 'Ich komme am Samstag']],
    ['deduzir-sentido-e-explicar', 'fe', 'Trocar informações, confirmar hipóteses e explicar significados', ['Was passiert', 'Das war Dr. Lenz', 'Die Steine kommen aus dem Rhein']],
  ], gram: [
    ['konjunktiv-ii-desejos', 'Konjunktiv II com würde, wäre e hätte para desejos e hipóteses', ['Ich würde gern', 'Das wäre toll', 'Ich hätte gern']],
    ['verbos-com-preposicao', 'Verbos com preposição fixa (warten auf, sprechen über, erzählen von, fragen nach)', ['Heute erzähle ich von Wien', 'warten auf', 'sprechen über', 'fragen nach']],
  ] },
  { secao: 'Kapitel 12 (Gute Unterhaltung!)', can: [
    ['falar-de-arte-e-imagens', 'fe', 'Descrever imagens, símbolos e objetos artísticos e fazer perguntas de acompanhamento', ['Ein Bild aus Steinen', 'Wo sind die Bilder', 'Wer macht die Bilder', 'Drei Bilder', 'eine Brezel aus Stein']],
    ['falar-de-cultura-e-historia', 'fel', 'Entender e comentar breves relatos culturais, musicais ou históricos', ['Alte Maße für Brot', 'Eine alte Form für Brot', 'Seit 1120']],
  ], gram: [
    ['pronomes-indefinidos', 'Pronomes indefinidos (alles, etwas, nichts, alle, niemand)', ['hat alles erzählt', 'Ich habe etwas gefunden', 'Ich möchte etwas essen', 'Heute nichts, danke', 'sitzen alle hier', 'Duzen hier alle']],
    ['oracao-relativa-nom-akk', 'Orações relativas no nominativo e acusativo para especificar pessoas e objetos', ['der das Boot', 'die im Café', 'das aus Stein']],
  ] },
]

/** Objetos à vista na conversa livre de Freiburg (src/content/conversa/freiburg.ts), amarrados ao currículo. */
const lexFreiburg: [string, string[], string, number, string][] = [
  ['Brezel', ['Brezel', 'Brezeln'], 'pretzel (Brezel)', 1, 'conversa livre · balcão da Frau Hug'],
  ['Nusszopf', ['Nusszopf', 'Nusszöpfe'], 'trança doce de nozes', 2, 'conversa livre · balcão da Frau Hug'],
  ['Tüte', ['Tüte', 'Tüten'], 'saquinho de papel', 3, 'conversa livre · balcão da Frau Hug'],
  ['Kaffee', ['Kaffee'], 'café', 4, 'conversa livre · bicicleta de café do Nico'],
  ['Fahrrad', ['Fahrrad', 'Fahrräder'], 'bicicleta', 5, 'conversa livre · bicicleta de café do Nico'],
  ['Holz', ['Holz'], 'madeira', 6, 'conversa livre · oficina da Frau Sommer'],
  ['Werkzeug', ['Werkzeug', 'Werkzeuge'], 'ferramenta', 7, 'conversa livre · oficina da Frau Sommer'],
  ['Boot', ['Boot', 'Boote'], 'barco', 8, 'conversa livre · oficina da Frau Sommer'],
  ['Uhr', ['Uhr', 'Uhren'], 'relógio', 9, 'conversa livre · oficina da Frau Sommer'],
  // #420: objetos à vista de Frau Yilmaz, Martina Seidel e Dr. Lenz.
  ['Apfel', ['Apfel', 'Äpfel'], 'maçã', 10, 'conversa livre · banca da Frau Yilmaz'],
  ['Birne', ['Birne', 'Birnen'], 'pera', 11, 'conversa livre · banca da Frau Yilmaz'],
  ['Traube', ['Traube', 'Trauben'], 'uva', 12, 'conversa livre · banca da Frau Yilmaz'],
  ['Markt', ['Markt', 'Märkte'], 'feira, mercado', 13, 'conversa livre · banca da Frau Yilmaz'],
  ['Stammtisch', ['Stammtisch', 'Stammtische'], 'mesa dos frequentadores', 14, 'conversa livre · Weinstube da Martina Seidel'],
  ['Saft', ['Saft', 'Säfte'], 'suco', 15, 'conversa livre · Weinstube da Martina Seidel'],
  ['Rätsel', ['Rätsel'], 'adivinha', 16, 'conversa livre · Weinstube da Martina Seidel'],
  ['Kamm', ['Kamm', 'Kämme'], 'pente', 17, 'conversa livre · Weinstube da Martina Seidel'],
  ['Maß', ['Maß', 'Maße'], 'medida', 18, 'conversa livre · Stadtarchiv do Dr. Lenz'],
  ['Archiv', ['Archiv', 'Archive'], 'arquivo', 19, 'conversa livre · Stadtarchiv do Dr. Lenz'],
  ['Buch', ['Buch', 'Bücher'], 'livro', 20, 'conversa livre · Stadtarchiv do Dr. Lenz'],
  ['Schild', ['Schild', 'Schilder'], 'placa', 21, 'conversa livre · Stadtarchiv do Dr. Lenz'],
]

export const curriculoDe: CurriculoIdioma = {
  lang: 'de',
  versao: 'de-2026.12.4',
  cidade: 'freiburg',
  fontes: [
    {
      id: 'netzwerk-neu-a1',
      obra: 'Netzwerk neu A1 (Kursbuch; Stefanie Dengler, Paul Rusch, Helen Schmitz, Tanja Sieber)',
      edicao: '1. Auflage, ISBN 978-3-12-607156-7 (registro DNB 1186401486: Stuttgart, Ernst Klett Sprachen, [2019]). Sumário: Kapitel 1–6 conferidos em d-nb.info/1186401486/04 (Kursbuch A1, o PDF do DNB só traz até o Kapitel 6) e Kapitel 7–12 em d-nb.info/1183131631/04 (Teilband A1.2, Kurs- und Übungsbuch, ISBN 978-3-12-607155-0). ISBN do Teilband A1.1 (978-3-12-607154-3) não conferido no DNB',
      editora: 'Ernst Klett Sprachen, Stuttgart',
      ano: 2019,
      url: 'https://www.klett-sprachen.de/netzwerk-neu-a1/t-1/9783126071567',
      papel: 'sequência principal A1: 12 capítulos (Kapitel 1–12), objetivos comunicativos e gramática',
    },
    {
      id: 'netzwerk-neu-a2',
      obra: 'Netzwerk neu A2 (Kursbuch; Stefanie Dengler, Paul Rusch, Helen Schmitz, Tanja Sieber)',
      edicao: '1. Auflage, ISBN 978-3-12-607164-2 (registro DNB 1207098051: Stuttgart, Ernst Klett Sprachen, [2020]); sumário dos 12 capítulos conferido em d-nb.info/1207098051/04',
      editora: 'Ernst Klett Sprachen, Stuttgart',
      ano: 2020,
      url: 'https://www.klett-sprachen.de/netzwerk-neu-a2/t-1/9783126071642',
      papel: 'sequência A2: 12 capítulos (Kapitel 1–12), objetivos comunicativos e gramática',
    },
    {
      id: 'goethe-a1-wl',
      obra: 'Goethe-Zertifikat A1: Start Deutsch 1 (Wortliste; extrato de Prüfungsziele, Testbeschreibung)',
      edicao: 'VS_02_280312 (PDF de 2012; extrato da publicação de 2004 do Goethe-Institut com a WBT, hoje telc GmbH; ~650 palavras e 13 grupos de palavras)',
      editora: 'Goethe-Institut e.V.',
      ano: 2012,
      url: 'https://www.goethe.de/pro/relaunch/prf/sr/A1_SD1_Wortliste_02.pdf',
      papel: 'referência oficial de temas e vocabulário A1 (passivo ~650 palavras, ativo ~metade)',
    },
    {
      id: 'goethe-a1-db',
      obra: 'Goethe-Zertifikat A1: Start Deutsch 1 (Durchführungsbestimmungen)',
      edicao: 'Stand: 1. September 2025 (Hören ca. 20 min, Lesen 25 min, Schreiben 20 min, Sprechen 15 min em grupo)',
      editora: 'Goethe-Institut e.V.',
      ano: 2025,
      url: 'https://www.goethe.de/pro/relaunch/prf/de/Durchfuehrungsbestimmungen_A1_Start_Deutsch_1.pdf',
      papel: 'exame A1: seções oficiais (Hören Teil 1–3, Lesen Teil 1–3, Schreiben Teil 1–2, Sprechen Teil 1–3) e tempos da prova',
    },
    {
      id: 'goethe-a2-wl',
      obra: 'Goethe-Zertifikat A2 (Wortliste; extrato de Goethe-Zertifikat A2: Prüfungsziele, Testbeschreibung, Ismaning: Hueber, ISBN 978-3-19-051868-5)',
      edicao: '1. Auflage © 2016 (impressum do PDF); arquivo A2_Wortliste_04_050526, revisão do PDF de 05/05/2026 segundo os metadados; ano da Prüfungsziele pela Hueber não impresso no PDF, não confirmado',
      editora: 'Goethe-Institut e.V.',
      ano: 2016,
      url: 'https://www.goethe.de/pro/relaunch/prf/de/Goethe-Zertifikat_A2_Wortliste.pdf',
      papel: 'referência oficial de vocabulário A2 (~1300 unidades lexicais)',
    },
    {
      id: 'goethe-a2-db',
      obra: 'Goethe-Zertifikat A2 (Durchführungsbestimmungen)',
      edicao: 'Stand: 1. September 2025 (Lesen 30 min, Hören ca. 30 min, Schreiben 30 min, Sprechen 15 min em dupla)',
      editora: 'Goethe-Institut e.V.',
      ano: 2025,
      url: 'https://www.goethe.de/pro/relaunch/prf/de/Durchfuehrungsbestimmungen_A2.pdf',
      papel: 'exame A2: seções oficiais (Lesen Teil 1–4, Hören Teil 1–4, Schreiben Teil 1–2, Sprechen Teil 1–3) e tempos da prova',
    },
    {
      id: 'jogo-freiburg',
      obra: 'Freiburg (conteúdo original do jogo: src/content/freiburg*.ts e provas-elo.ts)',
      edicao: 'main de 07/12/2026',
      editora: 'jogo-idiomas',
      ano: 2026,
      papel: 'situações locais de Freiburg e contrastes de uso (umlauts/ß, tratamento du/Sie, oficina e placas da cidade) que não pertencem a um capítulo isolado',
    },
  ],
  itens: [
    ...montar({
      lang: 'de',
      fonte: 'netzwerk-neu-a1',
      nivel: 'A1',
      base: 0,
      rotuloCan: i => `objetivo ${i}`,
      exameCan: exameCan('A1'),
      exameGram: [goethe('A1', 'Schreiben', 'gramática não é seção própria; avaliada de forma integrada em Schreiben e Sprechen')],
    }, a1),
    ...montar({
      lang: 'de',
      fonte: 'netzwerk-neu-a2',
      nivel: 'A2',
      base: 2000,
      rotuloCan: i => `objetivo ${i}`,
      exameCan: exameCan('A2'),
      exameGram: [goethe('A2', 'Schreiben', 'gramática não é seção própria; avaliada de forma integrada em Schreiben e Sprechen')],
    }, a2),
    // Itens transversais e situações locais de Freiburg (`jogo-freiburg`).
    item('de', 'pron', 'umlauts-e-eszett', {
      titulo: 'Distinguir na fala e na escrita as vogais com trema (ä, ö, ü) e o Eszett (ß)',
      nivel: 'A1',
      ordem: 4000,
      habilidades: ['escuta', 'fala', 'escrita'],
      fontes: [
        { fonte: 'jogo-freiburg', secao: 'Freiburg · pronúncia e registro' },
        { fonte: 'netzwerk-neu-a1', secao: 'Kapitel 4 · Aussprache: Umlaute ä, ö, ü' },
      ],
      formas: ['Bäckerei', 'Tschüss', 'Straßburg', 'Schlüssel', 'Münster', 'Käse', 'heißen', 'süß', 'füttern'],
      viagem: true,
    }),
    item('de', 'can', 'tratar-por-du-ou-sie', {
      titulo: 'Alternar entre tratamento formal (Sie) e informal (du) e aceitar passar para du',
      nivel: 'A1',
      ordem: 4001,
      habilidades: ['fala', 'escuta'],
      fontes: [{ fonte: 'jogo-freiburg', secao: 'Freiburg · pronúncia e registro' }],
      exames: [goethe('A1', 'Sprechen')],
      formas: ['Sagen wir doch du', 'Duzen hier alle', 'Schön, dich zu sehen', 'Schön, Sie kennenzulernen'],
      viagem: true,
    }),
    item('de', 'can', 'ler-avisos-e-placas-locais', {
      titulo: 'Ler avisos curtos, proibições e sinais de rua na cidade',
      nivel: 'A1',
      ordem: 4002,
      habilidades: ['leitura'],
      fontes: [{ fonte: 'jogo-freiburg', secao: 'Freiburg · pronúncia e registro' }],
      exames: [goethe('A1', 'Lesen')],
      formas: ['Bitte nicht füttern', 'Was steht auf dem Schild', 'Schild am Wasser', 'Alte Maße für Brot'],
      viagem: true,
    }),
    item('de', 'can', 'falar-de-oficina-e-conserto', {
      titulo: 'Falar de oficina, ferramentas, materiais e combinar conserto ou peça sob medida',
      nivel: 'A2',
      ordem: 4003,
      habilidades: ['fala', 'escuta'],
      fontes: [{ fonte: 'jogo-freiburg', secao: 'Freiburg · pronúncia e registro' }],
      exames: [goethe('A2', 'Sprechen')],
      formas: ['reparieren', 'hat die Kette repariert', 'Werkzeug', 'Werkstatt', 'aus Holz', 'Ohne Nagel', 'sägen'],
    }),
    ...lexFreiburg.map(([lema, formas, pt, n, secao]) => item('de', 'lex', lema, { titulo: pt, nivel: 'A1', ordem: 6000 + n, habilidades: ['vocabulario'], fontes: [{ fonte: 'jogo-freiburg', secao }], formas, pt })),
    // Habilidades fora do chat e referência direta às provas e listas oficiais do Goethe-Institut.
    item('de', 'hab', 'escuta-sem-legenda', {
      titulo: 'Entender conversas curtas, avisos e anúncios reais em alemão sem legenda',
      nivel: 'A1',
      ordem: 5000,
      habilidades: ['escuta'],
      fontes: [{ fonte: 'goethe-a1-db', secao: 'Durchführungsbestimmungen A1', nota: 'Prüfungsteil Hören (Teil 1–3, ca. 20 min)' }],
      exames: [{ exame: 'Goethe', nivel: 'A1', secao: 'Hören', interpretacao: false }],
      viagem: true,
      foraDoChat: true,
    }),
    item('de', 'hab', 'ler-placas-e-avisos', {
      titulo: 'Ler placas, cardápios, horários e anúncios reais em alemão sem tradução',
      nivel: 'A1',
      ordem: 5001,
      habilidades: ['leitura'],
      fontes: [{ fonte: 'goethe-a1-db', secao: 'Durchführungsbestimmungen A1', nota: 'Prüfungsteil Lesen (Teil 1–3, 25 min)' }],
      exames: [{ exame: 'Goethe', nivel: 'A1', secao: 'Lesen', interpretacao: false }],
      viagem: true,
      foraDoChat: true,
    }),
    item('de', 'hab', 'escrever-formulario-e-bilhete', {
      titulo: 'Preencher formulário simples e redigir recado ou e-mail curto em alemão',
      nivel: 'A1',
      ordem: 5002,
      habilidades: ['escrita'],
      fontes: [{ fonte: 'goethe-a1-db', secao: 'Durchführungsbestimmungen A1', nota: 'Prüfungsteil Schreiben (Teil 1–2, 20 min)' }],
      exames: [{ exame: 'Goethe', nivel: 'A1', secao: 'Schreiben', interpretacao: false }],
      viagem: true,
      foraDoChat: true,
    }),
    item('de', 'hab', 'prova-cronometrada-a1', {
      titulo: 'Fazer as quatro partes do Goethe-Zertifikat A1: Start Deutsch 1 no tempo da prova (20 + 25 + 20 + 15 min)',
      nivel: 'A1',
      ordem: 5003,
      habilidades: ['escuta', 'leitura', 'escrita', 'fala'],
      fontes: [{ fonte: 'goethe-a1-db', secao: 'Durchführungsbestimmungen A1', nota: 'Zeitliche Organisation: 65 min schriftlich + 15 min Sprechen' }],
      exames: [{ exame: 'Goethe', nivel: 'A1', secao: 'prova inteira', interpretacao: false }],
      foraDoChat: true,
    }),
    item('de', 'hab', 'prova-cronometrada-a2', {
      titulo: 'Fazer as quatro partes do Goethe-Zertifikat A2 no tempo da prova (30 + 30 + 30 + 15 min)',
      nivel: 'A2',
      ordem: 5004,
      habilidades: ['leitura', 'escuta', 'escrita', 'fala'],
      fontes: [{ fonte: 'goethe-a2-db', secao: 'Durchführungsbestimmungen A2', nota: '1.4 Zeitliche Organisation: 90 min schriftlich + 15 min Sprechen' }],
      exames: [{ exame: 'Goethe', nivel: 'A2', secao: 'prova inteira', interpretacao: false }],
      foraDoChat: true,
    }),
    item('de', 'voc', 'wortliste-a1', {
      titulo: 'Repertório lexical de referência do Goethe-Zertifikat A1: Start Deutsch 1 (~650 palavras, 13 grupos temáticos)',
      nivel: 'A1',
      ordem: 5100,
      habilidades: ['vocabulario'],
      fontes: [{ fonte: 'goethe-a1-wl', secao: 'Wortliste A1', nota: 'Wortgruppenliste e Alphabetische Wortliste' }],
      exames: [{ exame: 'Goethe', nivel: 'A1', secao: 'Wortliste', interpretacao: false }],
      foraDoChat: true,
    }),
    item('de', 'voc', 'wortliste-a2', {
      titulo: 'Repertório lexical de referência do Goethe-Zertifikat A2 (~1300 unidades lexicais)',
      nivel: 'A2',
      ordem: 5101,
      habilidades: ['vocabulario'],
      fontes: [{ fonte: 'goethe-a2-wl', secao: 'Wortliste A2', nota: 'Wortgruppen e Alphabetische Wortliste' }],
      exames: [{ exame: 'Goethe', nivel: 'A2', secao: 'Wortliste', interpretacao: false }],
      foraDoChat: true,
    }),
  ],
}
