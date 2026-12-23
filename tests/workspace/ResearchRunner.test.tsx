import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { ResearchRunner } from '@/app/workspace/ResearchRunner';
import { ResearchInputs } from '@/app/workspace/ResearchForm';

const inputs: ResearchInputs = { competitors: ['Acme'], market: 'Analytics', mode: 'quick' };
afterEach(() => vi.unstubAllGlobals());

test('shows server denial rather than fabricated completed research', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Live access unavailable', complete: false }), { status: 403 })));
  render(<ResearchRunner inputs={inputs} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Live access unavailable');
  expect(screen.getByTestId('research-stage')).toHaveAttribute('data-stage', 'error');
  expect(screen.queryByText(/80%/)).not.toBeInTheDocument();
});

test('displays returned recommendation and clearly labels sample responses', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ sample: true, complete: true, evidence: [], recommendation: 'Illustrative comparison', uncertainties: ['No live sources.'] }))));
  render(<ResearchRunner inputs={inputs} />);
  expect(await screen.findByText('Illustrative comparison')).toBeInTheDocument();
  expect(screen.getByText(/sample — not live research/i)).toBeInTheDocument();
  expect(screen.getByText('No live sources.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
});

test('cancel aborts the request and ignores a late response', async () => {
  let finish!: (response: Response) => void;
  const fetcher = vi.fn().mockImplementation(() => new Promise<Response>((resolve) => { finish = resolve; }));
  vi.stubGlobal('fetch', fetcher);
  render(<ResearchRunner inputs={inputs} />);
  fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
  expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true);
  await act(async () => finish(new Response(JSON.stringify({ complete: true, evidence: [], recommendation: 'Stale result' }))));
  expect(screen.getByTestId('research-stage')).toHaveAttribute('data-stage', 'idle');
  expect(screen.queryByText('Stale result')).not.toBeInTheDocument();
});

test('unmount aborts an in-flight request', () => {
  const fetcher = vi.fn().mockImplementation(() => new Promise(() => {}));
  vi.stubGlobal('fetch', fetcher);
  const { unmount } = render(<ResearchRunner inputs={inputs} />);
  unmount();
  expect(fetcher.mock.calls[0][1].signal.aborted).toBe(true);
});

test('does not mark incomplete responses complete', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ complete: false, evidence: [] }))));
  render(<ResearchRunner inputs={inputs} />);
  await waitFor(() => expect(screen.getByTestId('research-stage')).toHaveAttribute('data-stage', 'error'));
});
