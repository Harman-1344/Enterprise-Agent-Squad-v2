import { render, screen, fireEvent, act } from '@testing-library/react';
import { ResearchRunner } from '@/app/workspace/ResearchRunner';
import { ResearchInputs } from '@/app/workspace/ResearchForm';

const baseInputs: ResearchInputs = {
  competitors: ['NVIDIA', 'AMD'],
  market: 'GPU market',
  mode: 'quick',
};

test('starts at idle and advances searching → synthesizing → complete with stub evidence', () => {
  vi.useFakeTimers();
  const { rerender } = render(<ResearchRunner inputs={null} />);
  expect(screen.getByTestId('research-stage')).toHaveTextContent('idle');

  rerender(<ResearchRunner inputs={baseInputs} />);
  expect(screen.getByTestId('research-stage')).toHaveTextContent('searching');

  act(() => {
    vi.advanceTimersByTime(50);
  });
  expect(screen.getByTestId('research-stage')).toHaveTextContent('synthesizing');

  act(() => {
    vi.advanceTimersByTime(50);
  });
  expect(screen.getByTestId('research-stage')).toHaveTextContent('complete');
  expect(screen.getByText(/NVIDIA leads the data-center GPU market/)).toBeInTheDocument();
  vi.useRealTimers();
});

test('cancel returns to idle', () => {
  vi.useFakeTimers();
  render(<ResearchRunner inputs={baseInputs} />);
  act(() => {
    vi.advanceTimersByTime(100);
  });
  expect(screen.getByTestId('research-stage')).toHaveTextContent('complete');
  fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
  expect(screen.getByTestId('research-stage')).toHaveTextContent('idle');
  vi.useRealTimers();
});
