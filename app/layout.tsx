import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { ToastContainer } from 'react-toastify'
import { ServiceWorkerRegistration } from '@/components/service-worker-registration'
import 'react-toastify/dist/ReactToastify.css'
import './globals.css'

const _geist = Geist({ subsets: ["latin"] });
const _geistMono = Geist_Mono({ subsets: ["latin"] });

// 📱 Configurações de tela e cor do tema essenciais para o PWA
export const viewport: Viewport = {
  themeColor: "#2563eb", // Azul principal do cabeçalho
  width: "device-width",
  initialScale: 1,
  maximumScale: 1, // Evita zoom indesejado ao focar em inputs no celular
}

export const metadata: Metadata = {
  title: 'Elétricamento - Orçamentos de Serviços Elétricos',
  description: 'Crie orçamentos profissionais para serviços elétricos de forma rápida e fácil',
  generator: 'v0.app',
  
  // 🍏 Configurações para iOS (iPhone) se comportar como App nativo
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Elétricamento',
  },
  
  formatDetection: {
    telephone: false, // Evita que o navegador mude o design de números soltos achando que são telefones
  },

  icons: {
    icon: [
      {
        url: '/favicon.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/favicon.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/favicon.png',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png', // Lembre-se de colocar essa imagem na sua pasta /public
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR" className="bg-background">
      <body className="font-sans antialiased">
        
        {children}
        <ServiceWorkerRegistration />

        {/* ✅ TOAST GLOBAL */}
        <ToastContainer
          position="top-right"
          autoClose={2000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          pauseOnHover
          draggable
          theme="colored"
        />

        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
