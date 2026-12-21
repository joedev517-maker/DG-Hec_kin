/**
 * Texte éditorial du site : un balisage volontairement minimal, que le secrétariat peut écrire sans développeur.
 *
 *   ## Titre                 → intertitre
 *   ### Sous-titre           → sous-intertitre
 *   > Citation | Source      → citation (la source, après « | », est facultative)
 *   :: Légende               → légende discrète
 *   - élément                → liste (une ligne par élément)
 *   **gras**  et  *italique* → mise en valeur dans un paragraphe
 *   (ligne vide)             → nouveau paragraphe
 *
 * Aucun HTML n'est interprété : le texte est rendu par React (échappement automatique), donc injection impossible.
 */
export type RichBlock =
  | { type: 'h2' | 'h3' | 'p' | 'caption'; text: string }
  | { type: 'quote'; text: string; cite?: string }
  | { type: 'list'; items: string[] };

export function parseRich(input: string | null | undefined): RichBlock[] {
  if (!input) return [];
  const blocks: RichBlock[] = [];
  const chunks = input.replace(/\r\n?/g, '\n').split(/\n{2,}/);
  for (const raw of chunks) {
    const lines = raw.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim() !== '');
    if (lines.length === 0) continue;
    let paragraph: string[] = [];
    let list: string[] = [];
    const flushP = () => { if (paragraph.length) { blocks.push({ type: 'p', text: paragraph.join(' ') }); paragraph = []; } };
    const flushL = () => { if (list.length) { blocks.push({ type: 'list', items: list }); list = []; } };
    for (const line of lines) {
      const t = line.trim();
      let m: RegExpMatchArray | null;
      if ((m = t.match(/^###\s+(.+)$/))) { flushP(); flushL(); blocks.push({ type: 'h3', text: m[1] }); }
      else if ((m = t.match(/^##\s+(.+)$/))) { flushP(); flushL(); blocks.push({ type: 'h2', text: m[1] }); }
      else if ((m = t.match(/^>\s?(.+)$/))) {
        flushP(); flushL();
        const [text, ...rest] = m[1].split('|');
        const cite = rest.join('|').trim();
        blocks.push({ type: 'quote', text: text.trim(), ...(cite ? { cite } : {}) });
      }
      else if ((m = t.match(/^::\s?(.+)$/))) { flushP(); flushL(); blocks.push({ type: 'caption', text: m[1] }); }
      else if ((m = t.match(/^[-•]\s+(.+)$/))) { flushP(); list.push(m[1]); }
      else { flushL(); paragraph.push(t); }
    }
    flushP(); flushL();
  }
  return blocks;
}

export type InlinePart = { text: string; bold?: boolean; italic?: boolean };

/** Découpe **gras** et *italique* en segments (rendus ensuite comme éléments React, jamais comme HTML). */
export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith('**')) parts.push({ text: tok.slice(2, -2), bold: true });
    else parts.push({ text: tok.slice(1, -1), italic: true });
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

/** Texte brut (sans balisage) — pour les résumés, le référencement et la recherche. */
export function richToPlain(input: string | null | undefined): string {
  return parseRich(input)
    .map((b) => (b.type === 'list' ? b.items.join(' ') : b.text))
    .join(' ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');
}

export const paragraphsOf = (input: string | null | undefined): string[] => {
  const out: string[] = [];
  for (const b of parseRich(input)) if (b.type === 'p') out.push(b.text);
  return out;
};

export type RichSection = { title: string; blocks: RichBlock[] };

/** Sépare un texte en introduction, sections (une par intertitre « ## ») et notes finales (légendes en fin de texte). */
export function splitSections(blocks: RichBlock[]): { intro: RichBlock[]; sections: RichSection[]; outro: RichBlock[] } {
  const intro: RichBlock[] = [];
  const sections: RichSection[] = [];
  let outro: RichBlock[] = [];
  for (const b of blocks) {
    if (b.type === 'h2') { sections.push({ title: b.text, blocks: [] }); continue; }
    const target = sections.length ? sections[sections.length - 1].blocks : intro;
    target.push(b);
  }
  // Les légendes placées à la fin de la dernière section sont des notes de chapitre : elles sortent de la dernière section.
  const last = sections[sections.length - 1];
  const holder = last ? last.blocks : intro;
  while (holder.length && holder[holder.length - 1].type === 'caption') outro = [holder.pop() as RichBlock, ...outro];
  return { intro, sections, outro };
}
