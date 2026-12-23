import { NextResponse } from 'next/server';
import { quickResearch } from '@/lib/research';
import { deepResearch } from '@/lib/deep';
import { isModelConfigured } from '@/lib/model';
import { allow } from '@/lib/quota';

export const dynamic = 'force-dynamic';

interface ResearchRequest {
  competitors: string[];
  market: string;
  geography?: string;
  timeframe?: string;
  mode: 'quick' | 'deep';
  sample?: boolean;
  inviteId?: string;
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
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body) ||
    !Array.isArray(body.competitors) ||
    body.competitors.length < 1 ||
    body.competitors.length > 5 ||
    !body.competitors.every((value) => text(value, 120)) ||
    !text(body.market, 500) ||
    (body.mode !== undefined && body.mode !== 'quick' && body.mode !== 'deep') ||
    (body.sample !== undefined && typeof body.sample !== 'boolean') ||
    (body.geography !== undefined && !text(body.geography, 120)) ||
    (body.timeframe !== undefined && !text(body.timeframe, 120)) ||
    (body.inviteId !== undefined && !text(body.inviteId, 200))
  ) {
    return NextResponse.json(
      { error: 'Provide 1–5 competitors and a market; check field lengths and mode.' },
      { status: 400 },
    );
  }

  const { competitors, market, mode = 'quick' } = body;

  // A public sample is static. Caller-supplied inputs must never buy provider access.
  if (body.sample === true) {
    return NextResponse.json({
      sample: true,
      stages: ['complete'],
      evidence: [],
      recommendation:
        'Illustrative sample only — not live research. Compare product scope, published pricing, and target customers before making a recommendation.',
      uncertainties: [
        'No live sources were retrieved. This sample contains no verified competitor claims.',
      ],
      complete: true,
    });
  }

  const invite = req.headers.get('x-invite-code')?.trim() || body.inviteId?.trim() || undefined;
  const estimatedCost = mode === 'deep' ? 3 : 1;
  const quota = await allow(invite, estimatedCost);
  if (!quota.allowed) {
    return NextResponse.json(
      { error: quota.reason ?? 'quota unavailable', stages: [], evidence: [], complete: false },
      { status: 403 },
    );
  }

  if (!isModelConfigured()) {
    return NextResponse.json(
      {
        error: 'Live research unavailable: no model provider is configured.',
        stages: [],
        evidence: [],
        complete: false,
      },
      { status: 503 },
    );
  }

  try {
    const result =
      mode === 'deep'
        ? await deepResearch({
            competitors,
            market,
            geography: body.geography,
            timeframe: body.timeframe,
            mode: 'deep',
          })
        : await quickResearch({
            competitors,
            market,
            geography: body.geography,
            timeframe: body.timeframe,
            mode: 'quick',
          });

    if (!result.complete) {
      return NextResponse.json(
        {
          error: 'No claim could be verified against the retrieved sources. No report was produced.',
          stages: result.stages,
          evidence: result.evidence,
          uncertainties: result.uncertainties,
          recommendation: '',
          complete: false,
        },
        { status: 422 },
      );
    }

    return NextResponse.json({ ...result, sample: false });
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'ModelUnavailableError') {
      return NextResponse.json(
        {
          error: 'Live research unavailable: no model provider is configured.',
          stages: [],
          evidence: [],
          complete: false,
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      {
        error: 'Research providers failed. No report was produced; please try again.',
        stages: [],
        evidence: [],
        complete: false,
      },
      { status: 502 },
    );
  }
}
