// Catálogo estruturado das 30 experiências de Dublin (#674 / #680).
// Dado puro (sem DOM, rede ou efeitos colaterais): distingue com rigor os 8 lugares funcionais do recorte
// inicial Centro + Estação das 22 experiências catalogadas para expansão futura (sem fachadas vazias),
// separando fatos históricos/institucionais reais da ficção criada para o jogo.
import type { NivelCurriculo } from '../core/curriculo.ts'

export type StatusExperienciaDublin = 'jogavel' | 'catalogada'

export type RecorteDublin =
  | 'centro-estacao'
  | 'medieval-historico'
  | 'industria-literatura'
  | 'docklands-norte'
  | 'parques-baia'

export interface FonteInstitucional {
  readonly nome: string
  readonly url: string
}

export interface ExperienciaDublin {
  readonly numero: number
  readonly id: string
  readonly nome: string
  readonly tema: string
  readonly status: StatusExperienciaDublin
  readonly motivoStatus: string
  readonly recorte: RecorteDublin
  readonly cefrAlvo: readonly NivelCurriculo[]
  readonly fatosReais: readonly string[]
  readonly ficcaoDoJogo: readonly string[]
  readonly fontesInstitucionais: readonly FonteInstitucional[]
}

const VISIT_THINGS: FonteInstitucional = {
  nome: 'Visit Dublin — Things to Do',
  url: 'https://www.visitdublin.com/things-to-do',
}
const VISIT_BUILDINGS: FonteInstitucional = {
  nome: 'Visit Dublin — Public Buildings Guide',
  url: 'https://www.visitdublin.com/guides/public-buildings',
}
const VISIT_PARKS: FonteInstitucional = {
  nome: "Visit Dublin — Dublin's Best Parks",
  url: 'https://www.visitdublin.com/guides/dublins-best-parks',
}
const VISIT_BAY: FonteInstitucional = {
  nome: 'Visit Dublin — Dublin Bay Guide',
  url: 'https://www.visitdublin.com/guides/dublin-bay-guide',
}

