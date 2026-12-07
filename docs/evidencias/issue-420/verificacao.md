# Evidências da #420 — Freiburg: conversa livre 3 → 6

Data: 2026-12-07. Branch agente/420-adicionar-3-moradores-de-freiburg-a-conv.

## metas
```
Freiburg · Münsterplatz · moradores na conversa livre: 6 / 6 ✓ bateu, pare aqui
saída: 0
```

## testes focados
```
 Test Files  8 passed (8)
      Tests  135 passed (135)
```

## npm run check
```
      Tests  1226 passed (1226)
 Test Files  97 passed (97)
peso fixo por sessão: 7253 B ≈ 2072 tokens (sem contrato sob demanda)
CHECK=0
```

## npm run build
```
✓ built in 894ms
✓ built in 179ms
BUILD=0
```

## Modo local (sem API): Yilmaz vende aos pares; Seidel e Lenz só ensinam o objeto

| entrada | ação | item | fala |
|---|---|---|---|
| yilmaz: Einen Apfel, bitte | oferecer_item | apfel | Gern! Hier, zwei Äpfel. Bitte schön! |
| yilmaz: Zwei Äpfel, bitte | oferecer_item | apfel | Gern! Hier, zwei Äpfel. Bitte schön! |
| yilmaz: Zwei Aepfel, bitte | oferecer_item | apfel | Gern! Hier, zwei Äpfel. Bitte schön! |
| yilmaz: Zwei Birnen, bitte | oferecer_item | birne | Gern! Hier, zwei Birnen. Bitte schön! |
| yilmaz: quero uma maçã | oferecer_item | apfel | Gern! Hier, zwei Äpfel. Bitte schön! |
| yilmaz: quero duas peras | oferecer_item | birne | Gern! Hier, zwei Birnen. Bitte schön! |
| yilmaz: Käse, bitte | nenhuma | — | Wirklich? Und dann? Äpfel oder Birnen? |
| seidel: Einen Saft, bitte | nenhuma | — | Das ist der Saft. |
| seidel: Was ist ein Kamm? | nenhuma | — | Das ist der Kamm. |
| lenz: Ein Buch, bitte | nenhuma | — | Das ist das Buch. |
| lenz: o que é a placa? | nenhuma | — | Das ist das Schild. |
