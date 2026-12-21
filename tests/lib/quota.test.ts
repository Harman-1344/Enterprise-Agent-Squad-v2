import { allow, setEnforcementAvailable } from '@/lib/quota';

test('allow fails closed when enforcement is unavailable', async () => {
  setEnforcementAvailable(false);
  const decision = await allow(undefined, 1);
  expect(decision.allowed).toBe(false);
  expect(decision.reason).toBe('quota enforcement unavailable');
  setEnforcementAvailable(true);
});

test('allow permits when enforcement is available and within limits', async () => {
  setEnforcementAvailable(true);
  const decision = await allow(undefined, 1);
  expect(decision.allowed).toBe(true);
});

test('allow decrements per-invite budget', async () => {
  setEnforcementAvailable(true);
  const first = await allow('invite-1', 10);
  expect(first.allowed).toBe(true);
  const second = await allow('invite-1', 10);
  expect(second.allowed).toBe(true);
  const over = await allow('invite-1', 1000);
  expect(over.allowed).toBe(false);
  setEnforcementAvailable(true);
});
