import { registerEvidence, EvidenceItem } from '@/lib/citations';

const item: EvidenceItem = {
  claim: 'NVIDIA leads the GPU market.',
  citationId: 'cite-1',
  excerpt: 'NVIDIA holds approximately 80% share.',
  url: 'https://example.com/nvidia',
};

test('registerEvidence returns a request-scoped registry that matches its own citations', () => {
  const registry = registerEvidence([item]);
  expect(registry.matchCitation('cite-1')).toEqual(item);
  expect(registry.matchCitation('cite-missing')).toBeNull();
  expect(registry.getAll()).toHaveLength(1);
});

test('registrations do not leak across requests', () => {
  const first = registerEvidence([
    { ...item, citationId: 'cite-1' },
  ]);
  const second = registerEvidence([
    { ...item, citationId: 'cite-2', claim: 'Second claim' },
  ]);
  expect(first.matchCitation('cite-1')).toEqual({ ...item, citationId: 'cite-1' });
  expect(first.matchCitation('cite-2')).toBeNull();
  expect(second.matchCitation('cite-2')).toEqual({ ...item, citationId: 'cite-2', claim: 'Second claim' });
  expect(second.matchCitation('cite-1')).toBeNull();
});

test('getAll returns only the items registered for that request', () => {
  const registry = registerEvidence([
    { ...item, citationId: 'cite-a' },
    { ...item, citationId: 'cite-b' },
  ]);
  expect(registry.getAll()).toHaveLength(2);
  expect(registry.getAll().map((i) => i.citationId)).toEqual(['cite-a', 'cite-b']);
});
