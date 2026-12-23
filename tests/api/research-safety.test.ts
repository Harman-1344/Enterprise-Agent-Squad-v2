import { POST } from '@/app/api/research/route';
import { search } from '@/lib/search';
import { complete } from '@/lib/model';

vi.mock('@/lib/search', () => ({ search: vi.fn().mockResolvedValue([]) }));
vi.mock('@/lib/model', () => ({ complete: vi.fn().mockResolvedValue('stub') }));

const input = { competitors: ['Acme'], market: 'Analytics', mode: 'quick' };
const request = (body: unknown) => new Request('http://localhost/api/research', {
  method: 'POST', body: JSON.stringify(body),
});
beforeEach(() => vi.clearAllMocks());

test.each(['quick', 'deep'])('%s cannot call providers without quota enforcement', async (mode) => {
  const response = await POST(request({ ...input, mode }));
  expect(response.status).toBe(403);
  expect((await response.json()).complete).toBe(false);
  expect(search).not.toHaveBeenCalled();
  expect(complete).not.toHaveBeenCalled();
});

test('public sample is labeled and never calls providers', async () => {
  const response = await POST(request({ ...input, sample: true }));
  expect(response.status).toBe(200);
  expect((await response.json()).sample).toBe(true);
  expect(search).not.toHaveBeenCalled();
  expect(complete).not.toHaveBeenCalled();
});

test.each([null, [], {}, { ...input, competitors: [42] },
  { ...input, competitors: [' '] }, { ...input, mode: 'unlimited' },
  { ...input, sample: 'false' }, { ...input, market: 'x'.repeat(501) },
  { ...input, competitors: Array(6).fill('Acme') },
  { ...input, geography: {} }, { ...input, timeframe: 2026 },
])('malformed input returns 400, not an exception or provider request: %j', async (body) => {
  const response = await POST(request(body));
  expect(response.status).toBe(400);
  expect(search).not.toHaveBeenCalled();
  expect(complete).not.toHaveBeenCalled();
});
