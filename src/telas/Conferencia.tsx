import { useState } from 'react';
import { conferir, ehVolume, fechamentos, prateleiras, temBancada, volumes } from '../compartilhado/disposicao';
import * as ed from '../compartilhado/edicao';
import { ACABAMENTOS, type Bancada, CORES, type Desenho, type Fechamento, type Peca, type Prateleira, type Projeto, type Recorte } from '../compartilhado/projeto';
import { Abas } from './Abas';
import { Logo } from './Logo';
import { lerCm, lerReais, reais } from '../compartilhado/valores';

const NOMES = { bancada: 'Bancada', churrasqueira: 'Churrasqueira aérea', saia: 'Borda', rodabanca: 'Rodabanca', soleira: 'Soleira', tumulo: 'Túmulo' } as const;
const RECORTES = { cuba: 'Cuba', cooktop: 'Cooktop', tanque: 'Tanque', esculpido: 'Lavatório esculpido' } as const;
const PAREDES = { fundo: 'Fundo', esquerda: 'Lateral esquerda', direita: 'Lateral direita' } as const;
const PLACAS = { esquerda: 'Ponta esquerda', direita: 'Ponta direita', meio: 'No meio', frente: 'Na frente' } as const;
const LADOS = { frente: 'Frente', esquerda: 'Ponta esquerda', direita: 'Ponta direita' } as const;
const ACABAMENTO = Object.fromEntries(ACABAMENTOS.map(a => [a, a[0].toUpperCase() + a.slice(1)])) as Record<(typeof ACABAMENTOS)[number], string>;
const chaves = <K extends string>(o: Record<K, string>) => Object.keys(o) as K[];

