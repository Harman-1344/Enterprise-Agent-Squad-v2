'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MutableRefObject,
} from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { AgentNode } from './AgentNode';
import { Button } from '@/components/ui/button';

export const AGENT_ROLES = ['Researcher', 'Analyst', 'Reviewer'];

const POSITIONS: [number, number, number][] = [
  [-2.75, 0, 0],
  [0, 0.1, -0.9],
  [2.75, 0, 0],
];

export function applyDragRotation(current: number, deltaX: number): number {
  return current + deltaX * 0.008;
}

function hasWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
  } catch {
    return false;
  }
}

export interface SceneControlsRef {
  resetRotation: () => void;
  getRotation: () => number;
}

interface SceneControlsProps {
  activeIndex: number;
  onAgentSelect?: (role: string) => void;
  paused: boolean;
  draggingRef: MutableRefObject<boolean>;
  targetRotationRef: MutableRefObject<number>;
}

const SceneControls = forwardRef<SceneControlsRef, SceneControlsProps>(
  ({ activeIndex, onAgentSelect, paused, draggingRef, targetRotationRef }, ref) => {
    const groupRef = useRef<Group | null>(null);
    const currentRef = useRef(0);

    useImperativeHandle(ref, () => ({
      resetRotation: () => {
        targetRotationRef.current = 0;
        currentRef.current = 0;
        groupRef.current?.rotation.set(0, 0, 0);
      },
      getRotation: () => currentRef.current,
    }));

    useFrame((state, delta) => {
      const dt = Math.min(delta, 0.05);
      // Idle motion sways within a small arc so the three agents never stack.
      // Dragging takes over rotation directly; values are clamped to the same arc.
      if (!paused && !draggingRef.current) {
        const sway = Math.sin(state.clock.elapsedTime * 0.42) * 0.28;
        targetRotationRef.current = MathUtils.damp(
          targetRotationRef.current,
          sway,
          4,
          dt
        );
      }
      targetRotationRef.current = Math.max(-0.42, Math.min(0.42, targetRotationRef.current));
      currentRef.current = MathUtils.damp(
        currentRef.current,
        targetRotationRef.current,
        8,
        dt
      );
      const group = groupRef.current;
      if (!group) return;
      group.rotation.y = currentRef.current;
      group.rotation.x = paused ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.035;
      group.rotation.z = paused ? 0 : Math.cos(state.clock.elapsedTime * 0.28) * 0.012;
    });

    return (
      <group ref={groupRef}>
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 6, 8]} intensity={1.8} color="#d8ffe4" />
        <pointLight position={[-6, -2, 4]} intensity={26} distance={20} decay={2} color="#65f292" />
        <pointLight position={[6, 1, 3]} intensity={14} distance={16} decay={2} color="#98feb8" />
        {AGENT_ROLES.map((role, index) => (
          <AgentNode
            key={role}
            role={role}
            position={POSITIONS[index]}
            onSelect={onAgentSelect}
            isActive={activeIndex === index}
            paused={paused}
            index={index}
          />
        ))}
      </group>
    );
  }
);
SceneControls.displayName = 'SceneControls';

