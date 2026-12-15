// Fios do enredo de Freiburg no caderno de viagem (vault roteiro/enredo-freiburg.md).
// Cada fio aparece quando o jogador o descobre; nenhum é obrigatório e vários ficam abertos ao mesmo tempo.
// As direções seguem o mapa: Münster no centro, padaria ao sul, Schwabentor a leste, Martinstor ao sul-oeste.
import type { Fio } from '../core/types.ts'

export const FIOS_FREIBURG: Fio[] = [
  {
    id: 'prova-elo', titulo: 'Prova de elo', abre: 'elo:de:pronto',
    etapas: [
      { feito: '!elo:de:pronto', objetivo: 'Seu alemão subiu: responda à pergunta da Frau Hug (de dia)', onde: 'no balcão da padaria' },
    ],
  },
  {
    id: 'quinta', titulo: 'Quinta à noite', abre: 'stammtisch:convite',
    etapas: [
      { feito: 'stammtisch:dabei', objetivo: 'Vá ao Stammtisch na Weinstube', onde: 'sul da praça, rumo ao Martinstor', quando: 'dia:qui' },
      { feito: 'vogt:conheceu', objetivo: 'Converse com o Herr Vogt, o avô da Lena', onde: 'Weinstube am Bächle' },
    ],
  },
  {
    id: 'corrida', titulo: 'A corrida de sábado', abre: 'mia:holz',
    etapas: [
      { feito: 'joris:werkstatt', objetivo: 'A Mia precisa de madeira: arranje uma oficina para o Joris', onde: 'o Joris anda pela praça' },
      { feito: 'rennen:zusage', objetivo: 'Conte à Mia que a madeira vem e prometa ir à corrida', onde: 'leste, junto ao Bächle' },
      { feito: 'rennen:mia', objetivo: 'Torça pela Mia no Bächle', onde: 'leste, junto ao Bächle', quando: 'dia:sab' },
      { feito: 'joris:abschied', objetivo: 'Despeça-se do Joris, que parte para Estrasburgo', onde: 'o Joris anda pela praça' },
    ],
  },
  {
    id: 'oficina', titulo: 'Uma oficina para o Joris', abre: 'joris:sucht',
    etapas: [
      { feito: 'pista:werkstatt', objetivo: 'Pergunte na feira quem tem uma oficina', onde: 'Frau Yilmaz, banca de frutas diante do Münster' },
      { feito: 'sommer:platz', objetivo: 'Peça lugar para o Joris à Frau Sommer', onde: 'oficina a leste do Münster' },
      { feito: 'joris:c2', objetivo: 'Leve a resposta ao Joris', onde: 'o Joris anda pela praça' },
    ],
  },
  {
    id: 'pao', titulo: 'O pão que encolheu', abre: 'pao:boato',
    etapas: [
      { feito: 'pao:gemessen', objetivo: 'Meça a Brezel nas marcas antigas do Münster com o Dr. Lenz', onde: 'lado noroeste da catedral' },
      { feito: 'pao:aufgeklaert', objetivo: 'Conte o resultado ao Herr Hoffmann', onde: 'banca de pretzel, leste, junto ao Bächle' },
      { feito: 'hug:stempel', objetivo: 'Passe na Frau Hug: ela já sabe', onde: 'Bäckerei Hug, lado sul da praça' },
      { feito: 'pao:meier:korrigiert', objetivo: 'Peça ao Herr Meier que desminta o boato', onde: 'banca de queijos diante do Münster' },
    ],
  },
  {
    id: 'barco', titulo: 'Quem empurrou o barco?', abre: 'pista:jonas',
    etapas: [
      { feito: 'pista:schieber', objetivo: 'Pergunte ao Herr Jonas Hoffmann o que aconteceu', onde: 'banca de pretzel, leste, junto ao Bächle' },
      { feito: 'lena:verdade', objetivo: 'Conte a verdade à família da Lena', onde: 'Bäckerei Hug, lado sul da praça' },
    ],
  },
  {
    id: 'forma', titulo: 'A forma de 1317', abre: 'pao:gemessen',
    etapas: [
      { feito: 'lenz:stempel', objetivo: 'Volte ao Dr. Lenz: ele achou algo no arquivo', onde: 'lado noroeste do Münster' },
      { feito: 'vogt:conheceu', objetivo: 'Pergunte ao Herr Vogt sobre a forma', onde: 'Weinstube am Bächle' },
    ],
  },
  {
    id: 'estrada', titulo: 'A carta do Joris', abre: 'joris:abschied',
    etapas: [
      { feito: 'pista:henri', objetivo: 'Leve a carta ao Henri, em Estrasburgo', onde: 'pegue o trem na estação, a oeste' },
    ],
  },
  {
    id: 'temporada', titulo: 'De turista a anfitrião', abre: 'joris:abschied',
    etapas: [
      { feito: 'ana:weg', objetivo: 'Ajude a recém-chegada perdida perto do Bächle', onde: 'oeste, onde o Bächle começa' },
      { feito: 'temporada:anfitriao', objetivo: 'Conte à Ana a lenda do Bächle', onde: 'oeste, junto ao Bächle' },
      { feito: 'hug:du', objetivo: 'Volte à padaria: a Frau Hug quer falar com você', onde: 'Bäckerei Hug, lado sul da praça' },
    ],
  },
  {
    id: 'bicicleta', titulo: 'O entregador de bicicleta', abre: 'nico:c1',
    etapas: [
      { feito: 'nico:weg', objetivo: 'Ensine ao Nico o caminho da Weinstube', onde: 'centro da praça, junto ao Bächle' },
      { feito: 'nico:sommer', objetivo: 'A bicicleta do Nico quebrou: diga a ele quem pode consertar', onde: 'centro da praça' },
    ],
  },
  {
    id: 'cafe', titulo: 'Turno no café', abre: 'selin:turno',
    etapas: [
      { feito: 'selin:sempre-aberto', objetivo: 'Ajude a Selin: ouça o pedido do cliente (paga 4 €, volta todo dia)', onde: 'café ao norte do Münster', quando: '!periodo:noite' },
    ],
  },
  {
    id: 'meu-barco', titulo: 'O seu próprio barco', abre: 'sommer:lektion',
    etapas: [
      { feito: 'boot:gemessen', objetivo: 'Volte à oficina: a Frau Sommer vai te ensinar a fazer um barco (um passo por dia)', onde: 'oficina a leste do Münster' },
      { feito: 'boot:gesaegt', objetivo: 'Outro dia: serre a madeira com a Frau Sommer', onde: 'oficina a leste do Münster' },
      { feito: 'boot:fertig', objetivo: 'Outro dia: escolha a cor e termine o barco', onde: 'oficina a leste do Münster' },
    ],
  },
  {
    id: 'cafe-nico', titulo: 'A bicicleta de café do Nico', abre: 'nico:sommer',
    etapas: [
      { feito: 'nico:kiste', objetivo: 'Outro dia: o Nico precisa de uma caixa de madeira', onde: 'centro da praça' },
      { feito: 'vogt:kiste', objetivo: 'Peça a caixa ao Herr Vogt', onde: 'Weinstube am Bächle' },
      { feito: 'nico:kaffeerad', objetivo: 'Outro dia: veja a bicicleta pronta do Nico', onde: 'centro da praça' },
    ],
  },
  {
    id: 'stammtisch-semanal', titulo: 'Toda quinta: Stammtisch', abre: 'stammtisch:dabei',
    etapas: [
      { feito: 'stammtisch:sempre-aberto', objetivo: 'Sente-se à mesa da Weinstube: um assunto novo a cada semana', onde: 'Weinstube am Bächle', quando: ['dia:qui', 'periodo:noite'] },
    ],
  },
  {
    id: 'stempelkarte', titulo: 'Cartão da padaria', abre: 'hug:stammkunde', paralelo: true,
    etapas: [
      { feito: [], objetivo: 'Carimbo 1 (presente da casa)' },
      { feito: [], objetivo: 'Carimbo 2 (presente da casa)' },
      ...[1, 2, 3, 4, 5, 6, 7].map(i => ({ feito: `n:hug:dia@:${i}`, objetivo: `Carimbo ${i + 2}: uma manhã ou tarde no balcão`, onde: 'Bäckerei Hug' })),
      { feito: 'n:hug:dia@:8', objetivo: 'Carimbo 10: Nusszopf por conta da casa', onde: 'Bäckerei Hug' },
    ],
  },
  {
    id: 'feira', titulo: 'A feira de cada dia', abre: 'yilmaz:c1',
    etapas: [
      { feito: 'feira:sempre-aberto', objetivo: 'Fruta do dia na Yilmaz, previsão do Meier, Brezel pequena do Hoffmann', onde: 'Münstermarkt, seg a sáb de manhã', quando: 'feira' },
    ],
  },
  {
    id: 'dia-e-noite', titulo: 'Tarde, noite e domingo', abre: 'sommer:c1', paralelo: true,
    etapas: [
      { feito: 'sommer:sempre-aberto', objetivo: 'À tarde: um conserto pago na oficina da Sommer (depois da primeira lição)', onde: 'oficina a leste do Münster', quando: 'periodo:tarde' },
      { feito: 'seidel:sempre-aberto', objetivo: 'À noite: a Martina conta as novidades na Weinstube', onde: 'Weinstube am Bächle', quando: 'periodo:noite' },
      { feito: 'lenz:sempre-aberto', objetivo: 'Domingo: o Dr. Lenz fala do Schlossberg no Stadtarchiv', onde: 'Stadtarchiv, norte', quando: 'dia:dom' },
    ],
  },
  {
    id: 'kyoto', titulo: 'Um carpinteiro de Kyoto', abre: 'haruto:c1',
    etapas: [
      { feito: 'haruto:vogt', objetivo: 'Diga ao Haruto onde encontrar o Herr Vogt', onde: 'perto do Fischbrunnen' },
      { feito: 'haruto:sommer', objetivo: 'Outro dia: indique ao Haruto uma oficina com boas ferramentas', onde: 'perto do Fischbrunnen' },
      { feito: 'pista:kyoto', objetivo: 'Outro dia: despeça-se do Haruto, que volta para Kyoto', onde: 'perto do Fischbrunnen' },
    ],
  },
  {
    id: 'carimbos', titulo: 'Carimbos do caderno', abre: 'wanderbuch', paralelo: true,
    etapas: [
      { feito: 'wanderbuch:ganho', objetivo: 'Joris, o carpinteiro em andança' },
      { feito: 'sommer:stempel', objetivo: 'Frau Sommer: peça que ela mostre como trabalha', onde: 'oficina a leste do Münster' },
      { feito: 'hug:stempel', objetivo: 'Frau Hug: ajude a padaria', onde: 'Bäckerei Hug' },
      { feito: 'lenz:stempel', objetivo: 'Dr. Lenz: descubra a forma de 1317', onde: 'lado noroeste do Münster' },
      { feito: 'vogt:stempel', objetivo: 'Herr Vogt: conheça o avô da Lena', onde: 'Weinstube am Bächle' },
    ],
  },
  {
    // Semana 1 do roteiro A1→B1 (docs/roteiro-aprendizado.md): três moradores emprestam uma frase; o Opa a recebe de volta sem tradução.
    id: 'palavras-emprestadas', titulo: 'Palavras emprestadas', abre: ['wanderbuch', 'opa:feito'], paralelo: true,
    etapas: [
      { feito: 'wb:fr:offen', objetivo: 'Mostre o Wanderbuch ao Opa Schreiner', onde: 'oficina atrás do Münster' },
      { feito: 'wb:fr:hug', objetivo: 'Frau Hug: pegue emprestada a frase da manhã', onde: 'Bäckerei Hug' },
      { feito: 'wb:fr:sommer', objetivo: 'Frau Sommer: pegue emprestada a frase da tarde', onde: 'oficina a leste do Münster' },
      { feito: 'wb:fr:seidel', objetivo: 'Martina Seidel: pegue emprestada a frase da noite', onde: 'Weinstube' },
      { feito: 'wb:fr:stempel', objetivo: 'Devolva as frases ao Opa, sem tradução', onde: 'oficina atrás do Münster' },
    ],
  },
  {
    id: 'praca', titulo: 'Gente da praça', paralelo: true,
    etapas: [
      { feito: 'padaria', objetivo: 'Peça uma Brezel à Frau Hug', onde: 'Bäckerei Hug, lado sul da praça' },
      { feito: 'joris:c1', objetivo: 'Fale com o viajante de chapéu preto', onde: 'oeste da praça' },
      { feito: 'yilmaz:c1', objetivo: 'Compre frutas da Frau Yilmaz', onde: 'Münstermarkt, diante da catedral' },
      { feito: 'meier:c1', objetivo: 'Prove o queijo do Herr Meier', onde: 'Münstermarkt, ao lado da Yilmaz' },
      { feito: 'hoffmann:c1', objetivo: 'Conheça o Herr Hoffmann', onde: 'leste, junto ao Bächle' },
      { feito: 'mia:c1', objetivo: 'Conheça a Mia e o barco dela', onde: 'leste, junto ao Bächle' },
      { feito: 'sommer:c1', objetivo: 'Visite a oficina da Frau Sommer', onde: 'a leste do Münster' },
      { feito: 'lenz:c1', objetivo: 'Fale com o Dr. Lenz', onde: 'lado noroeste do Münster' },
      { feito: 'seidel:c1', objetivo: 'Entre na Weinstube da Martina Seidel', onde: 'sul, rumo ao Martinstor' },
      { feito: 'nico:c1', objetivo: 'Pare o rapaz da bicicleta', onde: 'centro da praça, junto ao Bächle' },
      { feito: 'selin:c1', objetivo: 'Conheça a Selin no café', onde: 'norte do Münster' },
    ],
  },
]
