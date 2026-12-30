import React, { useMemo, useRef, useLayoutEffect, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

function useNormalizedProp(url, targetHeight) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const root = new THREE.Group();
    const cloned = scene.clone(true);
    cloned.position.set(0, 0, 0);
    cloned.rotation.set(0, 0, 0);
    cloned.scale.set(1, 1, 1);
    cloned.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);

    const scale = targetHeight / Math.max(0.001, size.y);
    cloned.scale.setScalar(scale);
    cloned.updateMatrixWorld(true);

    const sBox = new THREE.Box3().setFromObject(cloned);
    const sCenter = new THREE.Vector3();
    sBox.getCenter(sCenter);
    cloned.position.set(-sCenter.x, -sBox.min.y, -sCenter.z);

    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    root.add(cloned);
    return root;
  }, [scene, targetHeight]);
}

function GlbWorldProps({ poolMatRefs, textures }) {
  const lampProto = useNormalizedProp('/models/street_lamp.glb', 7.6);
  // town_building.glb is wide/low (8.97 x 3.49 x 7.37) -> 9.0m height = ~23m x 19m footprint
  const buildingProto = useNormalizedProp('/models/town_building.glb', 9.0);
  const trafficLightProto = useNormalizedProp('/models/traffic_light.glb', 5.6);

  const lamps = useMemo(() => {
    const arr = [];
    for (let z = 240; z >= -560; z -= 42) {
      arr.push({ z, side: -1 });
      arr.push({ z, side: 1 });
    }
    return arr;
  }, []);

  const lampInstances = useMemo(
    () => lamps.map(() => lampProto.clone(true)),
    [lamps, lampProto]
  );

  const buildings = useMemo(() => {
    const list = [];
    // Placed at x = +-26 so inner edge sits cleanly behind x = +-14 sidewalk
    for (let z = 230; z >= 70; z -= 36) {
      list.push({ x: 26, z, rotY: -Math.PI / 2, model: buildingProto.clone(true) });
    }
    for (let z = -390; z >= -565; z -= 36) {
      list.push({ x: -26, z, rotY: Math.PI / 2, model: buildingProto.clone(true) });
      list.push({ x: 26, z, rotY: -Math.PI / 2, model: buildingProto.clone(true) });
    }
    return list;
  }, [buildingProto]);

  const tlLeft = useMemo(() => trafficLightProto.clone(true), [trafficLightProto]);
  const tlRight = useMemo(() => trafficLightProto.clone(true), [trafficLightProto]);

  return (
    <group>
      {/* Real 3D Streetlamps + Soft Warm Sodium Road Pools */}
      {lamps.map((lamp, idx) => {
        const x = lamp.side * 11.4;
        const armDir = -lamp.side;
        const rotY = lamp.side < 0 ? Math.PI / 2 : -Math.PI / 2;
        return (
          <group key={idx} position={[x, 0, lamp.z]}>
            <primitive object={lampInstances[idx]} rotation={[0, rotY, 0]} />
            <mesh position={[armDir * 1.4, 7.1, 0]}>
              <sphereGeometry args={[0.18, 10, 10]} />
              <meshStandardMaterial color="#ffd799" emissive="#ffaa44" emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[armDir * 3.4, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[10, 12]} />
              <meshBasicMaterial
                ref={(el) => {
                  if (el) poolMatRefs.current[idx] = el;
                }}
                map={textures.streetPoolMap}
                transparent
                opacity={0.3}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        );
      })}

      {/* Real 3D Kolkata Vintage Town Buildings */}
      {buildings.map((b, idx) => (
        <primitive
          key={idx}
          object={b.model}
          position={[b.x, 0, b.z]}
          rotation={[0, b.rotY, 0]}
        />
      ))}

      {/* Real 3D Traffic Lights at Howrah Station Approach */}
      <primitive object={tlLeft} position={[-11.2, 0, 82]} rotation={[0, Math.PI / 2, 0]} />
      <primitive object={tlRight} position={[11.2, 0, 82]} rotation={[0, -Math.PI / 2, 0]} />

      {/* Balanced Night PointLights along Howrah Approach & Bridge Entrance */}
      <pointLight position={[0, 7.5, 118]} color="#ffbe6b" intensity={16} distance={42} decay={1.6} />
      <pointLight position={[0, 7.5, 75]} color="#ffbe6b" intensity={16} distance={42} decay={1.6} />
      <pointLight position={[0, 8.5, 20]} color="#ffaa44" intensity={18} distance={48} decay={1.6} />
      <pointLight position={[0, 12, -40]} color="#ffd188" intensity={22} distance={60} decay={1.5} />
    </group>
  );
}

/**
 * Long Kolkata Street Stretch:
 * - Real-time MeshReflectorMaterial wet asphalt
 * - Real 3D street_lamp.glb, town_building.glb, traffic_light.glb
 * - Instanced grass blades, trees, and Howrah Bridge approach gantry
 */
