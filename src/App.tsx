import { nomes } from './compartilhado/resumo';
import { useEffect, useRef, useState } from 'react';
import type { Leitura } from './compartilhado/leitura';
import type { Visor } from './cena/visor';
import { novoId, Projeto } from './compartilhado/projeto';
import { lerReais } from './compartilhado/valores';
import { TUDO } from './telas/Abas';
import { Alterar } from './telas/Alterar';
import { api, SemSessao } from './telas/api';
import { Conferencia } from './telas/Conferencia';
import { Entrar } from './telas/Entrar';
import { Enviar, type Salvo } from './telas/Enviar';
import { Planta } from './telas/Planta';
import { Projetos } from './telas/Projetos';
import { type DadosPedido, Pedido } from './telas/Pedido';
import { VerProjeto } from './telas/VerProjeto';

type Tela = 'pedido' | 'conferencia' | 'projeto' | 'projetos';
type Rascunho = { tela: Tela; id: string; dados: DadosPedido; projeto: Projeto | null; aberto: number; duvidas: string[] };

const VAZIO: Rascunho = { tela: 'pedido', id: '', dados: { cliente: '', valor: '', cor: '', descricao: '' }, projeto: null, aberto: 0, duvidas: [] };
const CHAVE = 'granitop-rascunho';

/** O trabalho em andamento sobrevive a fechar o navegador. A foto nunca é guardada. */
function recuperar(): Rascunho {
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE)!) as Rascunho;
    const dados = { ...VAZIO.dados, ...r.dados }, projeto = Projeto.safeParse(r.projeto);
    // Projeto de uma versão antiga do app não abre mais, mas o formulário continua preenchido.
    return projeto.success ? { ...VAZIO, ...r, id: r.id || novoId(), dados, projeto: projeto.data } : { ...VAZIO, dados };
  } catch { return VAZIO; }
}

