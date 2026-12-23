import { useState } from 'react';
import { diogo, saoGabriel, testeEmL } from '../compartilhado/exemplos';
import { VerProjeto } from './VerProjeto';

const exemplos = [
  { nome: 'Diogo', projeto: { cliente: 'Diogo', valor: 2000, desenhos: [diogo] } },
  { nome: 'São Gabriel', projeto: { cliente: '', valor: null, desenhos: [saoGabriel] } },
  { nome: 'Teste em L', projeto: { cliente: '', valor: null, desenhos: [testeEmL] } },
];

/** Prévia da Etapa 1: os exemplos fixos do escopo, mais um teste em L. */
export function Exemplos() {
  const [i, setI] = useState(0);
  return (
    <div className="tela3d">
      <nav aria-label="Exemplos">
        {exemplos.map((e, n) => <button key={e.nome} aria-pressed={n === i} onClick={() => setI(n)}>{e.nome}</button>)}
      </nav>
      <VerProjeto projeto={exemplos[i].projeto} aberto={0} abrir={() => {}} />
    </div>
  );
}
