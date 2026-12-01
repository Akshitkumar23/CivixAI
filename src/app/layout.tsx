import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';

export const metadata: Metadata = {
  title: 'CivixAI — Official Welfare Schemes & Benefits',
  description: 'Find verified government schemes, scholarships, and benefits you qualify for.',
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased relative" suppressHydrationWarning>
        {children}
        <Toaster />
      </body>
    </html>
  );
}

