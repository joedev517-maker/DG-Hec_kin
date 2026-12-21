import Link from 'next/link';
import { PageShell } from '@/components/page-shell';

export const metadata = { title: 'Page introuvable', robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <PageShell>
      <section className="bg-white py-24 md:py-32">
        <div className="container-editorial max-w-2xl text-center">
          <p className="kicker">Erreur 404</p>
          <h1 className="mt-6 font-serif text-4xl font-bold text-ink md:text-5xl">Cette page est introuvable.</h1>
          <p className="mt-5 text-steel">Le contenu demandé n’existe pas ou n’a pas été publié.</p>
          <Link href="/" className="btn btn-solid mt-10">Retour à l’accueil</Link>
        </div>
      </section>
    </PageShell>
  );
}
