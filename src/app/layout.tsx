import type { Metadata } from 'next';
import { Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const font = Manrope({ subsets: ['latin'], variable: '--font' });

export const metadata: Metadata = { title: 'Cotizador vehicular' };

// Se ejecuta antes de pintar para que no parpadee el tema.
const THEME_SCRIPT = `(function(){var t=null;try{t=localStorage.getItem('tema')}catch(e){}
document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-CL" className={font.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