export default function KolkataWorld({ textures }) {
  const grassRef = useRef();
  const poolMatRefs = useRef([]);

  const grassCount = 1400;
  const grassTransforms = useMemo(() => {
    const arr = [];
    for (let i = 0; i < grassCount; i++) {
      const onApproach = i < 800;
      const z = onApproach
        ? 45 + Math.random() * 200
        : -365 - Math.random() * 210;
      const side = Math.random() > 0.5 ? 1 : -1;
      const x = side * (12.8 + Math.random() * 11);
      const scaleY = 0.55 + Math.random() * 0.95;
      const rotY = Math.random() * Math.PI;
      arr.push({ x, z, scaleY, rotY });
    }
    return arr;
  }, []);

  useLayoutEffect(() => {
    if (!grassRef.current) return;
    const dummy = new THREE.Object3D();
    grassTransforms.forEach((g, idx) => {
      dummy.position.set(g.x, 0.25 * g.scaleY, g.z);
      dummy.rotation.set(0.08, g.rotY, 0);
      dummy.scale.set(1, g.scaleY, 1);
      dummy.updateMatrix();
      grassRef.current.setMatrixAt(idx, dummy.matrix);
    });
    grassRef.current.instanceMatrix.needsUpdate = true;
  }, [grassTransforms]);

  const trees = useMemo(() => {
    const arr = [];
    for (let z = 235; z >= 55; z -= 30) {
      arr.push({ x: 14.5, z });
      if (z < 115 || z > 225) arr.push({ x: -14.5, z });
    }
    for (let z = -380; z >= -565; z -= 32) {
      arr.push({ x: 14.5, z });
      arr.push({ x: -14.5, z });
    }
    return arr;
  }, []);

  useFrame(() => {
    const p = simState.timeProgress;
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);
    const lampPower = Math.max(0, 1 - daylight * 1.35);
    poolMatRefs.current.forEach((mat) => {
      if (mat) {
        mat.opacity = 0.03 + lampPower * 0.28;
      }
    });
  });

  // Crosswalk zebra bars at Howrah Station intersection (z = 82)
  const crosswalkBars = [-8.4, -6.3, -4.2, -2.1, 2.1, 4.2, 6.3, 8.4];

  return (
    <group>
      {/* Main Wet PBR Asphalt Roadway (balanced realistic damp tarmac reflections) */}
      <mesh position={[0, 0, -170]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22, 860]} />
        <MeshReflectorMaterial
          blur={[450, 140]}
          resolution={512}
          mixBlur={0.92}
          mixStrength={5.5}
          roughness={0.74}
          depthScale={0.6}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#1e222b"
          metalness={0.18}
          map={textures.roadMap}
          roughnessMap={textures.roadRoughnessMap}
          mirror={0.14}
        />
      </mesh>

      {/* Pedestrian Crosswalk Zebra Stripes at Traffic Light (z = 82) */}
      <group position={[0, 0.015, 82]}>
        {crosswalkBars.map((bx) => (
          <mesh key={bx} position={[bx, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.05, 3.6]} />
            <meshStandardMaterial color="#d8dfe8" roughness={0.78} />
          </mesh>
        ))}
      </group>

      {/* Overhead Kolkata Bridge Approach Gantry */}
      <group position={[0, 0, 68]}>
        <mesh position={[-11.6, 4.4, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.28, 8.8, 10]} />
          <meshStandardMaterial color="#2a303a" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[11.6, 4.4, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.28, 8.8, 10]} />
          <meshStandardMaterial color="#2a303a" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0, 8.4, 0]} castShadow>
          <boxGeometry args={[24.2, 0.45, 0.45]} />
          <meshStandardMaterial color="#2a303a" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0, 7.7, 0.28]}>
          <boxGeometry args={[11.5, 1.85, 0.16]} />
          <meshStandardMaterial color="#0b1f3a" roughness={0.4} />
        </mesh>
        <mesh position={[0, 7.7, 0.38]}>
          <planeGeometry args={[10.8, 1.4]} />
          <meshBasicMaterial color="#00e5ff" toneMapped={false} />
        </mesh>
      </group>

      {/* Sidewalk Curbs & Guardrails */}
      {[-11.6, 11.6].map((xPos) => (
        <mesh key={xPos} position={[xPos, 0.14, -170]} receiveShadow>
          <boxGeometry args={[1.4, 0.28, 860]} />
          <meshStandardMaterial color="#3b4048" roughness={0.85} />
        </mesh>
      ))}
      {[-10.9, 10.9].map((xPos) => (
        <mesh key={`rail-${xPos}`} position={[xPos, 0.65, -170]} castShadow>
          <boxGeometry args={[0.14, 0.28, 860]} />
          <meshStandardMaterial color="#7d8794" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}

      {/* Approach & Strand Road Ground */}
      <mesh position={[0, -0.08, 155]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[320, 230]} />
        <meshStandardMaterial color="#1d281f" roughness={0.95} />
      </mesh>
      <mesh position={[0, -0.08, -485]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[320, 250]} />
        <meshStandardMaterial color="#1d281f" roughness={0.95} />
      </mesh>

      {/* Instanced Grass Blades */}
      <instancedMesh ref={grassRef} args={[null, null, grassCount]}>
        <coneGeometry args={[0.09, 0.75, 4]} />
        <meshStandardMaterial color="#2c4f2b" roughness={0.88} />
      </instancedMesh>

      {/* Roadside Trees */}
      {trees.map((t, idx) => (
        <group key={idx} position={[t.x, 0, t.z]}>
          <mesh position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.36, 3.6, 8]} />
            <meshStandardMaterial color="#423124" roughness={0.95} />
          </mesh>
          <mesh position={[0, 4.8, 0]} castShadow>
            <dodecahedronGeometry args={[2.1, 1]} />
            <meshStandardMaterial color="#1e3d24" roughness={0.88} />
          </mesh>
        </group>
      ))}

      {/* Real 3D GLB Props (Streetlamps, Vintage Buildings, Traffic Lights) */}
      <Suspense fallback={null}>
        <GlbWorldProps poolMatRefs={poolMatRefs} textures={textures} />
      </Suspense>
    </group>
  );
}

useGLTF.preload('/models/street_lamp.glb');
useGLTF.preload('/models/town_building.glb');
useGLTF.preload('/models/traffic_light.glb');
