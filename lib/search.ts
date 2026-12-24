export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

const LANGSEARCH_ENDPOINT = 'https://api.langsearch.com/v1/web-search';

export async function search(queries: string[], signal?: AbortSignal): Promise<SearchResult[]> {
  if (!Array.isArray(queries)) {
    throw new Error('search: queries must be an array');
  }
  for (const q of queries) {
    if (typeof q !== 'string' || !q.trim()) {
      throw new Error('search: every query must be a non-empty string');
    }
  }

  const apiKey = process.env.LANGSEARCH_API_KEY;
  if (!apiKey) {
    // No LangSearch key configured: return no results rather than fabricating
    // sources. Configure LANGSEARCH_API_KEY before enabling live search.
    return [];
  }

  // Read-only search only: one endpoint, POST, no write-capable tools, no
  // arbitrary URL fetching beyond the LangSearch web-search endpoint.
  const results: SearchResult[] = [];
  for (const query of queries) {
    if (signal?.aborted) {
      const aborted = new Error('Request aborted');
      aborted.name = 'AbortError';
      throw aborted;
    }
    try {
      const response = await fetch(LANGSEARCH_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          query,
          count: 5,
          contents: { text: { maxCharacters: 1200 } },
        }),
        ...(signal ? { signal } : {}),
      });

      if (!response.ok) {
        // A search failure degrades gracefully; research continues with what
        // other sources return.
        continue;
      }

      const payload = await response.json();
      const pages = payload?.data?.webPages?.value ?? [];
      for (const page of pages) {
        results.push({
          title: page.name ?? '',
          url: page.url ?? '',
          snippet: page.text ?? page.snippet ?? '',
        });
      }
    } catch (err) {
      if (signal?.aborted) {
        const aborted = new Error('Request aborted');
        aborted.name = 'AbortError';
        throw aborted;
      }
      // Network or parse failure on one query must not abort the whole batch.
      continue;
    }
  }

  return results;
}
