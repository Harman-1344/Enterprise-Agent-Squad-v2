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

test('streams stage updates, evidence and the final report over SSE', async () => {
  const evidence = [
    {
      claim: 'NVIDIA leads.',
      citationId: 'cite-1',
      excerpt: 'Excerpt.',
      url: 'https://example.com/a',
    },
  ];
  const sse = [
    'event: stage\ndata: {"stage":"searching"}',
    `event: evidence\ndata: ${JSON.stringify({ evidence })}`,
    'event: stage\ndata: {"stage":"synthesizing"}',
    'event: stage\ndata: {"stage":"reviewing"}',
    `event: report\ndata: ${JSON.stringify({
      complete: true,
      sample: false,
      evidence,
      recommendation: 'Grounded [cite-1].',
      uncertainties: ['Gap.'],
    })}`,
    '',
  ].join('\n\n');
  const fetcher = vi.fn().mockResolvedValue(
    new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }),
  );
  vi.stubGlobal('fetch', fetcher);
  const onEvidence = vi.fn();
  render(<ResearchRunner inputs={inputs} onEvidence={onEvidence} />);

  expect(await screen.findByText('Grounded [cite-1].')).toBeInTheDocument();
  expect(screen.getByTestId('research-stage')).toHaveAttribute('data-stage', 'complete');
  expect(onEvidence).toHaveBeenCalledWith(evidence);
  expect(screen.getByText('Gap.')).toBeInTheDocument();
  const init = fetcher.mock.calls[0][1];
  expect(init.headers.Accept).toBe('text/event-stream');
  expect(JSON.parse(init.body).stream).toBe(true);
});

test('shows a stream error event as an interrupted request', async () => {
  const sse = 'event: stage\ndata: {"stage":"searching"}\n\nevent: error\ndata: {"error":"No verified claims."}\n\n';
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(sse, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }),
    ),
  );
  render(<ResearchRunner inputs={inputs} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('No verified claims.');
  expect(screen.getByTestId('research-stage')).toHaveAttribute('data-stage', 'error');
});

test('does not mark incomplete responses complete', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ complete: false, evidence: [] }))));
  render(<ResearchRunner inputs={inputs} />);
  await waitFor(() => expect(screen.getByTestId('research-stage')).toHaveAttribute('data-stage', 'error'));
});
