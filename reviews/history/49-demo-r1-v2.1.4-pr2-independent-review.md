# PR #2 — Parecer técnico sobre o encerramento de G1

Em 28/12/2026, a revisão documental concluiu que as evidências sustentam
o resultado de G1. **Parecer favorável, sem achados bloqueadores.**
O parecer não autoriza merge, mudança de gate ou avanço para G2–G6.

## Escopo

- PR em rascunho no commit `a3a9e8ef5f1ba787a169c200ceab960c17e9c6bd`.
- Base e commit testado em `main` — `7ede8e8c5f7dac3c0a0bfcb721998780bcafebcf`.
- Árvore testada — `cd984cae506ccd0e2a0378328ac592db6a8b3fed`.
- O diff adiciona apenas o [relatório](48-demo-r1-v2.1.4-g1-post-merge.md)
  e o [manifesto](demo-r1-v2.1.4-g1-post-merge-evidence.json). A verificação
  de espaços em branco com `git diff --check` passou.

## Conferência independente

O registro inicial do checkout corresponde ao commit e à árvore da base.
O checkout preservado continuava limpo nesse commit. A revisão usou os
arquivos originais da execução, sem repetir a suíte.

| Fonte de comparação | Resultado |
| --- | --- |
| Lista obrigatória em `tests/spec/seed-layers/g1-foundation.json` | Os mesmos 26 IDs aparecem no log, nos diretórios individuais e no manifesto |
| Catálogo de testes e função `declaredAssertions` do projeto | 133 caminhos declarados correspondem às execuções por contrato, sem pendências |
| Registros individuais | 26 contratos aprovados e 23 verificações auxiliares aprovadas, contadas separadamente |
| SHA-256 | Conferem os 26 arquivos individuais, o consolidado local, os três logs de execução e o log de limpeza final |
| Autorização, política e decisão da R10 | G1 em `READY`, G2–G6 em `BLOCKED_BY_PREVIOUS_GATE` |

O SHA-256 dos bytes do manifesto no Git coincide com o publicado no relatório
`d23b8bf927902c576dc792c8c9ef39a83a522e2cfe86f08cae2cc8cb18042abe`.

Os logs confirmam o tempo limite na primeira tentativa e o conflito na
porta 1025 na segunda. A terceira terminou com código zero para a suíte e
para a limpeza. A contagem aprovada vem integralmente dessa terceira rodada.

## Limite de reprodução

Os arquivos brutos estão em `test-results/g1-main-7ede8e8-run01/` na máquina
de validação. Os arquivos individuais estão em
`checkout/test-results/fotc-main-7ede8e8-run03/<id>/evidence.json` dentro
desse diretório. O PR permite conferir o manifesto contra o catálogo.
Recalcular os hashes dos originais requer preservar esse acervo local.