function Medida({ nome, valor, suposto, minimo = 0.1, mudar }: { nome: string; valor: number; suposto: boolean; minimo?: number; mudar: (v: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  const n = texto === null ? valor : lerCm(texto), ruim = n === null || n < minimo;
  return (
    <label className={suposto ? 'medida suposta' : 'medida'}>{nome}
      <span><input inputMode="decimal" aria-invalid={ruim} value={texto ?? String(valor).replace('.', ',')}
        onFocus={e => e.target.select()}
        onChange={e => setTexto(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={() => { if (texto !== null && !ruim && n !== valor) mudar(n); setTexto(null); }} />cm</span>
      {suposto && <button type="button" className="marca" onClick={() => mudar(valor)} aria-label={`${nome}: ${valor} cm está certo`}>suposto</button>}
    </label>
  );
}

function Escolha<K extends string>({ nome, valor, opcoes, suposto, mudar }: { nome: string; valor: K; opcoes: Record<K, string>; suposto?: boolean; mudar: (v: K) => void }) {
  return (
    <label className={suposto ? 'medida suposta' : 'medida'}>{nome}
      <select value={valor} onChange={e => mudar(e.target.value as K)}>{chaves(opcoes).map(k => <option key={k} value={k}>{opcoes[k]}</option>)}</select>
      {suposto && <button type="button" className="marca" onClick={() => mudar(valor)} aria-label={`${nome}: ${opcoes[valor]} está certo`}>suposto</button>}
    </label>
  );
}

function CartaoRecorte({ p, id, r, i, mudar }: { p: Desenho; id: string; r: Recorte; i: number; mudar: (p: Desenho) => void }) {
  const m = (campo: 'largura' | 'profundidade' | 'posicao', nome: string) =>
    <Medida nome={nome} valor={r[campo]} suposto={r.supostos.includes(campo)} mudar={v => mudar(ed.mudarRecorte(p, id, i, { [campo]: v }))} />;
  return (
    <div className="recorte">
      <div className="medidas">
        <Escolha nome="Recorte" valor={r.tipo} opcoes={RECORTES} suposto={r.supostos.includes('tipo')} mudar={tipo => mudar(ed.mudarRecorte(p, id, i, { tipo }))} />
        {r.tipo === 'cuba' && <Escolha nome="Formato" valor={r.formato} opcoes={{ retangular: 'Retangular', oval: 'Oval' }} mudar={formato => mudar(ed.mudarRecorte(p, id, i, { formato }))} />}
        {m('largura', 'Largura')}{m('profundidade', 'Profundidade')}{m('posicao', 'Da esquerda até o centro')}
      </div>
      <button type="button" className="leve" onClick={() => mudar(ed.removerRecorte(p, id, i))}>Tirar {RECORTES[r.tipo].toLowerCase()}</button>
    </div>
  );
}

/** Só aparece quando o desenho tem mais de uma cor. */
function Cor({ p, q, mudar }: { p: Desenho; q: Peca; mudar: (p: Desenho) => void }) {
  if (p.pedras.length < 2) return null;
  return <Escolha nome="Cor" valor={String(q.pedra)} opcoes={Object.fromEntries(p.pedras.map((c, i) => [i, c.nome || `Cor ${i + 1}`]))} mudar={v => mudar(ed.mudarPeca(p, q.id, { pedra: Number(v) }))} />;
}

function CartaoFechamento({ p, b, f, mudar }: { p: Desenho; b: Bancada; f: Fechamento; mudar: (p: Desenho) => void }) {
  const lugar = ed.lugarDaPlaca(f, b);
  const m = (campo: 'posicao' | 'largura' | 'espessura', nome: string, minimo?: number) =>
    <Medida nome={nome} valor={f[campo]} minimo={minimo} suposto={f.supostos.includes(campo)} mudar={v => mudar(ed.mudarPeca(p, f.id, { [campo]: v }))} />;
  return (
    <div className="recorte">
      <div className="medidas">
        <Escolha nome="Fechamento" valor={lugar} opcoes={PLACAS} suposto={f.supostos.includes('posicao')}
          mudar={v => mudar(v === lugar ? ed.mudarPeca(p, f.id, { posicao: f.posicao }) : ed.moverPlaca(p, f.id, v))} />
        <Cor p={p} q={f} mudar={mudar} />
        {m('largura', 'Comprimento')}{m('espessura', 'Espessura')}
        {(lugar === 'meio' || lugar === 'frente') && m('posicao', 'Da esquerda até a placa', 0)}
      </div>
      <button type="button" className="leve" onClick={() => mudar(ed.remover(p, f.id))}>Tirar fechamento</button>
    </div>
  );
}

function CartaoPrateleira({ p, q, mudar }: { p: Desenho; q: Prateleira; mudar: (p: Desenho) => void }) {
  const m = (campo: 'altura' | 'profundidade' | 'espessura', nome: string) =>
    <Medida nome={nome} valor={q[campo]} suposto={q.supostos.includes(campo)} mudar={v => mudar(ed.mudarPeca(p, q.id, { [campo]: v }))} />;
  return (
    <div className="recorte">
      <strong>Prateleira</strong>
      <div className="medidas">{m('altura', 'Do chão até o topo')}{m('profundidade', 'Profundidade')}{m('espessura', 'Beirada')}<Cor p={p} q={q} mudar={mudar} /></div>
      <button type="button" className="leve" onClick={() => mudar(ed.remover(p, q.id))}>Tirar prateleira</button>
    </div>
  );
}

function CartaoPeca({ p, q, mudar }: { p: Desenho; q: Exclude<Peca, Fechamento | Prateleira>; mudar: (p: Desenho) => void }) {
  const m = (campo: 'largura' | 'profundidade' | 'altura', nome: string, valor: number) =>
    <Medida nome={nome} valor={valor} suposto={q.supostos.includes(campo)} mudar={v => mudar(ed.mudarMedida(p, q.id, campo, v))} />;
  const volume = ehVolume(q), noChao = q.tipo === 'soleira' || q.tipo === 'tumulo';
  const fila = volume ? volumes(p).filter(v => v.posicao.parede === q.posicao.parede).sort((a, b) => a.posicao.distancia - b.posicao.distancia) : [];
  const lugar = volume ? fila.indexOf(q) : -1, lateral = volume && q.posicao.parede !== 'fundo';
  return (
    <section className="cartao">
      <h2>{NOMES[q.tipo]}{q.tipo === 'bancada' && ` ${String(q.largura).replace('.', ',')} × ${String(q.profundidade).replace('.', ',')}`}</h2>
      <div className="medidas">
        {volume && <>{m('largura', 'Largura', q.largura)}{m('profundidade', q.tipo === 'tumulo' ? 'Comprimento' : 'Profundidade', q.profundidade)}</>}
        {m('altura', q.tipo === 'bancada' || q.tipo === 'soleira' ? 'Espessura' : 'Altura', q.altura)}
        {q.tipo === 'tumulo' && <Medida nome="Cabeceira acima do tampo" minimo={0} valor={q.cabeceira} suposto={q.supostos.includes('cabeceira')} mudar={cabeceira => mudar(ed.mudarPeca(p, q.id, { cabeceira }))} />}
        {q.tipo === 'tumulo' && <Escolha nome="Cruz" valor={q.cruz ? 'sim' : 'nao'} opcoes={{ nao: 'Sem cruz', sim: 'Com cruz' }} suposto={q.supostos.includes('cruz')} mudar={v => mudar(ed.mudarPeca(p, q.id, { cruz: v === 'sim' }))} />}
        {volume && !noChao && <Escolha nome="Encostada em" valor={q.posicao.parede} opcoes={PAREDES} suposto={q.supostos.includes('posicao')} mudar={v => mudar(ed.mudarParede(p, q.id, v))} />}
        <Cor p={p} q={q} mudar={mudar} />
      </div>
      {q.tipo === 'saia' && <fieldset><legend>Onde aparece</legend>{chaves(LADOS).map(l => (
        <label key={l} className="opcao"><input type="checkbox" checked={q.lados.includes(l)} onChange={e =>
          mudar(ed.mudarPeca(p, q.id, { lados: e.target.checked ? [...q.lados, l] : q.lados.filter(x => x !== l) }))} />{LADOS[l]}</label>
      ))}</fieldset>}
      {q.tipo === 'rodabanca' && <fieldset><legend>Também sobe na parede</legend>{(['esquerda', 'direita'] as const).map(l => (
        <label key={l} className="opcao"><input type="checkbox" checked={q.lados.includes(l)} onChange={e =>
          mudar(ed.mudarPeca(p, q.id, { lados: e.target.checked ? [...q.lados, l] : q.lados.filter(x => x !== l) }))} />{LADOS[l]}</label>
      ))}</fieldset>}
      {q.tipo === 'bancada' && <>
        {q.recortes.map((r, i) => <CartaoRecorte key={i} p={p} id={q.id} r={r} i={i} mudar={mudar} />)}
        {fechamentos(p, q).map(f => <CartaoFechamento key={f.id} p={p} b={q} f={f} mudar={mudar} />)}
        {prateleiras(p, q).map(o => <CartaoPrateleira key={o.id} p={p} q={o} mudar={mudar} />)}
        <div className="acoes">{chaves(RECORTES).map(t => <button type="button" key={t} onClick={() => mudar(ed.adicionarRecorte(p, q.id, t))}>+ {RECORTES[t]}</button>)}
          <button type="button" onClick={() => mudar(ed.adicionarFechamento(p, q.id))}>+ Fechamento</button>
          {!prateleiras(p, q).length && <button type="button" onClick={() => mudar(ed.adicionarPrateleira(p, q.id))}>+ Prateleira</button>}</div>
      </>}
      <div className="acoes">
        {fila.length > 1 && <>
          <button type="button" className="leve" disabled={lugar === 0} onClick={() => mudar(ed.trocarOrdem(p, q.id, -1))}>{lateral ? 'Mais ao fundo' : '← Esquerda'}</button>
          <button type="button" className="leve" disabled={lugar === fila.length - 1} onClick={() => mudar(ed.trocarOrdem(p, q.id, 1))}>{lateral ? 'Mais à frente' : 'Direita →'}</button>
        </>}
        <button type="button" className="leve" disabled={volume && volumes(p).length === 1} onClick={() => mudar(ed.remover(p, q.id))}>Remover</button>
      </div>
    </section>
  );
}

function Orcamento({ projeto, mudar }: { projeto: Projeto; mudar: (p: Projeto) => void }) {
  const [texto, setTexto] = useState(() => (projeto.valor === null ? '' : projeto.valor.toLocaleString('pt-BR')));
  return (
    <section className="cartao">
      <h2>Orçamento</h2>
      <div className="medidas">
        <label className="medida">Cliente<input autoComplete="off" maxLength={80} value={projeto.cliente} onChange={e => mudar({ ...projeto, cliente: e.target.value })} /></label>
        <label className="medida">Valor<input inputMode="decimal" autoComplete="off" value={texto} onChange={e => { setTexto(e.target.value); mudar({ ...projeto, valor: lerReais(e.target.value) }); }} />
          <small>{projeto.valor === null ? 'A confirmar' : reais(projeto.valor)}</small></label>
      </div>
    </section>
  );
}

function Cores({ p, mudar }: { p: Desenho; mudar: (p: Desenho) => void }) {
  return (
    <section className="cartao">
      <h2>Cor do granito</h2>
      {p.pedras.map((c, i) => (
        <div key={i} className={i ? 'recorte' : undefined}>
          <div className="medidas">
            <label className={c.supostos.includes('nome') ? 'medida suposta' : 'medida'}>{p.pedras.length > 1 ? `Cor ${i + 1}` : 'Cor'}
              <input value={c.nome} list="cores" maxLength={60} onChange={e => mudar(ed.mudarPedra(p, i, { nome: e.target.value }))} />
              {c.supostos.includes('nome') && <button type="button" className="marca" onClick={() => mudar(ed.mudarPedra(p, i, { nome: c.nome }))} aria-label="A cor está certa">suposto</button>}</label>
            <Escolha nome="Acabamento" valor={c.acabamento} opcoes={ACABAMENTO} suposto={c.supostos.includes('acabamento')} mudar={acabamento => mudar(ed.mudarPedra(p, i, { acabamento }))} />
          </div>
          {p.pedras.length > 1 && <button type="button" className="leve" onClick={() => mudar(ed.removerPedra(p, i))}>Tirar esta cor</button>}
        </div>
      ))}
      <datalist id="cores">{CORES.map(c => <option key={c} value={c} />)}</datalist>
      {p.pedras.length > 1 && <p>Escolha em cada peça abaixo qual cor ela usa.</p>}
      {p.pedras.length < 5 && <div className="acoes"><button type="button" onClick={() => mudar(ed.adicionarPedra(p))}>+ Outra cor</button></div>}
    </section>
  );
}

type Props = {
  projeto: Projeto; aberto: number; abrir: (i: number) => void; duvidas: string[]; foto: string | null;
  mudar: (p: Projeto) => void; gerar: () => void; voltar: () => void;
};

export function Conferencia({ projeto, aberto, abrir, duvidas, foto, mudar: mudarProjeto, gerar, voltar }: Props) {
  const { desenhos } = projeto, p = desenhos[aberto], varios = desenhos.length > 1;
  const mudar = (d: Desenho) => mudarProjeto({ ...projeto, desenhos: desenhos.map((o, n) => (n === aberto ? d : o)) });
  const avisos = desenhos.flatMap(d => conferir(d).map(a => (varios ? `${d.nome}: ${a}` : a)));
  const ordem = [...volumes(p)].sort((a, b) => chaves(PAREDES).indexOf(a.posicao.parede) - chaves(PAREDES).indexOf(b.posicao.parede) || a.posicao.distancia - b.posicao.distancia);
  const outras = p.pecas.filter(q => q.tipo === 'saia' || q.tipo === 'rodabanca');
  return (
    <main className="folha">
      <Logo />
      <h1>Confira antes de gerar</h1>
      {foto && <details><summary>Ver o rascunho</summary><img src={foto} alt="Rascunho enviado" /></details>}
      {duvidas.length > 0 && <section className="aviso"><h2>Dúvidas da leitura</h2><ul>{duvidas.map(d => <li key={d}>{d}</li>)}</ul></section>}
      <Orcamento projeto={projeto} mudar={mudarProjeto} />
      {varios && <p className="explica">A folha tem {desenhos.length} desenhos. Confira um por um. A posição de cada um no conjunto você muda depois, em "Tudo junto".</p>}
      <Abas projeto={projeto} aberto={aberto} abrir={abrir} />
      <div key={aberto}>
        {ed.temSuposto(p) && <p className="explica"><span className="marca">suposto</span> é medida padrão que ninguém informou. Corrija, ou toque na marca se estiver certa. As medidas servem só para montar o 3D e não aparecem para o cliente.
          <button type="button" className="leve" onClick={() => mudar(ed.confirmarTudo(p))}>Está tudo certo</button></p>}
        <section className="cartao">
          <h2>Desenho</h2>
          <div className="medidas">
            <label className="medida">Nome<input value={p.nome} maxLength={40} onChange={e => mudar({ ...p, nome: e.target.value })} /></label>
            {temBancada(p) && <Medida nome="Altura da bancada" valor={p.alturaBancada} suposto={p.supostos.includes('alturaBancada')} mudar={alturaBancada => mudar({ ...p, alturaBancada, supostos: p.supostos.filter(s => s !== 'alturaBancada') })} />}
          </div>
          {varios && <button type="button" className="leve" onClick={() => {
            if (!confirm(`Tirar "${p.nome}" do projeto?`)) return;
            mudarProjeto({ ...projeto, desenhos: desenhos.filter(d => d !== p) });
            abrir(0);
          }}>Tirar este desenho</button>}
        </section>
        <Cores p={p} mudar={mudar} />
        {[...ordem, ...outras].map(q => <CartaoPeca key={q.id} p={p} q={q} mudar={mudar} />)}
        <div className="acoes">{chaves(NOMES).filter(t => !(t === 'saia' || t === 'rodabanca') || !outras.some(o => o.tipo === t)).map(t => <button type="button" key={t} onClick={() => mudar(ed.adicionar(p, t))}>+ {NOMES[t]}</button>)}</div>
      </div>
      {avisos.length > 0 && <section className="aviso" role="alert"><h2>Confira as medidas</h2><ul>{avisos.map(a => <li key={a}>{a}</li>)}</ul></section>}
      <div className="rodape"><button type="button" onClick={voltar}>Voltar</button><button type="button" className="principal" onClick={gerar}>Gerar 3D</button></div>
    </main>
  );
}
