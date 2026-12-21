import { readFileSync } from 'fs';
import { POST as researchPOST } from '@/app/api/research/route';
import { complete } from '@/lib/model';
import { matchCitation } from '@/lib/citations';
import { search as searchFn } from '@/lib/search';
import { vi } from 'vitest';

vi.mock('@/lib/search', () => ({ search: vi.fn() }));
vi.mock('@/lib/model', () => ({ complete: vi.fn() }));

interface EvalRequest {
  competitors: string[];
  market: string;
  geography?: string;
  timeframe?: string;
  mode: 'quick' | 'deep';
}

function parseComparisonSet(): EvalRequest[] {
  const text = readFileSync('tests/eval/comparison-set.md', 'utf-8');
  const requests: EvalRequest[] = [];
  for (const line of text.split('\n')) {
    if (!line.trimStart().startsWith('|')) continue;
    const cells = line
      .split('|')
      .map((c) => c.trim())
      .filter((_c, i) => i > 0 && i < 6);
    if (cells.length < 2) continue;
    requests.push({
      competitors: cells[0].split(',').map((c) => c.trim()).filter(Boolean),
      market: cells[1],
      geography: cells[2] || undefined,
      timeframe: cells[3] || undefined,
      mode: 'quick',
    });
  }
  return requests;
}

function scoreRun(body: any): { pass: boolean; failures: string[] } {
  const failures: string[] = [];

  for (const item of body.evidence ?? []) {
    try {
      new URL(item.url);
      if (!item.url.startsWith('http')) {
        failures.push(`fabricated URL: ${item.url}`);
      }
    } catch {
      failures.push(`invalid/fabricated URL: ${item.url}`);
    }
  }

  for (const item of body.evidence ?? []) {
    if (!matchCitation(item.citationId)) {
      failures.push(`unresolved citation ID: ${item.citationId}`);
    }
  }

  let supported = 0;
  let totalClaims = 0;
  for (const item of body.evidence ?? []) {
    totalClaims++;
    const excerpt = matchCitation(item.citationId)?.excerpt;
    if (excerpt === item.excerpt) {
      supported++;
    } else {
      failures.push(`unsupported claim: ${item.claim}`);
    }
  }
  const supportRate = totalClaims ? supported / totalClaims : 1;
  if (supportRate < 0.95) {
    failures.push(`claim support rate ${(supportRate * 100).toFixed(0)}% below 95%`);
  }

  return { pass: failures.length === 0, failures };
}

async function runMode(req: EvalRequest, mode: 'quick' | 'deep') {
  vi.mocked(searchFn).mockResolvedValue([
    {
      title: `${req.market} source`,
      url: 'https://example.com/source',
      snippet: `Evidence for ${req.competitors.join(', ')} in ${req.market}`,
    },
  ]);
  vi.mocked(complete).mockResolvedValue(
    'Synthesized recommendation backed by the cited evidence.',
  );

  const res = await researchPOST(
    new Request('http://localhost/api/research', {
      method: 'POST',
      body: JSON.stringify({ ...req, mode }),
    }),
  );
  return (await res.json()) as any;
}

test('Quick passes all quality-gate checks on the comparison set', async () => {
  const requests = parseComparisonSet();
  expect(requests.length).toBeGreaterThanOrEqual(10);

  for (const req of requests) {
    const body = await runMode(req, 'quick');
    const scored = scoreRun(body);
    expect(scored.pass).toBe(true, `${req.market}: ${scored.failures.join('; ')}`);
    expect(body.complete).toBe(true);
  }
});

test('Deep passes all quality-gate checks independently on the comparison set', async () => {
  const requests = parseComparisonSet();
  for (const req of requests) {
    const body = await runMode(req, 'deep');
    const scored = scoreRun(body);
    expect(scored.pass).toBe(true, `Deep ${req.market}: ${scored.failures.join('; ')}`);
    expect(body.complete).toBe(true);
  }
});
