import { allow } from '@/lib/quota';

const ENV_KEYS = [
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
  'KV_REST_API_URL',
  'KV_REST_API_TOKEN',
  'ENTERPRISE_KV_REST_API_URL',
  'ENTERPRISE_KV_REST_API_TOKEN',
  'RESEARCH_INVITE_CODES',
  'RESEARCH_INVITE_HASHES',
  'RESEARCH_DAILY_LIMIT',
  'GLOBAL_SPEND_CEILING',
] as const;

let saved: Record<string, string | undefined> = {};

beforeEach(() => {
  saved = {};
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  vi.unstubAllGlobals();
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  vi.unstubAllGlobals();
});

function configure() {
  process.env.UPSTASH_REDIS_REST_URL = 'https://store.example.test';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'store-token';
  process.env.RESEARCH_INVITE_CODES = 'invite-alpha';
  process.env.RESEARCH_DAILY_LIMIT = '10';
  process.env.GLOBAL_SPEND_CEILING = '100';
}

function mockPipeline(results: unknown[]) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(results.map((result) => ({ result }))), { status: 200 }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

test('denies live usage when the quota store is not configured', async () => {
  const decision = await allow('invite-alpha', 1);
  expect(decision.allowed).toBe(false);
  expect(decision.reason).toMatch(/unavailable/i);
});

test.each([undefined, '', 'unknown-invite'])('denies unknown invite %j', async (invite) => {
  configure();
  mockPipeline([1, 1, 1, 1]);
  const decision = await allow(invite, 1);
  expect(decision.allowed).toBe(false);
  expect(decision.reason).toMatch(/unavailable/i);
  expect(fetch).not.toHaveBeenCalled();
});

test.each([-1, NaN, Infinity])('rejects invalid cost %j', async (cost) => {
  expect((await allow('invite-alpha', cost)).allowed).toBe(false);
});

test('reads a prefixed KV REST URL/token pair from a marketplace integration', async () => {
  configure();
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.ENTERPRISE_KV_REST_API_URL = 'https://prefixed.example.test';
  process.env.ENTERPRISE_KV_REST_API_TOKEN = 'prefixed-token';
  const fetchMock = mockPipeline([1, 1, 1, 1]);
  const decision = await allow('invite-alpha', 1);
  expect(decision.allowed).toBe(true);
  expect(fetchMock.mock.calls[0][0]).toBe('https://prefixed.example.test/pipeline');
  expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer prefixed-token');
});

test('allows a valid invite and atomically increments invite and global counters', async () => {
  configure();
  const fetchMock = mockPipeline([1, 1, 1, 1]);
  const decision = await allow('invite-alpha', 1);
  expect(decision).toEqual({ allowed: true, remaining: 9 });
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('https://store.example.test/pipeline');
  expect(init.headers.Authorization).toBe('Bearer store-token');
  const commands = JSON.parse(String(init.body));
  expect(commands[0][0]).toBe('INCRBY');
  expect(commands[0][2]).toBe(1);
  expect(commands[2][0]).toBe('INCRBY');
  expect(String(commands[2][1])).toMatch(/^squad:quota:\d{4}-\d{2}-\d{2}:global$/);
});

test('denies once the invite daily limit would be exceeded', async () => {
  configure();
  mockPipeline([11, 1, 11, 1]);
  const decision = await allow('invite-alpha', 1);
  expect(decision.allowed).toBe(false);
  expect(decision.reason).toMatch(/daily research quota/i);
});

test('denies once the global spend ceiling would be exceeded', async () => {
  configure();
  mockPipeline([1, 1, 101, 1]);
  const decision = await allow('invite-alpha', 1);
  expect(decision.allowed).toBe(false);
  expect(decision.reason).toMatch(/ceiling/i);
});

test('fails closed when the quota store request fails', async () => {
  configure();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
  const decision = await allow('invite-alpha', 1);
  expect(decision.allowed).toBe(false);
  expect(decision.reason).toMatch(/unavailable/i);
});

test('validates an invite without charging when cost is zero', async () => {
  configure();
  const fetchMock = mockPipeline([4]);
  const decision = await allow('invite-alpha', 0);
  expect(decision).toEqual({ allowed: true, remaining: 6 });
  const commands = JSON.parse(String(fetchMock.mock.calls[0][1].body));
  expect(commands).toEqual([['GET', expect.stringMatching(/^squad:quota:/)]]);
});
