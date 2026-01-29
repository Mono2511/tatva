import type { Metadata } from 'next'
import { Germania_One } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { ToastProvider } from '@/components/toast-provider';
import { TranslationProvider } from '@/lib/contexts/translation-context';

const germania_one = Germania_One({ subsets: ['latin'], weight: ['400'] })

export const metadata: Metadata = {
  title: 'Tatva - Smart Agriculture',
  description: 'Manage your agricultural properties with Tatva',
}

import SmoothScroll from '@/components/smooth-scroll'
import { NavbarDock } from '@/components/navbar-dock';
import { LanguageSwitcher } from '@/components/language-switcher';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={germania_one.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <TranslationProvider>
            <LanguageSwitcher />
            <SmoothScroll>
              {children}
            </SmoothScroll>
            <NavbarDock />
            <ToastProvider />
          </TranslationProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
