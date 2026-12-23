import '@fontsource/archivo/latin-400.css';
import '@fontsource/archivo/latin-700.css';
import '@fontsource/archivo/latin-800.css';
import './estilo.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { Exemplos } from './telas/Exemplos';

createRoot(document.getElementById('app')!).render(import.meta.env.MODE === 'previa' ? <Exemplos /> : <App />);
