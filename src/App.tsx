import { useEffect, useState } from 'react';
import type { Leitura } from './compartilhado/leitura';
import { Projeto } from './compartilhado/projeto';
import { lerReais } from './compartilhado/valores';
import { Alterar } from './telas/Alterar';
import { api, SemSessao } from './telas/api';
import { Conferencia } from './telas/Conferencia';
import { Entrar } from './telas/Entrar';
import { type DadosPedido, Pedido } from './telas/Pedido';
import { VerProjeto } from './telas/VerProjeto';

type Tela = 'pedido' | 'conferencia' | 'projeto';
type Rascunho = { tela: Tela; dados: DadosPedido; projeto: Projeto | null; aberto: number; duvidas: string[] };

const VAZIO: Rascunho = { tela: 'pedido', dados: { cliente: '', valor: '', cor: '', descricao: '' }, projeto: null, aberto: 0, duvidas: [] };
const CHAVE = 'granitop-rascunho';

/** O trabalho em andamento sobrevive a fechar o navegador. A foto nunca é guardada. */
function recuperar(): Rascunho {
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE)!) as Rascunho;
    const dados = { ...VAZIO.dados, ...r.dados }, projeto = Projeto.safeParse(r.projeto);
    // Projeto de uma versão antiga do app não abre mais, mas o formulário continua preenchido.
    return projeto.success ? { ...VAZIO, ...r, dados, projeto: projeto.data } : { ...VAZIO, dados };
  } catch { return VAZIO; }
}

export function App() {
  const [dentro, setDentro] = useState<boolean | null>(null);
  const [r, setR] = useState(recuperar), [foto, setFoto] = useState<string | null>(null);
  const [anterior, setAnterior] = useState<Projeto | null>(null);
  const [lendo, setLendo] = useState(false), [erro, setErro] = useState('');
  const mudar = (m: Partial<Rascunho>) => setR(a => ({ ...a, ...m }));

  useEffect(() => { api.sessao().then(() => setDentro(true), () => setDentro(false)); }, []);
  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify(r)); } catch { /* segue sem guardar */ } }, [r]);
  useEffect(() => { scrollTo(0, 0); }, [r.tela]);

  /** Sessão vencida volta para a senha sem perder o que já foi preenchido. */
  const comSessao = async <T,>(acao: Promise<T>) => {
    try { return await acao; } catch (e) { if (e instanceof SemSessao) setDentro(false); throw e; }
  };

  if (dentro === null) return null;
  if (!dentro) return <Entrar aoEntrar={() => setDentro(true)} />;

  const { projeto } = r, i = Math.min(r.aberto, (projeto?.desenhos.length ?? 1) - 1), abrir = (aberto: number) => mudar({ aberto });
  if (projeto && r.tela === 'conferencia') return (
    <Conferencia projeto={projeto} aberto={i} abrir={abrir} duvidas={r.duvidas} foto={foto} mudar={p => { setAnterior(null); mudar({ projeto: p }); }}
      voltar={() => mudar({ tela: 'pedido' })} gerar={() => mudar({ tela: 'projeto' })} />
  );
  if (projeto && r.tela === 'projeto') return (
    <div className="tela3d">
      <VerProjeto projeto={projeto} aberto={i} abrir={abrir} />
      <Alterar key={i} nome={projeto.desenhos.length > 1 ? projeto.desenhos[i].nome : ''} conferir={() => mudar({ tela: 'conferencia' })}
        novo={() => { if (confirm('Começar um projeto novo? Este ainda não fica salvo.')) { setFoto(null); setAnterior(null); setR(VAZIO); } }}
        desfazer={anterior && (() => { mudar({ projeto: anterior }); setAnterior(null); })}
        alterar={async pedido => {
          const { resposta, ...novo } = await comSessao(api.alterar(projeto.desenhos[i], pedido));
          setAnterior(projeto);
          setR(a => ({ ...a, projeto: a.projeto && { ...a.projeto, desenhos: a.projeto.desenhos.map((d, n) => (n === i ? novo : d)) } }));
          return resposta;
        }} />
    </div>
  );
  return (
    <Pedido dados={r.dados} mudar={dados => mudar({ dados })} foto={foto} mudarFoto={setFoto} lendo={lendo} erro={erro} enviar={async () => {
      setLendo(true); setErro('');
      try {
        const { duvidas, ...lido }: Leitura = await comSessao(api.ler(foto?.split(',')[1] ?? null, r.dados.descricao, r.dados.cor));
        setAnterior(null);
        mudar({ tela: 'conferencia', aberto: 0, duvidas, projeto: { cliente: r.dados.cliente.trim(), valor: lerReais(r.dados.valor), ...lido } });
      } catch (e) { setErro((e as Error).message); } finally { setLendo(false); }
    }} />
  );
}
