import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { applyProps } from '@react-three/fiber';
import { Group } from 'three';
import { AgentNode } from '@/app/hero/AgentNode';

vi.mock('@react-three/fiber', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@react-three/fiber')>();
  return { ...actual, useFrame: vi.fn() };
});

vi.mock('@react-three/drei', () => ({
  // Html consumes its DOM options but forwards remaining props to a Three group.
  // Use Fiber's real property handling here, not DOM rendering of those props.
  Html: ({ children, className, ...groupProps }: any) => {
    applyProps(new Group(), groupProps);
    return <div className={className}>{children}</div>;
  },
  // The 3D model is loaded client-side only; keep this test focused on labels.
  useGLTF: () => ({ scene: { traverse: () => {} }, animations: [] }),
  useAnimations: () => ({ actions: {}, names: [], clips: [], mixer: {} }),
}));

describe('AgentNode labels', () => {
  it('renders the visible role without forwarding DOM ARIA props to Three', async () => {
    expect(() => render(<AgentNode role="Researcher" position={[0, 0, 0]} />)).not.toThrow();
    expect(await screen.findByText('Researcher')).toBeInTheDocument();
    expect(document.querySelector('.agent-label')).not.toBeNull();
  });
});
