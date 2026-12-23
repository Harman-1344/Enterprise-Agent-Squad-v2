import type { EvidenceItem } from './evidence';

export type { EvidenceItem };

export interface CiteRegistry {
  matchCitation: (id: string) => EvidenceItem | null;
  getAll: () => EvidenceItem[];
}

// Request-scoped citation registry. Each call creates an independent registry
// so evidence never leaks across requests.
export function registerEvidence(items: EvidenceItem[]): CiteRegistry {
  const byId = new Map<string, EvidenceItem>();
  for (const item of items) {
    byId.set(item.citationId, item);
  }
  return {
    matchCitation: (id: string) => byId.get(id) ?? null,
    getAll: () => Array.from(byId.values()),
  };
}
