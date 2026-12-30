import React, { useRef, useMemo, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

function AmbassadorTaxi({ baseScene, initialZ, laneX, dir, speed }) {
  const groupRef = useRef();
  const zRef = useRef(initialZ);

  const instanceScene = useMemo(() => baseScene.clone(true), [baseScene]);

  useFrame((_, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    zRef.current += dir * speed * clampedDt;

    if (dir < 0 && zRef.current < -540) zRef.current = 230;
    if (dir > 0 && zRef.current > 230) zRef.current = -540;

    const dx = Math.abs(simState.x - laneX);
    const dz = Math.abs(simState.z - zRef.current);
    if (dx < 2.2 && dz < 4.5) {
      zRef.current += dir * 6.0 * clampedDt;
    }

    if (groupRef.current) {
      groupRef.current.position.set(laneX, 0, zRef.current);
    }
  });

  const rotY = dir < 0 ? 0 : Math.PI;

  return (
    <group ref={groupRef} position={[laneX, 0, initialZ]} rotation={[0, rotY, 0]}>
      <primitive object={instanceScene} />
      {[-0.6, 0.6].map((hx) => (
        <mesh key={`hl-${hx}`} position={[hx, 0.72, -2.05]}>
          <sphereGeometry args={[0.09, 10, 10]} />
          <meshBasicMaterial color="#fff3cc" toneMapped={false} />
        </mesh>
      ))}
      {[-0.65, 0.65].map((tx) => (
        <mesh key={`tl-${tx}`} position={[tx, 0.72, 2.05]}>
          <boxGeometry args={[0.18, 0.09, 0.05]} />
          <meshBasicMaterial color="#ff2020" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function NormalizedTaxis() {
  const { scene } = useGLTF('/models/ambassador_taxi.glb');

  const normalizedTaxi = useMemo(() => {
    const root = new THREE.Group();
    const cloned = scene.clone(true);
    cloned.position.set(0, 0, 0);
    cloned.rotation.set(0, 0, 0);
    cloned.scale.set(1, 1, 1);

    // Remove Sketchfab studio floor plane & marker cubes before measuring!
    const toRemove = [];
    cloned.traverse((obj) => {
      const n = (obj.name || '').toLowerCase();
      if (n.includes('pplane') || n.includes('pcube')) {
        toRemove.push(obj);
      } else if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    toRemove.forEach((obj) => {
      if (obj.parent) obj.parent.remove(obj);
    });

    // In GLB space, headlights are at -X and rear is at +X;
    // Rotate -90 deg around Y so -X points forward (-Z) and +X points rear (+Z)
    cloned.rotation.y = -Math.PI / 2;
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);

    const scale = 4.3 / Math.max(0.001, size.z);
    cloned.scale.setScalar(scale);
    cloned.updateMatrixWorld(true);

    const sBox = new THREE.Box3().setFromObject(cloned);
    const sCenter = new THREE.Vector3();
    sBox.getCenter(sCenter);
    cloned.position.set(-sCenter.x, -sBox.min.y, -sCenter.z);

    root.add(cloned);
    return root;
  }, [scene]);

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
          baseScene={normalizedTaxi}
          initialZ={t.initialZ}
          laneX={t.laneX}
          dir={t.dir}
          speed={t.speed}
        />
      ))}
    </group>
  );
}

/**
 * Real 3D Hindustan Motors Ambassador Yellow Taxis grounded flush at y=0.
 */
export default function NpcTraffic() {
  return (
    <Suspense fallback={null}>
      <NormalizedTaxis />
    </Suspense>
  );
}

useGLTF.preload('/models/ambassador_taxi.glb');
