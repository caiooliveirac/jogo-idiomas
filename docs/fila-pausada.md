# Fila contínua pausada

Separação do repositório por zonas (cidade, idioma, NPC, motor) para as missões pararem de colidir na main.
Enquanto este arquivo existir, `npm run metas -- --json` publica a fila sem itens e o Mission Control não abre missão nova de meta de cidade.
As missões que já estavam rodando terminam normalmente. Para retomar, apague este arquivo.
