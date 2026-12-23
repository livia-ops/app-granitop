# App Granitop

Do rascunho ao projeto 3D da marmoraria. Veja o [escopo](docs/escopo.md) e as [decisões](docs/decisoes.md).

## Etapas
- [x] 1. Do JSON ao 3D, com os exemplos fixos
- [ ] 2. Formulário, leitura da foto, conferência e pedido de alteração
- [ ] 3. Link compartilhável e PNG

## Comandos
- `npm install` e `npm run dev`: abre o app
- `npm test`: testa o encaixe das peças
- `npm run previa`: gera `dist-previa/index.html`, um arquivo único para mostrar a etapa

## Onde fica cada coisa
- `src/compartilhado`: modelo de dados, exemplos e contas de encaixe
- `src/cena`: montagem do 3D
- `src/telas`: telas
