import type { Metadata } from 'next';
import '@fontsource-variable/noto-sans';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chat AI',
  description: 'Your AI assistant and companion for any occasion.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
