import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Blender-style architectural model of Howrah Junction Station:
 * Indo-Saracenic red-brick wings, grand central clock tower, arched colonnades,
 * corner cupolas/domes, and glowing station signage.
 */
export default function HowrahStation({ textures }) {
  const brickMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.brickMap,
        bumpMap: textures.brickBump,
        bumpScale: 0.14,
        roughness: 0.82,
        metalness: 0.05,
      }),
    [textures]
  );

  const stoneTrimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#c9b39b',
        roughness: 0.72,
      }),
    []
  );

  const roofDomeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2b333d',
        roughness: 0.45,
        metalness: 0.5,
      }),
    []
  );

  const archIndices = [-30, -21, -12, 12, 21, 30];

  return (
    <group position={[-36, 0, 175]} rotation={[0, Math.PI / 2, 0]}>
      {/* Raised Station Plinth */}
      <mesh position={[0, 0.6, 0]} receiveShadow>
        <boxGeometry args={[84, 1.2, 22]} />
        <meshStandardMaterial color="#3c3a38" roughness={0.9} />
      </mesh>

      {/* Main Long Red-Brick Facade */}
      <mesh position={[0, 8.5, -2]} material={brickMat} castShadow receiveShadow>
        <boxGeometry args={[78, 15, 14]} />
      </mesh>

      {/* Sandstone Cornice & Parapet Trim */}
      <mesh position={[0, 16.2, -2]} material={stoneTrimMat}>
        <boxGeometry args={[79.5, 1.1, 14.8]} />
      </mesh>

      {/* Central Grand Clock Tower */}
      <group position={[0, 0, 1]}>
        <mesh position={[0, 15.5, 0]} material={brickMat} castShadow>
          <boxGeometry args={[12, 30, 12]} />
        </mesh>
        {/* Tower Trim Bands */}
        <mesh position={[0, 21, 0]} material={stoneTrimMat}>
          <boxGeometry args={[12.8, 0.9, 12.8]} />
        </mesh>
        <mesh position={[0, 30.2, 0]} material={stoneTrimMat}>
          <boxGeometry args={[13.2, 1.2, 13.2]} />
        </mesh>
        {/* Tower Dome / Cupola */}
        <mesh position={[0, 34, 0]} material={roofDomeMat} castShadow>
          <sphereGeometry args={[5.4, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        </mesh>
        <mesh position={[0, 39.2, 0]} material={stoneTrimMat}>
          <cylinderGeometry args={[0.2, 0.5, 3.2, 12]} />
        </mesh>

        {/* Glowing Clock Face (facing road) */}
        <mesh position={[0, 25.5, 6.1]}>
          <circleGeometry args={[2.5, 32]} />
          <meshStandardMaterial
            color="#fff6dd"
            emissive="#ffcf77"
            emissiveIntensity={1.6}
          />
        </mesh>
        <mesh position={[0, 25.5, 6.02]} material={stoneTrimMat}>
          <ringGeometry args={[2.5, 2.95, 32]} />
        </mesh>

        {/* Glowing "HOWRAH" Neon / LED Signboard */}
        <mesh position={[0, 17.5, 6.2]}>
          <boxGeometry args={[10.5, 2.2, 0.4]} />
          <meshStandardMaterial color="#121722" roughness={0.4} />
        </mesh>
        <mesh position={[0, 17.5, 6.45]}>
          <planeGeometry args={[9.8, 1.4]} />
          <meshBasicMaterial color="#ff5522" toneMapped={false} />
        </mesh>
      </group>

      {/* Left & Right Corner Towers + Domes */}
      {[-34, 34].map((xPos) => (
        <group key={xPos} position={[xPos, 0, 0]}>
          <mesh position={[0, 11.5, 0]} material={brickMat} castShadow>
            <boxGeometry args={[9.5, 22, 12]} />
          </mesh>
          <mesh position={[0, 22.6, 0]} material={stoneTrimMat}>
            <boxGeometry args={[10.2, 0.8, 12.6]} />
          </mesh>
          <mesh position={[0, 25.2, 0]} material={roofDomeMat} castShadow>
            <sphereGeometry args={[4.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          </mesh>
        </group>
      ))}

      {/* Illuminated Arched Windows along Facade */}
      {archIndices.map((xPos) => (
        <group key={xPos} position={[xPos, 0, 5.1]}>
          {/* Ground Colonnade Arch */}
          <mesh position={[0, 4.4, 0]}>
            <boxGeometry args={[5.2, 7.6, 0.4]} />
            <meshStandardMaterial
              color="#ffe0a6"
              emissive="#ff9f40"
              emissiveIntensity={1.15}
            />
          </mesh>
          {/* Upper Arched Window */}
          <mesh position={[0, 11.4, 0]}>
            <boxGeometry args={[3.8, 4.4, 0.4]} />
            <meshStandardMaterial
              color="#ffdca8"
              emissive="#ffaa44"
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>
      ))}

      {/* Forecourt Canopy */}
      <mesh position={[0, 6.2, 8.2]} material={roofDomeMat} castShadow>
        <boxGeometry args={[28, 0.45, 7.5]} />
      </mesh>
    </group>
  );
}
