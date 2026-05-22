import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Gerador de Orçamentos Pró',
    short_name: 'Eletricamento',
    description: 'Aplicativo para geração de orçamentos.',
    start_url: '/',
    display: 'standalone',
    background_color: '#000041',
    theme_color: '#000041',
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/logo.png',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/logo.png',
      },
    ],
  }
}