import { useState } from 'react';
import { api } from './api';
import { Logo } from './Logo';

export function Entrar({ aoEntrar }: { aoEntrar: () => void }) {
  const [erro, setErro] = useState(''), [indo, setIndo] = useState(false);
  return (
    <main className="folha estreita">
      <Logo grande />
      <form onSubmit={async e => {
        e.preventDefault();
        setIndo(true); setErro('');
        try { await api.entrar(String(new FormData(e.currentTarget).get('senha'))); aoEntrar(); } catch (x) { setErro((x as Error).message); setIndo(false); }
      }}>
        <label>Senha<input name="senha" type="password" autoComplete="current-password" required autoFocus /></label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="principal" disabled={indo}>{indo ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  );
}
