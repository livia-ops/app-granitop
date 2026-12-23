// Fotografa a prévia em celular e computador: npm run previa && node testes/fotos.mjs <pasta>
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire('/')('playwright');
const pasta = process.argv[2], pagina = pathToFileURL('dist-previa/index.html').href;
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [nome, viewport] of [['cel', { width: 390, height: 844 }], ['pc', { width: 1100, height: 760 }]]) {
  const p = await b.newPage({ viewport, deviceScaleFactor: nome === 'cel' ? 2 : 1 });
  p.on('console', m => m.type() === 'error' && console.log('ERRO', m.text()));
  p.on('pageerror', e => console.log('ERRO', e.message));
  await p.goto(pagina);
  for (let i = 0; i < 7; i++) {
    await p.locator('nav[aria-label=Exemplos] button').nth(i).click();
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${pasta}/${nome}-${i}.png` });
    for (const [lado, dx] of [['esq', 260], ['dir', -340]]) {
      if (nome === 'cel' || i < 3) continue;
      await p.mouse.move(500, 450); await p.mouse.down(); await p.mouse.move(500 + dx * (lado === 'dir' ? 1 : 0.5), 470, { steps: 4 }); await p.mouse.up();
      await p.waitForTimeout(800);
      await p.screenshot({ path: `${pasta}/${nome}-${i}-${lado}.png` });
    }
  }
}
const p = await b.newPage({ viewport: { width: 1100, height: 760 } });
await p.goto(pagina); await p.getByRole('button', { name: 'Cozinha toda' }).click(); await p.getByRole('button', { name: 'Lavatório' }).click(); await p.waitForTimeout(1500);
await p.screenshot({ path: `${pasta}/lavatorio.png` });
const v = await p.locator('.visor').boundingBox();
await p.mouse.move(v.x + 300, v.y + 200); await p.mouse.down(); await p.mouse.move(v.x + 190, v.y + 245, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(400);
await p.screenshot({ path: `${pasta}/lavatorio-cima.png` });
await b.close();
