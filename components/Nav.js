'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from './Logo'

const ITENS = [
  { href: '/', cor: 'var(--texto)', txt: 'Painel' },
  { href: '/caixa', cor: 'var(--acao)', txt: 'Caixa de entrada', bolha: 'caixa' },
  { href: '/refs', cor: 'var(--acao)', txt: 'Banco de refs' },
  { href: '/clientes', cor: 'var(--azul)', txt: 'Clientes' },
  { href: '/boards', cor: 'var(--azul)', txt: 'Boards' },
  { href: '/calendario', cor: 'var(--verde)', txt: 'Calendário' },
  { href: '/captacao', cor: 'var(--verde)', txt: 'Captação' },
  { href: '/carrossel', cor: 'var(--rosa)', txt: 'Carrossel' },
  { href: '/radar', cor: 'var(--amarelo)', txt: 'Radar de trends' },
  { sep: true },
  { href: '/instalar', cor: 'var(--linha-2)', txt: 'App no celular' },
  { href: '/claude', cor: 'var(--linha-2)', txt: 'Conectar Claude' },
]

export default function Nav({ contagens = {}, email, sair }) {
  const path = usePathname()
  return (
    <aside className="lateral">
      <Link href="/" className="marca"><Logo /></Link>
      {ITENS.map((i, k) => {
        if (i.sep) return <div key={k} className="nav-sep" />
        const ativo = i.href === '/' ? path === '/' : path.startsWith(i.href)
        const n = i.bolha ? contagens[i.bolha] : 0
        return (
          <Link key={i.href} href={i.href} className={'nav-item' + (ativo ? ' ativo' : '')}>
            <span className="ico" style={{ '--cor': i.cor }} />
            <span className="txt">{i.txt}</span>
            {n > 0 && <span className="bolha">{n}</span>}
          </Link>
        )
      })}
      <div className="rodape">
        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{email}</div>
        <form action={sair}><button>Sair</button></form>
      </div>
    </aside>
  )
}
