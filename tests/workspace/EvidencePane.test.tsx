import { render, screen, fireEvent } from '@testing-library/react';
import { EvidencePane } from '@/app/workspace/EvidencePane';

const safeEvidence = [
  {
    claim: 'NVIDIA leads the data-center GPU market.',
    citationId: 'cite-1',
    excerpt: 'NVIDIA holds approximately 80% of the data-center GPU market.',
    url: 'https://example.com/nvidia-market-share',
  },
  {
    claim: 'AMD is the second-largest discrete GPU vendor.',
    citationId: 'cite-2',
    excerpt: "AMD's Radeon Instinct targets AI and HPC workloads.",
    url: 'https://example.com/amd-gpu',
  },
];

const unsafeEvidence = [
  {
    claim: 'Claim with unsafe source.',
    citationId: 'cite-3',
    excerpt: 'Source is not clickable.',
    url: 'javascript:alert(1)',
  },
  {
    claim: 'Claim with ftp source.',
    citationId: 'cite-4',
    excerpt: 'Source is not clickable.',
    url: 'ftp://example.com/file',
  },
  {
    claim: 'Claim with relative source.',
    citationId: 'cite-5',
    excerpt: 'Source is not clickable.',
    url: '/relative/path',
  },
  {
    claim: 'Claim with empty source.',
    citationId: 'cite-6',
    excerpt: 'Source is not clickable.',
    url: '',
  },
];

test('renders claim, excerpt, citation badge and source url for each item', () => {
  render(<EvidencePane evidence={safeEvidence} />);
  expect(screen.getByText(/NVIDIA leads the data-center GPU market/)).toBeInTheDocument();
  expect(screen.getByText(/NVIDIA holds approximately 80%/)).toBeInTheDocument();
  expect(screen.getByText(/cite-1/)).toBeInTheDocument();
  expect(screen.getByText(/AMD is the second-largest/)).toBeInTheDocument();
});

test('clicking a citation badge calls onCitationClick with the citation id', () => {
  const onCitationClick = vi.fn();
  render(<EvidencePane evidence={safeEvidence} onCitationClick={onCitationClick} />);
  fireEvent.click(screen.getByText(/cite-2/));
  expect(onCitationClick).toHaveBeenCalledWith('cite-2');
});

test('citation badge is a keyboard-accessible button', () => {
  render(<EvidencePane evidence={safeEvidence} />);
  const badge = screen.getAllByRole('button', { name: /cite-/ })[0];
  expect(badge).toHaveAttribute('type', 'button');
});

test('clicking a citation badge focuses the excerpt', () => {
  render(<EvidencePane evidence={safeEvidence} />);
  const badge = screen.getAllByRole('button', { name: /cite-/ })[0];
  const excerpt = screen.getByText(/NVIDIA holds approximately 80%/);
  fireEvent.click(badge);
  expect(document.activeElement).toBe(excerpt);
});

test('safe https URL renders as a clickable Source link', () => {
  render(<EvidencePane evidence={safeEvidence} />);
  const link = screen.getAllByRole('link', { name: 'Source' })[0];
  expect(link).toHaveAttribute('href', 'https://example.com/nvidia-market-share');
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});

test.each(unsafeEvidence)(
  'does not render Source link for unsafe URL: $url',
  ({ claim, citationId, excerpt, url }) => {
    render(<EvidencePane evidence={[{ claim, citationId, excerpt, url }]} />);
    expect(screen.getByText(citationId)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Source' })).not.toBeInTheDocument();
  }
);
