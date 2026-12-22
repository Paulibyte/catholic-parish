import './globals.css';
import SWRegister from '@/components/SWRegister';
import ErrorReporter from '@/components/ErrorReporter';

export const metadata = {
  title: 'Parish Connect',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/images/icon-192.png', apple: '/images/icon-192.png' },
  description: 'Prayers, Rosary, news and services for your Catholic parish',
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#6b1d2a' };

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}<SWRegister /><ErrorReporter /></body></html>;
}
