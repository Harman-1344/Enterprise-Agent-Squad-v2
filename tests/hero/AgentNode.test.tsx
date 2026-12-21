import { render, screen, fireEvent } from '@testing-library/react';
import { Carousel } from '@/app/hero/Carousel';

test('Carousel renders three agent buttons', () => {
  render(<Carousel />);
  expect(screen.getByRole('button', { name: 'Researcher' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Analyst' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reviewer' })).toBeInTheDocument();
});

test('Carousel button click calls onAgentSelect with the agent role', () => {
  const onAgentSelect = vi.fn();
  render(<Carousel onAgentSelect={onAgentSelect} />);
  fireEvent.click(screen.getByRole('button', { name: 'Researcher' }));
  expect(onAgentSelect).toHaveBeenCalledWith('Researcher');
});
