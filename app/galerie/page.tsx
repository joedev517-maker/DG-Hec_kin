import { pageMetadata } from '@/lib/seo';
import { PageShell, PageHero } from '@/components/page-shell';
import { GalleryBrowser } from '@/components/gallery-browser';
import { Camera } from 'lucide-react';
import { loadGallery } from '@/lib/gallery';

export const revalidate = 300;

export const metadata = pageMetadata({
  title: 'Galerie',
  description:
    'Galerie photographique de la vie institutionnelle : campus, cérémonies académiques et rencontres officielles.',
  path: '/galerie',
});

export default async function GaleriePage() {
  const { items, illustrative } = await loadGallery();
  return (
    <PageShell>
      <PageHero
        kicker="Galerie"
        title="Une personnalité, une institution : la galerie."
        lead="Cliquez sur une photographie pour l’ouvrir en grand format ou en plein écran. Naviguez avec les flèches du clavier, fermez avec Échap."
      />
      <section className="bg-white py-16 md:py-24">
        <div className="container-editorial">
                    <GalleryBrowser items={items} />
          {illustrative ? (
            <p className="mt-12 flex items-start gap-3 text-xs leading-relaxed text-steel">
              <Camera className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
              Photographies du dossier de départ. Les portraits officiels, les cérémonies, les rencontres et les conférences
              seront complétés, avec leurs légendes, depuis l’espace d’administration.
            </p>
          ) : null}
        </div>
      </section>
    </PageShell>
  );
}
