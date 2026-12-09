# Dublin #802 — revisão independente t4 (#818) e verificação pós-deploy

## Veredito: BLOQUEIO ARTÍSTICO (8/8)

A aprovação da arte **não está pronta**. Não há um único `public/modelos/dublin-*.glb` arquitetônico, campo de modelo de marco declarado ou linha de crédito Dublin. t1 parou antes de gerar: sem acesso efetivo ao executor Tripo, saldo não verificável, sem conceito diorama aprovado. Não substituímos isso por cubos ou outro asset. t2 colocou os dois marcos que faltavam no recorte, mas ambos são procedurais; os outros seis continuam procedurais. t3 trouxe a regra e o gate, não criou arte. O saldo de ações registrado em t1 e preservado em t4 é **0 gerações, 0 créditos consumidos, 0 compras extras**; saldo da conta não foi consultado. A autorização é de até uma geração por cada um dos oito marcos, não inclui uma nona para o kit.

### Integridade e comparativo por referência (não é avaliação visual)

| Marco / slug esperado (sem .glb) | Antes (main b470c696) → branch de integração | Referência licenciada para comparar e traços a julgar |
|---|---|---|
| Ha'penny Bridge / `dublin-hapenny-bridge` | procedural 3.062 tri → mesmo fallback (0,0) | [prancha](vault/arte/cidades/dublin/pranchas/hapenny.jpg): arco baixo de ferro creme, arcadas das lanternas, balaustradas |
| Trinity College / `dublin-trinity-campanile` | procedural 1.586 tri → mesmo fallback (40,24) | [prancha](vault/arte/cidades/dublin/pranchas/trinity.jpg): base com quatro arcos, colunas, cúpula do Campanile |
| Temple Bar / `dublin-temple-bar` | procedural 2.678 tri → mesmo fallback (-12,20), pub fictício The Liffey Lantern | [prancha](vault/arte/cidades/dublin/pranchas/templebar.jpg): fachada vermelha, vidraça, molduras e esquina |
| Christ Church / `dublin-christ-church` | procedural 660 tri → mesmo fallback (-42,45) | [prancha](vault/arte/cidades/dublin/pranchas/christchurch.jpg): nave de pedra, torre central, arcos góticos |
| Dublin Castle / `dublin-record-tower` | procedural 604 tri → mesmo fallback (-42,22) | [prancha](vault/arte/cidades/dublin/pranchas/castelo.jpg): torre circular, ameias, pedra |
| Connolly Station / `dublin-estacao` | procedural 2.038 tri → mesmo fallback (32,-48) | [prancha](vault/arte/cidades/dublin/pranchas/connolly.jpg): pórtico, arcos térreos, alas simétricas |
| Guinness Storehouse / `dublin-guinness-storehouse` | ausente → fallback 1.658 tri (-48,59) | [prancha](vault/arte/cidades/dublin/pranchas/guinness.jpg): bloco de tijolos, vãos industriais, Gravity Bar envidraçado |
| Samuel Beckett Bridge / `dublin-samuel-beckett-bridge` | ausente → fallback 1.058 tri (46.5,0) | [prancha](vault/arte/cidades/dublin/pranchas/beckett.jpg): mastro branco em harpa, cabos, tabuleiro baixo |

Números de triângulos de fallback são os medidos por t2 em [metricas-mobile-dublin.json](metricas-mobile-dublin.json); nesta revisão os testes de geometria procedural foram reexecutados. **Em cada uma das oito linhas:** arquivo ausente, SHA256/ID task/model/crédito individual/medida GLB/variante e textura mobile **não aplicáveis**, sem exceção de triângulos aprovada, uso GLB real em cena **não comprovado**. Não se deve contabilizar esses triângulos como se fossem de modelos texturizados. O kit georgiano também continua procedural; [prancha](vault/arte/cidades/dublin/pranchas/casas.jpg) é referência, não asset. O mapa mantém 15.000 m², duas travessias, 14 moradores e 3 interiores.

