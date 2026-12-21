'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Group } from 'three';
import { AgentNode } from './AgentNode';
import { Button } from '@/components/ui/button';

const AGENT_ROLES = ['Researcher', 'Analyst', 'Reviewer'];

const POSITIONS: [number, number, number][] = [
  [-3, 0, 0],
  [0, 0, -4.5],
  [3, 0, 0],
];

function hasWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return !!(
      canvas.getContext('webgl') || canvas.getContext('experimental-webgl')
    );
  } catch {
    return false;
  }
}

function SceneControls({
  activeIndex,
  onAgentSelect,
  paused,
  setPaused,
}: {
  activeIndex: number;
  onAgentSelect?: (role: string) => void;
  paused: boolean;
  setPaused: (v: boolean) => void;
}) {
  const { camera } = useThree();
  const groupRef = useRef<Group>(null);

  useFrame((state) => {
    if (paused || !groupRef.current) return;
    groupRef.current.rotation.y += 0.002;
    // Slow float for each child
    groupRef.current.children.forEach((child, i) => {
      const mesh = child as unknown as { position: { y: number } };
      mesh.position.y = Math.sin(state.clock.getElapsedTime() + i) * 0.1;
    });
  });

  // Drag-to-rotate
  const lastPos = useRef({ x: 0, y: 0 });
  const onPointerDown = (e: PointerEvent) => {
    lastPos.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e: PointerEvent) => {
    if (e.buttons !== 1 || !groupRef.current) return;
    const dx = e.clientX - lastPos.current.x;
    groupRef.current.rotation.y += dx * 0.005;
    lastPos.current = { x: e.clientX, y: e.clientY };
  };

  return (
    <group ref={groupRef}>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      {AGENT_ROLES.map((role, i) => (
        <AgentNode
          key={role}
          role={role}
          position={POSITIONS[i]}
          onSelect={onAgentSelect}
          isActive={activeIndex === i}
        />
      ))}
      <Html
        style={{
          position: 'fixed',
          bottom: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        {AGENT_ROLES.map((role, i) => (
          <div
            key={role}
            className={`px-2 py-1 rounded text-[10px] uppercase tracking-wider opacity-50 ${
              activeIndex === i ? 'opacity-100 font-bold' : ''
            }`}
          >
            {role}
          </div>
        ))}
      </Html>
    </group>
  );
}

export function Carousel({
  onAgentSelect,
}: { onAgentSelect?: (role: string) => void } = {}) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(
    typeof matchMedia === 'function' &&
    matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    setWebgl(hasWebGL());
  }, []);

  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPaused(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Keyboard nav: arrows cycle, Enter/space selects
  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setActiveIndex((i) => (i + 1) % AGENT_ROLES.length);
      } else if (e.key === 'ArrowLeft') {
        setActiveIndex((i) => (i - 1 + AGENT_ROLES.length) % AGENT_ROLES.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onAgentSelect?.(AGENT_ROLES[activeIndex]);
      }
    },
    [activeIndex, onAgentSelect]
  );

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onKeyDown]);

  if (webgl === null) {
    return <div className="h-[400px] flex items-center justify-center text-muted-foreground">Loading 3D scene…</div>;
  }

  return (
    <section className="relative w-full">
      {webgl ? (
        <Canvas
          className="w-full h-[400px] shadow-2xl"
          camera={{ position: [0, 0, 6], fov: 45 }}
          onPointerDown={(e: any) => {
            // drag handled inside SceneControls via canvas events
          }}
        >
          <SceneControls
            activeIndex={activeIndex}
            onAgentSelect={onAgentSelect}
            paused={paused}
            setPaused={setPaused}
          />
        </Canvas>
      ) : null}
      <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
        {AGENT_ROLES.map((role) => (
          <Button
            key={role}
            onClick={() => onAgentSelect?.(role)}
            variant={activeIndex === AGENT_ROLES.indexOf(role) ? 'default' : 'outline'}
            aria-pressed={activeIndex === AGENT_ROLES.indexOf(role)}
          >
            {role}
          </Button>
        ))}
      </div>
      <div className="mt-4 flex gap-2 justify-center">
        <Button
          size="sm"
          onClick={() => setPaused((p) => !p)}
          variant="outline"
        >
          {paused ? 'Resume' : 'Pause'}
        </Button>
        <Button size="sm" onClick={() => setActiveIndex(0)} variant="outline">
          Reset
        </Button>
      </div>
    </section>
  );
}
