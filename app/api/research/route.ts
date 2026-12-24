import { NextResponse } from 'next/server';
import { quickResearch, type ResearchEvent } from '@/lib/research';
import { deepResearch } from '@/lib/deep';
import { isModelConfigured } from '@/lib/model';
import { allow } from '@/lib/quota';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface ResearchRequest {
  competitors: string[];
  market: string;
  geography?: string;
  timeframe?: string;
  mode: 'quick' | 'deep';
  sample?: boolean;
  stream?: boolean;
  inviteId?: string;
}

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream; charset=utf-8',
  'Cache-Control': 'no-cache, no-transform',
  Connection: 'keep-alive',
  'X-Accel-Buffering': 'no',
};

function errorBody(error: string, extra: Record<string, unknown> = {}) {
  return { error, stages: [], evidence: [], complete: false, ...extra };
}

function failure(err: unknown): { status: number; body: Record<string, unknown> } {
  const name = err instanceof Error ? err.name : '';
  if (name === 'ModelUnavailableError') {
    return {
      status: 503,
      body: errorBody('Live research unavailable: no model provider is configured.'),
    };
  }
  return {
    status: 502,
    body: errorBody('Research providers failed. No report was produced; please try again.'),
  };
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
    (body.stream !== undefined && typeof body.stream !== 'boolean') ||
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

  const brief = {
    competitors,
    market,
    geography: body.geography,
    timeframe: body.timeframe,
    mode,
  };

  const wantsStream =
    body.stream === true || (req.headers.get('accept') || '').includes('text/event-stream');

  if (!wantsStream) {
    try {
      const result =
        mode === 'deep' ? await deepResearch(brief) : await quickResearch(brief);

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
      const { status, body: errBody } = failure(err);
      return NextResponse.json(errBody, { status });
    }
  }

  const abort = new AbortController();
  const onReqAbort = () => abort.abort();
  if (req.signal.aborted) abort.abort();
  else req.signal.addEventListener('abort', onReqAbort, { once: true });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          closed = true;
        }
      };
      const onEvent = (event: ResearchEvent) => {
        if (event.type === 'stage') send('stage', { stage: event.stage });
        else send('evidence', { evidence: event.evidence });
      };

      try {
        const result =
          mode === 'deep'
            ? await deepResearch(brief, undefined, { signal: abort.signal, onEvent })
            : await quickResearch(brief, undefined, { signal: abort.signal, onEvent });

        if (abort.signal.aborted) return;

        if (!result.complete) {
          send('error', {
            error: 'No claim could be verified against the retrieved sources. No report was produced.',
            complete: false,
            stages: result.stages,
            evidence: result.evidence,
            uncertainties: result.uncertainties,
            recommendation: '',
          });
          return;
        }

        send('report', { ...result, sample: false });
      } catch (err) {
        if (abort.signal.aborted) return;
        send('error', failure(err).body);
      } finally {
        req.signal.removeEventListener('abort', onReqAbort);
        if (!closed) {
          try {
            controller.close();
          } catch {
            // Stream already closed by client cancellation.
          }
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, { headers: SSE_HEADERS });
}
