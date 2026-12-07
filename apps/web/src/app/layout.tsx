import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';

export const metadata: Metadata = {
  title: 'EVNZARA — Event Business Operating System',
  description:
    'Every Event. Beyond Expectations. Complete EventOS infrastructure for agencies, venues, and live experiences.',
  manifest: '/manifest.webmanifest',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="evz-atmospheric-bg min-h-screen text-white selection:bg-[#165788] selection:text-white">
        {children}
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
