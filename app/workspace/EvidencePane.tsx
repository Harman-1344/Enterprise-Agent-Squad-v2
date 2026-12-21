'use client';

import { useCallback, useRef } from 'react';
import { Badge } from '@/components/ui/badge';

export interface EvidenceItem {
  claim: string;
  citationId: string;
  excerpt: string;
  url: string;
}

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

  return (
    <div className="border border-border p-3 rounded-lg bg-background/50">
      <p className="text-sm text-foreground">{item.claim}</p>
      <p
        ref={excerptRef}
        className="text-xs text-muted-foreground truncate"
        tabIndex={-1}
      >
        {item.excerpt}
      </p>
      <div className="flex items-center gap-2 mt-2">
        <Badge onClick={handleCitationClick} className="cursor-pointer">
          {item.citationId}
        </Badge>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-primary underline underline-offset-4 hover:text-primary"
        >
          Source
        </a>
      </div>
    </div>
  );
}

export function EvidencePane({ evidence, onCitationClick }: EvidencePaneProps) {
  if (evidence.length === 0) {
    return <div className="text-muted-foreground text-sm">No evidence yet.</div>;
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold text-foreground">Evidence</h2>
      {evidence.map((item) => (
        <EvidenceRow key={item.citationId} item={item} onCitationClick={onCitationClick} />
      ))}
    </section>
  );
}
