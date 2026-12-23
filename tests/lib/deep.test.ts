import { deepResearch } from '@/lib/deep';
import { chat } from '@/lib/model';
import { search } from '@/lib/search';
import { ResearchInputs } from '@/app/workspace/ResearchForm';

const inputs: ResearchInputs = {
  competitors: ['Acme'],
  market: 'Analytics',
  mode: 'deep',
};

vi.mock('@/lib/search', () => ({
  search: vi.fn().mockResolvedValue([
    { title: 'Source A', url: 'https://example.com/a', snippet: 'Evidence A' },
    { title: 'Source B', url: 'https://example.com/b', snippet: 'Evidence B' },
  ]),
}));
vi.mock('@/lib/model', () => ({
  chat: vi.fn(),
  isModelConfigured: vi.fn().mockReturnValue(true),
}));

beforeEach(() => {
  (search as any).mockClear();
  (chat as any).mockReset();
  (chat as any)
    .mockResolvedValueOnce(
      JSON.stringify({
        claims: [{ text: 'Acme leads analytics.', citationIds: ['cite-1'] }],
        uncertainties: ['Pricing not found in sources.'],
      }),
    )
    .mockResolvedValueOnce(
      JSON.stringify({ reviews: [{ index: 0, supported: true, reason: 'Excerpt A says so.' }] }),
    );
});

test('deepResearch returns unique citation IDs across lanes within one request', async () => {
  const results = await deepResearch(inputs);
  const ids = results.evidence.map((e) => e.citationId);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBeGreaterThan(0);
});

test('deepResearch runs one distinct query per lane and includes review stages', async () => {
  const results = await deepResearch(inputs);
  const queries = (search as any).mock.calls.map((call: any[]) => call[0][0]);
  expect(new Set(queries).size).toBe(queries.length);
  expect(queries).toHaveLength(3);
  expect(results.stages).toEqual([
    'planning',
    'searching',
    'synthesizing',
    'reviewing',
    'complete',
  ]);
  expect(results.complete).toBe(true);
  expect(results.recommendation).toContain('[cite-1]');
  expect(results.uncertainties).toContain('Pricing not found in sources.');
});

test('deepResearch fails closed when the reviewer rejects every claim', async () => {
  (chat as any).mockReset();
  (chat as any)
    .mockResolvedValueOnce(
      JSON.stringify({ claims: [{ text: 'Acme leads analytics.', citationIds: ['cite-1'] }] }),
    )
    .mockResolvedValueOnce(
      JSON.stringify({ reviews: [{ index: 0, supported: false, reason: 'Excerpt does not say this.' }] }),
    );
  const results = await deepResearch(inputs);
  expect(results.complete).toBe(false);
  expect(results.recommendation).toBe('');
  expect(results.uncertainties.some((u) => /Unsupported claim omitted/.test(u))).toBe(true);
});

test('deepResearch drops citations that were never retrieved', async () => {
  (chat as any).mockReset();
  (chat as any)
    .mockResolvedValueOnce(
      JSON.stringify({
        claims: [{ text: 'Invented fact.', citationIds: ['cite-999'] }],
      }),
    )
    .mockResolvedValueOnce(JSON.stringify({ reviews: [] }));
  const results = await deepResearch(inputs);
  expect(results.complete).toBe(false);
  expect(results.recommendation).toBe('');
  expect(results.uncertainties.some((u) => /Unresolved citation omitted/.test(u))).toBe(true);
  expect(chat).toHaveBeenCalledTimes(1);
});
