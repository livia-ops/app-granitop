import { CORES } from '../compartilhado/projeto';
import { lerReais, reais } from '../compartilhado/valores';
import { Foto } from './Foto';
import { Logo } from './Logo';

export type DadosPedido = { cliente: string; valor: string; cor: string; descricao: string };

type Props = {
  dados: DadosPedido; mudar: (d: DadosPedido) => void;
  foto: string | null; mudarFoto: (f: string | null) => void;
  referencia: string | null; mudarReferencia: (f: string | null) => void;
  lendo: boolean; erro: string; enviar: () => void; verSalvos: () => void; sair: () => void;
};

export function Pedido({ dados, mudar, foto, mudarFoto, referencia, mudarReferencia, lendo, erro, enviar, verSalvos, sair }: Props) {
  const campo = (k: keyof DadosPedido) => ({ value: dados[k], onChange: (e: { target: { value: string } }) => mudar({ ...dados, [k]: e.target.value }) });
  const valor = lerReais(dados.valor);
  return (
    <main className="folha">
      <div className="topo"><Logo /><span><button type="button" className="leve" disabled={lendo} onClick={verSalvos}>Projetos</button> <button type="button" className="leve" disabled={lendo} onClick={sair}>Sair</button></span></div>
      <h1>Novo projeto</h1>
      <form onSubmit={e => { e.preventDefault(); enviar(); }}>
        <Foto nome="Foto do rascunho" alt="Rascunho escolhido" foto={foto} mudar={mudarFoto} parada={lendo} />
        <label>Cor do granito
          <input autoComplete="off" list="cores" maxLength={120} {...campo('cor')} placeholder="Preto São Gabriel" />
          <small>Se forem duas cores, escreva as duas e diga embaixo onde vai cada uma.</small>
        </label>
        <datalist id="cores">{CORES.map(c => <option key={c} value={c} />)}</datalist>
        <label>O que está desenhado{foto && ' (opcional)'}
          <textarea rows={5} maxLength={3000} {...campo('descricao')} placeholder="Bancada reta de 270 x 60, polida. Cooktop no trecho de 92, cuba no de 128 e fechamento até o chão na ponta direita." />
          <small>Se já escreveu na foto o que é cada parte (cuba, cooktop, fechamento, borda 10), aqui basta o que faltar. A folha pode ter vários desenhos: todos entram, a não ser que você peça só alguns.</small>
        </label>
        <Foto nome="Foto de referência (opcional)" alt="Referência escolhida" foto={referencia} mudar={mudarReferencia} parada={lendo}>
          <small>Um trabalho pronto no estilo que o cliente quer. A IA copia o jeito da cuba, da borda e da prateleira, e usa as medidas do rascunho.</small>
        </Foto>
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
