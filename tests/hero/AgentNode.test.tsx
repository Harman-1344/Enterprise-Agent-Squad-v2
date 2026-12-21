import { render, screen, fireEvent } from '@testing-library/react';
import { Carousel } from '@/app/hero/Carousel';

test('Carousel renders three agent buttons', () => {
  render(<Carousel />);
  expect(screen.getByRole('button', { name: 'Researcher' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Analyst' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reviewer' })).toBeInTheDocument();
});

test('Carousel button click calls onSelect with the agent role', () => {
  const onSelect = vi.fn();
  render(<Carousel onSelect={onSelect} />);
  fireEvent.click(screen.getByRole('button', { name: 'Researcher' }));
  expect(onSelect).toHaveBeenCalledWith('Researcher');
});
