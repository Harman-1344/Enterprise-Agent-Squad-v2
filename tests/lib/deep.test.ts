import { deepResearch } from '@/lib/deep';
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
  complete: vi.fn().mockResolvedValue('Synthesized recommendation.'),
}));

test('deepResearch returns unique citation IDs across lanes within one request', async () => {
  const results = await deepResearch(inputs);
  const ids = results.evidence.map((e) => e.citationId);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBeGreaterThan(0);
});

test('deepResearch stages include planning, searching, synthesizing, complete', async () => {
  const results = await deepResearch(inputs);
  expect(results.stages).toEqual([
    'planning',
    'searching',
    'synthesizing',
    'complete',
  ]);
  expect(results.complete).toBe(true);
  expect(typeof results.recommendation).toBe('string');
  expect(Array.isArray(results.uncertainties)).toBe(true);
});
