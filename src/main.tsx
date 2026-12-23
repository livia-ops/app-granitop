import '@fontsource/antonio/latin-300.css';
import '@fontsource/montserrat/latin-400.css';
import '@fontsource/montserrat/latin-600.css';
import '@fontsource/montserrat/latin-900.css';
import './estilo.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Exemplos } from './telas/Exemplos';

createRoot(document.getElementById('app')!).render(import.meta.env.MODE === 'previa' ? <Exemplos /> : <App />);
