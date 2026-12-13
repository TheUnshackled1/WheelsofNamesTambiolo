import { useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ballRadiusFor, defaultDrumConfig, stepDrum, syncBodies, type Body } from '@/lib/drumPhysics';
import { playBallClack, playDoorLatch } from '@/lib/sound';
import { easeOutBack } from '@/lib/spinMath';
import { colors } from '@/theme/colors';
import type { Participant } from '@/types';
import { Balls } from './Balls';
import { CanvasWrapper } from './CanvasWrapper';
import { TambioloDrum } from './TambioloDrum';
import type { SpinPhase, SpinRuntime } from './useSpinController';

interface SceneInnerProps {
  participants: Participant[];
  heroBall: Participant | null;
  stepSpin: (dt: number) => SpinRuntime;
  orbitRef: React.MutableRefObject<{ yaw: number; pitch: number; dragging: boolean }>;
}

const FIXED_DT = 1 / 120;
const TARGET = new THREE.Vector3(0, -0.35, 0);

function SceneInner({ participants, heroBall, stepSpin, orbitRef }: SceneInnerProps) {
  const { camera, size } = useThree();
  const drumGroupRef = useRef<THREE.Group | null>(null);
  const doorGroupRef = useRef<THREE.Group | null>(null);
  const meshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const bodiesRef = useRef<Body[]>([]);
  const accumRef = useRef(0);
  const settleTimerRef = useRef(2.0);
  const wasSpinningRef = useRef(false);
  const lastPhaseRef = useRef<SpinPhase>('idle');
  const lastSoundAngleRef = useRef(0);
  const ejectOriginRef = useRef<{ id: string; x: number; y: number; z: number } | null>(null);

  const ballRadius = useMemo(() => ballRadiusFor(participants.length), [participants.length]);
  const cfg = useMemo(() => ({ ...defaultDrumConfig, ballRadius }), [ballRadius]);

  useEffect(() => {
    const ids = participants.map((p) => p.id);
    if (heroBall && !ids.includes(heroBall.id)) ids.push(heroBall.id);
    bodiesRef.current = syncBodies(bodiesRef.current, ids, cfg);
    // Let newly added/changed balls settle nicely even while idle.
    settleTimerRef.current = 1.6;
  }, [participants, heroBall, cfg]);

  const registerRef = useCallback((id: string, mesh: THREE.Mesh | null) => {
    if (mesh) meshMapRef.current.set(id, mesh);
    else meshMapRef.current.delete(id);
  }, []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const spin = stepSpin(dt);

    // Camera gentle 3/4 orbit (auto-returns toward front-right view during eject/reveal)
    const orb = orbitRef.current;
    if (spin.phase === 'ejecting' || spin.phase === 'revealed') {
      orb.yaw += (0.28 - orb.yaw) * Math.min(1, dt * 4);
      orb.pitch += (0.16 - orb.pitch) * Math.min(1, dt * 4);
    }
    const aspect = size.height > 0 ? size.width / size.height : 1;
    const dist = aspect < 1 ? 5.15 / Math.max(0.54, aspect) : 5.15;
    camera.position.set(
      Math.sin(orb.yaw) * Math.cos(orb.pitch) * dist,
      TARGET.y + Math.sin(orb.pitch) * dist + 0.25,
      Math.cos(orb.yaw) * Math.cos(orb.pitch) * dist,
    );
    camera.lookAt(TARGET);

    // Rotate drum & add subtle mechanical rumble while spinning
    if (drumGroupRef.current) {
      drumGroupRef.current.rotation.x = -spin.drumAngle;
      if (spin.phase === 'spinning' || spin.phase === 'stopping') {
        const intensity = Math.min(1, spin.omega / 6.8);
        drumGroupRef.current.position.set(
          (Math.random() - 0.5) * 0.018 * intensity,
          (Math.random() - 0.5) * 0.022 * intensity,
          (Math.random() - 0.5) * 0.015 * intensity,
        );
      } else {
        drumGroupRef.current.position.set(0, 0, 0);
      }
    }
    if (doorGroupRef.current) {
      doorGroupRef.current.rotation.x = spin.doorOpen * 1.45;
    }

    // Sound synced to drum rotation & door latch
    if (spin.phase === 'spinning' && !wasSpinningRef.current) {
      lastSoundAngleRef.current = spin.drumAngle;
    }
    if (spin.phase === 'spinning' || spin.phase === 'stopping') {
      const stepRad = Math.max(0.28, 0.72 - Math.min(participants.length, 20) * 0.02);
      if (Math.abs(spin.drumAngle - lastSoundAngleRef.current) >= stepRad) {
        lastSoundAngleRef.current = spin.drumAngle;
        playBallClack(Math.min(1, spin.omega / 6.8));
      }
    }
    if (spin.phase === 'ejecting' && lastPhaseRef.current !== 'ejecting') {
      playDoorLatch();
    }
    lastPhaseRef.current = spin.phase;

    // Physics stepping
    const isSpinning = spin.phase === 'spinning' || spin.phase === 'stopping';
    if (spin.phase === 'spinning' && !wasSpinningRef.current) {
      // Strong initial scramble burst when SPIN ONLY or SPIN SELECT starts
      for (const b of bodiesRef.current) {
        b.vx += (Math.random() - 0.5) * 12;
        b.vy += 4.5 + Math.random() * 5.5;
        b.vz += (Math.random() - 0.5) * 12;
      }
    }
    wasSpinningRef.current = spin.phase === 'spinning';

    if (isSpinning) settleTimerRef.current = 1.5;
    else settleTimerRef.current = Math.max(0, settleTimerRef.current - dt);

    if (isSpinning || settleTimerRef.current > 0) {
      accumRef.current = Math.min(accumRef.current + dt, 0.08);
      const agitation = spin.phase === 'spinning' ? 68 : spin.phase === 'stopping' ? 12 : 0;
      while (accumRef.current >= FIXED_DT) {
        stepDrum(bodiesRef.current, cfg, spin.omega, FIXED_DT, agitation);
        accumRef.current -= FIXED_DT;
      }
    }

    if (spin.phase !== 'ejecting' && spin.phase !== 'revealed') {
      ejectOriginRef.current = null;
    }

    // Sync Three.js ball meshes
    for (const b of bodiesRef.current) {
      const mesh = meshMapRef.current.get(b.id);
      if (!mesh) continue;

      const isWinner =
        spin.winnerId === b.id && (spin.phase === 'ejecting' || spin.phase === 'revealed');

      if (isWinner) {
        if (!ejectOriginRef.current || ejectOriginRef.current.id !== b.id) {
          ejectOriginRef.current = { id: b.id, x: b.x, y: b.y, z: b.z };
        }
        const orig = ejectOriginRef.current;
        const t = spin.ejectProgress;
        // Stage 1: move to door opening [0, 0.12, 1.32]; Stage 2: emerge toward camera [0.22, 0.22, 2.55]
        const midX = 0;
        const midY = 0.12;
        const midZ = 1.32;
        const endX = Math.sin(orb.yaw) * 1.05;
        const endY = 0.24;
        const endZ = 2.6;
        if (t < 0.45) {
          const u = t / 0.45;
          mesh.position.set(
            orig.x + (midX - orig.x) * u,
            orig.y + (midY - orig.y) * u,
            orig.z + (midZ - orig.z) * u,
          );
        } else {
          const u = (t - 0.45) / 0.55;
          mesh.position.set(
            midX + (endX - midX) * u,
            midY + (endY - midY) * u + Math.sin(u * Math.PI) * 0.22,
            midZ + (endZ - midZ) * u,
          );
        }
        const heroScale = ballRadius + (Math.max(0.28, ballRadius * 1.8) - ballRadius) * easeOutBack(t);
        mesh.scale.set(heroScale, heroScale, heroScale);
        mesh.rotation.set(0, orb.yaw * t, 0);
      } else {
        mesh.position.set(b.x, b.y, b.z);
        mesh.scale.set(ballRadius, ballRadius, ballRadius);
        mesh.rotation.set(b.rx, 0, b.rz);
      }
    }
  });

  return (
    <>
      <ambientLight intensity={0.75} color="#FFEBD6" />
      <directionalLight position={[4, 6, 5]} intensity={1.8} color="#FFF4E4" />
      <directionalLight position={[-4, 3, -3]} intensity={0.85} color={colors.amber} />
      <pointLight position={[0, -0.4, 2.2]} intensity={1.4} distance={8} color={colors.gold} />
      <pointLight position={[0, 0.25, 0]} intensity={2.2} distance={4.5} color="#FFF0D6" />

      <TambioloDrum drumGroupRef={drumGroupRef} doorGroupRef={doorGroupRef} />
      <Balls
        participants={participants}
        heroBall={heroBall}
        ballRadius={ballRadius}
        registerRef={registerRef}
      />
    </>
  );
}

