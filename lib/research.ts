import { search, type SearchResult } from './search';
import { chat, type ChatMessage } from './model';
import { registerEvidence, type CiteRegistry, type EvidenceItem } from './citations';
import { isSafeUrl } from './evidence';

export interface ResearchBrief {
  competitors: string[];
  market: string;
  geography?: string;
  timeframe?: string;
  mode: 'quick' | 'deep';
}

export interface ReviewedClaim {
  text: string;
  citationIds: string[];
}

export interface ResearchResult {
  stages: string[];
  evidence: EvidenceItem[];
  recommendation: string;
  uncertainties: string[];
  complete: boolean;
  claims?: ReviewedClaim[];
}

export type ResearchEvent =
  | { type: 'stage'; stage: string }
  | { type: 'evidence'; evidence: EvidenceItem[] };

export interface ResearchRunOptions {
  onEvent?: (event: ResearchEvent) => void;
  signal?: AbortSignal;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const aborted = new Error('Request aborted');
    aborted.name = 'AbortError';
    throw aborted;
  }
}

const MAX_EVIDENCE = 14;
const MAX_EXCERPT_CHARS = 1200;
const MAX_CLAIMS = 12;

const SYNTHESIS_SYSTEM = `You are the synthesis analyst for a competitive research squad.
Use ONLY the numbered source excerpts provided by the user. Do not use prior knowledge, and never invent facts, prices, dates, URLs or citation IDs.
Return strict JSON only, with this shape:
{"claims":[{"text":"one self-contained factual sentence","citationIds":["cite-1"]}],"uncertainties":["short data gap"]}
Rules:
- Every claim must be directly supported by at least one of its cited excerpts.
- Each claim must cite one or more citation IDs copied exactly from the source list.
- Do not put citation markers inside claim text.
- Every number, price, currency, date, percentage, country and qualifier in a claim must appear in the cited excerpt itself. If the excerpt lacks the country, currency or scope, omit that detail from the claim and list it under uncertainties.
- Do not merge facts from different excerpts into one claim unless every cited excerpt supports the whole claim.
- Quick mode = focused landscape overview. Deep mode = market, pricing and positioning.
- Prefer 3-8 specific claims; fewer is fine when sources are thin.
- Put missing or conflicting information in uncertainties instead of guessing.`;

const REVIEW_SYSTEM = `You are an independent claim reviewer for a competitive research report.
For each claim, decide whether the cited source excerpts directly entail it.
Return strict JSON only, with this shape:
{"reviews":[{"index":0,"supported":true,"reason":"short justification"}]}
Rules:
- supported=true only when the excerpt itself states or directly entails the claim.
- A faithful paraphrase that keeps the same meaning as an explicit statement in the excerpt is supported.
- Numbers, prices, dates, percentages, currencies and countries must appear in the cited excerpt(s) to be supported. A detail the excerpt does not contain makes the claim unsupported.
- If a claim overstates, generalises, adds a causal link, or relies on outside knowledge, supported=false.
- Return exactly one review for every claim index.`;

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function briefLine(brief: ResearchBrief): string {
  const parts = [`Competitors: ${brief.competitors.join(', ')}`, `Market: ${brief.market}`];
  if (brief.geography) parts.push(`Geography: ${brief.geography}`);
  if (brief.timeframe) parts.push(`Timeframe: ${brief.timeframe}`);
  parts.push(`Mode: ${brief.mode}`);
  return parts.join('\n');
}

export function quickQueries(brief: ResearchBrief): string[] {
  const suffix = clean(
    `${brief.market} ${brief.geography ?? ''} ${brief.timeframe ?? ''} overview`,
  );
  return brief.competitors.slice(0, 5).map((competitor) => clean(`${competitor} ${suffix}`));
}

const LANES = [
  { name: 'market', terms: 'market share revenue' },
  { name: 'pricing', terms: 'pricing plans price' },
  { name: 'positioning', terms: 'positioning target customers' },
] as const;

export function deepQueries(brief: ResearchBrief): string[] {
  const names = brief.competitors.slice(0, 5).join(' vs ');
  const suffix = clean(`${brief.market} ${brief.geography ?? ''} ${brief.timeframe ?? ''}`);
  return LANES.map((lane) => clean(`${names} ${suffix} ${lane.terms}`));
}

