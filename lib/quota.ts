export interface QuotaDecision {
  allowed: boolean;
  reason?: string;
  remaining?: number;
}

const DEFAULT_INVITE_BUDGET = 100;
const GLOBAL_CEILING = Number(process.env.GLOBAL_SPEND_CEILING) || 1000;

// Test-only hook to simulate the enforcement store being unreachable.
let enforcementAvailable = true;
export function setEnforcementAvailable(v: boolean) {
  enforcementAvailable = v;
}

const inviteBudgets = new Map<string, number>();
let globalSpend = 0;

function inviteBudget(inviteId: string): number {
  return inviteBudgets.get(inviteId) ?? DEFAULT_INVITE_BUDGET;
}

export async function allow(
  inviteId?: string,
  estimatedCost = 0,
): Promise<QuotaDecision> {
  // Fail closed: if the enforcement store cannot be reached, deny live research.
  if (!enforcementAvailable) {
    return { allowed: false, reason: 'quota enforcement unavailable' };
  }

  if (globalSpend + estimatedCost > GLOBAL_CEILING) {
    return { allowed: false, reason: 'global spend ceiling reached' };
  }

  if (inviteId) {
    const remaining = inviteBudget(inviteId);
    if (remaining < estimatedCost) {
      return { allowed: false, reason: 'invite budget exhausted' };
    }
    inviteBudgets.set(inviteId, remaining - estimatedCost);
  }

  globalSpend += estimatedCost;
  return {
    allowed: true,
    remaining: inviteId ? inviteBudgets.get(inviteId) : undefined,
  };
}
