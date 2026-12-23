import { render, screen, fireEvent } from '@testing-library/react';
import { ResearchForm } from '@/app/workspace/ResearchForm';

test('shows inline validation errors when required fields are empty', () => {
  const onSubmit = vi.fn();
  render(<ResearchForm onSubmit={onSubmit} />);
  const marketInput = screen.getByLabelText(/market/i);
  fireEvent.change(marketInput, { target: { value: 'GPU market' } });
  expect(screen.getByText(/add at least one competitor/i)).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

test('validation uses the current field value', () => {
  render(<ResearchForm onSubmit={vi.fn()} />);
  fireEvent.change(screen.getByLabelText(/market/i), { target: { value: 'Analytics' } });
  fireEvent.change(screen.getByLabelText(/competitors/i), { target: { value: 'Acme' } });
  expect(screen.queryByText(/add at least one competitor/i)).not.toBeInTheDocument();
});

test('changing mode never submits the form', () => {
  const onSubmit = vi.fn();
  render(<ResearchForm onSubmit={onSubmit} />);
  fireEvent.change(screen.getByLabelText(/competitors/i), { target: { value: 'Acme' } });
  fireEvent.change(screen.getByLabelText(/market/i), { target: { value: 'Analytics' } });
  fireEvent.click(screen.getByRole('radio', { name: /deep/i }));
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.getByRole('radio', { name: /deep/i })).toBeChecked();
});

test('submits parsed research shape on valid input', () => {
  const onSubmit = vi.fn();
  render(<ResearchForm onSubmit={onSubmit} />);
  const competitorsInput = screen.getByLabelText(/competitors/i);
  const marketInput = screen.getByLabelText(/market/i);
  fireEvent.change(competitorsInput, { target: { value: 'NVIDIA, AMD' } });
  fireEvent.change(marketInput, { target: { value: 'GPU market' } });
  fireEvent.click(screen.getByRole('button', { name: /run research/i }));
  expect(onSubmit).toHaveBeenCalledWith({
    competitors: ['NVIDIA', 'AMD'],
    market: 'GPU market',
    mode: 'quick',
  });
});
