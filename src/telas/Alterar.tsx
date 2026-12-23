import { useState } from 'react';

type Props = { nome: string; geral: boolean; alterar: (pedido: string) => Promise<string>; desfazer: (() => void) | null; conferir: () => void };

/** Pergunta se o projeto precisa de alguma mudança, logo abaixo do 3D. */
export function Alterar({ nome, geral, alterar, desfazer, conferir }: Props) {
  const [aberto, setAberto] = useState(false), [texto, setTexto] = useState(''), [indo, setIndo] = useState(false);
  const [resposta, setResposta] = useState(''), [erro, setErro] = useState('');
  return (
    <section className="alterar">
      <h2>Precisa de alguma alteração{nome && ` em ${nome}`}?</h2>
      {resposta && <p role="status">{resposta} {desfazer && <button type="button" className="leve" onClick={() => { desfazer(); setResposta('Alteração desfeita.'); }}>Desfazer</button>}</p>}
      {geral && <p>Para mudar uma peça, abra o desenho dela nas abas acima.</p>}
      {!aberto ? (
        <div className="acoes">
          {!geral && <button type="button" onClick={() => setAberto(true)}>Sim, alterar</button>}
          <button type="button" onClick={conferir}>Corrigir medidas</button>
        </div>
      ) : (
        <form onSubmit={async e => {
          e.preventDefault();
          setIndo(true); setErro('');
          try { setResposta(await alterar(texto)); setTexto(''); setAberto(false); } catch (x) { setErro((x as Error).message); } finally { setIndo(false); }
        }}>
          <label>O que precisa mudar?<textarea rows={2} maxLength={1000} autoFocus value={texto} onChange={e => setTexto(e.target.value)} placeholder="Passar a cuba para a esquerda e pôr rodabanca de 10 cm" /></label>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="acoes">
            <button className="principal" disabled={indo || !texto.trim()}>{indo ? 'Alterando…' : 'Alterar'}</button>
            <button type="button" disabled={indo} onClick={() => setAberto(false)}>Cancelar</button>
          </div>
        </form>
      )}
    </section>
  );
}