export function App() {
  const [dentro, setDentro] = useState<boolean | null>(null);
  const [r, setR] = useState(recuperar), [foto, setFoto] = useState<string | null>(null), [referencia, setReferencia] = useState<string | null>(null);
  const [anterior, setAnterior] = useState<Projeto | null>(null);
  const [salvo, setSalvo] = useState<Salvo>('salvando'), [tentativa, setTentativa] = useState(0);
  const fila = useRef<Promise<unknown>>(Promise.resolve()), visor = useRef<Visor | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [lendo, setLendo] = useState(false), [erro, setErro] = useState('');
  const mudar = (m: Partial<Rascunho>) => setR(a => ({ ...a, ...m }));

  useEffect(() => { api.sessao().then(() => setDentro(true), () => setDentro(false)); }, []);
  useEffect(() => { try { localStorage.setItem(CHAVE, JSON.stringify(r)); } catch { /* segue sem guardar */ } }, [r]);
  useEffect(() => { scrollTo(0, 0); }, [r.tela]);

  /** Sessão vencida volta para a senha sem perder o que já foi preenchido. */
  const comSessao = async <T,>(acao: Promise<T>) => {
    try { return await acao; } catch (e) { if (e instanceof SemSessao) setDentro(false); throw e; }
  };

  // Todo projeto gerado é salvo sozinho, e cada mudança atualiza o link do cliente. Um envio por vez, na ordem.
  const gerado = r.tela === 'projeto' ? r.projeto : null;
  useEffect(() => {
    if (!dentro || !gerado) return;
    let atual = true;
    const terminar = (s: Salvo) => { if (atual) setSalvo(s); };
    setSalvo('salvando');
    fila.current = fila.current.then(() => comSessao(api.salvar(r.id, gerado))).then(() => terminar('salvo'), () => terminar('erro'));
    return () => { atual = false; };
  }, [dentro, gerado, r.id, tentativa]);

  const limpar = () => { setFoto(null); setReferencia(null); setAnterior(null); setR(VAZIO); };

  if (dentro === null) return null;
  if (!dentro) return <Entrar aoEntrar={() => setDentro(true)} />;

  if (r.tela === 'projetos') return (
    <Projetos voltar={() => mudar({ tela: 'pedido' })} listar={() => comSessao(api.listar())}
      abrir={async id => {
        const lido = Projeto.safeParse(await comSessao(api.abrir(id)));
        if (!lido.success) throw new Error('Este projeto é de uma versão antiga e não abre mais.');
        limpar();
        setR({ ...VAZIO, tela: 'projeto', id, projeto: lido.data, aberto: TUDO });
      }}
      apagar={async id => { await comSessao(api.apagar(id)); if (id === r.id) setR({ ...VAZIO, tela: 'projetos' }); }} />
  );

  const { projeto } = r, total = projeto?.desenhos.length ?? 1, i = total > 1 ? Math.min(r.aberto, total - 1) : 0, um = Math.max(i, 0), abrir = (aberto: number) => mudar({ aberto });
  if (projeto && r.tela === 'conferencia') return (
    <Conferencia projeto={projeto} aberto={um} abrir={abrir} duvidas={r.duvidas} foto={foto} mudar={p => { setAnterior(null); mudar({ projeto: p }); }}
      voltar={() => mudar({ tela: 'pedido' })} gerar={() => mudar({ tela: 'projeto', aberto: TUDO })} />
  );
  if (projeto && r.tela === 'projeto') return (
    <div className="tela3d">
      <VerProjeto projeto={projeto} aberto={i} abrir={abrir} visor={visor} topo={<span>
        <button type="button" className="leve" onClick={() => mudar({ tela: 'projetos' })}>Projetos</button>{' '}
        <button type="button" className="leve" onClick={() => { if (salvo === 'salvo' || confirm('Este projeto ainda não foi salvo. Começar outro mesmo assim?')) limpar(); }}>Novo</button>
      </span>} />
      <Enviar key={`${r.id} ${i}`} projeto={projeto} aberto={i} id={r.id} salvo={salvo} tentarSalvar={() => setTentativa(t => t + 1)} visor={visor} />
      <Alterar key={i} arrastar={i === TUDO ? () => setArrastando(true) : null} nome={total > 1 && i !== TUDO ? nomes(projeto.desenhos)[i] : ''} conferir={() => mudar({ tela: 'conferencia' })}
        valor={projeto.valor} mudarValor={valor => { setAnterior(projeto); mudar({ projeto: { ...projeto, valor } }); }}
        desfazer={anterior && (() => { mudar({ projeto: anterior }); setAnterior(null); })}
        alterar={async (pedido, foto) => {
          if (i === TUDO) {
            const { resposta, desenhos } = await comSessao(api.alterarTudo(projeto.desenhos, pedido, foto));
            setAnterior(projeto);
            setR(a => ({ ...a, projeto: a.projeto && { ...a.projeto, desenhos } }));
            return resposta;
          }
          const { resposta, ...novo } = await comSessao(api.alterar(projeto.desenhos[um], pedido, foto));
          setAnterior(projeto);
          setR(a => ({ ...a, projeto: a.projeto && { ...a.projeto, desenhos: a.projeto.desenhos.map((d, n) => (n === um ? novo : d)) } }));
          return resposta;
        }} />
      {arrastando && i === TUDO && <Planta desenhos={projeto.desenhos} fechar={() => setArrastando(false)}
        pronto={desenhos => { setAnterior(projeto); mudar({ projeto: { ...projeto, desenhos } }); }} />}
    </div>
  );
  return (
    <Pedido dados={r.dados} mudar={dados => mudar({ dados })} foto={foto} mudarFoto={setFoto} referencia={referencia} mudarReferencia={setReferencia} lendo={lendo} erro={erro} verSalvos={() => mudar({ tela: 'projetos' })}
      sair={async () => { try { await api.sair(); limpar(); setDentro(false); } catch (e) { setErro((e as Error).message); } }} enviar={async () => {
      setLendo(true); setErro('');
      try {
        const { duvidas, ...lido }: Leitura = await comSessao(api.ler(foto, referencia, r.dados.descricao, r.dados.cor));
        setAnterior(null);
        // Cada leitura ganha um link próprio: nunca troca o projeto que outro cliente já recebeu.
        mudar({ tela: 'conferencia', id: novoId(), aberto: 0, duvidas, projeto: { cliente: r.dados.cliente.trim(), valor: lerReais(r.dados.valor), ...lido } });
      } catch (e) { setErro((e as Error).message); } finally { setLendo(false); }
    }} />
  );
}
