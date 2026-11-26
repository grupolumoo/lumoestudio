import './globals.css'
import RegistrarSW from '@/components/RegistrarSW'

export const metadata = {
  title: 'Lumo Estúdio',
  description: 'Sistema criativo da Lumo: clientes, referências, captação e trends.',
  robots: { index: false, follow: false },
  icons: { icon: '/icone-192.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Lumo', statusBarStyle: 'black-translucent' },
}

export const viewport = { themeColor: '#0d0b0a' }

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;0,800;1,500&family=Inter+Tight:wght@700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body>{children}<RegistrarSW /></body>
    </html>
  )
}
