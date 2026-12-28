# G1 — Validação após o merge do PR #1

Em 28/12/2026, a execução de `pnpm test:g1:contracts` em checkout limpo de
`main` no commit `7ede8e8c5f7dac3c0a0bfcb721998780bcafebcf` passou nos
26 contratos. As 133 asserções declaradas foram executadas sem pendências.
O checkout permaneceu limpo e a limpeza do Docker terminou com código zero.

Na primeira tentativa, `pnpm demo:up` excedeu o tempo limite. O Docker
terminou a inicialização em segundo plano e ocupou a porta 1025 na segunda
tentativa. Após a pré-compilação das imagens e a remoção dos serviços
temporários, a terceira execução passou sem alterar contratos ou limites.

O [manifesto](demo-r1-v2.1.4-g1-post-merge-evidence.json) registra os caminhos
declarados distintos por contrato. As verificações auxiliares também passaram
e ficam fora da contagem. Cada campo `tests[].sha256` identifica o arquivo
original de evidência. Os logs e as capturas brutas permanecem locais.

SHA-256 do manifesto em Git

`d23b8bf927902c576dc792c8c9ef39a83a522e2cfe86f08cae2cc8cb18042abe`

Este registro documenta o encerramento técnico de G1. A autorização permanece
restrita a G1. G2–G6 continuam em `BLOCKED_BY_PREVIOUS_GATE`.
