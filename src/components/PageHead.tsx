import React from 'react';
import { SparkleStar } from './Logo';

export function PageHead({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="hero-wash relative overflow-hidden border-b border-border/60">
      <SparkleStar className="twinkle pointer-events-none absolute end-[12%] top-8 h-5 w-5 text-[hsl(var(--primary))]" />
      <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-3.5 py-1 text-xs font-bold text-[hsl(var(--wine))] shadow-sm">
          <SparkleStar className="h-3 w-3 text-[hsl(var(--primary))]" />
          {eyebrow}
        </span>
        <h1 className="mt-3 text-4xl leading-tight md:text-5xl">{title}</h1>
        {children && <p className="mt-3 max-w-2xl text-sm text-foreground/75 sm:text-base">{children}</p>}
      </div>
    </section>
  );
}