As nove pranchas e as atribuições em `vault/arte/cidades/dublin/refs/*/escolha.json` foram entregues por t1; não foram abertas por IA. A [direção de arte de t1](dossie-visual-dublin.md) traz a lista das 40 fotos escolhidas e licenças. Comparar lado a lado as pranchas e os dois previews quando existirem; **não existe “depois” com GLBs**.

O manifesto local regenerado contém 147 ativos, 115 variantes, **0 entradas de modelo Dublin**; 138,33 MB desktop → 53,84 MB mobile (-61,1%) para todo o acervo, não para os marcos. O chão Dublin está em 1024 px, 223.664 bytes, compartilhado pelos dois perfis. [Métricas e hashes](../issue-818/assets-mobile.txt).

### Achados e correções de QA

- O status `glb-integrado` era derivado só de uma declaração, não de carga. Agora é `glb-declarado`; o fallback explicita bloqueio artístico. O teste verifica igualdade com slug canônico (não só booleano), crédito na linha do próprio arquivo, GLBs Dublin não órfãos e textura embutida quando existir modelo.
- O teste de troca usa `vi.mock('./modelo.ts')` e grupos sintéticos com BoxGeometry. Seu nome e comentário agora dizem SIMULAÇÃO; exige exatamente sete caixas e uma estação, verifica ocultação de casca, preservação de água/lanternas/kit/letreiro, fallback quando o loader retorna null e descarte de geometria/material uma única vez. Não substitui prova com arquivos reais nem julgamento humano.
- A medição mobile contava malhas órfãs quando a cena padrão não tinha nenhuma malha; corrigido e testado. Gate geral de t3 aceitava arquivo arbitrário se SHA correto; agora inspeciona GLB e exige triângulos, com teste negativo. O gate de integridade não certifica fidelidade, IDs, licenças ou conceito aprovado: isso continua obrigatório no relatório visual.
- `integrar.mjs` sobrescrevia um modelo de mesmo nome deixando SHA/procedência antigos. Agora rejeita conflito e valida geometria/frente antes de gravar. Teste prova que não altera ativo registrado nem cria arquivo inválido.
- Espelho `rua.json` tinha os dois marcos ainda descritos fora do recorte, e o roteiro t1 sugeria `dublin-<peca>` com IDs curtos diferentes dos slugs do mapa. Corrigidos, assim como a sugestão indevida de nona geração paga para o kit.
- Sem GLBs não é possível aferir giro/altura/escala, posição de tabuleiro e alinhamento dos vãos do pub/estação. `marco()` ajusta escala uniforme à pegada, centra no chão e gira o modelo; a caixa continua como colisão. Não há motivo para calibrar números arbitrários sem modelos. Para pontes, preservar deck caminhável em y=0 e largura/alcance transversal reais; para o pub, conferir abertura e entrada norte. Medir antes de declarar, rodar teste em grafo com GLTFLoader real, usar fallback apenas em falha. Sem FPS medido (nem navegador nem WebGL).
- Nenhuma alteração em conteúdo pedagógico, lógica de missões, diálogos, save ou protocolo de viagem nesta revisão; os testes do mapa e do motor verificam portabilidade e caminhada.

## Produção: falta de asset × falta de deploy

Leitura HTTP sem autenticação em 08/12/2026: [producao.txt](../issue-818/producao.txt). `healthz` HTTP 200 devolveu `b470c696afc80fad16e11b9dc9df2a28f583459a`, igual à referência local `origin/main`. A base da integração é `bfeaf5d330eab4d397e35f4da152bcf84694b9e6`, portanto deliberadamente não publicada. O manifesto `perfis-assets.json`, um GLB existente (kaufhaus) e os caminhos desktop/mobile de Ha'penny retornaram HTTP 302, compatível com a barreira Access registrada por t1. Não lemos o manifesto remoto, não inferimos 404/200 dos GLBs a partir de 302 e não tentamos autenticação. A causa da falta dos ativos não é deploy atrasado: **0 GLBs de Dublin tanto no snapshot main quanto na integração**. Publicar esta branch não resolveria a arte. Nenhuma publicação executada.

