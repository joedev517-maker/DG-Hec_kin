import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LogoMark } from '@/components/logo';

/** Cadre commun des pages d'authentification : fond noir profond, accents or gold, sans lien vers l'administration elle-même. */
export function AuthShell({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <main id="contenu" className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-navy px-4 py-12 text-mist">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(var(--c-royal)/0.45),transparent_60%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
      <div className="relative w-full max-w-md">
        <div className="text-center">
          <LogoMark className="mx-auto h-20 w-20" />
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.3em] text-gold">José Kaputa Lota</p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-white">{title}</h1>
          {lead ? <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-mist/75">{lead}</p> : null}
        </div>
        <div className="mt-8 border border-gold/30 bg-white/[0.04] p-6 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-sm sm:p-8">{children}</div>
        <p className="mt-6 text-center text-sm">
          <Link href="/" className="inline-flex items-center gap-2 text-mist/80 underline-offset-4 hover:text-gold hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Retour au site
          </Link>
        </p>
      </div>
    </main>
  );
}

export const inputCls =
  'mt-2 w-full border border-gold/30 bg-black/50 px-4 py-3 text-base text-white placeholder:text-white/35 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40';
export const labelCls = 'block text-sm font-semibold text-mist';
export const goldBtn =
  'flex w-full items-center justify-center gap-2 border border-gold bg-gold px-4 py-3.5 text-base font-semibold text-ink transition hover:border-gold-light hover:bg-gold-light disabled:cursor-not-allowed disabled:opacity-60';

export function Alert({ kind, children }: { kind: 'error' | 'success' | 'info'; children: ReactNode }) {
  const tone = kind === 'error' ? 'border-red-500 bg-red-950/60 text-red-100' : kind === 'success' ? 'border-emerald-500 bg-emerald-950/50 text-emerald-100' : 'border-gold bg-gold/10 text-mist';
  return (
    <p role={kind === 'error' ? 'alert' : 'status'} className={`mb-5 border-l-4 px-4 py-3 text-sm ${tone}`}>
      {children}
    </p>
  );
}
