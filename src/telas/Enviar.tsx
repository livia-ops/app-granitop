import { useEffect, useRef, useState } from 'react';
import type { Visor } from '../cena/visor';
import type { Projeto } from '../compartilhado/projeto';
import { titulo } from '../compartilhado/resumo';
import { criarImagem } from './imagem';

export type Salvo = 'salvando' | 'salvo' | 'erro';
type Props = { projeto: Projeto; aberto: number; id: string; salvo: Salvo; tentarSalvar: () => void; visor: { current: Visor | null } };

/** Cancelar o menu de compartilhar não é um erro. */
const cancelou = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

function Imagem({ projeto, aberto, visor, fechar }: Pick<Props, 'projeto' | 'aberto' | 'visor'> & { fechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  const [comValor, setComValor] = useState(false), [pronta, setPronta] = useState<{ arquivo: File; url: string } | null>(null), [erro, setErro] = useState('');
  useEffect(() => { janela.current?.showModal(); }, []);
  useEffect(() => {
    let saiu = false, url = '';
    setPronta(null); setErro('');
    (async () => {
      if (!visor.current) throw new Error('O 3D ainda não abriu. Feche e tente de novo.');
      const arquivo = await criarImagem(projeto, aberto, visor.current, comValor);
      if (saiu) return;
      url = URL.createObjectURL(arquivo);
      setPronta({ arquivo, url });
    })().catch(e => { if (!saiu) setErro((e as Error).message); });
    return () => { saiu = true; if (url) URL.revokeObjectURL(url); };
  }, [projeto, aberto, visor, comValor]);
  const compartilha = !!pronta && !!navigator.canShare?.({ files: [pronta.arquivo] });
  return (
    <dialog ref={janela} onClose={fechar} aria-label="Imagem para o status">
      <div className="previa">{pronta ? <img src={pronta.url} alt="Imagem do projeto para o status" /> : !erro && <p role="status">Criando a imagem…</p>}</div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <label className="opcao"><input type="checkbox" checked={comValor} onChange={e => setComValor(e.target.checked)} />Mostrar o valor</label>
      <div className="acoes">
        {compartilha && <button type="button" className="principal" onClick={async () => {
          try { await navigator.share({ files: [pronta.arquivo] }); } catch (e) { if (!cancelou(e)) setErro('Não deu para enviar. Use o botão Baixar.'); }
        }}>Enviar</button>}
        {pronta && <a className={compartilha ? 'botao' : 'botao principal'} href={pronta.url} download={pronta.arquivo.name}>Baixar</a>}
        <button type="button" onClick={() => janela.current?.close()}>Fechar</button>
      </div>
    </dialog>
  );
}

/** Link do cliente e imagem para o status. */
export function Enviar({ projeto, aberto, id, salvo, tentarSalvar, visor }: Props) {
  const [imagem, setImagem] = useState(false), [aviso, setAviso] = useState('');
  const link = `${location.origin}/p/${id}`;
  return (
    <section className="enviar">
      <div className="acoes">
        <button type="button" className="principal" disabled={salvo !== 'salvo'} onClick={async () => {
          setAviso('');
          try {
            if (navigator.share) await navigator.share({ title: titulo(projeto), url: link });
            else { await navigator.clipboard.writeText(link); setAviso('Link copiado.'); }
          } catch (e) { if (!cancelou(e)) setAviso(`Copie o link: ${link}`); }
        }}>Enviar link</button>
        <button type="button" onClick={() => setImagem(true)}>Criar imagem</button>
        {salvo === 'salvo' && <a className="leve" href={link} target="_blank" rel="noreferrer">Ver link</a>}
      </div>
      {salvo === 'salvando' && <p role="status">Salvando…</p>}
      {salvo === 'erro' && <p className="erro" role="alert">O projeto não foi salvo. <button type="button" className="leve" onClick={tentarSalvar}>Tentar de novo</button></p>}
      {aviso && <p role="status" className="quebra">{aviso}</p>}
      {imagem && <Imagem projeto={projeto} aberto={aberto} visor={visor} fechar={() => setImagem(false)} />}
    </section>
  );
}
