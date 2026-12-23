export interface EvidenceItem {
  claim: string;
  citationId: string;
  excerpt: string;
  url: string;
  title?: string;
}

/** True only for absolute http(s) URLs with a non-empty hostname. */
export function isSafeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}