export const DUBLIN_CATALOGO: readonly ExperienciaDublin[] = [
  {
    numero: 1,
    id: 'trinity-college',
    nome: 'Trinity College Dublin',
    tema: 'estudantes/biblioteca',
    status: 'jogavel',
    motivoStatus: 'Local funcional #1 do recorte Centro + Estação: pátio universitário e Campanile com convite de estudo, leitura de placas acadêmicas e referência ativa ao Book of Kells.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2', 'B1'],
    fatosReais: [
      'Fundada em 1592 por carta régia da rainha Elizabeth I, é a universidade mais antiga da Irlanda.',
      'O Campanile no Parliament Square foi projetado por Charles Lanyon e erguido em 1853.',
      'Abriga a Old Library e recebe estudantes e visitantes no campus central em College Green.',
    ],
    ficcaoDoJogo: [
      'O grupo de estudos no pátio e os estudantes que convidam o jogador para praticar inglês são personagens criados para o jogo.',
      'As anotações e pistas sobre o manuscrito encontradas nas conversas do campus servem às atividades pedagógicas.',
    ],
    fontesInstitucionais: [
      { nome: 'Trinity College Dublin', url: 'https://www.tcd.ie/' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 2,
    id: 'book-of-kells',
    nome: 'Book of Kells',
    tema: 'manuscritos',
    status: 'catalogada',
    motivoStatus: 'Integrado como referência ativa de leitura e diálogo no pátio de Trinity College; o interior dedicado da exposição e da Long Room fica catalogado para expansão futura sem criar sala museográfica vazia.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Manuscrito iluminado em latim contendo os quatro Evangelhos, datado de cerca do século IX (c. 800 d.C.).',
      'Ficou preservado na Abadia de Kells (Condado de Meath) antes de ser transferido para Trinity College Dublin no século XVII.',
      'Integra a Book of Kells Experience na Old Library de Trinity College.',
    ],
    ficcaoDoJogo: [
      'As reproduções de páginas usadas nas conversas de estudo no pátio e as comparações com objetos da cidade são recurso didático do jogo.',
    ],
    fontesInstitucionais: [
      { nome: 'Book of Kells Experience (TCD)', url: 'https://www.visittrinity.ie/book-of-kells-experience/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 3,
    id: 'hapenny-bridge',
    nome: "Ha'penny Bridge",
    tema: 'pistas no Liffey',
    status: 'jogavel',
    motivoStatus: 'Local funcional #2 do recorte Centro + Estação: travessia de pedestres sobre o rio Liffey ligando margem norte e sul, palco de pistas da mala esquecida e prática de direções.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2'],
    fatosReais: [
      'Inaugurada em maio de 1816 como Wellington Bridge e oficialmente chamada Liffey Bridge; o apelido vem do pedágio histórico de meio penny (half penny), abolido em 1919.',
      'É uma ponte em arco de ferro fundido exclusivamente para pedestres sobre o rio Liffey.',
      'Conecta diretamente a margem norte (Liffey Street / área de Moore Street) ao bairro de Temple Bar.',
    ],
    ficcaoDoJogo: [
      'As testemunhas na ponte e o recibo perdido junto à amurada fazem parte do arco ficcional da mala esquecida em Connolly Station.',
    ],
    fontesInstitucionais: [
      { nome: 'Dublin City Council — Bridges of Dublin', url: 'https://www.bridgesofdublin.ie/bridges/hapenny-bridge' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 4,
    id: 'temple-bar',
    nome: 'Temple Bar',
    tema: 'pub, música',
    status: 'jogavel',
    motivoStatus: 'Local funcional #3 do recorte Centro + Estação: bairro cultural e pub com interior funcional, pedidos de comida/bebida e atividade de música tradicional irlandesa (fiddle e sessão ao vivo).',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2', 'B1'],
    fatosReais: [
      'Bairro histórico às margens do sul do Liffey, conhecido pelas ruas de paralelepípedos, pubs tradicionais, galerias e programação cultural.',
      'O nome remonta à família Temple (século XVII) e ao termo "bar" usado para bancos de areia/passarelas junto ao rio.',
      'Sessões de música tradicional irlandesa (trad sessions) com fiddle, flauta e violão são prática cotidiana na região.',
    ],
    ficcaoDoJogo: [
      'O pub jogável, seus frequentadores, o repertório escolhido pelo jogador e o elenco musical são ficcionais, inspirados no cotidiano cultural do bairro.',
    ],
    fontesInstitucionais: [
      { nome: 'Visit Dublin — Temple Bar', url: 'https://www.visitdublin.com/guides/temple-bar' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 5,
    id: 'grafton-street',
    nome: 'Grafton Street',
    tema: 'comércio/artistas',
    status: 'catalogada',
    motivoStatus: 'Atua como eixo vivo conectado entre Trinity College e St Stephen’s Green (circulação e referência de artistas de rua); o corredor comercial completo com múltiplas lojas fica catalogado para expansão futura sem fachadas vazias.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2'],
    fatosReais: [
      'Uma das principais ruas comerciais de pedestres do centro de Dublin, ligando College Green (Trinity) a St Stephen’s Green.',
      'Historicamente famosa pela cena de artistas de rua (buskers) e músicos ao vivo.',
    ],
    ficcaoDoJogo: [
      'Os encontros breves com artistas de rua mencionados no eixo de ligação são situações narrativas originais do jogo.',
    ],
    fontesInstitucionais: [
      { nome: 'Visit Dublin — Shopping on Grafton Street', url: 'https://www.visitdublin.com/things-to-do/shopping' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 6,
    id: 'st-stephens-green',
    nome: "St Stephen's Green",
    tema: 'amigos/animais',
    status: 'jogavel',
    motivoStatus: 'Local funcional #4 do recorte Centro + Estação: parque público central com atividade de passeio, orientação por pontos do parque, conversas sobre rotina/preferências e observação de aves aquáticas.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2'],
    fatosReais: [
      'Parque vitoriano de cerca de 9 hectares no topo da Grafton Street, reaberto ao público em 1880 com apoio de Arthur Guinness (Lord Ardilaun).',
      'Administrado pelo Office of Public Works (OPW), possui lago ornamental, pontes de pedra, coreto e fauna urbana como patos e cisnes.',
    ],
    ficcaoDoJogo: [
      'Os amigos marcados junto ao lago e as pequenas escolhas de passeio e rotina no parque são cenas ficcionais do jogo.',
    ],
    fontesInstitucionais: [
      { nome: "St Stephen's Green Park (OPW)", url: 'https://ststephensgreenpark.ie/' },
      VISIT_PARKS,
    ],
  },
  {
    numero: 7,
    id: 'moore-street-market',
    nome: 'Moore Street Market',
    tema: 'compras/negociação',
    status: 'jogavel',
    motivoStatus: 'Local funcional #5 do recorte Centro + Estação: mercado tradicional ao ar livre dedicado a compras de ingredientes para jantar com orçamento limitado e negociação educada em inglês.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2'],
    fatosReais: [
      'Um dos mercados de rua mais antigos de Dublin, na margem norte perto da O’Connell Street e da Henry Street.',
      'Tradicionalmente conhecido pelas bancas de frutas, legumes, flores e pelo trato direto e bem-humorado dos feirantes dublinenses.',
    ],
    ficcaoDoJogo: [
      'Os feirantes do recorte, os preços fixados para o desafio de orçamento e a lista de ingredientes do jantar comunitário são criações do jogo.',
    ],
    fontesInstitucionais: [
      { nome: 'Dublin City Council — Moore Street Market', url: 'https://www.dublincity.ie/residential/arts-and-libraries/moore-street' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 8,
    id: 'merrion-square',
    nome: 'Merrion Square',
    tema: 'casas/vizinhos',
    status: 'jogavel',
    motivoStatus: 'Local funcional #6 do recorte Centro + Estação: praça georgiana com casas de portas coloridas, vizinhos úteis, entrega/devolução do arco da mala e conversas sobre moradia e bairro.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2', 'B1'],
    fatosReais: [
      'Praça georgiana planejada a partir da década de 1760 no lado sul de Dublin, cercada por sobrados de tijolo com portas coloridas e bandeiras em leque (fanlights).',
      'Foi residência de figuras históricas como Oscar Wilde (nº 1) e Daniel O’Connell; o parque central é aberto ao público.',
    ],
    ficcaoDoJogo: [
      'Os moradores das casas georgianas visitadas pelo jogador e a confirmação de endereço ligada à mala perdida são ficção do jogo.',
    ],
    fontesInstitucionais: [
      { nome: 'Dublin City Council — Merrion Square Park', url: 'https://www.dublincity.ie/residential/parks/dublin-city-parks/visit-park/merrion-square-park' },
      VISIT_PARKS,
    ],
  },
  {
    numero: 9,
    id: 'georges-street-arcade',
    nome: "George's Street Arcade",
    tema: 'comércio/objetos',
    status: 'jogavel',
    motivoStatus: 'Local funcional #7 do recorte Centro + Estação: galeria comercial vitoriana com bancas funcionais de objetos antigos, verificação de procedência (B1), descrição de itens e comparação de opções.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2', 'B1'],
    fatosReais: [
      'Inaugurada em 1881 (originalmente South City Markets), é uma das galerias comerciais cobertas mais antigas da Europa em estilo vitoriano de tijolo vermelho.',
      'Reúne bancas independentes de livros usados, discos, roupas vintage, relógios, antiguidades e cafés na South Great George’s Street.',
    ],
    ficcaoDoJogo: [
      'O relógio de bolso antigo, a banca de raridades e as hipóteses de procedência investigadas pelo jogador são elementos ficcionais do jogo.',
    ],
    fontesInstitucionais: [
      { nome: "George's Street Arcade", url: 'https://www.georgesstreetarcade.ie/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 10,
    id: 'connolly-station',
    nome: 'Connolly Station',
    tema: 'viagens',
    status: 'jogavel',
    motivoStatus: 'Local funcional #8 do recorte Centro + Estação: estação ferroviária principal com portal de viagem gratuito/instantâneo, consulta de horários/plataformas e início do arco da mala esquecida.',
    recorte: 'centro-estacao',
    cefrAlvo: ['A1', 'A2', 'B1'],
    fatosReais: [
      'Inaugurada em 1844 (como Amiens Street Station) e renomeada em 1966 em homenagem a James Connolly, com fachada italianizante de William Deane Butler.',
      'É um dos principais nós ferroviários de Dublin, servindo trens InterCity (incluindo a rota para Belfast), linhas suburbanas DART e o bonde Luas Red Line.',
    ],
    ficcaoDoJogo: [
      'O portal ferroviário instantâneo ligando Dublin às outras cidades do jogo, o atendente de achados e perdidos e a mala esquecida na plataforma são ficção do jogo.',
    ],
    fontesInstitucionais: [
      { nome: 'Iarnród Éireann / Irish Rail — Dublin Connolly', url: 'https://www.irishrail.ie/en-ie/station/dublin-connolly' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 11,
    id: 'dublin-castle',
    nome: 'Dublin Castle',
    tema: 'documentos',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Medieval & Histórico (recorte inicial foca Centro + Estação para manter alta densidade sem fachadas vazias).',
    recorte: 'medieval-historico',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Erguido a partir de 1204 no sítio de um antigo assentamento viking, foi sede da administração britânica na Irlanda até 1922.',
      'Conserva a medieval Record Tower (século XIII), os State Apartments e os jardins Dubh Linn; hoje sedia cerimônias oficiais do Estado irlandês.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de conferência de documentos e leitura formal de arquivos históricos em inglês A2–B1.',
    ],
    fontesInstitucionais: [
      { nome: 'Dublin Castle (OPW)', url: 'https://www.dublincastle.ie/' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 12,
    id: 'christ-church-cathedral',
    nome: 'Christ Church Cathedral',
    tema: 'história medieval',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Medieval & Histórico; aguarda ciclo próprio de roteiro e interior para não virar cenário vazio.',
    recorte: 'medieval-historico',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Fundada originalmente por volta de 1028 pelo rei viking-gaélico Sitric Silkenbeard e reconstruída em pedra a partir do final do século XII.',
      'Possui uma das maiores criptas medievais da Irlanda e da Grã-Bretanha, datada do século XII.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de linha do tempo medieval e compreensão auditiva de visitas guiadas.',
    ],
    fontesInstitucionais: [
      { nome: 'Christ Church Cathedral Dublin', url: 'https://christchurchcathedral.ie/' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 13,
    id: 'st-patricks-cathedral',
    nome: "St Patrick's Cathedral",
    tema: 'literatura/tradições',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Medieval & Histórico, conectada ao eixo literário e patrimonial do sul do centro antigo.',
    recorte: 'medieval-historico',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Fundada em 1191, é a Catedral Nacional da Igreja da Irlanda e a maior igreja do país.',
      'Jonathan Swift, autor de Gulliver’s Travels, foi deão da catedral entre 1713 e 1745 e está sepultado ali.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de leitura de trechos curtos e diálogo sobre tradições e literatura irlandesa.',
    ],
    fontesInstitucionais: [
      { nome: "Saint Patrick's Cathedral", url: 'https://www.stpatrickscathedral.ie/' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 14,
    id: 'national-museum',
    nome: 'National Museum of Ireland — Archaeology',
    tema: 'antiguidades',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Medieval & Histórico (Kildare Street), reservada para pacote museográfico próprio.',
    recorte: 'medieval-historico',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Localizado na Kildare Street num edifício vitoriano inaugurado em 1890, com entrada gratuita.',
      'Preserva tesouros arqueológicos como o Cálice de Ardagh, o Broche de Tara e coleções pré-históricas e vikings da Irlanda.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de catalogação de artefatos e explicação de procedência em inglês B1.',
    ],
    fontesInstitucionais: [
      { nome: 'National Museum of Ireland — Archaeology', url: 'https://www.museum.ie/en-IE/Museums/Archaeology' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 15,
    id: 'epic-museum',
    nome: 'EPIC The Irish Emigration Museum',
    tema: 'emigração',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Docklands & Norte (CHQ Building, Custom House Quay), fora do recorte inicial Centro + Estação.',
    recorte: 'docklands-norte',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Museu interativo situado nas abóbadas históricas do CHQ Building, no Custom House Quay, em Dublin.',
      'Documenta a história da diáspora e da emigração irlandesa pelo mundo, integrando também o centro de genealogia Irish Family History Centre.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de relatos biográficos no passado (Past Simple / Present Perfect) sobre trajetórias de viagem e família.',
    ],
    fontesInstitucionais: [
      { nome: 'EPIC The Irish Emigration Museum', url: 'https://epicchq.com/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 16,
    id: 'guinness-storehouse',
    nome: 'Guinness Storehouse',
    tema: 'indústria/logística',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Indústria & Literatura (Liberties / St James’s Gate), preservando o recorte compacto inicial.',
    recorte: 'industria-literatura',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Instalada num antigo prédio de fermentação de 1904 na cervejaria St James’s Gate, cujo arrendamento original de 9.000 anos foi assinado por Arthur Guinness em 1759.',
      'Apresenta a história industrial, o processo produtivo, o transporte fluvial no Liffey e a comunicação visual da marca.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de logística de entregas, leitura de instruções de processo e vocabulário industrial sem foco em consumo de álcool.',
    ],
    fontesInstitucionais: [
      { nome: 'Guinness Storehouse', url: 'https://www.guinness-storehouse.com/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 17,
    id: 'jameson-bow-street',
    nome: 'Jameson Distillery Bow St.',
    tema: 'história industrial',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Indústria & Literatura (Smithfield), para futura expansão temática de ofícios e história industrial.',
    recorte: 'industria-literatura',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Sítio histórico da destilaria fundada em Smithfield em 1780 por John Jameson, onde funcionou produção até 1971.',
      'Hoje opera como centro histórico de visitantes dedicado à tanoaria, destilação e história do bairro de Smithfield.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada sobre ofícios históricos, cronologia industrial e comparação passado × presente.',
    ],
    fontesInstitucionais: [
      { nome: 'Jameson Distillery Bow St.', url: 'https://www.jamesonwhiskey.com/en-ie/visit-our-distilleries/jameson-bow-street-distillery-tour/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 18,
    id: 'national-print-museum',
    nome: 'National Print Museum',
    tema: 'restauração',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Indústria & Literatura (Beggars Bush, Ballsbridge), reservada para futura oficina de tipografia.',
    recorte: 'industria-literatura',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Instalado na antiga capela do quartel de Beggars Bush em Dublin 4, foi fundado por antigos gráficos para preservar a tipografia de tipos móveis.',
      'Mantém prensas históricas funcionais, incluindo exemplares ligados à impressão da Proclamação da República Irlandesa de 1916.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de restauração de cartaz impresso, revisão ortográfica e sequência de instruções.',
    ],
    fontesInstitucionais: [
      { nome: 'National Print Museum', url: 'https://www.nationalprintmuseum.ie/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 19,
    id: 'moli-literature',
    nome: 'MoLI — Museum of Literature Ireland',
    tema: 'literatura',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Indústria & Literatura (St Stephen’s Green South, Newman House), para futura trilha de leitura B1.',
    recorte: 'industria-literatura',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Parceria entre a University College Dublin (UCD) e a National Library of Ireland, localizada na histórica Newman House em St Stephen’s Green.',
      'Celebra a tradição literária irlandesa de James Joyce a autores contemporâneos, exibindo o exemplar "Copy No. 1" de Ulysses.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de leitura comentada de trechos curtos e discussão de opiniões literárias em nível B1.',
    ],
    fontesInstitucionais: [
      { nome: 'MoLI — Museum of Literature Ireland', url: 'https://moli.ie/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 20,
    id: 'windmill-lane',
    nome: 'Windmill Lane Recording Studios',
    tema: 'música',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Indústria & Literatura (Ringsend Road), complementando futuramente a cena musical iniciada em Temple Bar.',
    recorte: 'industria-literatura',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Estúdio de gravação fundado em 1978 em Dublin, onde gravaram artistas como U2, Van Morrison, Sinéad O’Connor, The Cranberries e Hozier.',
      'Oferece visitas guiadas sobre produção musical, acústica e história recente da música irlandesa.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de escuta de entrevistas curtas e vocabulário de gravação e música contemporânea.',
    ],
    fontesInstitucionais: [
      { nome: 'Windmill Lane Recording Studios', url: 'https://www.windmilllanerecording.com/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 21,
    id: 'grand-canal-dock',
    nome: 'Grand Canal Dock',
    tema: 'tecnologia',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Docklands & Norte ("Silicon Docks"), separada geograficamente do centro histórico.',
    recorte: 'docklands-norte',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Antiga bacia portuária inaugurada em 1796 na foz do Grand Canal com o rio Liffey, revitalizada no século XXI como polo urbano, cultural e tecnológico.',
      'Abriga o Bord Gáis Energy Theatre (projetado por Daniel Libeskind) e escritórios europeus de empresas de tecnologia.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de entrevistas de trabalho, reuniões breves e inglês profissional A2–B1.',
    ],
    fontesInstitucionais: [
      { nome: 'Visit Dublin — Dublin Docklands', url: 'https://www.visitdublin.com/guides/dublin-docklands' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 22,
    id: 'samuel-beckett-bridge',
    nome: 'Samuel Beckett Bridge',
    tema: 'engenharia',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Docklands & Norte, reservada para expansão leste ao longo do Liffey.',
    recorte: 'docklands-norte',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Ponte estaiada e giratória projetada pelo arquiteto Santiago Calatrava e inaugurada em dezembro de 2009 sobre o rio Liffey.',
      'Sua silhueta remete a uma harpa irlandesa deitada e homenageia o dramaturgo dublinense Samuel Beckett (Nobel de Literatura de 1969).',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de descrição técnica acessível, medidas e comparação entre pontes históricas e modernas do Liffey.',
    ],
    fontesInstitucionais: [
      { nome: 'Dublin City Council — Samuel Beckett Bridge', url: 'https://www.bridgesofdublin.ie/bridges/samuel-beckett-bridge' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 23,
    id: 'oconnell-street',
    nome: "O'Connell Street",
    tema: 'história pública',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Docklands & Norte; mantém o recorte inicial enxuto sem estender corredores longos vazios.',
    recorte: 'docklands-norte',
    cefrAlvo: ['A1', 'A2', 'B1'],
    fatosReais: [
      'Uma das avenidas mais largas da Europa, eixo cívico do norte do Liffey onde ficam o General Post Office (GPO, 1818), o monumento a Daniel O’Connell e o Spire of Dublin (2003).',
      'O GPO foi o quartel-general da Revolta da Páscoa (Easter Rising) em abril de 1916.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de leitura de placas cívicas, história pública e orientação no eixo norte.',
    ],
    fontesInstitucionais: [
      { nome: 'GPO Museum', url: 'https://www.gpomuseum.ie/' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 24,
    id: 'croke-park',
    nome: 'Croke Park',
    tema: 'esportes gaélicos',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Docklands & Norte (Drumcondra), para futura atividade esportiva e cultural.',
    recorte: 'docklands-norte',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Sede da Gaelic Athletic Association (GAA) em Drumcondra, com capacidade para mais de 82.000 espectadores, um dos maiores estádios da Europa.',
      'Recebe as finais nacionais de futebol gaélico e hurling e abriga o GAA Museum.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de compreensão de regras simples de hurling/futebol gaélico, horários de partida e torcida local.',
    ],
    fontesInstitucionais: [
      { nome: 'Croke Park & GAA Museum', url: 'https://crokepark.ie/' },
      VISIT_THINGS,
    ],
  },
  {
    numero: 25,
    id: 'national-gallery',
    nome: 'National Gallery of Ireland',
    tema: 'arte',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Medieval & Histórico (Merrion Square West), preservando o foco do recorte inicial na praça e vizinhança de Merrion Square.',
    recorte: 'medieval-historico',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Inaugurada em 1864 em Merrion Square West, com entrada gratuita para a coleção permanente.',
      'Reúne obras de mestres europeus e irlandeses, incluindo Jack B. Yeats, Caravaggio e Vermeer.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de descrição de quadros, cores, opiniões estéticas e comparações em nível A2–B1.',
    ],
    fontesInstitucionais: [
      { nome: 'National Gallery of Ireland', url: 'https://www.nationalgallery.ie/' },
      VISIT_BUILDINGS,
    ],
  },
  {
    numero: 26,
    id: 'phoenix-park',
    nome: 'Phoenix Park',
    tema: 'bicicleta/cervos',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Parques & Baía (oeste de Dublin), distante do centro compacto inicial.',
    recorte: 'parques-baia',
    cefrAlvo: ['A1', 'A2'],
    fatosReais: [
      'Um dos maiores parques urbanos murados da Europa (cerca de 707 hectares), estabelecido originalmente como reserva real de caça em 1662.',
      'Abriga um rebanho livre de gamos (fallow deer) introduzido no século XVII e a residência presidencial irlandesa (Áras an Uachtaráin).',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de aluguel de bicicleta, regras de respeito à fauna e orientação em trilhas abertas.',
    ],
    fontesInstitucionais: [
      { nome: 'Phoenix Park (OPW)', url: 'https://www.phoenixpark.ie/' },
      VISIT_PARKS,
    ],
  },
  {
    numero: 27,
    id: 'dublin-zoo',
    nome: 'Dublin Zoo',
    tema: 'conservação',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Parques & Baía (no interior do Phoenix Park), reservada para pacote de natureza e conservação.',
    recorte: 'parques-baia',
    cefrAlvo: ['A1', 'A2', 'B1'],
    fatosReais: [
      'Aberto em 1831 no Phoenix Park, é um dos zoológicos mais antigos da Europa em funcionamento contínuo.',
      'Atua em programas internacionais de conservação de espécies e educação ambiental.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de leitura de fichas de habitats, animais e projetos de conservação.',
    ],
    fontesInstitucionais: [
      { nome: 'Dublin Zoo', url: 'https://www.dublinzoo.ie/' },
      VISIT_PARKS,
    ],
  },
  {
    numero: 28,
    id: 'botanic-gardens',
    nome: 'National Botanic Gardens',
    tema: 'botânica',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Parques & Baía (Glasnevin, norte de Dublin), fora do recorte inicial.',
    recorte: 'parques-baia',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Fundado em 1795 em Glasnevin às margens do rio Tolka, com entrada gratuita.',
      'É célebre pelas estufas históricas de ferro e vidro do século XIX, como a Curvilinear Range de Richard Turner, e por sua coleção botânica.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada sobre estações do ano, clima, plantas e leitura de placas botânicas.',
    ],
    fontesInstitucionais: [
      { nome: 'National Botanic Gardens of Ireland (OPW)', url: 'https://www.botanicgardens.ie/' },
      VISIT_PARKS,
    ],
  },
  {
    numero: 29,
    id: 'howth-harbour',
    nome: 'Howth Harbour',
    tema: 'pesca/gastronomia',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Parques & Baía (península de Howth, acessível via DART saindo de Connolly Station).',
    recorte: 'parques-baia',
    cefrAlvo: ['A1', 'A2'],
    fatosReais: [
      'Vila pesqueira e porto histórico na península de Howth, na margem norte da Baía de Dublin, conectada ao centro pela linha ferroviária DART.',
      'Conhecida pelo movimento de barcos de pesca, mercados de frutos do mar e pela presença frequente de focas junto ao píer.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de viagem de bate-volta de DART desde Connolly Station, pedidos gastronômicos costeiros e conversa sobre pesca.',
    ],
    fontesInstitucionais: [
      VISIT_BAY,
      VISIT_THINGS,
    ],
  },
  {
    numero: 30,
    id: 'howth-cliff-walk',
    nome: 'Howth Cliff Walk',
    tema: 'exploração',
    status: 'catalogada',
    motivoStatus: 'Catalogada para o distrito de expansão Parques & Baía, formando par natural de expansão com Howth Harbour via linha DART.',
    recorte: 'parques-baia',
    cefrAlvo: ['A2', 'B1'],
    fatosReais: [
      'Rede de trilhas costeiras sinalizadas ao redor da península de Howth, com vistas para a Baía de Dublin, o Baily Lighthouse e a ilha Ireland’s Eye.',
      'Oferece percursos circulares de diferentes extensões que partem da estação DART de Howth.',
    ],
    ficcaoDoJogo: [
      'Futura atividade planejada de planejamento de trilha, previsão do tempo, segurança costeira e condicionais em inglês B1.',
    ],
    fontesInstitucionais: [
      VISIT_BAY,
      { nome: 'Fingal County Council — Howth Cliff Path Loop', url: 'https://www.visitdublin.com/howth-cliff-walk' },
    ],
  },
]