## Verificação pós-deploy (quando os oito GLBs tiverem sido aprovados)

Executar em checkout do commit efetivamente publicado por operador autorizado, não nesta etapa. Precisa de acesso de leitura válido ao site (ou origem interna autorizada). Não seguir redirects para login, não aceitar HTML com status 200 nem contar manifesto parcial como sucesso. `EXPECTED_SHA` deve ser o SHA da release aprovado, não o HEAD de uma branch de trabalho. O script falha imediatamente em qualquer 302/404 ou SHA errado. Mobile pode compartilhar o caminho desktop se original já ≤1024; nesses casos não se deve inventar uma cópia em mobile/.

```bash
set -euo pipefail
BASE=https://idiomas.mnrs.com.br/jogo
EXPECTED_SHA="$(git rev-parse HEAD)"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
baixar200() {
  local code
  code=$(curl -sS --max-time 120 -o "$2" -w '%{http_code}' "$BASE/$1")
  test "$code" = 200 || { echo "HTTP $code: $1" >&2; return 1; }
}
baixar200 healthz "$tmp/healthz"
test "$(cat "$tmp/healthz")" = "$EXPECTED_SHA"
baixar200 perfis-assets.json "$tmp/perfis-assets.json"
# Confere 8 entradas, hashes do manifesto e desktop contra CREDITOS.
python3 - "$tmp/perfis-assets.json" <<'PY' > "$tmp/arquivos.tsv"
import json, pathlib, re, sys
m = json.load(open(sys.argv[1]))
assert m["limiteTexturaMobilePx"] <= 1024
creditos = pathlib.Path("public/modelos/CREDITOS.md").read_text().splitlines()
slugs = ["dublin-hapenny-bridge", "dublin-trinity-campanile", "dublin-temple-bar",
         "dublin-christ-church", "dublin-record-tower", "dublin-estacao",
         "dublin-guinness-storehouse", "dublin-samuel-beckett-bridge"]
for slug in slugs:
    entries = [a for a in m["ativos"] if a["tipo"] == "modelo" and a["chave"] == slug]
    assert len(entries) == 1, slug
    a = entries[0]
    assert 0 < a["maxPxMobile"] <= 1024, slug
    assert a["desktop"] == "modelos/" + slug + ".glb", slug
    assert a["mobile"] == ("mobile/" + a["desktop"] if a["temVarianteMobile"] else a["desktop"]), slug
    rows = [l for l in creditos if l.startswith("| " + slug + ".glb |")]
    assert len(rows) == 1 and a["sha256Desktop"] in rows[0], slug
    for perfil in ("Desktop", "Mobile"):
        sha = a["sha256" + perfil]
        assert re.fullmatch("[0-9a-f]{64}", sha), slug
        print(a[perfil.lower()], sha, sep="\t")
PY
while IFS=$'\t' read -r path sha; do
  baixar200 "$path" "$tmp/asset.glb"
  test "$(head -c 4 "$tmp/asset.glb")" = glTF
  printf '%s  %s\n' "$sha" "$tmp/asset.glb" | sha256sum -c -
  echo "HTTP 200 + SHA OK: $path"
done < "$tmp/arquivos.tsv"
test "$(wc -l < "$tmp/arquivos.tsv")" = 16
node scripts/assets-mobile.mjs --checar
# Conferir também o SHA no log de publicação e os 8 grupos carregados na cena,
# aprovação humana e a medição de desempenho em dispositivo real.
```

Se `healthz` não coincidir: investigar deploy (log `/var/www/jogo/.auto/ultimo.log`, sem forçar nova publicação). Se SHA coincidir e faltar entrada, arquivo ou hash: problema no pacote/asset. Se Access impedir leitura: inconclusivo remotamente, conferir release `/var/www/jogo/current` com operador; não declarar sucesso. Se os oito estiverem servidos mas alguma casca continuar em uso: problema de carga/integração, não aceite. O script acima foi preparado para depois; não executado contra produção sem GLBs.

## Preview jogável (somente preparar, não publicar)

