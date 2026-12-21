import type { Metadata } from 'next';
import './globals.css';
import StudioNav from '@/components/StudioNav';

export const metadata: Metadata = {
  title: 'Creator Asset Studio',
  description: 'Internal procedural asset generators for Remotion',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className="dark">
      <body className="bg-zinc-950 text-zinc-100 antialiased">
        <StudioNav />
        {children}
      </body>
    </html>
  );
}
