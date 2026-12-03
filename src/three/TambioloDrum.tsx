import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { defaultDrumConfig } from '@/lib/drumPhysics';
import { buildPerforationTile } from '@/lib/textures';
import { colors } from '@/theme/colors';

interface Props {
  drumGroupRef: React.RefObject<THREE.Group | null>;
  doorGroupRef: React.RefObject<THREE.Group | null>;
}

const DRUM_R = defaultDrumConfig.radius;
const HALF_LEN = defaultDrumConfig.halfLength;
const STAND_X = HALF_LEN + 0.16;
const FOOT_Y = -1.72;
const BASE_Z = 1.05;

/** Straight tube segment connecting two 3D points. */
function Strut({
  from,
  to,
  radius = 0.032,
  material,
}: {
  from: [number, number, number];
  to: [number, number, number];
  radius?: number;
  material: THREE.Material;
}) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const length = dir.length();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { pos: [mid.x, mid.y, mid.z] as [number, number, number], quat: q, len: length };
  }, [from, to]);

  return (
    <mesh position={pos} quaternion={quat} material={material} castShadow>
      <cylinderGeometry args={[radius, radius, len, 12]} />
    </mesh>
  );
}

/**
 * 3D Tambiolo modeled after the reference photos:
 * - Perforated copper cylindrical drum with reinforced end rims & end discs
 * - Hinged front loading/draw door on the cylinder wall
 * - Rotating hand crank on the right axle
 * - Static A-frame wire stand with cross-bars and rubber feet
 */
