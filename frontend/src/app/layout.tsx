import type { Metadata } from 'next';
import { Inter, Outfit, Playfair_Display } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { AIChatbot } from '@/components/chat/AIChatbot';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { GoogleMapsProvider } from '@/components/maps/GoogleMapsProvider';
import { Toaster } from 'react-hot-toast';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'VoyageAI — AI-Powered Travel Planning & Booking',
    template: '%s | VoyageAI',
  },
  description: 'Plan your dream trip with AI-powered itineraries, find flights, discover hotels and restaurants, and book unforgettable travel experiences.',
  keywords: ['travel', 'AI travel planner', 'flight booking', 'trip planning', 'travel packages', 'itinerary generator'],
  authors: [{ name: 'VoyageAI' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'VoyageAI',
    title: 'VoyageAI — AI-Powered Travel Planning & Booking',
    description: 'Plan your dream trip with AI-powered itineraries and curated travel experiences.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${outfit.variable} ${playfair.variable}`}>
      <body suppressHydrationWarning className="min-h-screen bg-surface-50 text-surface-900 antialiased transition-colors duration-300 dark:bg-surface-950 dark:text-surface-100">
        <ThemeProvider>
          <GoogleMapsProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: 'var(--color-surface-50)',
                  color: 'var(--color-surface-900)',
                  borderRadius: '12px',
                  border: '1px solid var(--color-surface-200)',
                  boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                },
              }}
            />
            <Navbar />
            <main className="min-h-screen">
              {children}
            </main>
            <AIChatbot />
            <Footer />
          </GoogleMapsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
