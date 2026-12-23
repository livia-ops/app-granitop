import { useState } from 'react';
import { balcao, diogo, ilha, lavatorio, saoGabriel, soleiras, testeEmL, tumulo } from '../compartilhado/exemplos';
import type { Projeto } from '../compartilhado/projeto';
import { TUDO } from './Abas';
import { VerProjeto } from './VerProjeto';

const exemplos: { nome: string; projeto: Projeto }[] = [
  { nome: 'Diogo', projeto: { cliente: 'Diogo', valor: 2000, desenhos: [diogo] } },
  { nome: 'São Gabriel', projeto: { cliente: '', valor: null, desenhos: [saoGabriel] } },
  { nome: 'Teste em L', projeto: { cliente: '', valor: null, desenhos: [testeEmL] } },
  { nome: 'Cozinha toda', projeto: { cliente: '', valor: null, desenhos: [saoGabriel, lavatorio, ilha] } },
  { nome: 'Balcão alto', projeto: { cliente: '', valor: null, desenhos: [balcao, { ...saoGabriel, ambiente: { x: 0, z: 0, frente: 'frente' } }] } },
  { nome: 'Túmulo', projeto: { cliente: '', valor: null, desenhos: [tumulo] } },
  { nome: 'Soleiras', projeto: { cliente: '', valor: null, desenhos: [soleiras] } },
];

/** Prévia sem servidor: os exemplos do escopo e os que mostram as outras peças. */
export function Exemplos() {
  const [i, setI] = useState(0), [aberto, setAberto] = useState(TUDO), { projeto } = exemplos[i];
  return (
    <div className="tela3d">
      <nav className="abas" aria-label="Exemplos">
        {exemplos.map((e, n) => <button key={e.nome} aria-pressed={n === i} onClick={() => { setI(n); setAberto(TUDO); }}>{e.nome}</button>)}
      </nav>
      <VerProjeto projeto={projeto} aberto={projeto.desenhos.length > 1 ? aberto : 0} abrir={setAberto} />
    </div>
  );
}
