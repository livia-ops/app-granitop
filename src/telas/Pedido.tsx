import { useState } from 'react';
import { CORES } from '../compartilhado/projeto';
import { lerReais, reais } from '../compartilhado/valores';
import { reduzirFoto } from './api';
import { Logo } from './Logo';

export type DadosPedido = { cliente: string; valor: string; cor: string; descricao: string };

type Props = {
  dados: DadosPedido; mudar: (d: DadosPedido) => void;
  foto: string | null; mudarFoto: (f: string | null) => void;
  lendo: boolean; erro: string; enviar: () => void; verSalvos: () => void; sair: () => void;
};

export function Pedido({ dados, mudar, foto, mudarFoto, lendo, erro, enviar, verSalvos, sair }: Props) {
  const [erroFoto, setErroFoto] = useState('');
  const campo = (k: keyof DadosPedido) => ({ value: dados[k], onChange: (e: { target: { value: string } }) => mudar({ ...dados, [k]: e.target.value }) });
  const valor = lerReais(dados.valor);
  return (
    <main className="folha">
      <div className="topo"><Logo /><span><button type="button" className="leve" disabled={lendo} onClick={verSalvos}>Projetos</button> <button type="button" className="leve" disabled={lendo} onClick={sair}>Sair</button></span></div>
      <h1>Novo projeto</h1>
      <form onSubmit={e => { e.preventDefault(); enviar(); }}>
        <div className="foto">
          {foto && <img src={foto} alt="Rascunho escolhido" />}
          <label className="botao">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            {foto ? 'Trocar foto' : 'Foto do rascunho'}
            <input type="file" accept="image/*" disabled={lendo} onChange={async e => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setErroFoto('');
              try { mudarFoto(await reduzirFoto(f)); } catch (x) { setErroFoto((x as Error).message); }
            }} />
          </label>
          {erroFoto && <p className="erro" role="alert">{erroFoto}</p>}
        </div>
        <label>Cor do granito
          <input autoComplete="off" list="cores" maxLength={120} {...campo('cor')} placeholder="Preto São Gabriel" />
          <small>Se forem duas cores, escreva as duas e diga embaixo onde vai cada uma.</small>
        </label>
        <datalist id="cores">{CORES.map(c => <option key={c} value={c} />)}</datalist>
        <label>O que está desenhado{foto && ' (opcional)'}
          <textarea rows={5} maxLength={3000} {...campo('descricao')} placeholder="Bancada reta de 270 x 60, polida. Cooktop no trecho de 92, cuba no de 128 e fechamento até o chão na ponta direita." />
          <small>Se já escreveu na foto o que é cada parte (cuba, cooktop, fechamento, borda 10), aqui basta o que faltar. A folha pode ter vários desenhos: todos entram, a não ser que você peça só alguns.</small>
        </label>
        <div className="dupla">
          <label>Cliente<input autoComplete="off" maxLength={80} {...campo('cliente')} /></label>
          <label>Valor do orçamento<input inputMode="decimal" autoComplete="off" {...campo('valor')} placeholder="2.000" />
            <small>{valor === null ? 'Vazio aparece como "A confirmar"' : reais(valor)}</small></label>
        </div>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="principal" disabled={lendo || !(foto || dados.descricao.trim())}>{lendo ? 'Lendo o rascunho…' : 'Ler rascunho'}</button>
        {lendo && <p role="status">Costuma levar menos de um minuto. Deixe esta tela aberta.</p>}
      </form>
    </main>
  );
}
