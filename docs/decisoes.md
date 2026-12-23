# Decisões

Complementam o `escopo.md`. Onde divergem, vale o que está aqui.

- **Custo mínimo.** Só recursos gratuitos da Cloudflare (Workers e Durable Objects com SQLite, que nascem sozinhos na publicação). O único gasto previsto é a API do Claude.
- **Diogo:** a churrasqueira fica ao lado dos 195 cm de bancada (60 + 135), à esquerda.
- **São Gabriel:** reto, 270 cm. O L era outro desenho, mas a bancada em L continua no escopo.
- **Pia e cooktop:** a posição costuma vir na descrição, porque o desenho não deixa claro. A descrição prevalece.
- **Medidas não informadas:** usam `PADRAO`, em `src/compartilhado/projeto.ts`, e entram em `supostos`.
- **Login:** uma pessoa só, com uma senha.
- **Foto do rascunho:** usada na leitura e descartada, nunca gravada.
- **Foto de referência:** de um trabalho pronto, na leitura ou em uma alteração. A IA copia o estilo, não as medidas. Também é descartada.
- **Alterações (novo):** depois de gerar o projeto, o app pergunta se precisa de alguma alteração e abre um campo para dizer qual. A IA recebe só o JSON e o texto, sem a foto, para gastar menos. Corrigir medidas direto na conferência e mudar o valor não usam a IA.
- **O que as fotos reais mostraram:** entraram tanque, cuba oval e acabamento flameado. Listas de tiras (`95x17`) são corte, não peças.
- **Projeto salvo:** gerar o 3D já salva, e cada mudança depois disso atualiza o mesmo link. Cada leitura nova ganha um link novo, para nunca trocar o projeto que outro cliente recebeu. Antes de gerar, o trabalho fica só no navegador, sem a foto.
- **Visual:** grafite, cinzas e branco da logo, no lugar do verde. Âmbar só para medida suposta e dúvidas. A logo em `src/telas/Logo.tsx` foi redesenhada a partir de um print.
- **Espessura padrão do granito:** 2 cm.
- **Nome do recorte:** cuba, nunca pia.
- **Vários desenhos na folha:** todos entram no mesmo projeto, com um valor só e um link só. A alteração vale para o desenho aberto.
- **Cores:** campo próprio no formulário. Cada desenho pode ter mais de uma cor, e cada peça diz qual usa.
- **Fechamento:** placa que desce do tampo até o chão, na ponta, no meio ou na frente da bancada.
- **Link do cliente:** `/p/<id>`, com 128 bits sorteados, sem senha, só leitura e fora dos buscadores. Mostra o valor. Apagar o projeto derruba o link.
- **Imagem do status:** uma por desenho, no ângulo que está na tela, sempre sem o preço.
- **Medidas:** servem só para montar o 3D. Não aparecem no 3D, no link, na imagem nem nos nomes dos desenhos; ficam na conferência.
- **Borda:** é a `saia` no código. O número depois da medida (`200×60 | 10`) é a altura dela.
- **Indicações na foto:** quem usa escreve na própria imagem o que é cada parte, para não precisar de descrição detalhada. Elas valem mais que o traço e menos que a descrição.
- **Tudo junto:** com mais de um desenho, uma aba mostra todos no mesmo ambiente, e a imagem e o link do cliente abrem nela. A IA monta o conjunto como está na folha; se não der, o app distribui pelas paredes. Em "Tudo junto" dá para pedir mudança por texto (usa a IA) ou arrastar na vista de cima (sem custo).
- **Peças novas:** soleira, túmulo (com cabeceira e cruz opcionais) lavatório esculpido na própria pedra (fundo, de paredes retas, com caimento para o ralo) e prateleira embaixo da bancada.
- **Balcão mais alto:** fica atrás da bancada da cuba, voltado para o outro lado, e pode avançar sobre ela. Sem medida, 110 cm.
