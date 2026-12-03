import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { buildBallTexture } from '@/lib/textures';
import { ballColorFor } from '@/theme/colors';
import type { Participant } from '@/types';

interface BallMeshProps {
  participant: Participant;
  radius: number;
  registerRef: (id: string, mesh: THREE.Mesh | null) => void;
  geometry: THREE.SphereGeometry;
}

function BallMesh({ participant, radius, registerRef, geometry }: BallMeshProps) {
  const { texture, material } = useMemo(() => {
    const color = ballColorFor(participant.number);
    const bytes = buildBallTexture(participant.number, color);
    const tex = new THREE.DataTexture(bytes, 256, 128, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.28,
      metalness: 0.12,
    });
    return { texture: tex, material: mat };
  }, [participant.number]);

  useEffect(() => {
    return () => {
      material.dispose();
      texture.dispose();
    };
  }, [material, texture]);

  return (
    <mesh
      ref={(m) => registerRef(participant.id, m)}
      geometry={geometry}
      material={material}
      scale={[radius, radius, radius]}
      castShadow
    />
  );
}

interface Props {
  participants: Participant[];
  heroBall: Participant | null;
  ballRadius: number;
  registerRef: (id: string, mesh: THREE.Mesh | null) => void;
}

export function Balls({ participants, heroBall, ballRadius, registerRef }: Props) {
  const geometry = useMemo(() => new THREE.SphereGeometry(1, 22, 16), []);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  const displayed = useMemo(() => {
    if (!heroBall) return participants;
    if (participants.some((p) => p.id === heroBall.id)) return participants;
    return [...participants, heroBall];
  }, [participants, heroBall]);

  return (
    <group>
      {displayed.map((p) => (
        <BallMesh
          key={p.id}
          participant={p}
          radius={ballRadius}
          registerRef={registerRef}
          geometry={geometry}
        />
      ))}
    </group>
  );
}
