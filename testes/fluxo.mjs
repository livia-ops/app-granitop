// Percorre o app no navegador, com a IA simulada: npm run build && npx wrangler dev --port 5199, e depois node testes/fluxo.mjs <pasta> <foto>
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright');
const [pasta, foto] = process.argv.slice(2);
const s = ['altura'], b = (id, largura, distancia, recortes = []) => ({ tipo: 'bancada', id, largura, profundidade: 60, altura: 2, posicao: { parede: 'fundo', distancia }, recortes, pedra: 0, supostos: s });
const cozinha = {
  nome: 'Cozinha', lugar: 'fundo', ambiente: null, pedras: [{ nome: 'São Gabriel', acabamento: 'polido', supostos: ['acabamento'] }], alturaBancada: 90, supostos: ['alturaBancada'],
  pecas: [b('p1', 50, 0), b('p2', 92, 50, [{ tipo: 'cooktop', formato: 'retangular', largura: 58, profundidade: 50, posicao: 46, supostos: ['tipo', 'largura', 'profundidade'] }]), b('p3', 128, 142),
    { tipo: 'saia', id: 'p4', altura: 8, lados: ['frente'], pedra: 0, supostos: s }],
};
const tanque = {
  nome: 'Tanque 200 × 60', lugar: 'esquerda', ambiente: null, pedras: [{ nome: 'Preto São Gabriel', acabamento: 'polido', supostos: [] }, { nome: 'Branco Itaúnas', acabamento: 'polido', supostos: [] }], alturaBancada: 90, supostos: [],
  pecas: [b('p1', 200, 0, [50, 150].map(posicao => ({ tipo: 'tanque', formato: 'retangular', largura: 50, profundidade: 40, posicao, supostos: [] }))),
    { tipo: 'fechamento', id: 'p2', bancada: 'p1', sentido: 'lateral', posicao: 0, largura: 60, espessura: 2, pedra: 1, supostos: [] },
    { tipo: 'fechamento', id: 'p3', bancada: 'p1', sentido: 'lateral', posicao: 198, largura: 60, espessura: 2, pedra: 1, supostos: [] }],
};
const lido = { desenhos: [cozinha, tanque], duvidas: ['O recorte no trecho de 92 da Cozinha é o cooktop?'] };
const escuro = process.argv[4] === 'escuro', referencia = process.argv[5];
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, colorScheme: escuro ? 'dark' : 'light' });
p.on('pageerror', e => console.log('ERRO', e.message));
p.on('dialog', d => d.accept());
let enviado;
await p.route('**/api/ler', r => { enviado = r.request().postDataJSON(); return r.fulfill({ json: lido }); });
await p.route('**/api/alterar', r => {
  const n = structuredClone(r.request().postDataJSON().desenho);
  n.pecas[0].recortes = [{ tipo: 'cuba', formato: 'oval', largura: 40, profundidade: 32, posicao: 25, supostos: [] }];
  return r.fulfill({ json: { ...n, resposta: 'Pus um lavatório oval no trecho de 50.' } });
});
await p.route('**/api/alterar-tudo', r => {
  const { desenhos } = structuredClone(r.request().postDataJSON());
  desenhos[0].ambiente = { x: 0, z: 0, frente: 'frente' }; desenhos[1].ambiente = { x: 0, z: -45, frente: 'tras' }; desenhos[1].alturaBancada = 110;
  return r.fulfill({ json: { desenhos, resposta: 'Pus o tanque atrás da cozinha.' } });
});
const tirar = (n, fullPage = true) => p.screenshot({ path: `${pasta}/${escuro ? 'e' : 'f'}${n}.png`, fullPage });
await p.goto('http://localhost:5199/');
await p.getByLabel('Senha').fill('errada'); await p.getByRole('button', { name: 'Entrar' }).click();
await p.getByText('Senha incorreta.').waitFor(); await tirar(0);
await p.getByLabel('Senha').fill('teste-local'); await p.getByRole('button', { name: 'Entrar' }).click();
await p.locator('input[type=file]').first().setInputFiles(foto);
await p.getByAltText('Rascunho escolhido').waitFor();
if (referencia) { await p.locator('input[type=file]').nth(1).setInputFiles(referencia); await p.getByAltText('Referência escolhida').waitFor(); }
await p.getByLabel('Cor do granito').fill('Preto São Gabriel');
await p.getByLabel('O que está desenhado').fill('Bancada reta em São Gabriel');
await p.getByLabel('Cliente').fill('Teste'); await p.getByLabel('Valor do orçamento').fill('1,800');
await tirar(1);
await p.getByRole('button', { name: 'Ler rascunho' }).click();
await p.getByText('Confira antes de gerar').waitFor();
if (Boolean(enviado.referencia) !== Boolean(referencia)) throw new Error('referência não enviada');
if (enviado.cor !== 'Preto São Gabriel') throw new Error('cor não enviada');
console.log('foto enviada, KB:', Math.round(enviado.foto.length * 0.75 / 1024));
await tirar(2);
await p.getByLabel('Largura').nth(1).fill('100'); await p.keyboard.press('Enter');
await p.getByText('Bancada 100 × 60').waitFor();
await p.getByLabel('Largura').nth(1).fill('92'); await p.keyboard.press('Enter');
await p.getByRole('button', { name: 'Gerar 3D' }).click();
await p.waitForTimeout(1500); await tirar(3, false);
await tirar(3, false); await p.getByRole('button', { name: 'Cozinha' }).click(); await p.waitForTimeout(800);
await p.getByRole('button', { name: 'Sim, alterar' }).click();
await p.getByLabel('O que precisa mudar?').fill('lavatório oval no trecho de 50');
await tirar(4, false);
await p.getByRole('button', { name: 'Alterar', exact: true }).click();
await p.getByText('Pus um lavatório').waitFor(); await p.waitForTimeout(1200); await tirar(5, false);
await p.getByRole('button', { name: 'Tanque', exact: true }).click(); await p.waitForTimeout(1500); await tirar(6, false);
await p.getByRole('button', { name: 'Corrigir medidas' }).click(); await p.getByText('Ponta direita').first().waitFor({ state: 'attached' }); await tirar(7);
await p.getByRole('button', { name: '+ Fechamento' }).click(); await p.getByLabel('Fechamento', { exact: false }).last().waitFor();
await p.getByRole('button', { name: 'Gerar 3D' }).click(); await p.waitForTimeout(1500); await tirar(8, false);
await p.reload(); await p.getByText('R$ 1.800,00').waitFor();

