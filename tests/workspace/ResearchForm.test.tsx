import { render, screen, fireEvent } from '@testing-library/react';
import { ResearchForm } from '@/app/workspace/ResearchForm';

test('shows inline validation errors when required fields are empty', () => {
  const onSubmit = vi.fn();
  render(<ResearchForm onSubmit={onSubmit} />);
  const marketInput = screen.getByLabelText(/market/i);
  fireEvent.change(marketInput, { target: { value: 'GPU market' } });
  expect(screen.getByText(/competitors required/i)).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('submits parsed research shape on valid input', () => {
  const onSubmit = vi.fn();
  render(<ResearchForm onSubmit={onSubmit} />);
  const competitorsInput = screen.getByLabelText(/competitors/i);
  const marketInput = screen.getByLabelText(/market/i);
  fireEvent.change(competitorsInput, { target: { value: 'NVIDIA, AMD' } });
  fireEvent.change(marketInput, { target: { value: 'GPU market' } });
  fireEvent.click(screen.getByRole('button', { name: /start research/i }));
  expect(onSubmit).toHaveBeenCalledWith({
    competitors: ['NVIDIA', 'AMD'],
    market: 'GPU market',
    mode: 'quick',
  });
});
