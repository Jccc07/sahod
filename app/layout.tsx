import './globals.css';
export const metadata = { title: 'Sahod', icons: { icon: '/logo.svg', apple: '/icon.png' } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#123c36' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;800&display=swap" /></head><body>{children}</body></html>;
}