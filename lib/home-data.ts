import { getNews, getEvents, getAchievements, getPublications } from './content';
import { formatDate } from './format';

export type HomeCard = { slug: string; title: string; summary: string | null; meta: string | null; image_url: string | null; image_alt: string | null };

/** Contenus PUBLIÉS pour l'accueil (3 éléments maximum par rubrique). Rien n'est inventé : listes vides si rien n'est publié. */
export async function loadHomeContent() {
  const [news, events, achievements, publications] = await Promise.all([getNews(), getEvents(), getAchievements(), getPublications()]);
  const card = (x: { slug: string; title: string; summary: string | null; image_url: string | null; image_alt: string | null }, meta: string | null): HomeCard =>
    ({ slug: x.slug, title: x.title, summary: x.summary, meta, image_url: x.image_url, image_alt: x.image_alt });
  return {
    news: news.slice(0, 3).map((n) => card(n, [formatDate(n.published_at), n.category].filter(Boolean).join(' · ') || null)),
    events: events.slice(0, 3).map((e) => card(e, [formatDate(e.starts_at), e.location].filter(Boolean).join(' · ') || null)),
    achievements: achievements.slice(0, 3).map((a) => card(a, formatDate(a.achieved_on) || null)),
    publications,
  };
}
