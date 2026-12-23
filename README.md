# App Granitop

Do rascunho ao projeto 3D da marmoraria. Veja o [escopo](docs/escopo.md) e as [decisões](docs/decisoes.md).

## Etapas
- [x] 1. Do JSON ao 3D, com os exemplos fixos
- [ ] 2. Formulário, leitura da foto, conferência e pedido de alteração (falta testar com a API real)
- [x] 3. Projetos salvos, link do cliente e imagem para o status

## Comandos
- `npm install`, depois copie `.dev.vars.exemplo` para `.dev.vars` e preencha
- `npm run build && npm run servidor`: abre o app completo em `localhost:8787`
- `npm run dev`: telas com recarga automática (deixe o servidor aberto em outro terminal)
- `npm run publicar`: publica na Cloudflare
- `npm test`: testa encaixe, conferência e servidor
- `npm run previa`: gera `dist-previa/index.html`, um arquivo único para mostrar a etapa

## Onde fica cada coisa
- `src/compartilhado`: modelo de dados, exemplos e contas de encaixe
- `src/cena`: montagem do 3D
- `src/telas`: telas
- `servidor`: login, projetos salvos (`acervo.ts`) e chamadas à IA; as instruções da leitura estão em `instrucoes.ts`

## Publicação
A Cloudflare acompanha a branch `main` deste repositório e publica a cada envio com `npx wrangler deploy`, que já gera a build. O comando de build lá fica vazio.
`ANTHROPIC_API_KEY` e `SENHA` ficam só lá, em Settings > Variables & Secrets, com o tipo Secret.
