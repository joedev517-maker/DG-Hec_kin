import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageShell } from '@/components/page-shell';
import { EmptyState } from '@/components/empty-state';

export default function RealisationNotFound() {
  return (
    <PageShell>
      <section className="bg-white py-20 md:py-28">
        <div className="container-editorial max-w-3xl">
          <EmptyState
            type="archive"
            title="Réalisation introuvable"
            description="Cette réalisation n’existe pas ou n’a pas encore été publiée. Les réalisations documentées apparaîtront sur la page Réalisations dès leur validation."
            ctaHref="/realisations"
            ctaLabel="Retour aux réalisations"
          />
          <Link
            href="/realisations"
            className="mt-10 inline-flex items-center gap-2 text-sm text-steel transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Retour aux réalisations
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
