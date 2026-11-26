'use client'
export default function Imprimir() {
  return <button className="btn prim" onClick={() => window.print()}>Imprimir / salvar PDF</button>
}
