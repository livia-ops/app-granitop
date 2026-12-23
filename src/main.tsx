import '@fontsource/archivo/latin-400.css';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/archivo/latin-800.css';
import './estilo.css';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { diogo, saoGabriel, testeEmL } from './compartilhado/exemplos';
import { VerProjeto } from './telas/VerProjeto';

// Etapa 1: os exemplos fixos do escopo, mais um teste em L.
const exemplos = [
  { nome: 'Diogo', projeto: diogo },
  { nome: 'São Gabriel', projeto: saoGabriel },
  { nome: 'Teste em L', projeto: testeEmL },
];

function App() {
  const [i, setI] = useState(0);
  return (
    <>
      <nav aria-label="Exemplos">
        {exemplos.map((e, n) => <button key={e.nome} aria-pressed={n === i} onClick={() => setI(n)}>{e.nome}</button>)}
      </nav>
      <VerProjeto projeto={exemplos[i].projeto} />
    </>
  );
}

createRoot(document.getElementById('app')!).render(<App />);
