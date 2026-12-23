import { expect, it } from 'vitest';
import { diogo } from '../src/compartilhado/exemplos';
import { nomes, resumoDeTudo } from '../src/compartilhado/resumo';

it.each([
  [['Bancada 65 × 45', 'Bancada 190x50', 'Cozinha'], ['Bancada', 'Bancada 2', 'Cozinha']],
  [['Balcão de 167 cm', 'Tanque (200 X 60 cm)', '1,20 x 0,50'], ['Balcão', 'Tanque', 'Desenho 3']],
  [['Banheiro 2', '', 'Balcão - 90 cm'], ['Banheiro 2', 'Desenho 2', 'Balcão']],
])('nomes sem medidas: %j', (entrada, saida) => {
  const desenhos = entrada.map(nome => ({ ...diogo, nome }));
  expect(nomes(desenhos)).toEqual(saida);
  expect(resumoDeTudo({ cliente: '', valor: null, desenhos })).not.toMatch(/[×x]\s*\d|cm/);
});