export function TambioloDrum({ drumGroupRef, doorGroupRef }: Props) {
  const shellTex = useMemo(() => {
    const bytes = buildPerforationTile(32, 0.34);
    const tex = new THREE.DataTexture(bytes, 32, 32, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 18);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const capTex = useMemo(() => {
    const bytes = buildPerforationTile(32, 0.34);
    const tex = new THREE.DataTexture(bytes, 32, 32, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const doorTex = useMemo(() => {
    const bytes = buildPerforationTile(32, 0.34);
    const tex = new THREE.DataTexture(bytes, 32, 32, THREE.RGBAFormat);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 6);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      shellTex.dispose();
      capTex.dispose();
      doorTex.dispose();
    };
  }, [shellTex, capTex, doorTex]);

  const materials = useMemo(() => {
    const copperPerf = new THREE.MeshStandardMaterial({
      color: colors.copper,
      metalness: 0.62,
      roughness: 0.34,
      alphaMap: shellTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    const capPerf = new THREE.MeshStandardMaterial({
      color: colors.copper,
      metalness: 0.62,
      roughness: 0.34,
      alphaMap: capTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    const doorPerf = new THREE.MeshStandardMaterial({
      color: colors.copperLight,
      metalness: 0.6,
      roughness: 0.3,
      alphaMap: doorTex,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    const copperSolid = new THREE.MeshStandardMaterial({
      color: colors.copperDark,
      metalness: 0.68,
      roughness: 0.32,
    });
    const standCopper = new THREE.MeshStandardMaterial({
      color: colors.copper,
      metalness: 0.65,
      roughness: 0.36,
    });
    const accentAmber = new THREE.MeshStandardMaterial({
      color: colors.amber,
      metalness: 0.72,
      roughness: 0.25,
    });
    const gripMat = new THREE.MeshStandardMaterial({
      color: '#191513',
      metalness: 0.15,
      roughness: 0.7,
    });
    const footMat = new THREE.MeshStandardMaterial({
      color: '#141110',
      metalness: 0.1,
      roughness: 0.85,
    });
    return { copperPerf, capPerf, doorPerf, copperSolid, standCopper, accentAmber, gripMat, footMat };
  }, [shellTex, capTex, doorTex]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  // Curved door arc geometry covering the front opening when theta = 0 (facing +Z).
  // In drum-local space, rotation.x moves +Z toward -Y/+Y; placing the door around +Z makes it
  // face the camera cleanly when drumAngle == DOOR_STOP_ANGLE.
  const doorAngleSpan = 0.62;
  const doorHeight = 0.96;

  // Inner reference to keep crank mesh nicely grouped inside the rotating drum group
  const crankRef = useRef<THREE.Group>(null);

  return (
    <group>
      {/* Rotating drum + crank */}
      <group ref={drumGroupRef}>
        {/* Main perforated cylinder shell oriented along X */}
        <mesh rotation={[0, 0, Math.PI / 2]} material={materials.copperPerf} castShadow receiveShadow>
          <cylinderGeometry args={[DRUM_R, DRUM_R, HALF_LEN * 2, 48, 1, true]} />
        </mesh>

        {/* Left and right perforated end caps */}
        <mesh position={[-HALF_LEN, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={materials.capPerf}>
          <circleGeometry args={[DRUM_R, 40]} />
        </mesh>
        <mesh position={[HALF_LEN, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.capPerf}>
          <circleGeometry args={[DRUM_R, 40]} />
        </mesh>

        {/* Solid end rims (torus) */}
        <mesh position={[-HALF_LEN, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.copperSolid}>
          <torusGeometry args={[DRUM_R, 0.036, 14, 48]} />
        </mesh>
        <mesh position={[HALF_LEN, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.copperSolid}>
          <torusGeometry args={[DRUM_R, 0.036, 14, 48]} />
        </mesh>

        {/* Center horizontal axle rod passing through the drum */}
        <mesh rotation={[0, 0, Math.PI / 2]} material={materials.copperSolid}>
          <cylinderGeometry args={[0.038, 0.038, STAND_X * 2 + 0.14, 16]} />
        </mesh>

        {/* Hub flanges at both ends */}
        <mesh position={[-HALF_LEN - 0.01, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.accentAmber}>
          <cylinderGeometry args={[0.13, 0.13, 0.05, 24]} />
        </mesh>
        <mesh position={[HALF_LEN + 0.01, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={materials.accentAmber}>
          <cylinderGeometry args={[0.13, 0.13, 0.05, 24]} />
        </mesh>

        {/* Hinged draw door centered around local +Z (theta = 0 in Y/Z plane) */}
        <group position={[0, -Math.sin(doorAngleSpan / 2) * DRUM_R, Math.cos(doorAngleSpan / 2) * DRUM_R]}>
          <group ref={doorGroupRef}>
            {/* Door panel offset back so its pivot sits on the bottom hinge edge */}
            <group position={[0, Math.sin(doorAngleSpan / 2) * DRUM_R, -Math.cos(doorAngleSpan / 2) * DRUM_R]}>
              {/* Curved perforated panel */}
              <mesh rotation={[0, 0, Math.PI / 2]} material={materials.doorPerf}>
                <cylinderGeometry
                  args={[DRUM_R + 0.02, DRUM_R + 0.02, doorHeight, 16, 1, true, -doorAngleSpan / 2, doorAngleSpan]}
                />
              </mesh>
              {/* Door frame rails */}
              <mesh position={[-doorHeight / 2, 0, DRUM_R + 0.024]} material={materials.accentAmber}>
                <boxGeometry args={[0.032, doorAngleSpan * DRUM_R, 0.032]} />
              </mesh>
              <mesh position={[doorHeight / 2, 0, DRUM_R + 0.024]} material={materials.accentAmber}>
                <boxGeometry args={[0.032, doorAngleSpan * DRUM_R, 0.032]} />
              </mesh>
              <mesh
                position={[0, Math.sin(doorAngleSpan / 2) * (DRUM_R + 0.024), Math.cos(doorAngleSpan / 2) * (DRUM_R + 0.024)]}
                material={materials.accentAmber}
              >
                <boxGeometry args={[doorHeight + 0.03, 0.032, 0.032]} />
              </mesh>
              <mesh
                position={[0, -Math.sin(doorAngleSpan / 2) * (DRUM_R + 0.024), Math.cos(doorAngleSpan / 2) * (DRUM_R + 0.024)]}
                material={materials.accentAmber}
              >
                <boxGeometry args={[doorHeight + 0.03, 0.032, 0.032]} />
              </mesh>
              {/* Small door latch knob */}
              <mesh
                position={[0, Math.sin(doorAngleSpan * 0.38) * (DRUM_R + 0.045), Math.cos(doorAngleSpan * 0.38) * (DRUM_R + 0.045)]}
                material={materials.accentAmber}
              >
                <sphereGeometry args={[0.052, 16, 16]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Hand crank on right side (+X), rotates with the drum */}
        <group ref={crankRef}>
          <Strut from={[STAND_X + 0.06, 0, 0]} to={[STAND_X + 0.28, 0.52, 0.14]} radius={0.034} material={materials.standCopper} />
          <Strut from={[STAND_X + 0.28, 0.52, 0.14]} to={[STAND_X + 0.56, 0.52, 0.14]} radius={0.034} material={materials.standCopper} />
          {/* Black cylindrical grip handle */}
          <mesh position={[STAND_X + 0.52, 0.52, 0.14]} rotation={[0, 0, Math.PI / 2]} material={materials.gripMat}>
            <cylinderGeometry args={[0.068, 0.068, 0.36, 20]} />
          </mesh>
          <mesh position={[STAND_X + 0.7, 0.52, 0.14]} material={materials.accentAmber}>
            <sphereGeometry args={[0.064, 14, 14]} />
          </mesh>
        </group>
      </group>

      {/* Static A-frame wire stand (left & right frames + cross-bars + rubber feet) */}
      <group>
        {/* Left A-frame */}
        <Strut from={[-STAND_X, 0, 0]} to={[-STAND_X, FOOT_Y, BASE_Z]} material={materials.standCopper} />
        <Strut from={[-STAND_X, 0, 0]} to={[-STAND_X, FOOT_Y, -BASE_Z]} material={materials.standCopper} />
        <Strut from={[-STAND_X, FOOT_Y, -BASE_Z]} to={[-STAND_X, FOOT_Y, BASE_Z]} material={materials.standCopper} />
        {/* Left axle cradle ring */}
        <mesh position={[-STAND_X, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.accentAmber}>
          <torusGeometry args={[0.08, 0.028, 12, 24]} />
        </mesh>

        {/* Right A-frame */}
        <Strut from={[STAND_X, 0, 0]} to={[STAND_X, FOOT_Y, BASE_Z]} material={materials.standCopper} />
        <Strut from={[STAND_X, 0, 0]} to={[STAND_X, FOOT_Y, -BASE_Z]} material={materials.standCopper} />
        <Strut from={[STAND_X, FOOT_Y, -BASE_Z]} to={[STAND_X, FOOT_Y, BASE_Z]} material={materials.standCopper} />
        {/* Right axle cradle ring */}
        <mesh position={[STAND_X, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={materials.accentAmber}>
          <torusGeometry args={[0.08, 0.028, 12, 24]} />
        </mesh>

        {/* Horizontal longitudinal cross-bars */}
        <Strut from={[-STAND_X, FOOT_Y, BASE_Z]} to={[STAND_X, FOOT_Y, BASE_Z]} material={materials.standCopper} />
        <Strut from={[-STAND_X, FOOT_Y, -BASE_Z]} to={[STAND_X, FOOT_Y, -BASE_Z]} material={materials.standCopper} />
        <Strut from={[-STAND_X, -0.96, 0.58]} to={[STAND_X, -0.96, 0.58]} material={materials.standCopper} />
        <Strut from={[-STAND_X, -0.96, -0.58]} to={[STAND_X, -0.96, -0.58]} material={materials.standCopper} />

        {/* Four rubber feet */}
        {(
          [
            [-STAND_X, FOOT_Y - 0.02, BASE_Z],
            [STAND_X, FOOT_Y - 0.02, BASE_Z],
            [-STAND_X, FOOT_Y - 0.02, -BASE_Z],
            [STAND_X, FOOT_Y - 0.02, -BASE_Z],
          ] as [number, number, number][]
        ).map((pos, idx) => (
          <mesh key={idx} position={pos} material={materials.footMat}>
            <boxGeometry args={[0.14, 0.07, 0.14]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
