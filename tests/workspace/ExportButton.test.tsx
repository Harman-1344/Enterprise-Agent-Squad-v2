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

test('escape pipes and newlines in table cells', () => {
  const md = generateResearchMarkdown([
    {
      claim: 'Claim with | pipe\nand newline',
      citationId: 'cite-1',
      excerpt: 'Excerpt',
      url: 'https://example.com/a',
    },
  ]);
  // Pipes inside cells must be escaped so they don't break the markdown table.
  expect(md).toContain('Claim with \\| pipe');
  // Newlines inside cells must be escaped as <br>.
  expect(md).toContain('pipe<br>and newline');
});

test('escape markdown brackets and parentheses in citation URLs', () => {
  const md = generateResearchMarkdown([
    {
      claim: 'Claim',
      citationId: 'cite-1',
      excerpt: 'Excerpt',
      url: 'https://example.com/a(b)c',
    },
  ]);
  // Markdown link syntax [text](url) breaks if url contains unescaped parens.
  expect(md).toContain('[Source](https://example.com/a\\(b\\)c)');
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
