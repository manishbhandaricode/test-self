import React, { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

/**
 * Long Kolkata Street Stretch:
 * - Wet PBR asphalt roadway (z = +260 to -600)
 * - Sidewalks, steel guardrails, & approach ground embankments
 * - Instanced swaying grass blades along road shoulders
 * - Streetlamps with dynamic night/dusk emissive glow
 * - Kolkata colonial + neon city blocks on Howrah & Strand Road sides
 */
export default function KolkataWorld({ textures }) {
  const grassRef = useRef();
  const lampBulbRefs = useRef([]);
  const poolMatRefs = useRef([]);

  // Instanced grass along Howrah approach (z: 45..245) & Kolkata Strand Road (z: -365..-575)
  const grassCount = 1600;
  const grassTransforms = useMemo(() => {
    const arr = [];
    for (let i = 0; i < grassCount; i++) {
      const onApproach = i < 900;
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

  // Streetlamps every 36m
  const lamps = useMemo(() => {
    const arr = [];
    for (let z = 240; z >= -560; z -= 36) {
      arr.push({ z, side: -1 });
      arr.push({ z, side: 1 });
    }
    return arr;
  }, []);

  // Kolkata buildings on Strand Road (east bank, z < -375) and Howrah side (x > 22)
  const buildings = useMemo(() => {
    const list = [];
    // East of Howrah approach
    for (let z = 230; z >= 60; z -= 34) {
      const h = 14 + ((Math.abs(z) * 7) % 18);
      list.push({
        x: 28,
        z,
        w: 18,
        h,
        d: 24,
        color: z % 68 === 0 ? '#8c4b39' : '#6b655c',
        neon: z % 68 === 0 ? '#00e5ff' : '#ff5a36',
      });
    }
    // Strand Road Kolkata Skyline (z = -385 to -570)
    for (let z = -385; z >= -570; z -= 36) {
      const hL = 18 + ((Math.abs(z) * 5) % 24);
      const hR = 16 + ((Math.abs(z) * 11) % 22);
      list.push({
        x: -28,
        z,
        w: 20,
        h: hL,
        d: 26,
        color: '#5a534c',
        neon: '#ffaa2b',
      });
      list.push({
        x: 28,
        z,
        w: 20,
        h: hR,
        d: 26,
        color: '#78483c',
        neon: '#ff2e7a',
      });
    }
    return list;
  }, []);

  // Roadside trees
  const trees = useMemo(() => {
    const arr = [];
    for (let z = 235; z >= 55; z -= 28) {
      arr.push({ x: 14.5, z });
      if (z < 115 || z > 225) arr.push({ x: -14.5, z });
    }
    for (let z = -380; z >= -565; z -= 30) {
      arr.push({ x: 14.5, z });
      arr.push({ x: -14.5, z });
    }
    return arr;
  }, []);

  useFrame(() => {
    const p = simState.timeProgress;
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);
    const lampPower = Math.max(0, 1 - daylight * 1.35);
    lampBulbRefs.current.forEach((mat) => {
      if (mat) {
        mat.emissiveIntensity = 0.2 + lampPower * 2.8;
      }
    });
    poolMatRefs.current.forEach((mat) => {
      if (mat) {
        mat.opacity = 0.08 + lampPower * 0.72;
      }
    });
  });

  return (
    <group>
      {/* Main Wet PBR Reflective Asphalt Roadway (z: +260 to -600, length 860m) */}
      <mesh position={[0, 0, -170]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22, 860]} />
        <MeshReflectorMaterial
          blur={[260, 90]}
          resolution={512}
          mixBlur={0.85}
          mixStrength={26}
          roughness={0.42}
          depthScale={0.8}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#161920"
          metalness={0.55}
          map={textures.roadMap}
          roughnessMap={textures.roadRoughnessMap}
          mirror={0.45}
        />
      </mesh>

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

      {/* Sidewalk Curbs */}
      {[-11.6, 11.6].map((xPos) => (
        <mesh key={xPos} position={[xPos, 0.14, -170]} receiveShadow>
          <boxGeometry args={[1.4, 0.28, 860]} />
          <meshStandardMaterial color="#3b4048" roughness={0.85} />
        </mesh>
      ))}

      {/* Steel Guardrails */}
      {[-10.9, 10.9].map((xPos) => (
        <mesh key={`rail-${xPos}`} position={[xPos, 0.65, -170]} castShadow>
          <boxGeometry args={[0.14, 0.28, 860]} />
          <meshStandardMaterial color="#7d8794" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}

      {/* Approach Land Ground (Howrah Side: z = 40 to 270) */}
      <mesh position={[0, -0.08, 155]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[320, 230]} />
        <meshStandardMaterial color="#1d281f" roughness={0.95} />
      </mesh>

      {/* Strand Road Land Ground (Kolkata Side: z = -360 to -610) */}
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

      {/* Streetlamps */}
      {lamps.map((lamp, idx) => {
        const x = lamp.side * 11.4;
        const armDir = -lamp.side;
        return (
          <group key={idx} position={[x, 0, lamp.z]}>
            <mesh position={[0, 3.8, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.14, 7.6, 8]} />
              <meshStandardMaterial color="#272c35" metalness={0.8} roughness={0.35} />
            </mesh>
            <mesh position={[armDir * 1.1, 7.5, 0]} rotation={[0, 0, armDir * 0.2]}>
              <boxGeometry args={[2.4, 0.12, 0.14]} />
              <meshStandardMaterial color="#272c35" metalness={0.8} roughness={0.35} />
            </mesh>
            <mesh position={[armDir * 2.1, 7.25, 0]}>
              <boxGeometry args={[0.65, 0.14, 0.32]} />
              <meshStandardMaterial
                ref={(el) => {
                  if (el) lampBulbRefs.current[idx] = el;
                }}
                color="#ffe5b4"
                emissive="#ffaa44"
                emissiveIntensity={2.6}
              />
            </mesh>
            {/* Warm Sodium Road Light Pool on Wet Asphalt */}
            <mesh position={[armDir * 3.8, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[12, 14]} />
              <meshBasicMaterial
                ref={(el) => {
                  if (el) poolMatRefs.current[idx] = el;
                }}
                map={textures.streetPoolMap}
                transparent
                opacity={0.75}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          </group>
        );
      })}

      {/* Kolkata City Buildings + Cyberpunk Neon Trim */}
      {buildings.map((b, idx) => (
        <group key={idx} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={b.color} roughness={0.84} />
          </mesh>
          {/* Glowing Window Grid Strip */}
          <mesh position={[b.x > 0 ? -b.w * 0.505 : b.w * 0.505, b.h * 0.55, 0]}>
            <boxGeometry args={[0.1, b.h * 0.55, b.d * 0.72]} />
            <meshStandardMaterial
              color="#ffd699"
              emissive="#ff9f3f"
              emissiveIntensity={0.65}
            />
          </mesh>
          {/* Cyberpunk Neon Storefront Sign */}
          <mesh position={[b.x > 0 ? -b.w * 0.51 : b.w * 0.51, 3.6, 0]}>
            <boxGeometry args={[0.18, 0.7, b.d * 0.55]} />
            <meshBasicMaterial color={b.neon} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