URL reservada sugerida, **ainda não publicada**: [Dublin #802 desktop](https://idiomas.mnrs.com.br/jogo-preview/dublin-802/?cidade=dublin&nivel=A1&perfil=desktop), [mobile](https://idiomas.mnrs.com.br/jogo-preview/dublin-802/?cidade=dublin&nivel=A1&perfil=mobile). Para comparação do “antes”, mesmo comando com checkout b470c696 e base `/jogo-preview/dublin-802-antes/`. Produção atual: [Dublin antes](https://idiomas.mnrs.com.br/jogo/?cidade=dublin&nivel=A1).

Preparação exata em checkout limpo da integração aprovada (orquestrador; não usar publicador da main):
```bash
npm ci
npm run check
npm run build
# Vite precisa do base específico para não buscar chunks/assets de produção.
npm exec vite -- build --base=/jogo-preview/dublin-802/ --outDir=dist-preview
# Somente operador: disponibilizar o conteúdo de dist-preview/ no diretório
# /var/www/jogo/previews/dublin-802/ (alias de deploy/nginx-preview.conf).
# Alternativa local, sem deploy: npm exec vite -- preview --base=/jogo-preview/dublin-802/ --outDir=dist-preview --host=127.0.0.1 --port=4170
```

O build com essa base foi executado localmente sem publicação: [preview-build.txt](../issue-818/preview-build.txt), HTML aponta para `/jogo-preview/dublin-802/assets/`. A verificação completa `npm run check && npm run build` retornou 0: 274 arquivos de teste, 4.385 testes passaram, 1 falha esperada, 1 pulado; escala, gate 70/70 e builds client/SSR verdes ([check-build.txt](../issue-818/check-build.txt)).

Abrir em janela/perfil isolado, sem conta, pois previews e produção no mesmo host compartilham armazenamento local. O preview estático não replica serviços de conta/voz/conversa do servidor; para arte, caminhar sem login. Evitar modo bot, que muda o gameplay.

**Percurso para julgamento humano:** Connolly Station (32,-42.5) → Bachelors Walk (margem norte) → Ha'penny Bridge (0,0) → Temple Bar (-12,14.2) → Trinity (26,24) → Dublin Castle (-34,22) → Christ Church (-29,45) → Guinness (-36,59) → Samuel Beckett (46.5,0). Caminhar pelas ruas, não em linha reta cruzando paredes. Repetir ambas travessias nos dois sentidos, visitar os três interiores e conversar com moradores.

**O que o dono deve julgar:** reconhecer os marcos e Dublin sem placas, comparar silhuetas/materiais/paleta com cada prancha e Freiburg, verificar escala do adulto e portas, ausência de interpenetração/duplicidade de cascas, encaixe de ponte/água/cais e caminhada sem degraus invisíveis, preservação de interiores e letreiros, leitura no celular e fluidez em 4/8/12 NPCs. Antes da arte real, o preview só permite julgar o layout e regressões procedurais; não aceitar artisticamente por isso.

## Coordenação e fila

[Metas Dublin](../issue-818/metas.txt): 6/11 metas; 0/8 marcos realistas, 0/12 variações do kit, 0/24 fachadas figurantes, 0/8 enfeites modelados, 7/8 missões, 3/3 interiores. Fila derivada: dublin-missoes-8, dublin-fachadas-8, dublin-marcos-2, dublin-kit-6, dublin-enfeites-3. Não iniciar outra geração nem duplicar tarefa de arte até que o executor autorizado resolva o bloqueio. [Zonas verificadas](../issue-818/zonas.txt) (comparação com origin/main e mission/802). Zonas da integração: cidade:dublin, motor, comum, livre (evidências); revisão restrita a Dublin, scripts do pipeline/gate comum, teste de gate motor e documentação. A skill continua dentro do teto; spec do vault está em [espelho #807](../issue-807/specs-producao-visual.md), sem sincronização remota comprovada. Handoff incorporado ao relatório; sem acesso ao GitHub/vault nesta execução, sem push, PR, merge ou publicação.
