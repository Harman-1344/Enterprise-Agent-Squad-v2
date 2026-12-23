import { render, screen, fireEvent } from '@testing-library/react';
import Page from '@/app/page';

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

test('choosing an agent preserves entered competitors', () => {
  render(<Page />);
  fireEvent.change(screen.getByLabelText(/competitors/i), { target: { value: 'Acme, Beacon' } });
  fireEvent.change(screen.getByLabelText(/^market$/i), { target: { value: 'Analytics' } });
  fireEvent.click(screen.getByRole('button', { name: 'Researcher', exact: true }));
  expect(screen.getByLabelText(/competitors/i)).toHaveValue('Acme, Beacon');
  expect(screen.getByLabelText(/^market$/i)).toHaveValue('Analytics');
});

test('hero sample button loads a labeled public sample', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation((_url, init) => {
    const body = JSON.parse(init.body);
    return Promise.resolve(new Response(JSON.stringify({ sample: body.sample, complete: true, evidence: [], recommendation: 'Illustrative comparison', uncertainties: ['No live sources.'] })));
  }));
  render(<Page />);
  fireEvent.click(screen.getByRole('button', { name: /see a sample/i }));
  expect(await screen.findByText('Illustrative comparison')).toBeInTheDocument();
  expect(screen.getByText(/sample — not live research/i)).toBeInTheDocument();
});
