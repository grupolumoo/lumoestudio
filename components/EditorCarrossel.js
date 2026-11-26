'use client'
import { useEffect, useRef, useState } from 'react'
import Slide, { FORMATOS, LAYOUTS, estiloDoCliente, urlFontes } from './Slide'

const novoId = () => Math.random().toString(36).slice(2, 10)
const SLIDE_VAZIO = { layout: 'texto', titulo: 'Novo slide', texto: '', itens: [], numero: '', imagem: '', fundo: 'auto' }

export default function EditorCarrossel({ inicial, clientes, salvar }) {
  const [c, setC] = useState(inicial)
  const [sel, setSel] = useState(0)
  const [estado, setEstado] = useState('')
  const [exportando, setExportando] = useState('')
  const primeira = useRef(true)
  const nos = useRef([])

  const cliente = clientes.find((x) => x.id === c.cliente_id) || null
  const est = estiloDoCliente(cliente, c.estilo || {})
  const slides = c.slides || []
  const s = slides[sel] || slides[0]

  // carrega as fontes do manual
  useEffect(() => {
    const id = 'fontes-carrossel'
    let l = document.getElementById(id)
    if (!l) { l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; document.head.appendChild(l) }
    l.href = urlFontes(est)
  }, [est.fonte_titulo, est.fonte_texto])

  // salva sozinho
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return }
    setEstado('salvando…')
    const t = setTimeout(async () => {
      await salvar(c.id, { titulo: c.titulo, cliente_id: c.cliente_id, formato: c.formato, status: c.status, legenda: c.legenda, slides: c.slides, estilo: c.estilo })
      setEstado('salvo ✓')
    }, 700)
    return () => clearTimeout(t)
  }, [c])

  const mudaSlide = (campo, valor) => setC((x) => ({ ...x, slides: x.slides.map((sl, i) => (i === sel ? { ...sl, [campo]: valor } : sl)) }))
  const mover = (d) => {
    const j = sel + d
    if (j < 0 || j >= slides.length) return
    const arr = [...slides]; [arr[sel], arr[j]] = [arr[j], arr[sel]]
    setC({ ...c, slides: arr }); setSel(j)
  }

  async function exportar(tipo) {
    const { toPng } = await import('html-to-image')
    setExportando('gerando imagens…')
    try {
      await document.fonts.ready
      const { w, h } = FORMATOS[c.formato] || FORMATOS['4:5']
      const pngs = []
      for (let i = 0; i < slides.length; i++) {
        setExportando(`slide ${i + 1} de ${slides.length}…`)
        pngs.push(await toPng(nos.current[i], { width: w, height: h, pixelRatio: 1, cacheBust: true }))
      }
      const base = (c.titulo || 'carrossel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase()
      if (tipo === 'zip') {
        const JSZip = (await import('jszip')).default
        const zip = new JSZip()
        pngs.forEach((p, i) => zip.file(`${base}-${String(i + 1).padStart(2, '0')}.png`, p.split(',')[1], { base64: true }))
        if (c.legenda) zip.file('legenda.txt', c.legenda)
        const blob = await zip.generateAsync({ type: 'blob' })
        baixar(URL.createObjectURL(blob), `${base}.zip`)
      } else {
        baixar(pngs[sel], `${base}-${String(sel + 1).padStart(2, '0')}.png`)
      }
      setExportando('')
    } catch (e) {
      setExportando('erro: ' + e.message)
    }
  }

  const escalaGrande = c.formato === '9:16' ? 0.36 : c.formato === '1:1' ? 0.5 : 0.44

  return (
    <div>
      <div className="cartao grade" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr auto', alignItems: 'end', marginBottom: 18 }}>
        <label className="campo">Título<input className="input" value={c.titulo} onChange={(e) => setC({ ...c, titulo: e.target.value })} /></label>
        <label className="campo">Cliente<select className="sel" value={c.cliente_id || ''} onChange={(e) => setC({ ...c, cliente_id: e.target.value || null })}><option value="">Lumo</option>{clientes.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>
        <label className="campo">Formato<select className="sel" value={c.formato} onChange={(e) => setC({ ...c, formato: e.target.value })}>{Object.entries(FORMATOS).map(([k, v]) => <option key={k} value={k}>{v.nome}</option>)}</select></label>
        <label className="campo">Status<select className="sel" value={c.status} onChange={(e) => setC({ ...c, status: e.target.value })}><option value="rascunho">Rascunho</option><option value="aprovado">Aprovado</option><option value="publicado">Publicado</option></select></label>
        <span style={{ color: 'var(--suave)', fontSize: 12, paddingBottom: 12 }}>{estado}</span>
      </div>

      <div className="grade" style={{ gridTemplateColumns: '150px 1fr 340px', alignItems: 'start' }}>
        {/* miniaturas */}
        <div className="coluna" style={{ gap: 10, maxHeight: '78vh', overflowY: 'auto', paddingRight: 4 }}>
          {slides.map((sl, i) => (
            <button key={sl.id} type="button" onClick={() => setSel(i)} style={{ padding: 0, border: `2px solid ${i === sel ? 'var(--acao)' : 'transparent'}`, borderRadius: 8, background: 'none', cursor: 'pointer' }}>
              <Slide slide={sl} indice={i} total={slides.length} formato={c.formato} est={est} escala={0.12} />
            </button>
          ))}
          <button className="btn peq" onClick={() => { setC({ ...c, slides: [...slides, { ...SLIDE_VAZIO, id: novoId() }] }); setSel(slides.length) }}>+ Slide</button>
        </div>

        {/* prévia */}
        <div className="coluna" style={{ alignItems: 'center' }}>
          {s ? <div style={{ boxShadow: 'var(--sombra)', borderRadius: 6, overflow: 'hidden' }}><Slide slide={s} indice={sel} total={slides.length} formato={c.formato} est={est} escala={escalaGrande} /></div> : <div className="vazio">Sem slides.</div>}
          <div className="linha">
            <button className="btn peq" onClick={() => setSel(Math.max(0, sel - 1))}>←</button>
            <span className="chip">{sel + 1} / {slides.length}</span>
            <button className="btn peq" onClick={() => setSel(Math.min(slides.length - 1, sel + 1))}>→</button>
          </div>
          <div className="linha">
            <button className="btn prim" onClick={() => exportar('zip')} disabled={!!exportando && !exportando.startsWith('erro')}>Baixar todos (.zip)</button>
            <button className="btn" onClick={() => exportar('um')}>Baixar este slide</button>
          </div>
          {exportando && <span style={{ color: 'var(--suave)', fontSize: 12 }}>{exportando}</span>}
        </div>

        {/* inspetor */}
        {s && (
          <div className="cartao coluna" style={{ gap: 12 }}>
            <div className="linha entre"><h3 style={{ margin: 0 }}>Slide {sel + 1}</h3>
              <div className="linha" style={{ gap: 4 }}>
                <button className="btn peq" onClick={() => mover(-1)}>↑</button>
                <button className="btn peq" onClick={() => mover(1)}>↓</button>
                <button className="btn peq" onClick={() => { const cp = { ...s, id: novoId() }; const arr = [...slides]; arr.splice(sel + 1, 0, cp); setC({ ...c, slides: arr }); setSel(sel + 1) }}>Duplicar</button>
                <button className="btn peq perigo" onClick={() => { if (slides.length < 2) return; setC({ ...c, slides: slides.filter((_, i) => i !== sel) }); setSel(Math.max(0, sel - 1)) }}>✕</button>
              </div>
            </div>
            <label className="campo">Layout<select className="sel" value={s.layout} onChange={(e) => mudaSlide('layout', e.target.value)}>{Object.entries(LAYOUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="campo">Fundo<select className="sel" value={s.fundo} onChange={(e) => mudaSlide('fundo', e.target.value)}><option value="auto">Automático (alterna)</option><option value="escuro">Escuro</option><option value="claro">Claro</option></select></label>
            {s.layout === 'numero' && <label className="campo">Número<input className="input" value={s.numero} onChange={(e) => mudaSlide('numero', e.target.value)} /></label>}
            <label className="campo">{s.layout === 'citacao' ? 'Autor' : 'Título'} <small style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 500 }}>(use *palavra* pra destacar)</small><textarea className="area" style={{ minHeight: 70 }} value={s.titulo} onChange={(e) => mudaSlide('titulo', e.target.value)} /></label>
            {s.layout !== 'lista' && <label className="campo">{s.layout === 'citacao' ? 'Citação' : 'Texto'}<textarea className="area" value={s.texto} onChange={(e) => mudaSlide('texto', e.target.value)} /></label>}
            {s.layout === 'lista' && <label className="campo">Itens (um por linha)<textarea className="area" value={(s.itens || []).join('\n')} onChange={(e) => mudaSlide('itens', e.target.value.split('\n'))} /></label>}
            {s.layout === 'imagem' && <label className="campo">Link da foto<input className="input" value={s.imagem} onChange={(e) => mudaSlide('imagem', e.target.value)} placeholder="https://…" /></label>}
            <div className="secao" style={{ marginTop: 6, paddingTop: 12 }}>
              <h3>Cores e fontes</h3>
              <p className="sub" style={{ margin: '0 0 8px', fontSize: 12 }}>Vêm do manual do cliente. Ajuste aqui só pra este carrossel.</p>
              <div className="grade g3">
                {[['escuro', 'Escuro'], ['claro', 'Claro'], ['destaque', 'Destaque']].map(([k, l]) => (
                  <label key={k} className="campo">{l}<input type="color" className="input" style={{ height: 38, padding: 3 }} value={est[k]} onChange={(e) => setC({ ...c, estilo: { ...(c.estilo || {}), [k]: e.target.value } })} /></label>
                ))}
              </div>
              <div className="grade g2 mt">
                <label className="campo">Fonte títulos<input className="input" value={est.fonte_titulo} onChange={(e) => setC({ ...c, estilo: { ...(c.estilo || {}), fonte_titulo: e.target.value } })} /></label>
                <label className="campo">Fonte texto<input className="input" value={est.fonte_texto} onChange={(e) => setC({ ...c, estilo: { ...(c.estilo || {}), fonte_texto: e.target.value } })} /></label>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="cartao mt">
        <label className="campo">Legenda<textarea className="area" value={c.legenda || ''} onChange={(e) => setC({ ...c, legenda: e.target.value })} placeholder="Legenda do post, com CTA e hashtags" /></label>
      </div>

      {/* slides em tamanho real, fora da tela, só pra exportar */}
      <div style={{ position: 'fixed', left: -20000, top: 0, pointerEvents: 'none' }} aria-hidden>
        {slides.map((sl, i) => <Slide key={sl.id} slide={sl} indice={i} total={slides.length} formato={c.formato} est={est} escala={1} refNo={(n) => (nos.current[i] = n)} />)}
      </div>
    </div>
  )
}

function baixar(url, nome) {
  const a = document.createElement('a')
  a.href = url; a.download = nome
  document.body.appendChild(a); a.click(); a.remove()
}
