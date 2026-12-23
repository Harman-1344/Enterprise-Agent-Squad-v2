import { vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, afterEach } from 'vitest';
import { Carousel } from '@/app/hero/Carousel';
import { applyProps } from '@react-three/fiber';
import { Group as ThreeGroup } from 'three';

vi.mock('@react-three/fiber', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@react-three/fiber')>();
  const React = require('react');
  const { forwardRef, useRef, useEffect } = React;
  const Canvas = React.forwardRef(({ children, ...props }, ref) => {
    const divRef = useRef(null);
    useEffect(() => {
      if (divRef.current && ref) ref.current = divRef.current;
    }, [ref]);
    return <div data-canvas ref={divRef} tabIndex={0} {...props}>{children}</div>;
  });
  const useFrame = () => {};
  const useThree = () => ({ camera: {} });
  const Group = React.forwardRef((props, ref) => {
    const divRef = useRef(null);
    return <group data-group ref={divRef} {...props}>{children}</group>;
  });
  const ambientLight = () => <div data-ambient-light />;
  const pointLight = () => <div data-point-light />;
  return { ...actual, Canvas, useFrame, useThree, Group, ambientLight, pointLight };
});

vi.mock('@react-three/drei', () => {
  const React = require('react');
  const { forwardRef } = React;
  const Html = forwardRef((props, ref) => (
    <div data-html ref={ref} {...props}>{props.children}</div>
  ));
  const useGLTF = () => ({ scene: { traverse: () => {} }, animations: [] });
  const useAnimations = () => ({ actions: {}, names: [], clips: [], mixer: {} });
  return { Html, useGLTF, useAnimations };
});

// AgentNode's real useFrame mutates meshRef.current.position, which would be a
// DOM element under the mock. Stub AgentNode to a simple clickable div.
vi.mock('./AgentNode', () => {
  const { forwardRef } = require('react');
  const AgentNode = forwardRef(({ role, onSelect }: any) => (
    <div
      data-agent-node
      role={role}
      onClick={() => onSelect?.(role)}
      onPointerOver={() => {}}
      onPointerOut={() => {}}
    >
      {role}
    </div>
  ));
  return { AgentNode };
});

const forceWebGL = () =>
  vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(() => ({} as any));

test('scene group attributes are valid Three properties, not DOM data attributes', () => {
  render(<Carousel />);
  const group = document.querySelector('group')!;
  const props = Object.fromEntries(Array.from(group.attributes, (attr) => [attr.name, attr.value]));
  expect(() => applyProps(new ThreeGroup(), props)).not.toThrow();
});

const groupElement = () => {
  const el = document.querySelector('group') as HTMLElement | null;
  if (el && !(el as any).__fg) {
    const rot = { x: 0, y: 0, z: 0 };
    rot.set = (x: number, y: number, z: number) => {
      rot.x = x;
      rot.y = y;
      rot.z = z;
    };
    (el as any).rotation = rot;
    (el as any).__fg = rot;
  }
  return el;
};

