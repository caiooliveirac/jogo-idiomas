---
name: jogo-sessao
description: Abrir e fechar uma sessão de trabalho no jogo de idiomas. Use no início de QUALQUER tarefa neste repo e ao terminá-la (handoff curto no vault).
---
# Sessão: abrir e fechar

**Abrir.** O vault é o repo privado `caiooliveirac/jogo-idiomas-vault`, branch `main`. Com o conector GitHub, leia o arquivo indicado na tarefa. Com CLI:
```sh
repo=caiooliveirac/jogo-idiomas-vault
gh api -H 'Accept: application/vnd.github.raw+json' "repos/$repo/contents/$nota?ref=main"
```
Defina `nota` com o caminho relativo. Se faltar o caminho, filtre a linha pertinente de `inicio.md` e abra a nota apontada. Carregue apenas essa nota no contexto e o contrato do código relevante. Para uma cena inédita use `specs/_modelo.md`. Registre dúvidas de design em `01-pendentes.md`.

**Fechar.** Rode jogo-verificar. No resumo/PR cite regra aplicada, evidência e o que falta validar jogando. Respeite sem-merge e aprovação para publicação do jogo.

No vault, crie `handoffs/AAAA-MM-DD-<issue-ou-id-unico>-<tarefa>.md` (até 1 KB, cinco linhas: estado, mudança, evidência, próximo passo, pendências). Use um caminho exclusivo e reutilize-o ao retomar a mesma entrega. Pelo conector, crie o arquivo em main e confira seu conteúdo e commit no remoto. Com Git, use um clone isolado:
```sh
v=$(mktemp -d)
gh repo clone "$repo" "$v" -- --branch main --depth 1
# Grave as cinco linhas em "$v/$handoff" (handoff = caminho relativo acima).
git -C "$v" add -- "$handoff"
git -C "$v" commit -m "Handoff da tarefa"
git -C "$v" push origin HEAD:main
```
Confira o arquivo remoto com o mesmo comando de leitura e registre o link permanente do handoff no resumo. Em avanço concorrente, faça fetch/rebase e repita o push preservando as duas notas. Em conflito de nome, preserve o arquivo existente. Falha de permissão: registre o handoff pendente com seu conteúdo e o acesso necessário (Contents: write no vault). Só declare sincronizado após confirmação no GitHub.
