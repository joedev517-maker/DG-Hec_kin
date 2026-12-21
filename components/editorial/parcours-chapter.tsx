import { EditorialChapter } from '@/components/editorial/chapter';
import { Timeline } from '@/components/editorial/timeline';
import type { EditorialSection } from '@/lib/editorial';
import type { TimelineItem } from '@/lib/biography';
import Link from 'next/link';

export function ParcoursChapter({ section, items, number, link = true, tone = 'dark' }: { section: EditorialSection; items: TimelineItem[]; number?: number; link?: boolean; tone?: 'dark' | 'white' }) {
  return (
    <EditorialChapter id="parcours" section={section} tone={tone} wide number={number}>
      <div className="mt-16">
        <Timeline items={items} dark={tone === 'dark'} />
        {link ? <p className="mt-6"><Link href="/parcours" className={tone === 'dark' ? 'btn btn-line-light' : 'btn btn-line'}>Voir la page Parcours</Link></p> : null}
      </div>
    </EditorialChapter>
  );
}