function collectEvidence(
  results: SearchResult[],
  items: EvidenceItem[],
  seen: Set<string>,
): void {
  for (const result of results) {
    if (items.length >= MAX_EVIDENCE) return;
    const url = (result.url ?? '').trim();
    const snippet = clean(result.snippet ?? '');
    if (!url || !isSafeUrl(url) || !snippet) continue;
    const key = `${url.replace(/\/+$/, '').toLowerCase()}|${snippet.slice(0, 80).toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const title = clean(result.title ?? '').slice(0, 200);
    items.push({
      claim: snippet.slice(0, 160),
      citationId: `cite-${items.length + 1}`,
      excerpt: snippet.slice(0, MAX_EXCERPT_CHARS),
      url,
      ...(title ? { title } : {}),
    });
  }
}

function parseJsonObject(raw: string): Record<string, unknown> | null {
  let text = raw.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    const parsed = JSON.parse(text.slice(start, end + 1));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function sourcesBlock(evidence: EvidenceItem[]): string {
  return evidence
    .map(
      (item) =>
        `[${item.citationId}] ${item.title ? `${item.title} — ` : ''}${item.url}\nExcerpt: ${item.excerpt}`,
    )
    .join('\n\n');
}

interface CandidateClaim {
  index: number;
  text: string;
  citationIds: string[];
}

export async function quickResearch(
  brief: ResearchBrief,
  cite?: CiteRegistry,
  options?: ResearchRunOptions,
): Promise<ResearchResult> {
  return runResearch({ ...brief, mode: 'quick' }, cite, options);
}

export async function runResearch(
  brief: ResearchBrief,
  cite?: CiteRegistry,
  options: ResearchRunOptions = {},
): Promise<ResearchResult> {
  const stages: string[] = [];
  const uncertainties: string[] = [];
  const evidence: EvidenceItem[] = [];
  const seen = new Set<string>();
  const signal = options.signal;
  const emit = (stage: string) => {
    stages.push(stage);
    options.onEvent?.({ type: 'stage', stage });
  };

  throwIfAborted(signal);

  if (brief.mode === 'deep') {
    emit('planning');
    const queries = deepQueries(brief);
    throwIfAborted(signal);
    emit('searching');
    const batches = await Promise.all(queries.map((query) => search([query], signal)));
    for (const batch of batches) collectEvidence(batch, evidence, seen);
  } else {
    emit('searching');
    const results = await search(quickQueries(brief), signal);
    collectEvidence(results, evidence, seen);
  }

  throwIfAborted(signal);
  options.onEvent?.({ type: 'evidence', evidence: [...evidence] });

  const registry = cite ?? registerEvidence(evidence);

  if (evidence.length === 0) {
    uncertainties.push(
      'No usable sources were retrieved for this brief. Check the search provider or broaden the brief.',
    );
    return { stages, evidence, recommendation: '', uncertainties, complete: false };
  }

  emit('synthesizing');

  const synthesisMessages: ChatMessage[] = [
    { role: 'system', content: SYNTHESIS_SYSTEM },
    {
      role: 'user',
      content: `${briefLine(brief)}\n\nSources:\n${sourcesBlock(evidence)}\n\nReturn the JSON now.`,
    },
  ];
  const synthesisRaw = await chat(synthesisMessages, {
    maxTokens: 2500,
    json: true,
    timeoutMs: 45_000,
    signal,
  });
  const parsed = parseJsonObject(synthesisRaw);

  if (!parsed || !Array.isArray(parsed.claims)) {
    uncertainties.push('The synthesis model did not return a valid structured response.');
    return { stages, evidence, recommendation: '', uncertainties, complete: false };
  }

  if (Array.isArray(parsed.uncertainties)) {
    for (const item of parsed.uncertainties) {
      if (typeof item === 'string' && item.trim()) uncertainties.push(item.trim().slice(0, 300));
    }
  }

  // Drop any citation the model invented or any claim left without a registered source.
  const candidates: CandidateClaim[] = [];
  for (const rawClaim of parsed.claims.slice(0, MAX_CLAIMS)) {
    if (!rawClaim || typeof rawClaim !== 'object') continue;
    const obj = rawClaim as Record<string, unknown>;
    const text = clean(
      (typeof obj.text === 'string' ? obj.text : '').replace(
        /\[?\bcite-[\w-]+(?:\s*,\s*cite-[\w-]+)*\]?/gi,
        '',
      ),
    ).slice(0, 500);
    if (!text) continue;

    const ids = Array.isArray(obj.citationIds)
      ? obj.citationIds.filter((id): id is string => typeof id === 'string')
      : [];
    const valid: string[] = [];
    for (const id of Array.from(new Set(ids))) {
      if (registry.matchCitation(id)) valid.push(id);
      else uncertainties.push(`Unresolved citation omitted: ${id.slice(0, 60)}`);
    }
    if (valid.length === 0) {
      uncertainties.push(`Unverified claim omitted: ${text.slice(0, 160)}`);
      continue;
    }
    candidates.push({ index: candidates.length, text, citationIds: valid });
  }

  if (candidates.length === 0) {
    uncertainties.push('No cited claims were produced from the retrieved sources.');
    return { stages, evidence, recommendation: '', uncertainties, complete: false };
  }

  // Semantic review: a second model pass checks each claim against its cited excerpts.
  emit('reviewing');

  const reviewPayload = {
    claims: candidates.map((claim) => ({
      index: claim.index,
      text: claim.text,
      sources: claim.citationIds.map((id) => {
        const source = registry.matchCitation(id)!;
        return { citationId: id, url: source.url, excerpt: source.excerpt };
      }),
    })),
  };

  const reviews = new Map<number, { supported: boolean; reason: string }>();
  try {
    const reviewRaw = await chat(
      [
        { role: 'system', content: REVIEW_SYSTEM },
        {
          role: 'user',
          content: `Review these claims:\n${JSON.stringify(reviewPayload)}\n\nReturn the JSON now.`,
        },
      ],
      { maxTokens: 1600, json: true, signal },
    );
    const parsedReview = parseJsonObject(reviewRaw);
    if (parsedReview && Array.isArray(parsedReview.reviews)) {
      for (const rawReview of parsedReview.reviews) {
        if (!rawReview || typeof rawReview !== 'object') continue;
        const obj = rawReview as Record<string, unknown>;
        const index = typeof obj.index === 'number' ? obj.index : Number(obj.index);
        if (!Number.isInteger(index)) continue;
        reviews.set(index, {
          supported: obj.supported === true,
          reason: typeof obj.reason === 'string' ? clean(obj.reason).slice(0, 220) : '',
        });
      }
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'ModelUnavailableError') throw err;
    if (err instanceof Error && err.name === 'AbortError') throw err;
    // Fail closed: a report is only "reviewed" when the review actually ran.
    uncertainties.push('Claim review could not be completed; no report was produced.');
    return { stages, evidence, recommendation: '', uncertainties, complete: false };
  }

  const supportedClaims: ReviewedClaim[] = [];
  for (const candidate of candidates) {
    const review = reviews.get(candidate.index);
    if (!review) {
      uncertainties.push(`Claim review incomplete; omitted: ${candidate.text.slice(0, 160)}`);
      continue;
    }
    if (!review.supported) {
      uncertainties.push(
        `Unsupported claim omitted: ${candidate.text.slice(0, 160)}${
          review.reason ? ` — ${review.reason}` : ''
        }`,
      );
      continue;
    }
    supportedClaims.push({ text: candidate.text, citationIds: candidate.citationIds });
  }

  if (supportedClaims.length === 0) {
    uncertainties.push('No claim survived citation review; no report was produced.');
    return { stages, evidence, recommendation: '', uncertainties, complete: false };
  }

  const recommendation = supportedClaims
    .map((claim) => `${claim.text.replace(/[.\s]+$/, '')} [${claim.citationIds.join(', ')}].`)
    .join(' ');

  emit('complete');

  return {
    stages,
    evidence,
    recommendation,
    uncertainties,
    complete: true,
    claims: supportedClaims,
  };
}
