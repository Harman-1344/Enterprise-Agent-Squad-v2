'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ResearchInputs } from './ResearchForm';

export interface EvidenceItem {
  claim: string;
  citationId: string;
  excerpt: string;
  url: string;
}

interface ResearchRunnerProps {
  inputs: ResearchInputs | null;
  onCancel?: () => void;
  onEvidence?: (evidence: EvidenceItem[]) => void;
}

type Stage = 'idle' | 'searching' | 'synthesizing' | 'complete' | 'error';

const STUB_EVIDENCE: EvidenceItem[] = [
  {
    claim: 'NVIDIA leads the data-center GPU market with ~80% share.',
    citationId: 'cite-1',
    excerpt:
      'NVIDIA holds approximately 80% of the data-center GPU market, driven by AI training workloads.',
    url: 'https://example.com/nvidia-market-share',
  },
  {
    claim: 'AMD is the second-largest discrete GPU vendor.',
    citationId: 'cite-2',
    excerpt: "AMD's Radeon Instinct and MI300 series target AI and HPC workloads.",
    url: 'https://example.com/amd-gpu',
  },
];

export function ResearchRunner({ inputs, onCancel, onEvidence }: ResearchRunnerProps) {
  const [stage, setStage] = useState<Stage>('idle');
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancel = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setStage('idle');
    setEvidence([]);
    setError(null);
    onCancel?.();
  };

  useEffect(() => {
    if (!inputs) {
      setStage('idle');
      setEvidence([]);
      setError(null);
      return;
    }
    let cancelled = false;
    setStage('searching');
    setEvidence([]);
    setError(null);

    timerRef.current = setTimeout(() => {
      if (cancelled) return;
      setStage('synthesizing');
      timerRef.current = setTimeout(() => {
        if (cancelled) return;
        setStage('complete');
        setEvidence(STUB_EVIDENCE);
        onEvidence?.(STUB_EVIDENCE);
      }, 40);
    }, 40);

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [inputs]);

  const renderStage = () => {
    switch (stage) {
      case 'idle':
        return <div className="text-muted-foreground">Idle — enter competitors and market to start.</div>;
      case 'searching':
        return <div className="flex items-center gap-2"><span className="animate-pulse">●</span> Searching for evidence…</div>;
      case 'synthesizing':
        return <div className="flex items-center gap-2"><span className="animate-pulse">●</span> Synthesizing report…</div>;
      case 'complete':
        return (
          <div className="space-y-2">
            <div className="text-sm font-medium text-foreground">Evidence</div>
            {evidence.map((item) => (
              <div key={item.citationId} className="border border-border p-3 rounded-lg bg-background/50">
                <p className="text-sm text-foreground">{item.claim}</p>
                <p className="text-xs text-muted-foreground truncate">{item.url}</p>
                <span className="text-xs px-2 py-1 border border-border rounded text-primary">{item.citationId}</span>
              </div>
            ))}
          </div>
        );
      case 'error':
        return <div className="text-destructive text-sm">{error}</div>;
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-foreground">Research status</h2>
        <span data-testid="research-stage" className="text-xs px-2 py-1 rounded border text-muted-foreground">{stage}</span>
      </div>
      {renderStage()}
      {stage !== 'idle' ? (
        <Button onClick={cancel} variant="destructive" size="sm">
          Cancel
        </Button>
      ) : null}
    </section>
  );
}
