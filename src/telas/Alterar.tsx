import { useState } from 'react';
import { Foto } from './Foto';
import { lerReais, reais } from '../compartilhado/valores';

type Props = { nome: string; arrastar: (() => void) | null; alterar: (pedido: string, referencia: string | null) => Promise<string>; desfazer: (() => void) | null; conferir: () => void; valor: number | null; mudarValor: (v: number | null) => void };

/** Pergunta se o projeto precisa de alguma mudança, logo abaixo do 3D. */
export function Alterar({ nome, arrastar, alterar, desfazer, conferir, valor, mudarValor }: Props) {
  const [aberto, setAberto] = useState<'pedido' | 'valor' | null>(null), [preco, setPreco] = useState(''), [texto, setTexto] = useState(''), [indo, setIndo] = useState(false), [foto, setFoto] = useState<string | null>(null);
  const [resposta, setResposta] = useState(''), [erro, setErro] = useState('');
  return (
    <section className="alterar">
      <h2>Precisa de alguma alteração{nome && ` em ${nome}`}?</h2>
      {resposta && <p role="status">{resposta} {desfazer && <button type="button" className="leve" onClick={() => { desfazer(); setResposta('Alteração desfeita.'); }}>Desfazer</button>}</p>}
      {!aberto ? (
        <div className="acoes">
          <button type="button" onClick={() => setAberto('pedido')}>Sim, alterar</button>
          <button type="button" onClick={() => { setPreco(valor === null ? '' : valor.toLocaleString('pt-BR')); setAberto('valor'); }}>Mudar valor</button>
          {arrastar && <button type="button" onClick={arrastar}>Arrastar peças</button>}
          <button type="button" onClick={conferir}>Corrigir medidas</button>
        </div>
      ) : aberto === 'valor' ? (
        <form onSubmit={e => {
          e.preventDefault();
          const novo = lerReais(preco);
          if (novo !== valor) { mudarValor(novo); setResposta(`Valor: ${novo === null ? 'a confirmar' : reais(novo)}.`); }
          setAberto(null);
        }}>
          <label>Novo valor<input inputMode="decimal" autoComplete="off" autoFocus value={preco} onChange={e => setPreco(e.target.value)} />
            <small>{lerReais(preco) === null ? 'Vazio aparece como "A confirmar".' : reais(lerReais(preco)!)}</small></label>
          <div className="acoes">
            <button className="principal">Salvar valor</button>
            <button type="button" onClick={() => setAberto(null)}>Cancelar</button>
          </div>
        </form>
      ) : (
        <form onSubmit={async e => {
          e.preventDefault();
          setIndo(true); setErro('');
          try { setResposta(await alterar(texto.trim() || 'Deixe parecido com a foto de referência.', foto)); setTexto(''); setFoto(null); setAberto(null); } catch (x) { setErro((x as Error).message); } finally { setIndo(false); }
        }}>
          <label>O que precisa mudar?<textarea rows={2} maxLength={1000} autoFocus value={texto} onChange={e => setTexto(e.target.value)} placeholder={arrastar ? 'O balcão é mais alto, com 110 cm, e fica atrás da bancada da cuba' : 'Passar a cuba para a esquerda e pôr rodabanca de 10 cm'} /></label>
          <Foto nome="Foto de referência (opcional)" alt="Referência escolhida" foto={foto} mudar={setFoto} parada={indo}>
            <small>Um trabalho pronto no estilo que o cliente quer. Diga acima o que copiar, como "cuba igual à da foto".</small>
          </Foto>
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="acoes">
            <button className="principal" disabled={indo || !(texto.trim() || foto)}>{indo ? 'Alterando…' : 'Alterar'}</button>
            <button type="button" disabled={indo} onClick={() => setAberto(null)}>Cancelar</button>
          </div>
        </form>
      )}
    </section>
  );
}
