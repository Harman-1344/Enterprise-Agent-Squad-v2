import { POST } from '@/app/api/research/route';
import { search } from '@/lib/search';
import { complete } from '@/lib/model';

// Offline orchestration tests only. Real fail-closed access is covered in research-safety.test.ts.
vi.mock('@/lib/quota', () => ({ allow: vi.fn().mockResolvedValue({ allowed: true }) }));
vi.mock('@/lib/search', () => ({ search: vi.fn() }));
vi.mock('@/lib/model', () => ({ complete: vi.fn() }));

test('/api/research quick returns evidence with valid citation IDs', async () => {
  (search as any).mockResolvedValue([
    {
      title: 'NVIDIA market share',
      url: 'https://example.com/nvidia',
      snippet: 'NVIDIA leads the GPU market with 80% share.',
    },
  ]);
  (complete as any).mockResolvedValue(
    'NVIDIA leads the GPU market based on available evidence.',
  );

  const request = new Request('http://localhost/api/research', {
    method: 'POST',
    body: JSON.stringify({
      competitors: ['NVIDIA'],
      market: 'GPU market',
      mode: 'quick',
    }),
  });

  const res = await POST(request);
  const body = await res.json();

  expect(body.evidence[0].citationId).toBeDefined();
  expect(body.complete).toBe(true);
  expect(body.stages).toContain('complete');
});

test('/api/research deep returns a completed report via deepResearch', async () => {
  const { search } = await import('@/lib/search');
  (search as any).mockResolvedValue([
    {
      title: 'NVIDIA share',
      url: 'https://example.com/nvidia',
      snippet: 'NVIDIA leads GPU market.',
    },
  ]);
  const { complete } = await import('@/lib/model');
  (complete as any).mockResolvedValue('Deep synthesis.');

  const request = new Request('http://localhost/api/research', {
    method: 'POST',
    body: JSON.stringify({
      competitors: ['NVIDIA'],
      market: 'GPU market',
      mode: 'deep',
    }),
  });

  const res = await POST(request);
  const body = await res.json();
  expect(res.status).toBe(200);
  expect(body.stages).toContain('complete');
  expect(body.complete).toBe(true);
});
