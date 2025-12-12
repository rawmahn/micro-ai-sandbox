import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chart Convo - Weather Analysis Demo',
  description: 'Interactive weather data analysis with AI-powered visualizations',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}