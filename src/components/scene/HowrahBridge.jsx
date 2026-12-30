import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Iconic Howrah Bridge (Rabindra Setu) — 400m steel cantilever truss bridge
 * spanning z = +40 to z = -360 across the Hooghly River.
 * Features twin 48m main steel towers, diagonal latticework, overhead cross-bracing,
 * vertical suspension hangers, concrete piers, and night architectural lighting.
 */
export default function HowrahBridge() {
  const steelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#5a6370',
        metalness: 0.78,
        roughness: 0.36,
      }),
    []
  );

  const darkSteelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#343b45',
        metalness: 0.82,
        roughness: 0.42,
      }),
    []
  );

  // Build modular truss bays from z = +30 down to z = -350 (step 20m)
  const bays = useMemo(() => {
    const arr = [];
    for (let z = 30; z > -350; z -= 20) {
      const zMid = z - 10;
      // Authentic cantilever profile height: rises steeply at main towers (-40 and -280)
      const hAt = (zp) => {
        const d1 = Math.abs(zp - -40);
        const d2 = Math.abs(zp - -280);
        const dMin = Math.min(d1, d2);
        if (dMin < 15) return 44;
        if (dMin < 95) return Math.max(14, 44 - (dMin - 15) * 0.35);
        return 16;
      };
      const h1 = hAt(z);
      const h2 = hAt(z - 20);
      arr.push({ zStart: z, zEnd: z - 20, zMid, h1, h2, hAvg: (h1 + h2) * 0.5 });
    }
    return arr;
  }, []);

  const towerPositions = [-40, -280];
  const sideXs = [-11.8, 11.8];

  return (
    <group>
      {/* Massive Concrete River Piers under Main Towers */}
      {towerPositions.map((tz) => (
        <group key={`pier-${tz}`} position={[0, -6.5, tz]}>
          {sideXs.map((sx) => (
            <mesh key={sx} position={[sx, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[4.8, 13, 12]} />
              <meshStandardMaterial color="#3c4047" roughness={0.92} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Twin Main Cantilever Towers */}
      {towerPositions.map((tz) => (
        <group key={`tower-${tz}`} position={[0, 0, tz]}>
          {sideXs.map((sx) => (
            <group key={sx} position={[sx, 0, 0]}>
              <mesh position={[0, 24, 0]} material={steelMat} castShadow>
                <boxGeometry args={[1.9, 48, 2.2]} />
              </mesh>
              <mesh position={[0, 24, -3.5]} material={steelMat} castShadow>
                <boxGeometry args={[1.4, 48, 1.4]} />
              </mesh>
              <mesh position={[0, 24, 3.5]} material={steelMat} castShadow>
                <boxGeometry args={[1.4, 48, 1.4]} />
              </mesh>
            </group>
          ))}
          {/* Overhead Portal Cross-Girders */}
          {[14, 28, 42, 47].map((py) => (
            <mesh key={py} position={[0, py, 0]} material={darkSteelMat} castShadow>
              <boxGeometry args={[25.5, 1.5, 2.4]} />
            </mesh>
          ))}
          {/* Architectural Tower Floodlight Accent */}
          <mesh position={[0, 48.2, 0]}>
            <boxGeometry args={[24, 0.4, 0.8]} />
            <meshBasicMaterial color="#ff9d42" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Cantilever Truss Bays, Diagonal Chords & Overhead Bracing */}
      {bays.map((b, idx) => {
        const dz = b.zEnd - b.zStart; // -20
        const dy = b.h2 - b.h1;
        const chordLen = Math.hypot(dz, dy);
        const chordAngle = Math.atan2(dy, -dz);

        const diagLen = Math.hypot(20, b.hAvg);
        const diagAngle = Math.atan2(b.hAvg, 20);

        return (
          <group key={idx}>
            {sideXs.map((sx) => (
              <group key={sx} position={[sx, 0, 0]}>
                {/* Vertical Steel Hanger / Post */}
                <mesh position={[0, b.h1 * 0.5, b.zStart]} material={steelMat} castShadow>
                  <boxGeometry args={[0.75, b.h1, 0.75]} />
                </mesh>

                {/* Top Chord Beam */}
                <mesh
                  position={[0, b.hAvg, b.zMid]}
                  rotation={[chordAngle, 0, 0]}
                  material={steelMat}
                  castShadow
                >
                  <boxGeometry args={[0.9, 0.9, chordLen]} />
                </mesh>

                {/* Diagonal Truss Brace */}
                <mesh
                  position={[0, b.hAvg * 0.5, b.zMid]}
                  rotation={[idx % 2 === 0 ? diagAngle : -diagAngle, 0, 0]}
                  material={darkSteelMat}
                >
                  <boxGeometry args={[0.5, 0.5, diagLen]} />
                </mesh>

                {/* Bottom Deck Edge Girder */}
                <mesh position={[0, -0.5, b.zMid]} material={darkSteelMat}>
                  <boxGeometry args={[1.4, 1.4, 20.2]} />
                </mesh>
              </group>
            ))}

            {/* Overhead Transverse Cross-Tie every bay */}
            <mesh position={[0, b.hAvg, b.zMid]} material={darkSteelMat}>
              <boxGeometry args={[24.4, 0.65, 0.7]} />
            </mesh>

            {/* Warm / Cyan Bridge Deck Accent Strips */}
            <mesh position={[-10.8, 1.2, b.zMid]}>
              <boxGeometry args={[0.15, 0.15, 16]} />
              <meshBasicMaterial color="#ff9d42" toneMapped={false} />
            </mesh>
            <mesh position={[10.8, 1.2, b.zMid]}>
              <boxGeometry args={[0.15, 0.15, 16]} />
              <meshBasicMaterial color="#ff9d42" toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
