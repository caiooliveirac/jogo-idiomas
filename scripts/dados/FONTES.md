# Dados da régua de autoria

`freq-de.txt`, `freq-fr.txt`: forma → posto do lema por frequência (até o lema 6000). Derivados dos pacotes do
legado `idiomas` (`src/data/lang/packs/<lang>.json`, 03/12/2026), que vêm de **wordfreq 3.1.1** (Robyn Speer,
dados CC BY-SA 4.0) e **Universal Dependencies** (German-GSD, French-GSD, CC BY-SA 4.0) para os lemas.
Usados só por `npm run lexico` e pelos testes; não entram no pacote do jogo. Outro idioma: mesmo recorte do pacote do legado.

`regua-base.json`: nós anteriores à régua (só relatório), nomes próprios e exceções com motivo.
