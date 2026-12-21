import { render, screen } from '@testing-library/react';
import { Button } from '@/components/ui/button';

test('renders label and is a button', () => {
  render(<Button>Research</Button>);
  expect(screen.getByRole('button', { name: 'Research' })).toBeInTheDocument();
});