export function Carousel({
  onAgentSelect,
}: { onAgentSelect?: (role: string) => void } = {}) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() => {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [paused, setPaused] = useState(reducedMotion);
  const [userOverrode, setUserOverrode] = useState(false);
  const sceneRef = useRef<SceneControlsRef>(null);
  const targetRotationRef = useRef(0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const pointerIdRef = useRef<number | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const isNarrow = viewportWidth > 0 && viewportWidth < 640;

  useEffect(() => {
    setWebgl(hasWebGL());
    const update = () => setViewportWidth(window.innerWidth);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
      if (!userOverrode) setPaused(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [userOverrode]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
    };
  }, []);

  const handleSelect = useCallback(
    (role: string) => {
      const index = AGENT_ROLES.indexOf(role);
      if (index >= 0) setActiveIndex(index);
      onAgentSelect?.(role);
    },
    [onAgentSelect]
  );

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    draggingRef.current = true;
    pointerIdRef.current = event.pointerId;
    lastXRef.current = event.clientX;
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId);
    } catch {
      // Pointer capture can fail for synthetic or already-released pointers.
    }
  }, []);

  const onPointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || event.pointerId !== pointerIdRef.current) return;
    const deltaX = event.clientX - lastXRef.current;
    lastXRef.current = event.clientX;
    targetRotationRef.current = Math.max(
      -0.42,
      Math.min(0.42, applyDragRotation(targetRotationRef.current, deltaX))
    );
  }, []);

  const endDrag = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointerIdRef.current) return;
    draggingRef.current = false;
    pointerIdRef.current = null;
    try {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    } catch {
      // Pointer was already released or never captured.
    }
  }, []);

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (event.target !== event.currentTarget) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % AGENT_ROLES.length);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + AGENT_ROLES.length) % AGENT_ROLES.length);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        handleSelect(AGENT_ROLES[activeIndex]);
      }
    },
    [activeIndex, handleSelect]
  );

  const togglePause = () => {
    setUserOverrode(true);
    setPaused((value) => !value);
  };

  const handleReset = useCallback(() => {
    sceneRef.current?.resetRotation();
    targetRotationRef.current = 0;
    setActiveIndex(0);
  }, []);

  return (
    <section
      data-testid="carousel-root"
      className="relative w-full overflow-hidden"
      aria-label="Interactive agent carousel"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#0b0d17] to-transparent" />

      {webgl === null ? (
        <div className="h-[400px] flex items-center justify-center text-muted-foreground">
          Preparing 3D scene…
        </div>
      ) : webgl === false ? (
        <div className="h-[400px] flex items-center justify-center px-6 text-center text-muted-foreground">
          3D scene unavailable in this browser. Use the agent buttons below.
        </div>
      ) : (
        <div
          tabIndex={0}
          role="group"
          aria-roledescription="3D carousel"
          aria-label="Drag to orbit the agent squad, or use arrow keys"
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="carousel-focus-wrapper relative h-[400px] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[460px]"
          style={{ height: 400 }}
        >
          <Canvas
            className="!h-full !w-full"
            dpr={[1, 1.75]}
            camera={{ position: [0, 0.45, isNarrow ? 12.5 : 7.6], fov: isNarrow ? 44 : 38 }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          >
            <SceneControls
              ref={sceneRef}
              activeIndex={activeIndex}
              onAgentSelect={handleSelect}
              paused={paused}
              draggingRef={draggingRef}
              targetRotationRef={targetRotationRef}
            />
          </Canvas>
        </div>
      )}

      <div className="relative z-10 mt-2 flex flex-wrap items-center justify-center gap-2 px-4">
        {AGENT_ROLES.map((role, index) => {
          const active = activeIndex === index;
          return (
            <Button
              key={role}
              type="button"
              onClick={() => handleSelect(role)}
              variant="ghost"
              aria-pressed={active}
              className={`h-11 rounded-full px-5 text-[13px] tracking-wide transition-all duration-300 ${
                active
                  ? 'bg-[#65f292] text-[#061217] hover:bg-[#98feb8]'
                  : 'border border-[#65f292]/25 bg-[#061217]/70 text-[#c8ffd9]/85 hover:border-[#65f292]/60 hover:bg-[#65f292]/10 hover:text-[#e7ffed]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  index === 0 ? 'bg-[#65f292]' : index === 1 ? 'bg-[#98feb8]' : 'bg-[#ffdea6]'
                }`}
                aria-hidden="true"
              />
              {role}
            </Button>
          );
        })}
      </div>

      <div className="relative z-10 mt-3 flex items-center justify-center gap-2">
        <Button
          size="sm"
          type="button"
          onClick={togglePause}
          variant="ghost"
          aria-pressed={paused}
          className="h-9 rounded-full border border-[#65f292]/20 bg-[#061217]/70 px-4 font-mono-ui text-[11px] text-[#c8ffd9]/85 hover:bg-[#65f292]/10 hover:text-[#e7ffed]"
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          {paused ? 'Resume' : 'Pause'}
        </Button>
        <Button
          size="sm"
          type="button"
          onClick={handleReset}
          variant="ghost"
          className="h-9 rounded-full border border-[#65f292]/20 bg-[#061217]/70 px-4 font-mono-ui text-[11px] text-[#c8ffd9]/85 hover:bg-[#65f292]/10 hover:text-[#e7ffed]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </Button>
      </div>
    </section>
  );
}
