import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

function ForgedWheel({ position, wheelSpinRef, steerGroupRef }) {
  const spokes = [0, 1, 2, 3, 4, 5, 6, 7];
  const isRight = position[0] > 0;
  return (
    <group position={position} ref={steerGroupRef}>
      {/* M-Sport Red Brake Caliper */}
      <mesh position={[isRight ? -0.06 : 0.06, 0.05, 0.14]}>
        <boxGeometry args={[0.1, 0.19, 0.15]} />
        <meshStandardMaterial color="#e01e2b" metalness={0.55} roughness={0.25} />
      </mesh>

      {/* Spinning Tire + Forged M-Alloy Wheel */}
      <group ref={wheelSpinRef}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.27, 32]} />
          <meshStandardMaterial color="#101215" roughness={0.85} />
        </mesh>
        {/* Gloss Black Inner Barrel */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.25, 0.25, 0.28, 28]} />
          <meshStandardMaterial color="#0e1014" metalness={0.92} roughness={0.18} />
        </mesh>
        {/* Drilled Brake Rotor */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.21, 0.21, 0.12, 24]} />
          <meshStandardMaterial color="#8f98a6" metalness={0.88} roughness={0.28} />
        </mesh>
        {/* Machined Forged Y-Spokes */}
        {spokes.map((s) => (
          <mesh
            key={s}
            rotation={[(s * Math.PI * 2) / spokes.length, 0, 0]}
            position={[isRight ? 0.135 : -0.135, 0, 0]}
          >
            <boxGeometry args={[0.028, 0.46, 0.032]} />
            <meshStandardMaterial color="#bfc8d4" metalness={0.94} roughness={0.16} />
          </mesh>
        ))}
        {/* BMW Center Cap */}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[isRight ? 0.15 : -0.15, 0, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.02, 16]} />
          <meshStandardMaterial color="#0066b1" metalness={0.7} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Spline-Sculpted Frozen Matte Black BMW M4 Competition (G82):
 * - ExtrudeGeometry fastback coupe silhouette (zero boxy side profile)
 * - Frozen Matte Black satin PBR finish reflecting studio/city HDRI
 * - Recessed BMW Laser Headlights with Double-L DRLs + Twin Projectors + Road Cutoff Map
 * - Iconic Vertical M4 Kidney Grilles, Carbon Splitter/Roof/Diffuser, Quad Exhausts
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
  const drlMatsRef = useRef([]);
  const beamMatRef = useRef();

  // Frozen Matte Black Stealth Paint
  const matteBlackBody = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#111318',
        metalness: 0.62,
        roughness: 0.44,
        clearcoat: 0.28,
        clearcoatRoughness: 0.36,
      }),
    []
  );

  const glossBlackTrim = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#090a0d',
        metalness: 0.75,
        roughness: 0.14,
        clearcoat: 1.0,
      }),
    []
  );

  const carbonMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: textures.carbonMap,
        bumpMap: textures.carbonBump,
        bumpScale: 0.014,
        roughness: 0.22,
        metalness: 0.35,
        clearcoat: 0.9,
      }),
    [textures]
  );

  // Sculpted Coupe Side-Profile via ExtrudeGeometry (extruded along X, then centered)
  const lowerBodyGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-2.28, 0.24);
    shape.lineTo(-2.26, 0.56);
    shape.quadraticCurveTo(-2.12, 0.74, -1.65, 0.8);
    shape.lineTo(-0.82, 0.86);
    shape.lineTo(1.25, 0.9);
    shape.quadraticCurveTo(2.05, 0.92, 2.26, 0.82);
    shape.lineTo(2.28, 0.3);
    shape.lineTo(1.85, 0.24);
    shape.lineTo(-2.28, 0.24);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 1.76,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 16,
    });
    geo.rotateY(-Math.PI / 2);
    geo.translate(0.88, 0, 0);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Sculpted Side Haunches / Roof C-Pillar Arch Frames
  const roofSideGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.86, 0.84);
    shape.quadraticCurveTo(-0.46, 1.32, 0.02, 1.36);
    shape.lineTo(0.62, 1.35);
    shape.quadraticCurveTo(1.22, 1.24, 1.66, 0.88);
    shape.lineTo(1.42, 0.88);
    shape.quadraticCurveTo(1.06, 1.18, 0.56, 1.26);
    shape.lineTo(0.04, 1.27);
    shape.quadraticCurveTo(-0.38, 1.23, -0.74, 0.84);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, []);

  useFrame(() => {
    if (flSteerRef.current) flSteerRef.current.rotation.y = simState.steerAngle;
    if (frSteerRef.current) frSteerRef.current.rotation.y = simState.steerAngle;

    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.x = -simState.wheelSpin;
    });

    const hlOn = simState.headlights;
    const p = simState.timeProgress;
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);
    const nightBoost = 1.0 - daylight * 0.55;

    if (leftHeadlightRef.current) {
      leftHeadlightRef.current.intensity = hlOn ? 95 * nightBoost : 0;
    }
    if (rightHeadlightRef.current) {
      rightHeadlightRef.current.intensity = hlOn ? 95 * nightBoost : 0;
    }
    drlMatsRef.current.forEach((mat) => {
      if (mat) mat.emissiveIntensity = hlOn ? 3.8 : 1.1;
    });
    if (beamMatRef.current) {
      beamMatRef.current.opacity = hlOn ? 0.095 * nightBoost : 0;
    }

    if (brakeMatRef.current) {
      const braking = simState.brake > 0 || simState.driftIntensity > 0.2;
      brakeMatRef.current.emissiveIntensity = braking ? 4.8 : 1.8;
    }

    const blink = simState.indicatorBlinkOn;
    const leftActive = blink && (simState.indicators === 'left' || simState.indicators === 'hazard');
    const rightActive = blink && (simState.indicators === 'right' || simState.indicators === 'hazard');
    if (leftIndMatRef.current) leftIndMatRef.current.emissiveIntensity = leftActive ? 5.0 : 0.05;
    if (rightIndMatRef.current) rightIndMatRef.current.emissiveIntensity = rightActive ? 5.0 : 0.05;
  });

  return (
    <group>
      <primitive object={leftTarget} position={[-0.7, 0.05, -28]} />
      <primitive object={rightTarget} position={[0.7, 0.05, -28]} />

      {/* ─── Sculpted Matte Black Coupe Body ─── */}
      <mesh geometry={lowerBodyGeo} material={matteBlackBody} castShadow receiveShadow />

      {/* Left & Right Sculpted Roof Arches */}
      <mesh position={[-0.72, 0, 0]} geometry={roofSideGeo} material={matteBlackBody} castShadow />
      <mesh position={[0.82, 0, 0]} geometry={roofSideGeo} material={matteBlackBody} castShadow />

      {/* Carbon Fiber Roof Panel */}
      <mesh position={[0, 1.365, 0.28]} material={carbonMat} castShadow>
        <boxGeometry args={[1.44, 0.035, 1.05]} />
      </mesh>

      {/* Sculpted Hood M Power Dome */}
      <mesh position={[0, 0.85, -1.38]} rotation={[0.08, 0, 0]} material={matteBlackBody} castShadow>
        <boxGeometry args={[0.82, 0.07, 1.24]} />
      </mesh>

      {/* Widebody Flared Fenders & Carbon Side Skirts */}
      {[-0.93, 0.93].map((fx) => (
        <React.Fragment key={fx}>
          <mesh position={[fx, 0.48, -1.42]} material={matteBlackBody} castShadow>
            <boxGeometry args={[0.14, 0.4, 0.92]} />
          </mesh>
          <mesh position={[fx, 0.5, 1.42]} material={matteBlackBody} castShadow>
            <boxGeometry args={[0.16, 0.44, 1.02]} />
          </mesh>
          <mesh position={[fx * 1.01, 0.23, 0]} material={carbonMat}>
            <boxGeometry args={[0.1, 0.07, 2.32]} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Front Windshield & Rear Glass */}
      <mesh position={[0, 1.11, -0.45]} rotation={[-0.92, 0, 0]}>
        <boxGeometry args={[1.42, 0.96, 0.018]} />
        <meshPhysicalMaterial color="#9ad0ff" transparent opacity={0.16} roughness={0.05} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.12, 1.15]} rotation={[1.08, 0, 0]}>
        <boxGeometry args={[1.38, 0.92, 0.02]} />
        <meshPhysicalMaterial color="#070a10" transparent opacity={0.7} roughness={0.08} />
      </mesh>

      {/* Carbon M-Sport Wing Mirrors */}
      {[-0.98, 0.98].map((mx) => (
        <mesh key={`mirror-${mx}`} position={[mx, 0.93, -0.56]} material={carbonMat} castShadow>
          <boxGeometry args={[0.24, 0.11, 0.16]} />
        </mesh>
      ))}

      {/* Carbon Rear Lip Spoiler */}
      <mesh position={[0, 0.94, 2.22]} rotation={[0.22, 0, 0]} material={carbonMat} castShadow>
        <boxGeometry args={[1.64, 0.045, 0.16]} />
      </mesh>

      {/* ─── Iconic Vertical M4 Kidney Grilles + Horizontal Slats + Splitter ─── */}
      {[-0.19, 0.19].map((gx) => (
        <group key={`grille-${gx}`} position={[gx, 0.46, -2.31]}>
          <mesh material={glossBlackTrim}>
            <boxGeometry args={[0.31, 0.48, 0.06]} />
          </mesh>
          {[-0.16, -0.08, 0, 0.08, 0.16].map((sy) => (
            <mesh key={sy} position={[0, sy, -0.032]} material={matteBlackBody}>
              <boxGeometry args={[0.26, 0.024, 0.02]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 0.21, -2.35]} material={carbonMat} castShadow>
        <boxGeometry args={[1.92, 0.055, 0.24]} />
      </mesh>

      {/* ─── Authentic BMW Laser Headlights + Double-L DRLs + Twin Projectors ─── */}
      {[-0.68, 0.68].map((hx, idx) => (
        <group key={`hl-${hx}`} position={[hx, 0.58, -2.28]}>
          <mesh material={glossBlackTrim}>
            <boxGeometry args={[0.42, 0.16, 0.1]} />
          </mesh>
          {[-0.1, 0.1].map((px, pIdx) => (
            <group key={pIdx} position={[px, 0.01, -0.045]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.042, 0.042, 0.03, 16]} />
                <meshStandardMaterial
                  color="#ffffff"
                  emissive="#dff6ff"
                  emissiveIntensity={simState.headlights ? 3.5 : 0.2}
                />
              </mesh>
              <mesh position={[0, -0.052, -0.01]}>
                <boxGeometry args={[0.14, 0.018, 0.015]} />
                <meshStandardMaterial
                  ref={(el) => {
                    drlMatsRef.current[idx * 2 + pIdx] = el;
                  }}
                  color="#e8f9ff"
                  emissive="#c4f1ff"
                  emissiveIntensity={3.6}
                />
              </mesh>
              <mesh position={[hx < 0 ? -0.065 : 0.065, -0.01, -0.01]}>
                <boxGeometry args={[0.018, 0.095, 0.015]} />
                <meshStandardMaterial color="#e8f9ff" emissive="#c4f1ff" emissiveIntensity={3.6} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.062, -0.048]}>
            <boxGeometry args={[0.32, 0.012, 0.012]} />
            <meshBasicMaterial color="#0099ff" toneMapped={false} />
          </mesh>

          {/* Soft Volumetric Headlight Beam Cone */}
          <mesh position={[0, -0.14, -7.8]} rotation={[Math.PI / 2 + 0.035, 0, 0]}>
            <coneGeometry args={[2.1, 15.5, 20, 1, true]} />
            <meshBasicMaterial
              ref={idx === 0 ? beamMatRef : undefined}
              color="#d8f2ff"
              transparent
              opacity={0.095}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Real Projector SpotLights with European Z-Step Cutoff Texture */}
      <spotLight
        ref={leftHeadlightRef}
        position={[-0.68, 0.62, -2.35]}
        target={leftTarget}
        map={textures.projectorMap}
        angle={0.52}
        penumbra={0.5}
        distance={75}
        decay={1.35}
        color="#e8f6ff"
        intensity={95}
      />
      <spotLight
        ref={rightHeadlightRef}
        position={[0.68, 0.62, -2.35]}
        target={rightTarget}
        map={textures.projectorMap}
        angle={0.52}
        penumbra={0.5}
        distance={75}
        decay={1.35}
        color="#e8f6ff"
        intensity={95}
      />

      {/* Front & Rear Amber Turn Signals */}
      {[-0.86, 0.86].map((ix) => (
        <React.Fragment key={`ind-${ix}`}>
          <mesh position={[ix, 0.56, -2.32]}>
            <boxGeometry args={[0.1, 0.055, 0.05]} />
            <meshStandardMaterial
              ref={ix < 0 ? leftIndMatRef : rightIndMatRef}
              color="#ff9900"
              emissive="#ff8800"
              emissiveIntensity={0.05}
            />
          </mesh>
          <mesh position={[ix, 0.72, 2.3]}>
            <boxGeometry args={[0.14, 0.055, 0.05]} />
            <meshStandardMaterial
              color="#ff9900"
              emissive="#ff8800"
              emissiveIntensity={
                simState.indicatorBlinkOn &&
                (simState.indicators === (ix < 0 ? 'left' : 'right') ||
                  simState.indicators === 'hazard')
                  ? 5.0
                  : 0.05
              }
            />
          </mesh>
        </React.Fragment>
      ))}

      {/* Rear OLED Taillights + Carbon Diffuser + Quad Exhausts */}
      {[-0.65, 0.65].map((tx, idx) => (
        <mesh key={`tl-${tx}`} position={[tx, 0.72, 2.3]}>
          <boxGeometry args={[0.46, 0.11, 0.05]} />
          <meshStandardMaterial
            ref={idx === 0 ? brakeMatRef : undefined}
            color="#ff1a2a"
            emissive="#ff0d1f"
            emissiveIntensity={1.8}
          />
        </mesh>
      ))}
      <mesh position={[0, 0.28, 2.3]} material={carbonMat}>
        <boxGeometry args={[1.76, 0.18, 0.12]} />
      </mesh>
      {[-0.56, -0.4, 0.4, 0.56].map((ex) => (
        <mesh key={`ex-${ex}`} position={[ex, 0.26, 2.35]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.14, 14]} />
          <meshStandardMaterial color="#b4bcc8" metalness={0.95} roughness={0.18} />
        </mesh>
      ))}

      {/* 4 Forged M Wheels */}
      <ForgedWheel
        position={[-0.92, 0.34, -1.42]}
        steerGroupRef={flSteerRef}
        wheelSpinRef={(el) => (wheelRefs.current[0] = el)}
      />
      <ForgedWheel
        position={[0.92, 0.34, -1.42]}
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
