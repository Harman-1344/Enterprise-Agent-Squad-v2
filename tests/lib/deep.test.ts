import { deepResearch } from '@/lib/deep';
import { registerEvidence, matchCitation } from '@/lib/citations';

const inputs = {
  competitors: ['NVIDIA', 'AMD'],
  market: 'GPU market',
  mode: 'deep' as const,
};

vi.mock('@/lib/search', () => ({ search: vi.fn() }));
vi.mock('@/lib/model', () => ({ complete: vi.fn() }));

test('deep research registers evidence whose citations all resolve', async () => {
  const { search } = await import('@/lib/search');
  (search as any).mockResolvedValue([
    { title: 'NVIDIA share', url: 'https://example.com/nvidia', snippet: 'NVIDIA leads GPU market.' },
    { title: 'AMD share', url: 'https://example.com/amd', snippet: 'AMD is second in discrete GPU.' },
  ]);
  const { complete } = await import('@/lib/model');
  (complete as any).mockResolvedValue('Synthesized recommendation.');

  const result = await deepResearch(inputs);

  expect(result.stages).toContain('complete');
  expect(result.evidence.length).toBeGreaterThan(0);
  for (const item of result.evidence) {
    expect(matchCitation(item.citationId)).not.toBeNull();
  }
});

test('deep research omits claims citing unregistered sources', async () => {
  const { search } = await import('@/lib/search');
  (search as any).mockResolvedValue([
    { title: 'NVIDIA share', url: 'https://example.com/nvidia', snippet: 'NVIDIA leads GPU market.' },
  ]);
  const { complete } = await import('@/lib/model');
  // Model cites a source that was never registered (unsupported claim)
  (complete as any).mockResolvedValue(
    'Recommendation. See cite-999 for an unsupported figure.',
  );

  // Register only the real evidence, not cite-999
  registerEvidence([
    {
      claim: 'NVIDIA leads GPU market.',
      citationId: 'cite-1',
      excerpt: 'NVIDIA leads GPU market.',
      url: 'https://example.com/nvidia',
    },
  ]);

  const result = await deepResearch(inputs);

  // cite-999 should not appear as a supported citation; unsupported claim qualified/omitted
  expect(result.recommendation).not.toContain('cite-999');
  expect(matchCitation('cite-999')).toBeNull();
});