interface TambioloSceneProps {
  participants: Participant[];
  heroBall: Participant | null;
  phase: SpinPhase;
  stepSpin: (dt: number) => SpinRuntime;
}

export function TambioloScene({ participants, heroBall, phase, stepSpin }: TambioloSceneProps) {
  const orbitRef = useRef({ yaw: 0.34, pitch: 0.18, dragging: false });
  const lastPtrRef = useRef<{ x: number; y: number } | null>(null);

  const onPointerDown = useCallback((x: number, y: number) => {
    orbitRef.current.dragging = true;
    lastPtrRef.current = { x, y };
  }, []);

  const onPointerMove = useCallback((x: number, y: number) => {
    if (!orbitRef.current.dragging || !lastPtrRef.current) return;
    if (phase === 'ejecting' || phase === 'revealed') return;
    const dx = x - lastPtrRef.current.x;
    const dy = y - lastPtrRef.current.y;
    lastPtrRef.current = { x, y };
    orbitRef.current.yaw -= dx * 0.008;
    orbitRef.current.pitch = Math.max(-0.25, Math.min(0.65, orbitRef.current.pitch + dy * 0.006));
  }, [phase]);

  const onPointerUp = useCallback(() => {
    orbitRef.current.dragging = false;
    lastPtrRef.current = null;
  }, []);

  return (
    <CanvasWrapper onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
      <SceneInner
        participants={participants}
        heroBall={heroBall}
        stepSpin={stepSpin}
        orbitRef={orbitRef}
      />
    </CanvasWrapper>
  );
}
