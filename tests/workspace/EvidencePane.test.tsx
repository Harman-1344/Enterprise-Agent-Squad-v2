import { render, screen, fireEvent } from '@testing-library/react';
import { EvidencePane } from '@/app/workspace/EvidencePane';

const evidence = [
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

test('renders claim, excerpt, citation badge and source url for each item', () => {
  render(<EvidencePane evidence={evidence} />);
  expect(screen.getByText(/NVIDIA leads the data-center GPU market/)).toBeInTheDocument();
  expect(screen.getByText(/NVIDIA holds approximately 80%/)).toBeInTheDocument();
  expect(screen.getByText(/cite-1/)).toBeInTheDocument();
  expect(screen.getByText(/AMD is the second-largest/)).toBeInTheDocument();
});

test('clicking a citation badge calls onCitationClick with the citation id', () => {
  const onCitationClick = vi.fn();
  render(<EvidencePane evidence={evidence} onCitationClick={onCitationClick} />);
  fireEvent.click(screen.getByText(/cite-2/));
  expect(onCitationClick).toHaveBeenCalledWith('cite-2');
});
