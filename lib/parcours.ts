import { getCareerEntries, type CareerEntry } from './content';
import { TIMELINE, type TimelineItem } from './biography';

export type { TimelineItem };

function period(e: CareerEntry): string {
  if (e.start_year && e.end_year) return e.start_year === e.end_year ? String(e.start_year) : `${e.start_year} – ${e.end_year}`;
  if (e.start_year) return `Depuis ${e.start_year}`;
  return e.end_year ? String(e.end_year) : '';
}

/**
 * Étapes PUBLIÉES dans l'administration ; tant qu'aucune n'est publiée, la chronologie de référence (biographie du
 * projet) reste affichée, les éléments non confirmés étant signalés. Aucune donnée n'est inventée.
 */
export async function loadTimeline(): Promise<TimelineItem[]> {
  const rows = await getCareerEntries();
  if (rows.length === 0) return TIMELINE;
  return rows.map((r) => ({
    period: period(r),
    title: r.title,
    organization: r.organization ?? undefined,
    description: r.description ?? undefined,
    kind: r.kind,
    toConfirm: r.needs_validation,
  }));
}
