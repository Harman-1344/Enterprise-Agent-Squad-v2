import { search } from '@/lib/search';

type SearchResult = Awaited<ReturnType<typeof search>>[number];

test('search rejects empty queries', async () => {
  await expect(search([''])).rejects.toThrow();
  await expect(search(['NVIDIA', ''])).rejects.toThrow();
});

test('search returns empty array when no provider key is configured', async () => {
  const original = process.env.LANGSEARCH_API_KEY;
  delete process.env.LANGSEARCH_API_KEY;
  try {
    const results = await search(['NVIDIA GPU market']);
    expect(Array.isArray(results)).toBe(true);
    expect(results).toEqual([]);
  } finally {
    if (original !== undefined) {
      process.env.LANGSEARCH_API_KEY = original;
    } else {
      delete process.env.LANGSEARCH_API_KEY;
    }
  }
});

test('search calls LangSearch and maps results', async () => {
  const original = process.env.LANGSEARCH_API_KEY;
  process.env.LANGSEARCH_API_KEY = 'test-key';

  const fetchMock = vi.fn() as any;
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({
      code: 200,
      message: 'Success',
      data: {
        webPages: {
          value: [
            {
              name: 'NVIDIA GPU market',
              url: 'https://example.com/nvidia',
              text: 'NVIDIA leads the GPU market.',
              datePublished: '2025-01-01',
            },
          ],
        },
      },
    }),
  } as any);
  const originalFetch = global.fetch;
  global.fetch = fetchMock as any;

  try {
    const results = await search(['NVIDIA GPU market']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(String(url)).toBe('https://api.langsearch.com/v1/web-search');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({
      'Content-Type': 'application/json',
      Authorization: 'Bearer test-key',
    });
    const body = JSON.parse(String(init?.body));
    expect(body.query).toBe('NVIDIA GPU market');
    expect(results).toEqual([
      {
        title: 'NVIDIA GPU market',
        url: 'https://example.com/nvidia',
        snippet: 'NVIDIA leads the GPU market.',
      },
    ]);
  } finally {
    global.fetch = originalFetch;
    if (original !== undefined) {
      process.env.LANGSEARCH_API_KEY = original;
    } else {
      delete process.env.LANGSEARCH_API_KEY;
    }
  }
});

test('search result shape', async () => {
  const results = await search(['NVIDIA GPU market']);
  for (const result of results as SearchResult[]) {
    expect(typeof result.title).toBe('string');
    expect(typeof result.url).toBe('string');
    expect(typeof result.snippet).toBe('string');
  }
});
