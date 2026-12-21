import { POST as researchPOST } from '@/app/api/research/route';

vi.mock('@/lib/quota', () => ({ allow: vi.fn() }));
vi.mock('@/lib/search', () => ({ search: vi.fn() }));
vi.mock('@/lib/model', () => ({ complete: vi.fn() }));

test('quota unavailable denies live research but allows sample', async () => {
  const { allow } = await import('@/lib/quota');
  (allow as any).mockResolvedValue({ allowed: false, reason: 'quota enforcement unavailable' });
  const { search } = await import('@/lib/search');
  (search as any).mockResolvedValue([]);
  const { complete } = await import('@/lib/model');
  (complete as any).mockResolvedValue('stub');

  // Live run with quota unavailable → denied
  const live = await researchPOST(
    new Request('http://localhost/api/research', {
      method: 'POST',
      body: JSON.stringify({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
    }),
  );
  expect(live.status).toBe(403);

  // Sample run bypasses quota → allowed
  const sample = await researchPOST(
    new Request('http://localhost/api/research', {
      method: 'POST',
      body: JSON.stringify({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick', sample: true }),
    }),
  );
  expect(sample.status).toBe(200);
});
