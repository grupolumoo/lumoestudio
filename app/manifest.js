export default function manifest() {
  return {
    name: 'Lumo Estúdio',
    short_name: 'Lumo',
    description: 'Salve referências, monte captações e carrosséis da Lumo.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f5f4f0',
    theme_color: '#f5f4f0',
    lang: 'pt-BR',
    icons: [
      { src: '/icone-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icone-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icone-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    share_target: {
      action: '/compartilhar',
      method: 'GET',
      params: { title: 'title', text: 'text', url: 'url' },
    },
    shortcuts: [
      { name: 'Caixa de entrada', url: '/caixa' },
      { name: 'Captação', url: '/captacao' },
      { name: 'Calendário', url: '/calendario' },
    ],
  }
}
