export interface EvidenceItem {
  claim: string;
  citationId: string;
  excerpt: string;
  url: string;
}

const evidenceById = new Map<string, EvidenceItem>();

export function registerEvidence(items: EvidenceItem[]) {
  for (const item of items) {
    evidenceById.set(item.citationId, item);
  }
}

export function matchCitation(id: string): EvidenceItem | null {
  return evidenceById.get(id) ?? null;
}
