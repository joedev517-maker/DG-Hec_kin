import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { ScrollProgress } from '@/components/scroll-progress';
import { BackToTop } from '@/components/back-to-top';
import { SmoothScroll } from '@/components/smooth-scroll';
import { Chapter } from '@/components/chapter';
import { EditorialHero } from '@/components/editorial/hero';
import { EditorialChapter } from '@/components/editorial/chapter';
import { ParcoursChapter } from '@/components/editorial/parcours-chapter';
import { BooksSection } from '@/components/editorial/books-section';
import { QuotesSection } from '@/components/editorial/quotes';
import { NewsScene } from '@/components/home/news-scene';
import { AgendaScene } from '@/components/home/agenda-scene';
import { GalleryScene } from '@/components/home/gallery-scene';
import { ContactScene } from '@/components/home/contact-scene';
import { getProfile, getQuotes } from '@/lib/content';
import { loadSections } from '@/lib/editorial';
import { loadTimeline } from '@/lib/parcours';
import { loadBooks } from '@/lib/library';
import { loadGallery } from '@/lib/gallery';
import { loadHomeContent } from '@/lib/home-data';

export const dynamic = 'force-dynamic';

/** Accueil : un récit vertical en chapitres (portrait → formation → parcours → engagement → HEC → pensée → publications → vision → galerie → pensées). */
export default async function HomePage() {
  const [profile, sections, timeline, books, quotes, gallery, home] = await Promise.all([
    getProfile(), loadSections(), loadTimeline(), loadBooks(), getQuotes(), loadGallery(), loadHomeContent(),
  ]);

  return (
    <>
      <SmoothScroll />
      <SiteHeader />
      <ScrollProgress />
      <main id="contenu">
        <Chapter nav="Portrait" id="debut"><EditorialHero profile={profile} /></Chapter>
        <Chapter nav="Portrait"><EditorialChapter id="portrait" number={1} tone="ivory" section={sections.portrait} imageSide="left" /></Chapter>
        <Chapter nav="Portrait"><EditorialChapter id="formation" number={2} tone="white" section={sections.formation} /></Chapter>
        <Chapter nav="Portrait"><ParcoursChapter section={sections.parcours} items={timeline} number={3} /></Chapter>
        <Chapter nav="Portrait"><EditorialChapter id="engagement" number={4} tone="ivory" section={sections.engagement} imageSide="left" /></Chapter>
        <Chapter nav="Portrait"><EditorialChapter id="hec" number={5} tone="white" section={sections.hec} /></Chapter>
        <Chapter nav="Œuvre"><EditorialChapter id="pensee" number={6} tone="ivory" section={sections.pensee} /></Chapter>
        <Chapter nav="Œuvre"><BooksSection books={books} tone="dark" /></Chapter>
        <Chapter nav="Portrait"><EditorialChapter id="vision" number={7} tone="white" section={sections.vision} /></Chapter>
        <Chapter nav="Actualités"><GalleryScene items={gallery.items} illustrative={gallery.illustrative} /></Chapter>
        <Chapter nav="Œuvre"><QuotesSection quotes={quotes} /></Chapter>
        <Chapter nav="Actualités"><NewsScene items={home.news} /></Chapter>
        <Chapter nav="Actualités"><AgendaScene items={home.events} /></Chapter>
        <Chapter nav=""><ContactScene /></Chapter>
      </main>
      <SiteFooter />
      <BackToTop />
    </>
  );
}
