import { complete, isModelConfigured, ModelRequestError, ModelUnavailableError } from '@/lib/model';

const ENV_KEYS = [
  'RESEARCH_LLM_API_KEY',
  'GROQ_API_KEY',
  'OPENAI_API_KEY',
  'RESEARCH_LLM_BASE_URL',
  'RESEARCH_MODEL',
] as const;

let saved: Record<string, string | undefined> = {};

beforeEach(() => {
  saved = {};
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  vi.unstubAllGlobals();
});

test('fails closed when no provider key is configured', async () => {
  expect(isModelConfigured()).toBe(false);
  await expect(complete('Summarize the GPU market.')).rejects.toBeInstanceOf(ModelUnavailableError);
});

test('calls an OpenAI-compatible endpoint with the configured key', async () => {
  process.env.RESEARCH_LLM_API_KEY = 'test-key';
  process.env.RESEARCH_LLM_BASE_URL = 'https://llm.example.test/v1/';
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ choices: [{ message: { content: 'grounded answer' } }] }), {
      status: 200,
    }),
  );
  vi.stubGlobal('fetch', fetchMock);

  const result = await complete('Summarize the GPU market.', {
    system: 'Use only sources.',
    model: 'other-model',
  });

  expect(result).toBe('grounded answer');
  expect(isModelConfigured()).toBe(true);
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('https://llm.example.test/v1/chat/completions');
  expect(init.headers.Authorization).toBe('Bearer test-key');
  const sent = JSON.parse(String(init.body));
  expect(sent.model).toBe('other-model');
  expect(sent.response_format).toBeUndefined();
  expect(sent.reasoning_effort).toBeUndefined();
  expect(sent.messages).toEqual([
    { role: 'system', content: 'Use only sources.' },
    { role: 'user', content: 'Summarize the GPU market.' },
  ]);
});

test('sends Groq JSON-mode and reasoning effort to Groq, and rejects truncated output', async () => {
  process.env.GROQ_API_KEY = 'test-key';
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: '{"claims":[]}' } }] }),
        { status: 200 },
      ),
    )
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({ choices: [{ finish_reason: 'length', message: { content: '{"claims":[' } }] }),
        { status: 200 },
      ),
    );
  vi.stubGlobal('fetch', fetchMock);

  expect(await complete('x', { json: true })).toBe('{"claims":[]}');
  const sent = JSON.parse(String(fetchMock.mock.calls[0][1].body));
  expect(sent.response_format).toEqual({ type: 'json_object' });
  expect(sent.reasoning_effort).toBe('low');
  await expect(complete('x', { json: true })).rejects.toThrow(/truncated/i);
});

test('retries a 429 rate-limit response and then succeeds', async () => {
  process.env.GROQ_API_KEY = 'test-key';
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { message: 'rate limit' } }), {
        status: 429,
        headers: { 'retry-after': '0.01' },
      }),
    )
    .mockResolvedValueOnce(
      new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }), { status: 200 }),
    );
  vi.stubGlobal('fetch', fetchMock);
  expect(await complete('x')).toBe('ok');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('gives up after bounded retries on persistent 429', async () => {
  process.env.GROQ_API_KEY = 'test-key';
  const fetchMock = vi
    .fn()
    .mockImplementation(
      async () =>
        new Response(JSON.stringify({ error: { message: 'rate limit' } }), {
          status: 429,
          headers: { 'retry-after': '0.01' },
        }),
    );
  vi.stubGlobal('fetch', fetchMock);
  await expect(complete('x')).rejects.toThrow(/429/);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test('surfaces provider errors instead of returning text', async () => {
  process.env.GROQ_API_KEY = 'test-key';
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'invalid api key' } }), { status: 401 }),
    ),
  );
  await expect(complete('x')).rejects.toBeInstanceOf(ModelRequestError);
});
