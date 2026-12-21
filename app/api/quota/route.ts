import { NextResponse } from 'next/server';
import { allow } from '@/lib/quota';

export const dynamic = 'force-dynamic';

interface QuotaValidateRequest {
  inviteId?: string;
}

export async function POST(req: Request): Promise<Response> {
  let body: QuotaValidateRequest;
  try {
    body = (await req.json()) as QuotaValidateRequest;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { inviteId } = body;
  const decision = await allow(inviteId, 0);
  return NextResponse.json({ valid: decision.allowed, remaining: decision.remaining });
}
