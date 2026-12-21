'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { LanguageProvider } from '@/lib/i18n';

/** Respecte prefers-reduced-motion pour TOUTES les animations Framer Motion du site. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>{children}</LanguageProvider>
    </MotionConfig>
  );
}
