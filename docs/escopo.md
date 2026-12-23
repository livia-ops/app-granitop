# App Granitop: do rascunho ao projeto 3D

## Objetivo
App web, pensado para celular e em português, em que a marmoraria envia a foto de um rascunho e recebe (1) um modelo 3D compartilhável e (2) uma imagem do projeto.

## Entrada
- Foto do rascunho (câmera ou galeria)
- Breve descrição do que está desenhado (inclui a pedra e o acabamento)
- Valor do orçamento, digitado manualmente (o app não calcula)
- Nome do cliente

## Fluxo
1. Preencher a entrada.
2. Uma função no servidor envia foto e descrição à API do Claude (visão, modelo `claude-sonnet-5-6`), que devolve um JSON validado por schema. A descrição prevalece sobre o desenho.
3. Tela de conferência: peças, medidas em cm, posições, recortes e dúvidas apontadas pela IA. O usuário corrige antes de gerar.
4. O 3D é montado por código (Three.js) a partir do JSON. A IA não gera a geometria.
5. Saídas: link do 3D e PNG.

## Saídas
- **Link do cliente:** público, sem login, difícil de adivinhar e somente leitura. Gira o modelo e mostra nome, pedra, cotas e valor.
- **Imagem:** PNG 1080 × 1920, para status, com nome da marmoraria, nome do cliente e cotas sem cortes. Valor desligado por padrão, com opção de incluir.

## Modelo de dados (ponto de partida)
`projeto { cliente, valor, pedra, acabamento, pecas[] }`
`peca { tipo: bancada | churrasqueira | saia | rodabanca, largura, profundidade, altura, posicao, recortes[] }`
`recorte { tipo: cuba | cooktop, largura, profundidade, posicao }`

Medida ausente vira um padrão marcado como "suposto" na conferência.

## Primeira versão
Bancada reta e em L, cuba, cooktop, saia, rodabanca e churrasqueira aérea.

Churrasqueira aérea: elevada, com coifa reta, espetos e boca acesa. A bancada fica na altura da boca, o lado voltado para a bancada é aberto e a cuba fica longe do calor.

## Requisitos técnicos
- Frontend e funções de servidor no mesmo projeto; banco simples para os projetos.
- Chave da API somente no servidor.
- Login para criar projetos, para que estranhos não gastem créditos.
- Propor stack e hospedagem (com custos) antes de codar.

## Critérios de aceite
- O desenho "60×60 + 135×60 com churrasqueira aérea, verde escovado, R$ 2.000, Diogo" gera o 3D correto.
- O desenho "50 + 92 + 128 × 60, pia e cooktop, São Gabriel" também.
- O link abre em aba anônima no celular.

## Etapas
1. Do JSON ao 3D, com os dois exemplos fixos.
2. Formulário, leitura da foto e conferência.
3. Link compartilhável e PNG.

## Fora do escopo
Cálculo de preço, pagamento e realidade aumentada.