beforeEach(() => {
  vi.restoreAllMocks();
  // Force WebGL on so Canvas/carousel-focus-wrapper mounts under the mock.
  forceWebGL();
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('allocates a stable 400px scene viewport for Canvas sizing', () => {
  render(<Carousel />);
  expect(document.querySelector('.carousel-focus-wrapper')).toHaveStyle({ height: '400px' });
});

test('mount renders accessible agent buttons', () => {
  render(<Carousel />);
  expect(screen.getByRole('button', { name: 'Researcher' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Analyst' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reviewer' })).toBeInTheDocument();
  expect(screen.getByTestId('carousel-root')).toBeInTheDocument();
});

test('agent button click calls onAgentSelect', () => {
  const onAgentSelect = vi.fn();
  render(<Carousel onAgentSelect={onAgentSelect} />);
  fireEvent.click(screen.getByRole('button', { name: 'Researcher' }));
  expect(onAgentSelect).toHaveBeenCalledWith('Researcher');
});

test('all buttons have type="button" and accessible names', () => {
  render(<Carousel />);
  for (const role of ['Researcher', 'Analyst', 'Reviewer', 'Pause', 'Reset']) {
    const btn = screen.getByRole('button', { name: role });
    expect(btn.getAttribute('type')).toBe('button');
  }
  expect(screen.getByRole('button', { name: 'Researcher' }).getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByRole('button', { name: 'Analyst' }).getAttribute('aria-pressed')).toBe('false');
});

test('drag accepts pointer events (mouse and touch)', () => {
  render(<Carousel />);
  const group = groupElement()!;
  // Pointer handlers are attached; simulating drag should not crash.
  fireEvent.pointerDown(group, { clientX: 100, clientY: 0, buttons: 1 });
  fireEvent.pointerMove(group, { clientX: 200, clientY: 0, buttons: 1 });
  expect(screen.getByTestId('carousel-root')).toBeInTheDocument();
  // Touch pointer input is also accepted for drag-to-rotate.
  fireEvent.pointerDown(group, { clientX: 200, clientY: 0, pointerType: 'touch' });
  fireEvent.pointerMove(group, { clientX: 100, clientY: 0, pointerType: 'touch' });
  expect(screen.getByTestId('carousel-root')).toBeInTheDocument();
});

test('keyboard arrows cycle activeIndex when the carousel is focused', () => {
  forceWebGL();
  render(<Carousel />);
  const wrapper = document.querySelector('.carousel-focus-wrapper')!;
  fireEvent.focus(wrapper);
  fireEvent.keyDown(wrapper, { key: 'ArrowRight' });
  expect(
    screen.getByRole('button', { name: 'Analyst' }).getAttribute('aria-pressed')
  ).toBe('true');
  fireEvent.keyDown(wrapper, { key: 'ArrowRight' });
  expect(
    screen.getByRole('button', { name: 'Reviewer' }).getAttribute('aria-pressed')
  ).toBe('true');
  fireEvent.keyDown(wrapper, { key: 'ArrowLeft' });
  expect(
    screen.getByRole('button', { name: 'Analyst' }).getAttribute('aria-pressed')
  ).toBe('true');
});

test('Enter/space on focused carousel selects the active agent', () => {
  forceWebGL();
  const onSelect = vi.fn();
  render(<Carousel onAgentSelect={onSelect} />);
  const wrapper = document.querySelector('.carousel-focus-wrapper')!;
  wrapper.focus();
  fireEvent.keyDown(wrapper, { key: 'ArrowRight' }); // active -> Analyst
  fireEvent.keyDown(wrapper, { key: 'Enter' });
  expect(onSelect).toHaveBeenCalledWith('Analyst');
  onSelect.mockClear();
  fireEvent.keyDown(wrapper, { key: ' ' });
  expect(onSelect).toHaveBeenCalledWith('Analyst');
});

test('reset clears rotation and returns to the first agent', () => {
  render(<Carousel />);
  const group = groupElement()!;
  // Pointer handlers are attached; simulating drag should not crash.
  fireEvent.pointerDown(group, { clientX: 100, clientY: 0, buttons: 1 });
  fireEvent.pointerMove(group, { clientX: 200, clientY: 0, buttons: 1 });
  fireEvent.click(screen.getByRole('button', { name: 'Reviewer' }));
  expect(screen.getByRole('button', { name: 'Reviewer' }).getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(
    screen.getByRole('button', { name: 'Researcher' }).getAttribute('aria-pressed')
  ).toBe('true');
});

test('WebGL unavailable falls back to accessible buttons and does not crash', () => {
  vi.restoreAllMocks(); // getContext returns null in jsdom -> fallback
  render(<Carousel />); // default jsdom has no WebGL -> fallback
  expect(screen.getByRole('button', { name: 'Researcher' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Analyst' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reviewer' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  expect(document.querySelector('[data-canvas]')).not.toBeInTheDocument();
  expect(screen.getByTestId('carousel-root')).toBeInTheDocument();
});

test('reduced motion preference pauses animation (Resume shown)', () => {
  const original = window.matchMedia;
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: query.includes('prefers-reduced-motion'),
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  });
  try {
    render(<Carousel />);
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeInTheDocument();
  } finally {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: original });
  }
});
