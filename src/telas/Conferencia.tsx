import { useState } from 'react';
import { conferir, volumes } from '../compartilhado/disposicao';
import * as ed from '../compartilhado/edicao';
import type { Peca, Projeto, Recorte } from '../compartilhado/projeto';
import { Logo } from './Logo';
import { lerCm } from '../compartilhado/valores';

const NOMES = { bancada: 'Bancada', churrasqueira: 'Churrasqueira aérea', saia: 'Saia', rodabanca: 'Rodabanca' } as const;
const RECORTES = { cuba: 'Pia', cooktop: 'Cooktop', tanque: 'Tanque' } as const;
const PAREDES = { fundo: 'Fundo', esquerda: 'Lateral esquerda', direita: 'Lateral direita' } as const;
const LADOS = { frente: 'Frente', esquerda: 'Ponta esquerda', direita: 'Ponta direita' } as const;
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

function CartaoRecorte({ p, id, r, i, mudar }: { p: Projeto; id: string; r: Recorte; i: number; mudar: (p: Projeto) => void }) {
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

function CartaoPeca({ p, q, mudar }: { p: Projeto; q: Peca; mudar: (p: Projeto) => void }) {
  const m = (campo: 'largura' | 'profundidade' | 'altura', nome: string, valor: number) =>
    <Medida nome={nome} valor={valor} suposto={q.supostos.includes(campo)} mudar={v => mudar(ed.mudarMedida(p, q.id, campo, v))} />;
  const volume = q.tipo === 'bancada' || q.tipo === 'churrasqueira';
  const fila = volume ? volumes(p).filter(v => v.posicao.parede === q.posicao.parede).sort((a, b) => a.posicao.distancia - b.posicao.distancia) : [];
  const lugar = volume ? fila.indexOf(q) : -1, lateral = volume && q.posicao.parede !== 'fundo';
  return (
    <section className="cartao">
      <h2>{NOMES[q.tipo]}{q.tipo === 'bancada' && ` ${String(q.largura).replace('.', ',')} × ${String(q.profundidade).replace('.', ',')}`}</h2>
      <div className="medidas">
        {volume && <>{m('largura', 'Largura', q.largura)}{m('profundidade', 'Profundidade', q.profundidade)}</>}
        {m('altura', q.tipo === 'bancada' ? 'Espessura' : 'Altura', q.altura)}
        {volume && <Escolha nome="Encostada em" valor={q.posicao.parede} opcoes={PAREDES} suposto={q.supostos.includes('posicao')} mudar={v => mudar(ed.mudarParede(p, q.id, v))} />}
      </div>
      {q.tipo === 'saia' && <fieldset><legend>Onde aparece</legend>{chaves(LADOS).map(l => (
        <label key={l} className="opcao"><input type="checkbox" checked={q.lados.includes(l)} onChange={e => mudar({
          ...p, pecas: p.pecas.map(o => (o === q ? { ...q, lados: e.target.checked ? [...q.lados, l] : q.lados.filter(x => x !== l), supostos: q.supostos.filter(s => s !== 'lados') } : o)),
        })} />{LADOS[l]}</label>
      ))}</fieldset>}
      {q.tipo === 'bancada' && <>
        {q.recortes.map((r, i) => <CartaoRecorte key={i} p={p} id={q.id} r={r} i={i} mudar={mudar} />)}
        <div className="acoes">{chaves(RECORTES).map(t => <button type="button" key={t} onClick={() => mudar(ed.adicionarRecorte(p, q.id, t))}>+ {RECORTES[t]}</button>)}</div>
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

type Props = { projeto: Projeto; duvidas: string[]; foto: string | null; mudar: (p: Projeto) => void; gerar: () => void; voltar: () => void };

export function Conferencia({ projeto: p, duvidas, foto, mudar, gerar, voltar }: Props) {
  const avisos = conferir(p), sup = (c: string) => p.supostos.includes(c);
  const geral = (m: Partial<Projeto>) => mudar({ ...p, ...m, supostos: p.supostos.filter(s => !(s in m)) });
  const ordem = [...volumes(p)].sort((a, b) => chaves(PAREDES).indexOf(a.posicao.parede) - chaves(PAREDES).indexOf(b.posicao.parede) || a.posicao.distancia - b.posicao.distancia);
  const outras = p.pecas.filter(q => q.tipo === 'saia' || q.tipo === 'rodabanca');
  return (
    <main className="folha">
      <Logo />
      <h1>Confira antes de gerar</h1>
      {foto && <details><summary>Ver o rascunho</summary><img src={foto} alt="Rascunho enviado" /></details>}
      {duvidas.length > 0 && <section className="aviso"><h2>Dúvidas da leitura</h2><ul>{duvidas.map(d => <li key={d}>{d}</li>)}</ul></section>}
      {ed.temSuposto(p) && <p className="explica"><span className="marca">suposto</span> é medida padrão que ninguém informou. Corrija, ou toque na marca se estiver certa. Medida suposta não aparece como cota no 3D.
        <button type="button" className="leve" onClick={() => mudar(ed.confirmarTudo(p))}>Está tudo certo</button></p>}
      <section className="cartao">
        <h2>Pedra</h2>
        <div className="medidas">
          <label className={sup('pedra') ? 'medida suposta' : 'medida'}>Nome<input value={p.pedra} maxLength={60} onChange={e => geral({ pedra: e.target.value })} />
            {sup('pedra') && <button type="button" className="marca" onClick={() => geral({ pedra: p.pedra })} aria-label="Pedra está certa">suposto</button>}</label>
          <Escolha nome="Acabamento" valor={p.acabamento} opcoes={{ polido: 'Polido', escovado: 'Escovado', levigado: 'Levigado', flameado: 'Flameado' }} suposto={sup('acabamento')} mudar={acabamento => geral({ acabamento })} />
          <Medida nome="Altura da bancada" valor={p.alturaBancada} suposto={sup('alturaBancada')} mudar={alturaBancada => geral({ alturaBancada })} />
        </div>
      </section>
      {[...ordem, ...outras].map(q => <CartaoPeca key={q.id} p={p} q={q} mudar={mudar} />)}
      <div className="acoes">{chaves(NOMES).filter(t => !(t === 'saia' || t === 'rodabanca') || !outras.some(o => o.tipo === t)).map(t => <button type="button" key={t} onClick={() => mudar(ed.adicionar(p, t))}>+ {NOMES[t]}</button>)}</div>
      {avisos.length > 0 && <section className="aviso" role="alert"><h2>Confira as medidas</h2><ul>{avisos.map(a => <li key={a}>{a}</li>)}</ul></section>}
      <div className="rodape"><button type="button" onClick={voltar}>Voltar</button><button type="button" className="principal" onClick={gerar}>Gerar 3D</button></div>
    </main>
  );
}
