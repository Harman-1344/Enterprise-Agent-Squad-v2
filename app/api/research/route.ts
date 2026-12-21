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

  const { competitors, market, mode = 'quick' } = body;

  if (!Array.isArray(competitors) || competitors.length === 0 || typeof market !== 'string' || !market.trim()) {
    return NextResponse.json({ error: 'competitors and market are required' }, { status: 400 });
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

  // Live research requires quota allowance; the public sample bypasses it.
  if (!body.sample) {
    const quota = await allow(undefined, 1);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: quota.reason ?? 'quota unavailable', stages: [], evidence: [], complete: false },
        { status: 403 },
      );
    }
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
