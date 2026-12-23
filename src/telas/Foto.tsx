import { type ReactNode, useState } from 'react';
import { reduzirFoto } from './api';

type Props = { nome: string; alt: string; foto: string | null; mudar: (f: string | null) => void; parada: boolean; children?: ReactNode };

/** Botão que escolhe ou tira uma foto, já reduzida no aparelho, e mostra como ela ficou. */
export function Foto({ nome, alt, foto, mudar, parada, children }: Props) {
  const [erro, setErro] = useState('');
  return (
    <div className="foto">
      {foto && <img src={foto} alt={alt} />}
      <label className="botao">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
        {foto ? `Trocar ${nome[0].toLowerCase()}${nome.slice(1).replace(' (opcional)', '')}` : nome}
        <input type="file" accept="image/*" disabled={parada} onChange={async e => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setErro('');
          try { mudar(await reduzirFoto(f)); } catch (x) { setErro((x as Error).message); }
        }} />
      </label>
      {children}
      {foto && <button type="button" className="leve" disabled={parada} onClick={() => mudar(null)}>Tirar foto</button>}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </div>
  );
}
