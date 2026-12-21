import { search } from '@/lib/search';

type SearchResult = Awaited<ReturnType<typeof search>>[number];

test('search rejects empty queries', async () => {
  await expect(search([''])).rejects.toThrow();
  await expect(search(['NVIDIA', ''])).rejects.toThrow();
});

test('search returns empty array when no provider key is configured', async () => {
  const results = await search(['NVIDIA GPU market']);
  expect(Array.isArray(results)).toBe(true);
  expect(results).toEqual([]);
});

test('search result shape', async () => {
  const results = await search(['NVIDIA GPU market']);
  for (const result of results as SearchResult[]) {
    expect(typeof result.title).toBe('string');
    expect(typeof result.url).toBe('string');
    expect(typeof result.snippet).toBe('string');
  }
});
