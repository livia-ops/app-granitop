import { useEffect, useState } from 'react';
import { Projeto } from '../compartilhado/projeto';
import { TUDO } from './Abas';
import { api } from './api';
import { Logo } from './Logo';
import { VerProjeto } from './VerProjeto';

/** O que o cliente vê ao abrir o link: sem senha e sem nada para mudar. */
export function Cliente({ id }: { id: string }) {
  const [projeto, setProjeto] = useState<Projeto | null>(null), [erro, setErro] = useState(''), [aberto, setAberto] = useState(0);
  const carregar = () => { setErro(''); api.abrir(id).then(dados => { const p = Projeto.parse(dados); setAberto(p.desenhos.length > 1 ? TUDO : 0); setProjeto(p); }).catch(e => setErro((e as Error).name === 'ZodError' ? 'Não foi possível abrir este projeto.' : (e as Error).message)); };
  useEffect(carregar, [id]);
  if (projeto) return <div className="tela3d"><VerProjeto projeto={projeto} aberto={aberto} abrir={setAberto} /></div>;
  return (
    <main className="folha estreita">
      <Logo grande />
      {erro ? <><p className="erro" role="alert">{erro}</p><div className="acoes"><button type="button" onClick={carregar}>Tentar de novo</button></div></> : <p role="status">Abrindo o projeto…</p>}
    </main>
  );
}
