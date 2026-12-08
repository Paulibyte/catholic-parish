import './globals.css';

export const metadata = {
  title: 'Parish Connect',
  description: 'Prayers, Rosary, news and services for your Catholic parish',
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#6b1d2a' };

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
