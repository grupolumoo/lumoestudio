import { supabaseServer } from '@/lib/supabase/server'
import { buscarRefs } from '@/lib/dados'
import { colarLinks, mudarStatusRef } from '../acoes'
import { ColarForm, Copiar, Acao } from '@/components/Cliente'
import RefCard from '@/components/RefCard'

const COMANDO = 'Processa a caixa de entrada do Lumo Estúdio: assiste ou lê cada referência, preenche resumo, gancho, por que funciona, formato, receita de gravação, viabilidade, tags e o encaixe com cada cliente.'

export default async function Caixa() {
  const db = await supabaseServer()
  const { refs, total } = await buscarRefs(db, { status: 'caixa', limite: 120 })
  return (
    <>
      <div className="topo-pagina">
        <div>
          <div className="sobre">Caixa de entrada</div>
          <h1>Viu algo bom? <span className="laranja">Joga aqui.</span></h1>
          <p className="sub">Cola o link e pronto. Depois o Claude assiste, classifica e escreve a receita de gravação de cada um.</p>
        </div>
      </div>
      <div className="colar"><ColarForm acao={colarLinks} /></div>
      <p className="sub" style={{ marginTop: 10 }}>📱 Salvar direto do Instagram/TikTok no celular? <a className="laranja" href="/instalar">Instale o app do Estúdio</a>.</p>

      <div className="comando mt">
        <span><b className="laranja">Pro Claude:</b> {COMANDO}</span>
        <Copiar texto={COMANDO} rotulo="Copiar comando" />
      </div>

      <div className="espaco" />
      <h2>{total} esperando análise</h2>
      {refs.length ? (
        <div className="mural">
          {refs.map((r) => (
            <div key={r.id}>
              <RefCard r={r} />
              <div className="linha" style={{ marginTop: -8, marginBottom: 16 }}>
                <Acao acao={mudarStatusRef} args={[r.id, 'arquivada']} rotulo="Descartar" className="btn peq fantasma" />
              </div>
            </div>
          ))}
        </div>
      ) : <div className="vazio">Caixa zerada. 👌</div>}
    </>
  )
}
