import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { PageShell } from '@/components/page-shell';
import { EmptyState } from '@/components/empty-state';

export default function AgendaNotFound() {
  return (
    <PageShell>
      <section className="bg-white py-20 md:py-28">
        <div className="container-editorial max-w-3xl">
          <EmptyState
            type="archive"
            title="Événement introuvable"
            description="Cet événement n’existe pas ou n’a pas encore été publié. Les événements programmés apparaissent sur la page Agenda."
            ctaHref="/agenda"
            ctaLabel="Retour à l’agenda"
          />
          <Link
            href="/agenda"
            className="mt-10 inline-flex items-center gap-2 text-sm text-steel transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" /> Retour à l’agenda
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
