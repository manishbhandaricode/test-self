import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

function AmbassadorTaxi({ initialZ, laneX, dir, speed }) {
  const groupRef = useRef();
  const zRef = useRef(initialZ);
  const wheelRefs = useRef([]);

  const yellowPaint = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f2b705', // Iconic Kolkata Yellow Taxi mustard
        roughness: 0.28,
        metalness: 0.15,
        clearcoat: 0.85,
        clearcoatRoughness: 0.18,
      }),
    []
  );

  const blackTrim = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#17191d',
        roughness: 0.55,
        metalness: 0.4,
      }),
    []
  );

  useFrame((_, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    zRef.current += dir * speed * clampedDt;

    if (dir < 0 && zRef.current < -540) zRef.current = 230;
    if (dir > 0 && zRef.current > 230) zRef.current = -540;

    // Gentle avoidance nudge if player car gets very close
    const dx = Math.abs(simState.x - laneX);
    const dz = Math.abs(simState.z - zRef.current);
    if (dx < 2.2 && dz < 4.5) {
      zRef.current += dir * 6.0 * clampedDt;
    }

    if (groupRef.current) {
      groupRef.current.position.set(laneX, 0, zRef.current);
    }

    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.x += dir * speed * clampedDt * 2.5;
    });
  });

  const rotY = dir < 0 ? 0 : Math.PI;

  return (
    <group ref={groupRef} position={[laneX, 0, initialZ]} rotation={[0, rotY, 0]}>
      {/* Lower Body */}
      <mesh position={[0, 0.62, 0]} material={yellowPaint} castShadow receiveShadow>
        <boxGeometry args={[1.76, 0.68, 4.25]} />
      </mesh>
      {/* Rounded Hood */}
      <mesh position={[0, 0.72, -1.55]} material={yellowPaint} castShadow>
        <boxGeometry args={[1.68, 0.42, 1.15]} />
      </mesh>
      {/* Cabin Greenhouse */}
      <mesh position={[0, 1.24, 0.12]} material={yellowPaint} castShadow>
        <boxGeometry args={[1.54, 0.62, 2.05]} />
      </mesh>
      {/* Tinted Windows */}
      <mesh position={[0, 1.25, 0.12]}>
        <boxGeometry args={[1.57, 0.46, 1.88]} />
        <meshStandardMaterial color="#0d141c" roughness={0.12} metalness={0.8} />
      </mesh>
      {/* Black Bumpers */}
      <mesh position={[0, 0.34, -2.18]} material={blackTrim}>
        <boxGeometry args={[1.82, 0.18, 0.16]} />
      </mesh>
      <mesh position={[0, 0.34, 2.18]} material={blackTrim}>
        <boxGeometry args={[1.82, 0.18, 0.16]} />
      </mesh>
      {/* Iconic Roof "TAXI" Sign */}
      <mesh position={[0, 1.66, -0.15]}>
        <boxGeometry args={[0.62, 0.22, 0.26]} />
        <meshStandardMaterial
          color="#fff6cc"
          emissive="#ffaa00"
          emissiveIntensity={1.6}
        />
      </mesh>
      {/* Round Headlights */}
      {[-0.6, 0.6].map((hx) => (
        <mesh key={hx} position={[hx, 0.68, -2.14]}>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshBasicMaterial color="#fff1cc" toneMapped={false} />
        </mesh>
      ))}
      {/* Taillights */}
      {[-0.66, 0.66].map((tx) => (
        <mesh key={tx} position={[tx, 0.68, 2.14]}>
          <boxGeometry args={[0.24, 0.14, 0.06]} />
          <meshBasicMaterial color="#ff2020" toneMapped={false} />
        </mesh>
      ))}
      {/* 4 Wheels */}
      {[
        [-0.86, 0.33, -1.32],
        [0.86, 0.33, -1.32],
        [-0.86, 0.33, 1.32],
        [0.86, 0.33, 1.32],
      ].map((pos, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            wheelRefs.current[idx] = el;
          }}
          position={pos}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.33, 0.33, 0.24, 16]} />
          <meshStandardMaterial color="#16181c" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Kolkata NPC Yellow Ambassador Taxis cruising along both directions.
 */
export default function NpcTraffic() {
  const taxis = [
    { id: 1, initialZ: 120, laneX: 7.1, dir: -1, speed: 12.5 },
    { id: 2, initialZ: -60, laneX: 7.1, dir: -1, speed: 14.0 },
    { id: 3, initialZ: -260, laneX: 7.1, dir: -1, speed: 13.0 },
    { id: 4, initialZ: 170, laneX: -7.1, dir: 1, speed: 12.0 },
    { id: 5, initialZ: -30, laneX: -7.1, dir: 1, speed: 13.5 },
    { id: 6, initialZ: -240, laneX: -7.1, dir: 1, speed: 11.8 },
  ];

  return (
    <group>
      {taxis.map((t) => (
        <AmbassadorTaxi
          key={t.id}
          initialZ={t.initialZ}
          laneX={t.laneX}
          dir={t.dir}
          speed={t.speed}
        />
      ))}
    </group>
  );
}
