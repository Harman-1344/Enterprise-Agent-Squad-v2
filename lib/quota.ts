import { createHash, timingSafeEqual } from 'crypto';

export interface QuotaDecision {
  allowed: boolean;
  reason?: string;
  remaining?: number;
}

const UNAVAILABLE = 'Live research unavailable: ';

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

function safeEquals(a: string, b: string): boolean {
  const left = Buffer.from(a, 'utf8');
  const right = Buffer.from(b, 'utf8');
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

/** Configured invite digests: SHA-256 hex list and/or plaintext codes (hashed here). */
function inviteDigests(): string[] {
  const digests: string[] = [];
  const hashes = process.env.RESEARCH_INVITE_HASHES || '';
  for (const raw of hashes.split(',')) {
    const hash = raw.trim().toLowerCase();
    if (/^[0-9a-f]{64}$/.test(hash)) digests.push(hash);
  }
  const codes = process.env.RESEARCH_INVITE_CODES || '';
  for (const raw of codes.split(',')) {
    const code = raw.trim();
    if (code) digests.push(sha256(code));
  }
  return Array.from(new Set(digests));
}

function inviteTag(code: string, digests: string[]): string | null {
  const digest = sha256(code);
  let matched: string | null = null;
  for (const candidate of digests) {
    if (safeEquals(digest, candidate)) matched = candidate;
  }
  return matched ? matched.slice(0, 16) : null;
}

function storeConfig(): { url: string; token: string } | null {
  const explicitUrl = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const explicitToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();
  if (explicitUrl && explicitToken) {
    return { url: explicitUrl.replace(/\/+$/, ''), token: explicitToken };
  }
  // Vercel Marketplace integrations may prefix names (e.g. ENTERPRISE_KV_REST_API_URL).
  for (const [key, value] of Object.entries(process.env)) {
    if (!value || !/(?:^|_)KV_REST_API_URL$/.test(key)) continue;
    const tokenKey = key.replace(/KV_REST_API_URL$/, 'KV_REST_API_TOKEN');
    const token = process.env[tokenKey]?.trim();
    if (token) return { url: value.trim().replace(/\/+$/, ''), token };
  }
  return null;
}

function positiveInteger(raw: string | undefined, fallback?: number): number | null {
  if (raw === undefined || raw.trim() === '') return fallback ?? null;
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function dailyLimit(): number | null {
  return positiveInteger(process.env.RESEARCH_DAILY_LIMIT, 10);
}

function spendCeiling(): number | null {
  return positiveInteger(process.env.GLOBAL_SPEND_CEILING);
}

async function pipeline(
  store: { url: string; token: string },
  commands: (string | number)[][],
): Promise<unknown[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5_000);
  try {
    const response = await fetch(`${store.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${store.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`store status ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload)) throw new Error('store returned unexpected payload');
    for (const entry of payload) {
      if (entry && typeof entry === 'object' && 'error' in entry && entry.error) {
        throw new Error('store command failed');
      }
    }
    return payload;
  } finally {
    clearTimeout(timer);
  }
}

function counterOf(entry: unknown): number {
  const raw =
    entry && typeof entry === 'object' ? (entry as { result?: unknown }).result : undefined;
  return Number(raw);
}

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Fail-closed live-research gate.
 *
 * Requires: an invite code (short-lived/revocable via env), a persistent
 * Upstash/Vercel-KV Redis store for atomic counters, a per-invite daily credit
 * limit, and a global daily credit ceiling. Estimated cost is in abstract
 * credits (quick = 1, deep = 3), set by the API route.
 */
export async function allow(
  inviteCode?: string,
  estimatedCost = 0,
): Promise<QuotaDecision> {
  if (!Number.isFinite(estimatedCost) || estimatedCost < 0) {
    return { allowed: false, reason: 'Invalid estimated cost' };
  }

  const store = storeConfig();
  if (!store) {
    return { allowed: false, reason: `${UNAVAILABLE}persistent quota store is not configured.` };
  }

  const digests = inviteDigests();
  if (digests.length === 0) {
    return { allowed: false, reason: `${UNAVAILABLE}invite access is not configured.` };
  }

  const ceiling = spendCeiling();
  if (ceiling === null) {
    return { allowed: false, reason: `${UNAVAILABLE}global spend ceiling is not configured.` };
  }

  const limit = dailyLimit();
  if (limit === null) {
    return { allowed: false, reason: `${UNAVAILABLE}daily invite limit is not configured.` };
  }

  if (typeof inviteCode !== 'string' || inviteCode.trim() === '') {
    return { allowed: false, reason: `${UNAVAILABLE}an invite code is required.` };
  }

  const tag = inviteTag(inviteCode.trim(), digests);
  if (!tag) {
    return { allowed: false, reason: `${UNAVAILABLE}invite code is not valid.` };
  }

  const day = utcDay();
  const inviteKey = `squad:quota:${day}:invite:${tag}`;
  const globalKey = `squad:quota:${day}:global`;
  const cost = Math.ceil(estimatedCost);

  if (cost === 0) {
    try {
      const payload = await pipeline(store, [['GET', inviteKey]]);
      const used = counterOf(payload[0]);
      const remaining = Math.max(0, limit - (Number.isFinite(used) ? used : 0));
      return { allowed: true, remaining };
    } catch {
      return { allowed: false, reason: `${UNAVAILABLE}quota store request failed.` };
    }
  }

  try {
    const payload = await pipeline(store, [
      ['INCRBY', inviteKey, cost],
      ['EXPIRE', inviteKey, 172800],
      ['INCRBY', globalKey, cost],
      ['EXPIRE', globalKey, 172800],
    ]);
    const inviteUsed = counterOf(payload[0]);
    const globalUsed = counterOf(payload[2]);
    if (!Number.isFinite(inviteUsed) || !Number.isFinite(globalUsed)) {
      return { allowed: false, reason: `${UNAVAILABLE}quota store returned invalid counters.` };
    }
    if (globalUsed > ceiling) {
      return { allowed: false, reason: 'Global daily research ceiling reached. Try again tomorrow.' };
    }
    if (inviteUsed > limit) {
      return { allowed: false, reason: 'Daily research quota reached for this invite. Try again tomorrow.' };
    }
    return { allowed: true, remaining: Math.max(0, limit - inviteUsed) };
  } catch {
    return { allowed: false, reason: `${UNAVAILABLE}quota store request failed.` };
  }
}
