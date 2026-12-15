import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import { headers } from 'next/headers';
import './globals.css';
import { SettingsProvider } from '@/lib/client/settings';
import { Shell } from '@/components/shell/Shell';
import { THEME_BOOT } from '@/lib/settings-boot';

const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', axes: ['wdth'], display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Échiquier école', template: '%s · Échiquier école' },
  description: 'Jouer contre des bots calibrés en Elo, apprendre avec des leçons interactives et analyser ses parties.',
  applicationName: 'Échiquier école',
  manifest: '/manifest.webmanifest',
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon.ico' }], apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Échiquier', statusBarStyle: 'black-translucent' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#2340b0' },
    { media: '(prefers-color-scheme: dark)', color: '#121836' },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Le nonce de la CSP (posé par src/proxy.ts) autorise le petit script de thème.
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <html lang="fr" data-theme="light" data-board="encre" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <SettingsProvider>
          <Shell>{children}</Shell>
        </SettingsProvider>
      </body>
    </html>
  );
}
