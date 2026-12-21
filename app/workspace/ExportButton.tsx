'use client';

import { Button } from '@/components/ui/button';
import { EvidenceItem } from './EvidencePane';

interface ExportButtonProps {
  evidence: EvidenceItem[];
}

export function generateResearchMarkdown(evidence: EvidenceItem[]): string {
  const lines: string[] = [];
  lines.push('# Research Report');
  lines.push('');
  lines.push('## Comparison');
  lines.push('');
  lines.push('| Competitor | Claim | Citation | Source |');
  lines.push('| --- | --- | --- | --- |');
  for (const item of evidence) {
    lines.push(`| | ${item.claim} | ${item.citationId} | [Source](${item.url}) |`);
  }
  lines.push('');
  lines.push('## Uncertainties');
  lines.push('');
  lines.push('- Prices and availability not shown here should be treated as unknown until verified.');
  lines.push('- Conflicting figures retain their dates, units, and attribution.');
  lines.push('');
  lines.push('## Citations');
  lines.push('');
  for (const item of evidence) {
    lines.push(`- [${item.citationId}] ${item.excerpt} — ${item.url}`);
  }
  lines.push('');

  return lines.join('\n');
}

export function ExportButton({ evidence }: ExportButtonProps) {
  const handleExport = () => {
    const markdown = generateResearchMarkdown(evidence);
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'market-report.md';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  return (
    <Button onClick={handleExport} variant="outline">
      Export Markdown
    </Button>
  );
}
