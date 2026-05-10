import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'AkatsukiX — Paper trading for Indian markets',
  description:
    'Practice equity, F&O, and commodities trading with real live prices. Risk-free, powered by Fyers.',
};

export const viewport: Viewport = {
  themeColor: '#387ED1',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full bg-kite-bg text-kite-text">
      <body className="h-full antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
