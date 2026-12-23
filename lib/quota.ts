export interface QuotaDecision {
  allowed: boolean;
  reason?: string;
  remaining?: number;
}

export async function allow(
  _inviteId?: string,
  estimatedCost = 0,
): Promise<QuotaDecision> {
  if (!Number.isFinite(estimatedCost) || estimatedCost < 0) {
    return { allowed: false, reason: 'Invalid estimated cost' };
  }
  // ponytail: deny rather than pretend process-local counters enforce a shared budget.
  // Enable live access only after atomic, persistent invite and quota checks exist.
  return { allowed: false, reason: 'Live research unavailable: persistent quota enforcement is not configured.' };
}
