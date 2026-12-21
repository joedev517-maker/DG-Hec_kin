import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { Inbox, Archive, FileWarning } from 'lucide-react';

const icons = { inbox: Inbox, archive: Archive, error: FileWarning };

export function EmptyState({
  type = 'inbox',
  title,
  description,
  ctaHref,
  ctaLabel,
}: {
  type?: keyof typeof icons;
  title: string;
  description: string;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  const Icon = icons[type];
  return (
    <div className="border border-black/10 bg-mist px-8 py-16 text-center md:py-24">
      <Icon className="mx-auto h-8 w-8 text-royal" strokeWidth={1.25} />
      <h2 className="mt-6 font-serif text-2xl text-ink md:text-3xl">{title}</h2>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-steel md:text-base">
        {description}
      </p>
      {ctaHref && ctaLabel ? (
        <Link
          href={ctaHref}
          className="btn btn-solid mt-8"
        >
          {ctaLabel}
        </Link>
      ) : null}
    </div>
  );
}
