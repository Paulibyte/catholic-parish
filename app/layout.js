import './globals.css';
import SWRegister from '@/components/SWRegister';
import ErrorReporter from '@/components/ErrorReporter';

export const metadata = {
  title: 'Parish Connect',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/images/icon-192.png', apple: '/images/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Parish', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
  description: 'Prayers, Rosary, news and services for your Catholic parish',
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#6b1d2a' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Catch the browser's install offer before the page finishes loading (it fires only once). */}
        <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__pcInstall=e;window.dispatchEvent(new Event('pc-install-ready'));});" }} />
      </head>
      <body>{children}<SWRegister /><ErrorReporter /></body>
    </html>
  );
}
