export default function StatusAprovacao({ a }) {
  if (a?.decisao === 'aprovado') return <span className="chip facil">✓ Aprovado</span>
  if (a?.decisao === 'ajustar') return <span className="chip media">✏️ Ajuste pedido</span>
  return <span className="chip">Esperando resposta</span>
}
