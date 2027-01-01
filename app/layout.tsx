import './globals.css';
export const metadata = { title: 'Sahod', icons: { icon: '/logo.svg', apple: '/icon.png' } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#123c36' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
