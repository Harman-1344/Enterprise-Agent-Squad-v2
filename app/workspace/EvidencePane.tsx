'use client';

import { useCallback, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import { isSafeUrl, type EvidenceItem } from '@/lib/evidence';

interface EvidencePaneProps {
  evidence: EvidenceItem[];
  onCitationClick?: (citationId: string) => void;
}

function EvidenceRow({
  item,
  onCitationClick,
}: {
  item: EvidenceItem;
  onCitationClick?: (citationId: string) => void;
}) {
  const excerptRef = useRef<HTMLParagraphElement>(null);
  const handleCitationClick = useCallback(() => {
    onCitationClick?.(item.citationId);
    excerptRef.current?.focus({ preventScroll: true });
  }, [item.citationId, onCitationClick]);

  const safe = isSafeUrl(item.url);

  return (
    <li className="group border border-[#65f292]/15 bg-[#050c0d]/70 p-4 transition-colors hover:border-[#65f292]/35">
      <div className="flex items-start justify-between gap-4">
        <p className="text-[14px] leading-relaxed text-[#c8ffd9]">{item.claim}</p>
        <span className="shrink-0 font-mono-ui text-[10px] uppercase tracking-[0.1em] text-[#65f292]/45">
          claim
        </span>
      </div>
      <blockquote className="mt-3 border-l-2 border-[#65f292]/40 bg-[#0e1f22]/60 px-3 py-2.5">
        <p
          ref={excerptRef}
          className="font-mono-ui text-[11.5px] leading-relaxed text-[#82988b] focus:outline-none focus-visible:text-[#c8ffd9]"
          tabIndex={-1}
        >
          {item.excerpt}
        </p>
      </blockquote>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleCitationClick}
          className="inline-flex items-center gap-2 border border-[#65f292]/25 bg-[#65f292]/[0.06] px-2 py-1 font-mono-ui text-[10.5px] text-[#98feb8] transition-colors hover:border-[#65f292] hover:text-[#e7ffed]"
          aria-label={`Inspect excerpt for ${item.citationId}`}
        >
          <span className="h-1.5 w-1.5 bg-[#65f292]" aria-hidden="true" />
          {item.citationId}
        </button>
        {safe && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-mono-ui text-[11px] text-[#98feb8]/75 underline-offset-4 hover:text-[#c8ffd9] hover:underline"
          >
            Source
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </li>
  );
}

export function EvidencePane({ evidence, onCitationClick }: EvidencePaneProps) {
  if (evidence.length === 0) {
    return <p className="font-mono-ui text-[11px] text-[#6b8176]">no evidence collected yet</p>;
  }

  return (
    <section className="space-y-4" aria-labelledby="evidence-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="evidence-heading" className="font-mono-ui text-[11px] uppercase tracking-[0.12em] text-[#65f292]">
          Evidence
        </h2>
        <span className="font-mono-ui text-[10.5px] uppercase tracking-[0.1em] text-[#6b8176]">
          {evidence.length} {evidence.length === 1 ? 'item' : 'items'}
        </span>
      </div>
      <ul className="space-y-3">
        {evidence.map((item) => (
          <EvidenceRow key={item.citationId} item={item} onCitationClick={onCitationClick} />
        ))}
      </ul>
    </section>
  );
}
