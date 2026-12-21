import { complete } from '@/lib/model';

test('complete returns a string without a provider key', async () => {
  const result = await complete('Summarize the GPU market.');
  expect(typeof result).toBe('string');
  expect(result.length).toBeGreaterThan(0);
});

test('complete accepts an explicit model option', async () => {
  const result = await complete('Summarize the GPU market.', { model: 'other-model' });
  expect(typeof result).toBe('string');
});
