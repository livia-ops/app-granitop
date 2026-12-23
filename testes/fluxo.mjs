// Percorre o app no navegador, com a IA simulada: npm run build && npx wrangler dev --port 5199, e depois node testes/fluxo.mjs <pasta> <foto>
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')('playwright');
const [pasta, foto] = process.argv.slice(2);
const s = ['altura'], b = (id, largura, distancia, recortes = []) => ({ tipo: 'bancada', id, largura, profundidade: 60, altura: 3, posicao: { parede: 'fundo', distancia }, recortes, supostos: s });
const lido = {
  pedra: 'São Gabriel', acabamento: 'polido', alturaBancada: 90, supostos: ['acabamento', 'alturaBancada'], duvidas: ['O recorte no trecho de 92 é o cooktop?'],
  pecas: [b('p1', 50, 0), b('p2', 92, 50, [{ tipo: 'cooktop', formato: 'retangular', largura: 58, profundidade: 50, posicao: 46, supostos: ['tipo', 'largura', 'profundidade'] }]), b('p3', 128, 142),
    { tipo: 'saia', id: 'p4', altura: 8, lados: ['frente'], supostos: s }],
};
const escuro = process.argv[4] === 'escuro';
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await nav.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, colorScheme: escuro ? 'dark' : 'light' });
p.on('pageerror', e => console.log('ERRO', e.message));
p.on('dialog', d => d.accept());
let enviado;
await p.route('**/api/ler', r => { enviado = r.request().postDataJSON(); return r.fulfill({ json: lido }); });
await p.route('**/api/alterar', r => {
  const { projeto } = r.request().postDataJSON(), { cliente, valor, ...n } = structuredClone(projeto);
  n.pecas[0].recortes = [{ tipo: 'cuba', formato: 'oval', largura: 40, profundidade: 32, posicao: 25, supostos: [] }];
  return r.fulfill({ json: { ...n, resposta: 'Pus um lavatório oval no trecho de 50.' } });
});
const tirar = (n, fullPage = true) => p.screenshot({ path: `${pasta}/${escuro ? 'e' : 'f'}${n}.png`, fullPage });
await p.goto('http://localhost:5199/');
await p.getByLabel('Senha').fill('errada'); await p.getByRole('button', { name: 'Entrar' }).click();
await p.getByText('Senha incorreta.').waitFor(); await tirar(0);
await p.getByLabel('Senha').fill('teste-local'); await p.getByRole('button', { name: 'Entrar' }).click();
await p.locator('input[type=file]').setInputFiles(foto);
await p.locator('.foto img').waitFor();
await p.getByLabel('O que está desenhado').fill('Bancada reta em São Gabriel');
await p.getByLabel('Cliente').fill('Teste'); await p.getByLabel('Valor do orçamento').fill('1,800');
await tirar(1);
await p.getByRole('button', { name: 'Ler rascunho' }).click();
await p.getByText('Confira antes de gerar').waitFor();
console.log('foto enviada, KB:', Math.round(enviado.foto.length * 0.75 / 1024));
await tirar(2);
await p.getByLabel('Largura').nth(1).fill('100'); await p.keyboard.press('Enter');
await p.getByText('Bancada 100 × 60').waitFor();
await p.getByLabel('Largura').nth(1).fill('92'); await p.keyboard.press('Enter');
await p.getByRole('button', { name: 'Gerar 3D' }).click();
await p.waitForTimeout(1500); await tirar(3, false);
await p.getByRole('button', { name: 'Sim, alterar' }).click();
await p.getByLabel('O que precisa mudar?').fill('lavatório oval no trecho de 50');
await tirar(4, false);
await p.getByRole('button', { name: 'Alterar', exact: true }).click();
await p.getByText('Pus um lavatório').waitFor(); await p.waitForTimeout(1200); await tirar(5, false);
await p.reload(); await p.getByText('R$ 1.800,00').waitFor();
await p.getByRole('button', { name: 'Novo projeto' }).click(); await p.getByRole('heading', { name: 'Novo projeto' }).waitFor();
console.log('fluxo completo');
await nav.close();
