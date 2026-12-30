import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

const SMOKE_COUNT = 70;
const SKID_COUNT = 140;

/**
 * Instanced Tire Smoke & Asphalt Skid Marks triggered on Spacebar handbrake drifts.
 */
export default function DriftEffects() {
  const smokeMeshRef = useRef();
  const skidMeshRef = useRef();

  const smokeParticles = useMemo(
    () =>
      Array.from({ length: SMOKE_COUNT }, () => ({
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        scale: 0.2,
      })),
    []
  );
  const smokeIdx = useRef(0);

  const skidMarks = useMemo(
    () => Array.from({ length: SKID_COUNT }, () => ({ x: 0, y: -50, z: 0, heading: 0, active: false })),
    []
  );
  const skidIdx = useRef(0);
  const skidTimer = useRef(0);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const drifting = simState.driftIntensity > 0.16;

    // Rear tire world positions
    const sinH = Math.sin(simState.heading);
    const cosH = Math.cos(simState.heading);
    // Rear axle is +1.42 in local Z
    const rearCenterX = simState.x + sinH * 1.42;
    const rearCenterZ = simState.z + cosH * 1.42;

    if (drifting) {
      // Spawn smoke from left & right rear tires
      [-0.9, 0.9].forEach((offset) => {
        const idx = smokeIdx.current;
        smokeIdx.current = (smokeIdx.current + 1) % SMOKE_COUNT;
        const p = smokeParticles[idx];
        p.x = rearCenterX + cosH * offset + (Math.random() - 0.5) * 0.2;
        p.y = 0.22;
        p.z = rearCenterZ - sinH * offset + (Math.random() - 0.5) * 0.2;
        p.vx = (Math.random() - 0.5) * 1.5;
        p.vy = 1.2 + Math.random() * 1.2;
        p.vz = (Math.random() - 0.5) * 1.5;
        p.life = 1.0;
        p.scale = 0.32;
      });

      // Stamp tire skid marks
      skidTimer.current += clampedDt;
      if (skidTimer.current > 0.025) {
        skidTimer.current = 0;
        [-0.9, 0.9].forEach((offset) => {
          const idx = skidIdx.current;
          skidIdx.current = (skidIdx.current + 1) % SKID_COUNT;
          const s = skidMarks[idx];
          s.x = rearCenterX + cosH * offset;
          s.y = 0.025;
          s.z = rearCenterZ - sinH * offset;
          s.heading = simState.heading;
          s.active = true;
        });
      }
    }

    // Update smoke instances
    if (smokeMeshRef.current) {
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const p = smokeParticles[i];
        if (p.life > 0) {
          p.x += p.vx * clampedDt;
          p.y += p.vy * clampedDt;
          p.z += p.vz * clampedDt;
          p.scale += clampedDt * 1.75;
          p.life -= clampedDt * 1.35;
          const s = Math.max(0.001, p.scale * Math.max(0, p.life));
          dummy.position.set(p.x, p.y, p.z);
          dummy.scale.set(s, s, s);
        } else {
          dummy.position.set(0, -50, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        smokeMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      smokeMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Update skid marks
    if (skidMeshRef.current) {
      for (let i = 0; i < SKID_COUNT; i++) {
        const s = skidMarks[i];
        if (s.active) {
          dummy.position.set(s.x, s.y, s.z);
          dummy.rotation.set(-Math.PI / 2, 0, s.heading);
          dummy.scale.set(1, 1, 1);
        } else {
          dummy.position.set(0, -50, 0);
          dummy.scale.set(0.001, 0.001, 0.001);
        }
        dummy.updateMatrix();
        skidMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      skidMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={smokeMeshRef} args={[null, null, SMOKE_COUNT]}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#cfd6e2" transparent opacity={0.38} depthWrite={false} />
      </instancedMesh>

      <instancedMesh ref={skidMeshRef} args={[null, null, SKID_COUNT]}>
        <planeGeometry args={[0.26, 0.72]} />
        <meshBasicMaterial color="#090a0d" transparent opacity={0.65} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
