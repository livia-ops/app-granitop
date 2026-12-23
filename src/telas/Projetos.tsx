import { useEffect, useState } from 'react';
import type { ProjetoSalvo } from '../compartilhado/projeto';
import { reais } from '../compartilhado/valores';
import { Logo } from './Logo';

type Props = { listar: () => Promise<ProjetoSalvo[]>; abrir: (id: string) => Promise<void>; apagar: (id: string) => Promise<void>; voltar: () => void };

export function Projetos({ listar, abrir, apagar, voltar }: Props) {
  const [lista, setLista] = useState<ProjetoSalvo[] | null>(null), [erro, setErro] = useState('');
  const tentar = async (acao: () => Promise<void>) => { setErro(''); try { await acao(); } catch (e) { setErro((e as Error).message); } };
  const carregar = () => tentar(async () => setLista(await listar()));
  useEffect(() => { carregar(); }, []);
  return (
    <main className="folha">
      <div className="topo"><Logo /><button type="button" className="leve" onClick={voltar}>Voltar</button></div>
      <h1>Projetos salvos</h1>
      {erro && <p className="erro" role="alert">{erro} {!lista && <button type="button" className="leve" onClick={carregar}>Tentar de novo</button>}</p>}
      {!lista && !erro && <p role="status">Carregando…</p>}
      {lista?.length === 0 && <p>Nenhum projeto ainda. Eles aparecem aqui depois de gerar o 3D.</p>}
      {lista?.map(p => (
        <section className="cartao salvo" key={p.id}>
          <button type="button" className="abrir" onClick={() => tentar(() => abrir(p.id))}>
            <strong>{p.cliente || 'Sem nome'}</strong>
            <span>{p.desenhos.filter(Boolean).join(', ') || 'Projeto em 3D'}</span>
            <span>{p.valor === null ? 'Valor a confirmar' : reais(p.valor)}, alterado em {new Date(p.alterado).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
          </button>
          <button type="button" className="leve" aria-label={`Apagar o projeto de ${p.cliente || 'Sem nome'}`} onClick={() => {
            if (confirm(`Apagar o projeto de ${p.cliente || 'Sem nome'}? O link do cliente deixa de funcionar.`)) tentar(async () => { await apagar(p.id); setLista(l => l && l.filter(o => o.id !== p.id)); });
          }}>Apagar</button>
        </section>
      ))}
    </main>
  );
}
