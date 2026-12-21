import { render, screen, fireEvent } from '@testing-library/react';
import { ExportButton, generateResearchMarkdown } from '@/app/workspace/ExportButton';

const evidence = [
  {
    claim: 'NVIDIA leads the data-center GPU market.',
    citationId: 'cite-1',
    excerpt: 'NVIDIA holds approximately 80% of the data-center GPU market.',
    url: 'https://example.com/nvidia-market-share',
  },
];

test('generateResearchMarkdown includes the report title and evidence', () => {
  const markdown = generateResearchMarkdown(evidence);
  expect(markdown).toContain('# Research Report');
  expect(markdown).toContain('NVIDIA leads the data-center GPU market');
  expect(markdown).toContain('cite-1');
  expect(markdown).toContain('https://example.com/nvidia-market-share');
});

test('export button creates a Blob download and clicks the anchor', () => {
  const createObjectURL = vi.fn(() => 'blob:mock-url');
  const revokeObjectURL = vi.fn();
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click');

  try {
    render(<ExportButton evidence={evidence} />);
    fireEvent.click(screen.getByRole('button', { name: /export/i }));
    expect(createObjectURL).toHaveBeenCalled();
    const blob = createObjectURL.mock.calls[0][0];
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('text/markdown');
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  } finally {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    click.mockRestore();
  }
});
