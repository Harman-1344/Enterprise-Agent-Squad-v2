import { NextResponse } from 'next/server';
import { search } from '@/lib/search';
import { complete } from '@/lib/model';
import { registerEvidence, EvidenceItem } from '@/lib/citations';
import { allow } from '@/lib/quota';
import { deepResearch } from '@/lib/deep';

export const dynamic = 'force-dynamic';

interface ResearchRequest {
  competitors: string[];
  market: string;
  geography?: string;
  timeframe?: string;
  mode: 'quick' | 'deep';
  sample?: boolean;
}

export async function POST(req: Request): Promise<Response> {
  let body: ResearchRequest;
  try {
    body = (await req.json()) as ResearchRequest;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const text = (value: unknown, max: number) =>
    typeof value === 'string' && value.trim().length > 0 && value.length <= max;
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      !Array.isArray(body.competitors) || body.competitors.length < 1 || body.competitors.length > 5 ||
      !body.competitors.every((value) => text(value, 120)) || !text(body.market, 500) ||
      (body.mode !== undefined && body.mode !== 'quick' && body.mode !== 'deep') ||
      (body.sample !== undefined && typeof body.sample !== 'boolean') ||
      (body.geography !== undefined && !text(body.geography, 120)) ||
      (body.timeframe !== undefined && !text(body.timeframe, 120))) {
    return NextResponse.json({ error: 'Provide 1–5 competitors and a market; check field lengths and mode.' }, { status: 400 });
  }

  const { competitors, market, mode = 'quick' } = body;

  // A public sample is static. Caller-supplied inputs must never buy provider access.
  if (body.sample === true) {
    return NextResponse.json({
      sample: true,
      stages: ['complete'],
      evidence: [],
      recommendation: 'Illustrative sample only — not live research. Compare product scope, published pricing, and target customers before making a recommendation.',
      uncertainties: ['No live sources were retrieved. This sample contains no verified competitor claims.'],
      complete: true,
    });
  }

  const quota = await allow(undefined, 1);
  if (!quota.allowed) {
    return NextResponse.json(
      { error: quota.reason ?? 'quota unavailable', stages: [], evidence: [], complete: false },
      { status: 403 },
    );
  }

  if (mode === 'deep') {
    const result = await deepResearch({
      competitors,
      market,
      geography: body.geography,
      timeframe: body.timeframe,
      mode: 'deep',
    });
    return NextResponse.json(result);
  }

  const stages: string[] = [];
  const emit = (stage: string) => stages.push(stage);
  emit('searching');

  const queries = competitors.map((c) => `${c} ${market} market share`);
  const results = await search(queries);

  emit('synthesizing');

  const evidence: EvidenceItem[] = [];
  let citationId = 0;
  for (const result of results) {
    const id = `cite-${++citationId}`;
    evidence.push({
      claim: result.snippet,
      citationId: id,
      excerpt: result.snippet,
      url: result.url,
    });
  }
  registerEvidence(evidence);

  const synthesis = await complete(
    `Summarize the competitive landscape for ${competitors.join(', ')} in the ${market} market.`,
  );

  emit('complete');

  return NextResponse.json({
    stages,
    evidence,
    recommendation: synthesis,
    uncertainties: [],
    complete: true,
  });
}
