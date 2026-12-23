'use client';

import { Button } from '@/components/ui/button';
import { type EvidenceItem } from '@/lib/evidence';

interface ExportButtonProps {
  evidence: EvidenceItem[];
}

function escapeTableCell(value: string): string {
  return value.replace(/[|\n]/g, (ch) => (ch === '|' ? '\\|' : '<br>'));
}

function escapeUrl(value: string): string {
  return value.replace(/[()]/g, (ch) => (ch === '(' ? '\\(' : '\\)'));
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
    lines.push(
      `| | ${escapeTableCell(item.claim)} | ${escapeTableCell(
        item.citationId
      )} | [Source](${escapeUrl(item.url)}) |`
    );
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
    <Button
      type="button"
      onClick={handleExport}
      variant="ghost"
      className="h-10 rounded-[8px] border border-[#65f292]/30 px-4 font-mono-ui text-[11px] uppercase tracking-[0.08em] text-[#c8ffd9] hover:border-[#65f292]/60 hover:bg-[#65f292]/10 hover:text-[#e7ffed]"
    >
      Export Markdown
    </Button>
  );
}
