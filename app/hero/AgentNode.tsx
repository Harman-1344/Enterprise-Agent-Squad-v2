'use client';

import { useState } from 'react';
import { Html } from '@react-three/drei';

interface AgentNodeProps {
  role: string;
  position: [number, number, number];
  onSelect?: (role: string) => void;
  isActive?: boolean;
}

export function AgentNode({
  role,
  position,
  onSelect,
  isActive = false,
}: AgentNodeProps) {
  const [hovered, setHovered] = useState(false);

  const handleClick = () => {
    onSelect?.(role);
  };

  return (
    <group position={position}>
      <mesh
        onClick={handleClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={isActive ? 0x00ff88 : hovered ? 0xffffff : 0x888888}
        />
      </mesh>
      <Html position={[0, 1.6, 0]} className="agent-label">
        {role}
      </Html>
    </group>
  );
}
