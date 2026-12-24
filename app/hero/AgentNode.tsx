'use client';

import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html, useAnimations, useGLTF } from '@react-three/drei';
import {
  Color,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
} from 'three';
import { SkeletonUtils } from 'three-stdlib';

interface AgentNodeProps {
  role: string;
  position: [number, number, number];
  onSelect?: (role: string) => void;
  isActive?: boolean;
  paused?: boolean;
  index?: number;
}

const MODEL_URL = '/models/RobotExpressive.glb';

// RobotExpressive (CC0) is ~4.8 units tall; scale it to sit inside the scene.
const MODEL_SCALE = 0.5;
const MODEL_CENTER_Y = -1.18;

const ROLES: Record<
  string,
  { tint: string; shell: string; idle: string; active: string; yaw: number }
> = {
  Researcher: { tint: '#5eff88', shell: '#5eff88', idle: 'Idle', active: 'Wave', yaw: 0.32 },
  Analyst: { tint: '#98feb8', shell: '#34c47a', idle: 'Idle', active: 'ThumbsUp', yaw: 0 },
  Reviewer: { tint: '#ffdea6', shell: '#c8ffd9', idle: 'Idle', active: 'Yes', yaw: -0.32 },
};

class ModelBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function RobotModel({
  role,
  isActive,
  paused,
  hovered,
}: {
  role: string;
  isActive: boolean;
  paused: boolean;
  hovered: boolean;
}) {
  const root = useRef<Group>(null);
  const config = ROLES[role] ?? ROLES.Researcher;
  const { scene, animations } = useGLTF(MODEL_URL);

  // Clone the scene per agent because SkeletonUtils shares materials between
  // clones; each agent gets its own tinted copies.
  const model = useMemo(() => {
    const cloned = SkeletonUtils.clone(scene) as Group;
    cloned.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      const copies = materials.map((material) => {
        const mat = material.clone() as MeshStandardMaterial;
        if (mat.name === 'Main') {
          // Recolor the robot's original gold shells to the agent's palette.
          mat.color = new Color(config.shell);
          mat.emissive = new Color(config.tint);
          mat.emissiveIntensity = 0.08;
        } else if (mat.name === 'Grey') {
          mat.color = new Color('#9aa8a2');
        }
        return mat;
      });
      mesh.material = Array.isArray(mesh.material) ? copies : copies[0];
    });
    return cloned;
  }, [scene, config.shell, config.tint]);

  const { actions } = useAnimations(animations, root);

  // Role-specific performance when selected or hovered, idle otherwise.
  useEffect(() => {
    const wanted = isActive || hovered ? config.active : config.idle;
    const next = actions[wanted] ?? actions[config.idle];
    if (!next) return;
    next.reset().fadeIn(0.25).play();
    next.paused = paused;
    return () => {
      next.fadeOut(0.2);
    };
  }, [actions, config.active, config.idle, isActive, hovered, paused]);

  useEffect(() => {
    for (const action of Object.values(actions)) {
      if (action && action.isRunning()) action.paused = paused;
    }
  }, [actions, paused]);

  // Ramp the accent glow when active.
  useEffect(() => {
    model.traverse((obj) => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const material of materials) {
        const mat = material as MeshStandardMaterial;
        if (mat.name === 'Main') {
          mat.emissiveIntensity = isActive ? 0.45 : hovered ? 0.26 : 0.08;
        }
      }
    });
  }, [model, isActive, hovered]);

  return (
    <group ref={root} rotation={[0, config.yaw, 0]}>
      <group scale={MODEL_SCALE} position={[0, MODEL_CENTER_Y, 0]}>
        <primitive object={model} />
      </group>
    </group>
  );
}

export function AgentNode({
  role,
  position,
  onSelect,
  isActive = false,
  paused = false,
  index = 0,
}: AgentNodeProps) {
  const [hovered, setHovered] = useState(false);
  const [labelReady, setLabelReady] = useState(false);
  const floatRef = useRef<Group>(null);
  const phase = role === 'Researcher' ? 0 : role === 'Analyst' ? 1.8 : 3.6;

  useEffect(() => {
    // Mount the DOM label after the R3F scene graph is attached; drei's Html
    // portal can otherwise drop the first label under React 19 concurrent mount.
    setLabelReady(true);
  }, []);

  useFrame((state, delta) => {
    if (!floatRef.current) return;
    const dt = Math.min(delta, 0.05);
    const targetY = paused
      ? 0
      : Math.sin(state.clock.elapsedTime * 1.05 + phase) * 0.07;
    floatRef.current.position.y += (targetY - floatRef.current.position.y) * Math.min(1, dt * 6);
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect?.(role);
  };

  return (
    <group position={position}>
      <group
        ref={floatRef}
        onClick={handleClick}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = '';
        }}
      >
        {isActive && (
          <pointLight
            position={[0, 0.6, 1.2]}
            color={(ROLES[role] ?? ROLES.Researcher).tint}
            intensity={2.4}
            distance={6}
            decay={2}
          />
        )}

        <ModelBoundary>
          <Suspense fallback={null}>
            <RobotModel
              role={role}
              isActive={isActive}
              paused={paused}
              hovered={hovered}
            />
          </Suspense>
        </ModelBoundary>

        {labelReady && (
          <Html position={[0, index === 1 ? 1.8 : 1.6, 0]} center className="agent-label">
            {role}
          </Html>
        )}
      </group>
    </group>
  );
}
