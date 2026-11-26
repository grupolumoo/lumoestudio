'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from './Logo'

const ITENS = [
  { href: '/', ico: '◎', txt: 'Painel' },
  { href: '/caixa', ico: '⇣', txt: 'Caixa de entrada', bolha: 'caixa' },
  { href: '/refs', ico: '▦', txt: 'Banco de refs' },
  { href: '/clientes', ico: '◐', txt: 'Clientes' },
  { href: '/boards', ico: '✓', txt: 'Boards' },
  { href: '/carrossel', ico: '▤', txt: 'Carrossel' },
  { href: '/calendario', ico: '▣', txt: 'Calendário' },
  { href: '/captacao', ico: '●', txt: 'Captação' },
  { href: '/radar', ico: '◭', txt: 'Radar de trends' },
  { href: '/claude', ico: '✳', txt: 'Conectar Claude' },
]

export default function Nav({ contagens = {}, email, sair }) {
  const path = usePathname()
  return (
    <aside className="lateral">
      <Link href="/" className="marca"><Logo /></Link>
      {ITENS.map((i) => {
        const ativo = i.href === '/' ? path === '/' : path.startsWith(i.href)
        const n = i.bolha ? contagens[i.bolha] : 0
        return (
          <Link key={i.href} href={i.href} className={'nav-item' + (ativo ? ' ativo' : '')}>
            <span className="ico">{i.ico}</span>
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
