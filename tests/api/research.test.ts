import { POST } from '@/app/api/research/route';
import { search } from '@/lib/search';
import { chat, isModelConfigured } from '@/lib/model';

// Offline orchestration tests only. Real fail-closed access is covered in research-safety.test.ts.
vi.mock('@/lib/quota', () => ({ allow: vi.fn().mockResolvedValue({ allowed: true }) }));
vi.mock('@/lib/search', () => ({ search: vi.fn() }));
vi.mock('@/lib/model', () => ({
  chat: vi.fn(),
  complete: vi.fn(),
  isModelConfigured: vi.fn().mockReturnValue(true),
}));

const source = {
  title: 'NVIDIA market share',
  url: 'https://example.com/nvidia',
  snippet: 'NVIDIA leads the GPU market with 80% share.',
};

function mockModel(
  claims: { text: string; citationIds: string[] }[],
  reviews: { index: number; supported: boolean; reason?: string }[],
) {
  (chat as any).mockReset();
  (chat as any)
    .mockResolvedValueOnce(JSON.stringify({ claims, uncertainties: [] }))
    .mockResolvedValueOnce(JSON.stringify({ reviews }));
}

beforeEach(() => {
  vi.clearAllMocks();
  (search as any).mockResolvedValue([source]);
  (isModelConfigured as any).mockReturnValue(true);
  mockModel(
    [{ text: 'NVIDIA leads the GPU market.', citationIds: ['cite-1'] }],
    [{ index: 0, supported: true, reason: 'Snippet states it.' }],
  );
});

const request = (body: unknown) =>
  new Request('http://localhost/api/research', { method: 'POST', body: JSON.stringify(body) });

test('/api/research quick returns evidence with valid citation IDs', async () => {
  const res = await POST(
    request({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
  );
  const body = await res.json();

  expect(body.evidence[0].citationId).toBe('cite-1');
  expect(body.complete).toBe(true);
  expect(body.stages).toEqual(['searching', 'synthesizing', 'reviewing', 'complete']);
  expect(body.recommendation).toContain('[cite-1]');
  expect(body.recommendation).toContain('NVIDIA leads the GPU market');
});

test('streams stage, evidence and report events when the client asks for SSE', async () => {
  const res = await POST(
    new Request('http://localhost/api/research', {
      method: 'POST',
      headers: { Accept: 'text/event-stream' },
      body: JSON.stringify({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
    }),
  );
  expect(res.status).toBe(200);
  expect(res.headers.get('content-type')).toContain('text/event-stream');
  const text = await res.text();
  const events = text
    .trim()
    .split('\n\n')
    .map((chunk) => ({
      event: /^event: (.+)$/m.exec(chunk)?.[1],
      data: JSON.parse(/^data: (.+)$/m.exec(chunk)?.[1] ?? '{}'),
    }));
  expect(events.filter((e) => e.event === 'stage').map((e) => e.data.stage)).toEqual([
    'searching',
    'synthesizing',
    'reviewing',
    'complete',
  ]);
  expect(events.find((e) => e.event === 'evidence')?.data.evidence).toHaveLength(1);
  const report = events.find((e) => e.event === 'report')?.data;
  expect(report.complete).toBe(true);
  expect(report.recommendation).toContain('[cite-1]');
});

test('streams an error event when no claim survives review', async () => {
  mockModel(
    [{ text: 'NVIDIA will double revenue next year.', citationIds: ['cite-1'] }],
    [{ index: 0, supported: false, reason: 'Not stated.' }],
  );
  const res = await POST(
    new Request('http://localhost/api/research', {
      method: 'POST',
      headers: { Accept: 'text/event-stream' },
      body: JSON.stringify({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
    }),
  );
  const text = await res.text();
  expect(text).toContain('event: error');
  expect(text).not.toContain('event: report');
});

test('/api/research deep returns a completed report via deepResearch', async () => {
  const res = await POST(
    request({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'deep' }),
  );
  const body = await res.json();
  expect(res.status).toBe(200);
  expect(body.stages).toEqual([
    'planning',
    'searching',
    'synthesizing',
    'reviewing',
    'complete',
  ]);
  expect(body.complete).toBe(true);
});

test('invented citations are omitted and never appear in the report', async () => {
  mockModel(
    [
      { text: 'NVIDIA has 99% share.', citationIds: ['cite-fake'] },
      { text: 'NVIDIA leads the GPU market.', citationIds: ['cite-1'] },
    ],
    [
      { index: 0, supported: true },
      { index: 1, supported: true },
    ],
  );
  const res = await POST(
    request({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
  );
  const body = await res.json();
  expect(res.status).toBe(200);
  expect(body.recommendation).not.toContain('cite-fake');
  expect(body.recommendation).not.toContain('99%');
  expect(body.recommendation).toContain('[cite-1]');
  expect(body.uncertainties.some((u: string) => /Unresolved citation omitted/.test(u))).toBe(true);
});

test('unsupported claims are dropped by semantic review', async () => {
  mockModel(
    [{ text: 'NVIDIA will double revenue next year.', citationIds: ['cite-1'] }],
    [{ index: 0, supported: false, reason: 'Excerpt only mentions current share.' }],
  );
  const res = await POST(
    request({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
  );
  const body = await res.json();
  expect(res.status).toBe(422);
  expect(body.complete).toBe(false);
  expect(body.recommendation).toBe('');
  expect(body.uncertainties.some((u: string) => /Unsupported claim omitted/.test(u))).toBe(true);
});

test('no retrieved evidence fails closed without calling the model', async () => {
  (search as any).mockResolvedValue([]);
  const res = await POST(
    request({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
  );
  const body = await res.json();
  expect(res.status).toBe(422);
  expect(body.complete).toBe(false);
  expect(chat).not.toHaveBeenCalled();
});

test('missing model configuration returns 503 after quota allows', async () => {
  (isModelConfigured as any).mockReturnValue(false);
  const res = await POST(
    request({ competitors: ['NVIDIA'], market: 'GPU market', mode: 'quick' }),
  );
  expect(res.status).toBe(503);
  expect((await res.json()).complete).toBe(false);
  expect(search).not.toHaveBeenCalled();
});
