export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export async function search(queries: string[]): Promise<SearchResult[]> {
  if (!Array.isArray(queries)) {
    throw new Error('search: queries must be an array');
  }
  for (const q of queries) {
    if (typeof q !== 'string' || !q.trim()) {
      throw new Error('search: every query must be a non-empty string');
    }
  }

  // No read-only search provider key is configured in this release. Return no
  // results rather than fabricating sources. A real provider is wired in via
  // SEARCH_PROVIDER / SEARCH_API_KEY before live access is enabled.
  if (!process.env.SEARCH_API_KEY) {
    return [];
  }

  throw new Error('search: SEARCH_PROVIDER implementation is not wired in this release');
}
