import { allow } from '@/lib/quota';

// No durable quota store is installed. An in-process counter is not enforcement.
test.each([undefined, '', 'unknown-invite'])('denies live usage for invite %j', async (invite) => {
  const decision = await allow(invite, 1);
  expect(decision.allowed).toBe(false);
  expect(decision.reason).toMatch(/unavailable/i);
});

test.each([-1, NaN, Infinity])('rejects invalid cost %j', async (cost) => {
  expect((await allow('unknown-invite', cost)).allowed).toBe(false);
});
