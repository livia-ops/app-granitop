import { useState } from 'react';
import { lerReais, reais } from '../compartilhado/valores';
import { reduzirFoto } from './api';
import { Logo } from './Logo';

export type DadosPedido = { cliente: string; valor: string; descricao: string };

type Props = {
  dados: DadosPedido; mudar: (d: DadosPedido) => void;
  foto: string | null; mudarFoto: (f: string | null) => void;
  lendo: boolean; erro: string; enviar: () => void;
};

export function Pedido({ dados, mudar, foto, mudarFoto, lendo, erro, enviar }: Props) {
  const [erroFoto, setErroFoto] = useState('');
  const campo = (k: keyof DadosPedido) => ({ value: dados[k], onChange: (e: { target: { value: string } }) => mudar({ ...dados, [k]: e.target.value }) });
  const valor = lerReais(dados.valor);
  return (
    <main className="folha">
      <Logo />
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
        <label>O que está desenhado
          <textarea rows={5} maxLength={3000} {...campo('descricao')} placeholder="Bancada reta de 270 x 60 em São Gabriel polido. Cooktop no trecho de 92 e pia no de 128." />
          <small>Diga a pedra, o acabamento e onde ficam a pia e o cooktop. Se a folha tiver vários desenhos, diga qual é.</small>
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
