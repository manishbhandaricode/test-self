import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

function ForgedWheel({ position, isFront, wheelSpinRef, steerGroupRef }) {
  const spokes = [0, 1, 2, 3, 4, 5, 6];
  return (
    <group position={position} ref={steerGroupRef}>
      {/* Non-spinning M-Sport Brake Caliper */}
      <mesh position={[position[0] > 0 ? -0.06 : 0.06, 0.04, 0.14]}>
        <boxGeometry args={[0.1, 0.18, 0.14]} />
        <meshStandardMaterial color="#e02424" metalness={0.5} roughness={0.25} />
      </mesh>

      {/* Spinning Tire + Forged Alloy Rim */}
      <group ref={wheelSpinRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.27, 28]} />
          <meshStandardMaterial color="#121316" roughness={0.86} />
        </mesh>
        {/* Rim Barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.24, 0.24, 0.28, 24]} />
          <meshStandardMaterial color="#1e2229" metalness={0.9} roughness={0.22} />
        </mesh>
        {/* Brake Disc */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.12, 20]} />
          <meshStandardMaterial color="#8e96a3" metalness={0.85} roughness={0.3} />
        </mesh>
        {/* Y-Spoke Star Geometry */}
        {spokes.map((s) => (
          <mesh
            key={s}
            rotation={[(s * Math.PI * 2) / spokes.length, 0, 0]}
            position={[position[0] > 0 ? 0.13 : -0.13, 0, 0]}
          >
            <boxGeometry args={[0.03, 0.44, 0.035]} />
            <meshStandardMaterial color="#c9d1dc" metalness={0.92} roughness={0.18} />
          </mesh>
        ))}
        {/* Center Cap */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[position[0] > 0 ? 0.145 : -0.145, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
          <meshStandardMaterial color="#0066b1" metalness={0.7} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * High-detail BMW M4 Competition (G82) Exterior:
 * Clearcoat metallic body, carbon fiber roof/splitter/diffuser/mirrors,
 * vertical M-kidney grilles, laser angel-eye headlights + volumetric cones,
 * OLED taillights, amber turn signals, and quad exhausts.
 */
export default function BmwExterior({ textures }) {
  const flSteerRef = useRef();
  const frSteerRef = useRef();
  const wheelRefs = useRef([]);
  const leftHeadlightRef = useRef();
  const rightHeadlightRef = useRef();
  const leftTarget = useMemo(() => new THREE.Object3D(), []);
  const rightTarget = useMemo(() => new THREE.Object3D(), []);

  const brakeMatRef = useRef();
  const leftIndMatRef = useRef();
  const rightIndMatRef = useRef();
  const drlMatRef = useRef();
  const beamMatRef = useRef();

  const bodyPaint = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#0e5245', // Isle of Man Metallic Green
        metalness: 0.68,
        roughness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
    []
  );

  const carbonMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: textures.carbonMap,
        bumpMap: textures.carbonBump,
        bumpScale: 0.015,
        roughness: 0.24,
        metalness: 0.35,
        clearcoat: 0.9,
      }),
    [textures]
  );

  const darkTrimMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#101216',
        roughness: 0.4,
        metalness: 0.55,
      }),
    []
  );

  useFrame(() => {
    // Steering front wheels
    if (flSteerRef.current) flSteerRef.current.rotation.y = simState.steerAngle;
    if (frSteerRef.current) frSteerRef.current.rotation.y = simState.steerAngle;

    // Spin all 4 wheels
    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.x = -simState.wheelSpin;
    });

    // Headlight SpotLights & volumetric cones
    const hlOn = simState.headlights;
    const p = simState.timeProgress;
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);
    const nightBoost = 1.0 - daylight * 0.55;

    if (leftHeadlightRef.current) {
      leftHeadlightRef.current.intensity = hlOn ? 75 * nightBoost : 0;
    }
    if (rightHeadlightRef.current) {
      rightHeadlightRef.current.intensity = hlOn ? 75 * nightBoost : 0;
    }
    if (drlMatRef.current) {
      drlMatRef.current.emissiveIntensity = hlOn ? 3.2 : 0.8;
    }
    if (beamMatRef.current) {
      beamMatRef.current.opacity = hlOn ? 0.085 * nightBoost : 0;
    }

    // Brake / Reverse taillights
    if (brakeMatRef.current) {
      const braking = simState.brake > 0 || simState.driftIntensity > 0.2;
      brakeMatRef.current.emissiveIntensity = braking ? 4.2 : 1.4;
    }

    // Blinking Turn Signals
    const blink = simState.indicatorBlinkOn;
    const leftActive = blink && (simState.indicators === 'left' || simState.indicators === 'hazard');
    const rightActive = blink && (simState.indicators === 'right' || simState.indicators === 'hazard');
    if (leftIndMatRef.current) leftIndMatRef.current.emissiveIntensity = leftActive ? 4.5 : 0.05;
    if (rightIndMatRef.current) rightIndMatRef.current.emissiveIntensity = rightActive ? 4.5 : 0.05;
  });

  return (
    <group>
      {/* Headlight Targets attached in car space */}
      <primitive object={leftTarget} position={[-0.7, 0.2, -26]} />
      <primitive object={rightTarget} position={[0.7, 0.2, -26]} />

      {/* ─── Sculpted Lower Chassis & Widebody Fenders ─── */}
      <mesh position={[0, 0.5, 0]} material={bodyPaint} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.52, 4.52]} />
      </mesh>

      {/* Flared Front & Rear Wheel Arches */}
      {[-0.93, 0.93].map((fx) => (
        <React.Fragment key={fx}>
          <mesh position={[fx, 0.52, -1.42]} material={bodyPaint} castShadow>
            <boxGeometry args={[0.14, 0.44, 0.95]} />
          </mesh>
          <mesh position={[fx, 0.54, 1.42]} material={bodyPaint} castShadow>
            <boxGeometry args={[0.16, 0.48, 1.05]} />
          </mesh>
          {/* Carbon Side Skirts */}
          <mesh position={[fx * 1.01, 0.24, 0]} material={carbonMat}>
            <boxGeometry args={[0.1, 0.08, 2.35]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Sculpted Hood with M Power Dome (visible from cockpit!) */}
      <mesh position={[0, 0.8, -1.48]} rotation={[0.08, 0, 0]} material={bodyPaint} castShadow>
        <boxGeometry args={[1.72, 0.16, 1.48]} />
      </mesh>
      <mesh position={[0, 0.87, -1.35]} rotation={[0.08, 0, 0]} material={bodyPaint}>
        <boxGeometry args={[0.78, 0.07, 1.15]} />
      </mesh>

      {/* Rear Decklid & Trunk */}
      <mesh position={[0, 0.84, 1.72]} rotation={[-0.06, 0, 0]} material={bodyPaint} castShadow>
        <boxGeometry args={[1.76, 0.2, 0.95]} />
      </mesh>

      {/* Carbon Fiber Rear Lip Spoiler */}
      <mesh position={[0, 0.97, 2.18]} rotation={[0.25, 0, 0]} material={carbonMat} castShadow>
        <boxGeometry args={[1.66, 0.05, 0.18]} />
      </mesh>

      {/* Carbon Fiber Roof Panel (open inside so camera isn't blocked from interior, just thin roof) */}
      <mesh position={[0, 1.37, 0.15]} material={carbonMat} castShadow>
        <boxGeometry args={[1.38, 0.04, 1.65]} />
      </mesh>

      {/* Front Windshield Frame & Tinted Glass */}
      <mesh position={[0, 1.14, -0.78]} rotation={[-0.95, 0, 0]}>
        <boxGeometry args={[1.44, 0.95, 0.02]} />
        <meshPhysicalMaterial
          color="#a8d8ff"
          transparent
          opacity={0.18}
          roughness={0.05}
          metalness={0.1}
          transmission={0.2}
        />
      </mesh>
      {/* Rear Window */}
      <mesh position={[0, 1.16, 1.14]} rotation={[1.05, 0, 0]}>
        <boxGeometry args={[1.38, 0.85, 0.02]} />
        <meshPhysicalMaterial color="#0b1018" transparent opacity={0.62} roughness={0.08} />
      </mesh>
      {/* A-Pillars & C-Pillars */}
      {[-0.72, 0.72].map((px) => (
        <React.Fragment key={`pillar-${px}`}>
          <mesh position={[px, 1.14, -0.78]} rotation={[-0.95, 0, 0]} material={darkTrimMat}>
            <boxGeometry args={[0.07, 0.96, 0.07]} />
          </mesh>
          <mesh position={[px, 1.15, 1.12]} rotation={[1.05, 0, 0]} material={bodyPaint}>
            <boxGeometry args={[0.1, 0.88, 0.1]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Carbon M-Sport Wing Mirrors */}
      {[-0.98, 0.98].map((mx) => (
        <group key={`mirror-${mx}`} position={[mx, 0.94, -0.55]}>
          <mesh material={carbonMat} castShadow>
            <boxGeometry args={[0.24, 0.12, 0.16]} />
          </mesh>
        </group>
      ))}

      {/* ─── Front Fascia: Iconic M4 Vertical Kidney Grilles + Carbon Splitter ─── */}
      {[-0.18, 0.18].map((gx) => (
        <mesh key={`grille-${gx}`} position={[gx, 0.48, -2.27]} material={darkTrimMat}>
          <boxGeometry args={[0.28, 0.44, 0.06]} />
        </mesh>
      ))}
      <mesh position={[0, 0.22, -2.31]} material={carbonMat} castShadow>
        <boxGeometry args={[1.92, 0.06, 0.26]} />
      </mesh>

      {/* BMW Laser Headlights + Angel-Eye DRLs + Volumetric Beams */}
      {[-0.68, 0.68].map((hx, idx) => (
        <group key={`hl-${hx}`} position={[hx, 0.6, -2.26]}>
          <mesh>
            <boxGeometry args={[0.36, 0.14, 0.08]} />
            <meshStandardMaterial
              ref={idx === 0 ? drlMatRef : undefined}
              color="#e6f7ff"
              emissive="#cceeff"
              emissiveIntensity={3.0}
            />
          </mesh>
          {/* Volumetric Light Cone */}
          <mesh position={[0, -0.15, -7.5]} rotation={[Math.PI / 2 + 0.04, 0, 0]}>
            <coneGeometry args={[2.1, 15, 20, 1, true]} />
            <meshBasicMaterial
              ref={idx === 0 ? beamMatRef : undefined}
              color="#d8f0ff"
              transparent
              opacity={0.085}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Real Dynamic SpotLights projecting onto Kolkata Asphalt */}
      <spotLight
        ref={leftHeadlightRef}
        position={[-0.68, 0.65, -2.3]}
        target={leftTarget}
        angle={0.48}
        penumbra={0.6}
        distance={68}
        decay={1.4}
        color="#e5f4ff"
        intensity={75}
      />
      <spotLight
        ref={rightHeadlightRef}
        position={[0.68, 0.65, -2.3]}
        target={rightTarget}
        angle={0.48}
        penumbra={0.6}
        distance={68}
        decay={1.4}
        color="#e5f4ff"
        intensity={75}
      />

      {/* Front & Rear Amber Turn Signals */}
      {[-0.86, 0.86].map((ix) => (
        <React.Fragment key={`ind-${ix}`}>
          <mesh position={[ix, 0.56, -2.27]}>
            <boxGeometry args={[0.1, 0.06, 0.06]} />
            <meshStandardMaterial
              ref={ix < 0 ? leftIndMatRef : rightIndMatRef}
              color="#ff9900"
              emissive="#ff8800"
              emissiveIntensity={0.05}
            />
          </mesh>
          <mesh position={[ix, 0.72, 2.27]}>
            <boxGeometry args={[0.14, 0.06, 0.06]} />
            <meshStandardMaterial
              color="#ff9900"
              emissive="#ff8800"
              emissiveIntensity={
                simState.indicatorBlinkOn &&
                (simState.indicators === (ix < 0 ? 'left' : 'right') ||
                  simState.indicators === 'hazard')
                  ? 4.5
                  : 0.05
              }
            />
          </mesh>
        </React.Fragment>
      ))}

      {/* Rear OLED Taillights + Carbon Diffuser + Quad Exhausts */}
      {[-0.66, 0.66].map((tx, idx) => (
        <mesh key={`tl-${tx}`} position={[tx, 0.72, 2.27]}>
          <boxGeometry args={[0.42, 0.12, 0.06]} />
          <meshStandardMaterial
            ref={idx === 0 ? brakeMatRef : undefined}
            color="#ff1e2d"
            emissive="#ff0f1e"
            emissiveIntensity={1.6}
          />
        </mesh>
      ))}
      <mesh position={[0, 0.28, 2.27]} material={carbonMat}>
        <boxGeometry args={[1.76, 0.2, 0.12]} />
      </mesh>
      {[-0.56, -0.4, 0.4, 0.56].map((ex) => (
        <mesh key={`ex-${ex}`} position={[ex, 0.26, 2.32]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.14, 14]} />
          <meshStandardMaterial color="#b4bcc8" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}

      {/* 4 Forged M Wheels */}
      <ForgedWheel
        position={[-0.92, 0.34, -1.42]}
        isFront
        steerGroupRef={flSteerRef}
        wheelSpinRef={(el) => (wheelRefs.current[0] = el)}
      />
      <ForgedWheel
        position={[0.92, 0.34, -1.42]}
        isFront
        steerGroupRef={frSteerRef}
        wheelSpinRef={(el) => (wheelRefs.current[1] = el)}
      />
      <ForgedWheel
        position={[-0.94, 0.34, 1.42]}
        wheelSpinRef={(el) => (wheelRefs.current[2] = el)}
      />
      <ForgedWheel
        position={[0.94, 0.34, 1.42]}
        wheelSpinRef={(el) => (wheelRefs.current[3] = el)}
      />
    </group>
  );
}
