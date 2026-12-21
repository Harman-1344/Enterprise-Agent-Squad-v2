import { registerEvidence, matchCitation } from '@/lib/citations';

test('matchCitation returns null before any evidence is registered', () => {
  expect(matchCitation('cite-1')).toBeNull();
});

test('registerEvidence then matchCitation returns the excerpt', () => {
  const items = [
    { claim: 'NVIDIA leads GPU market.', citationId: 'cite-1', excerpt: 'NVIDIA holds 80% share.', url: 'https://example.com/a' },
  ];
  registerEvidence(items);
  expect(matchCitation('cite-1')).toEqual({
    claim: 'NVIDIA leads GPU market.',
    citationId: 'cite-1',
    excerpt: 'NVIDIA holds 80% share.',
    url: 'https://example.com/a',
  });
  expect(matchCitation('cite-missing')).toBeNull();
});
