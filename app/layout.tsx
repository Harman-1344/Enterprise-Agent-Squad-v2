import type { Metadata } from 'next';
import { Space_Grotesk, JetBrains_Mono, Pixelify_Sans, Silkscreen } from 'next/font/google';
import './globals.css';

const grotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-grotesk',
  weight: ['300', '400', '500', '600', '700'],
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600'],
});

const pixel = Pixelify_Sans({
  subsets: ['latin'],
  variable: '--font-pixel',
  weight: ['400', '500', '600', '700'],
});

const silk = Silkscreen({
  subsets: ['latin'],
  variable: '--font-silk',
  weight: ['400', '700'],
});

export const metadata: Metadata = {
  title: 'AgentSquad — AI Competitive Research. Sourced, Reviewed.',
  description:
    'Agentic competitive research: the researcher gathers sources, the analyst compares, the reviewer challenges claims before export.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="bg-[#050c0d]">
      <body className={`${grotesk.variable} ${jetbrains.variable} ${pixel.variable} ${silk.variable}`}>
        {children}
      </body>
    </html>
  );
}
