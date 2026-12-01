import './globals.css'
import RegistrarSW from '@/components/RegistrarSW'

export const metadata = {
  title: 'Lumo Estúdio',
  description: 'Sistema criativo da Lumo: clientes, referências, captação e trends.',
  robots: { index: false, follow: false },
  icons: { icon: '/icone-192.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Lumo', statusBarStyle: 'default' },
}

export const viewport = { themeColor: '#f5f4f0' }

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preload" href="/fontes/InterVariable.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}<RegistrarSW /></body>
    </html>
  )
}