// Etapa 3: imagem, link em outro navegador sem senha, lista e apagar
await p.getByRole('button', { name: 'Tudo junto' }).click(); await p.waitForTimeout(1000);
await p.getByRole('button', { name: 'Sim, alterar' }).click(); await p.getByLabel('O que precisa mudar?').fill('tanque mais alto, atrás'); if (referencia) { await p.locator('.alterar input[type=file]').setInputFiles(referencia); await p.getByAltText('Referência escolhida').waitFor(); await tirar('F'); } await p.getByRole('button', { name: 'Alterar', exact: true }).click();
await p.getByText('Pus o tanque atrás').waitFor(); await p.waitForTimeout(1000); await tirar('T', false);
await p.getByRole('button', { name: 'Arrastar peças' }).click(); await tirar('P', false);
const alca = await p.locator('.planta g rect').last().boundingBox();
await p.mouse.move(alca.x + 10, alca.y + 5); await p.mouse.down(); await p.mouse.move(alca.x + 10, alca.y + 110, { steps: 5 }); await p.mouse.up();
await p.getByRole('button', { name: 'Girar' }).click(); await tirar('Q', false);
await p.getByRole('button', { name: 'Pronto' }).click(); await p.waitForTimeout(1200); await tirar('R', false);
await p.getByRole('button', { name: 'Criar imagem' }).click();
await p.locator('.previa img').waitFor(); await tirar(9, false);
const baixar = async nome => { const d = p.waitForEvent('download'); await p.getByRole('link', { name: 'Baixar' }).click(); await (await d).saveAs(`${pasta}/${nome}.png`); console.log((await d).suggestedFilename()); };
await baixar('status');
await p.getByRole('button', { name: 'Fechar' }).click();
const link = await p.getByRole('link', { name: 'Ver link' }).getAttribute('href');
const anonimo = await (await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 })).newPage();
anonimo.on('pageerror', e => console.log('ERRO', e.message));
const pagina = await anonimo.goto(link); await anonimo.getByText('Projeto de Teste').waitFor(); await anonimo.waitForTimeout(1500);
console.log('link do cliente, robots:', pagina.headers()['x-robots-tag'], 'botões de edição:', await anonimo.getByRole('button', { name: /alterar|corrigir|enviar|imagem/i }).count());
await anonimo.screenshot({ path: `${pasta}/cliente.png` });
await p.getByRole('button', { name: 'Novo' }).click(); await p.getByRole('heading', { name: 'Novo projeto' }).waitFor();
await p.getByRole('button', { name: 'Projetos' }).click(); await p.locator('.abrir').first().waitFor(); await tirar('L');
await p.locator('.abrir').first().click(); await p.getByText('R$ 1.800,00').waitFor(); await p.getByRole('link', { name: 'Ver link' }).waitFor();
if (await p.getByRole('link', { name: 'Ver link' }).getAttribute('href') !== link) throw new Error('o link mudou ao reabrir');
await p.getByRole('button', { name: 'Corrigir medidas' }).click(); await p.getByLabel('Valor').fill('2.100'); await p.getByRole('button', { name: 'Gerar 3D' }).click();
await p.getByRole('link', { name: 'Ver link' }).waitFor(); await anonimo.reload(); await anonimo.getByText('R$ 2.100,00').waitFor();
await p.getByRole('button', { name: 'Mudar valor' }).click(); await p.getByLabel('Novo valor').fill('2.350,50'); await tirar('V', false);
await p.getByRole('button', { name: 'Salvar valor' }).click(); await p.getByText('Valor: R$ 2.350,50.').waitFor(); await p.getByRole('link', { name: 'Ver link' }).waitFor(); await tirar('W', false);
await anonimo.reload(); await anonimo.getByText('R$ 2.350,50').waitFor();
await p.getByRole('button', { name: 'Desfazer' }).click(); await p.getByText('R$ 2.100,00').waitFor(); await p.getByRole('link', { name: 'Ver link' }).waitFor();
await anonimo.reload(); await anonimo.getByText('R$ 2.100,00').waitFor();
await p.getByRole('button', { name: 'Projetos' }).click(); await p.getByRole('button', { name: /Apagar/ }).first().click(); await p.waitForTimeout(500);
await anonimo.reload(); await anonimo.getByText('não existe mais').waitFor();
console.log('fluxo completo');
await nav.close();
