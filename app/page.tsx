'use client';

import { useState } from 'react';
import { Hero } from './hero/Hero';
import { ResearchForm, ResearchInputs } from '@/app/workspace/ResearchForm';
import { ResearchRunner } from '@/app/workspace/ResearchRunner';
import { EvidencePane, EvidenceItem } from '@/app/workspace/EvidencePane';
import { ExportButton } from '@/app/workspace/ExportButton';

export default function Page() {
  const [inputs, setInputs] = useState<ResearchInputs | null>(null);
  const [evidence, setEvidence] = useState<EvidenceItem[]>([]);
  const [defaultCompetitor, setDefaultCompetitor] = useState<string>('');

  return (
    <div className="flex flex-col min-h-screen">
      <Hero onAgentSelect={setDefaultCompetitor} />
      <section className="flex-1 w-full max-w-4xl mx-auto px-5 sm:px-8 py-12 space-y-10">
        <ResearchForm key={defaultCompetitor} onSubmit={setInputs} defaultCompetitor={defaultCompetitor} />
        <ResearchRunner
          inputs={inputs}
          onEvidence={setEvidence}
        />
        {evidence.length > 0 && (
          <div className="space-y-4">
            <EvidencePane evidence={evidence} />
            <ExportButton evidence={evidence} />
          </div>
        )}
      </section>
    </div>
  );
}
