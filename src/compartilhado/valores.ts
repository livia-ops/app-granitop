export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** Aceita "2000", "2.000", "R$ 2.000,50" e também "10,600", comum nos rascunhos. */
export function lerReais(texto: string): number | null {
  const s = texto.replace(/[^\d.,]/g, '');
  if (!/\d/.test(s)) return null;
  const centavos = s.match(/[.,](\d{1,2})$/);
  const inteiro = (centavos ? s.slice(0, centavos.index) : s).replace(/\D/g, '');
  return Number(`${inteiro || 0}.${centavos?.[1] ?? 0}`);
}

/** Medida em cm, com vírgula ou ponto. */
export function lerCm(texto: string): number | null {
  const n = Number(texto.trim().replace(',', '.'));
  return texto.trim() && Number.isFinite(n) && n >= 0 && n <= 1000 ? n : null;
}
