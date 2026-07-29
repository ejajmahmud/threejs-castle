import type { Metadata, Viewport } from 'next';
import { Cinzel, Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  variable: '--font-sans',
  subsets: ['latin'],
});

const cinzel = Cinzel({
  variable: '--font-display',
  subsets: ['latin'],
  weight: ['500', '700'],
});

export const metadata: Metadata = {
  title: 'Neuschwanstein · Interactive Three.js Castle',
  description:
    'An interactive 3D recreation of the fairytale castle Neuschwanstein, built with Three.js and react-three-fiber. Orbit the castle, explore its towers, and watch day turn to night.',
};

export const viewport: Viewport = {
  themeColor: '#0b1430',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${cinzel.variable}`}>
      <body>{children}</body>
    </html>
  );
}
