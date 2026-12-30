import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

const waterVertexShader = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(pos.x * 0.14 + uTime * 1.4) * 0.16 + cos(pos.y * 0.18 - uTime * 1.1) * 0.14;
    pos.z += wave;
    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const waterFragmentShader = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  uniform float uTime;
  uniform float uDaylight;
  uniform vec3 uSkyColor;

  void main() {
    // Multi-layered procedural ripples for realistic Hooghly River glints
    float r1 = sin(vWorldPos.x * 0.45 + uTime * 1.8) * cos(vWorldPos.z * 0.35 - uTime * 1.3);
    float r2 = sin(vWorldPos.x * 1.15 - uTime * 2.4 + vWorldPos.z * 0.65);
    float ripple = (r1 + r2 * 0.5) * 0.5 + 0.5;

    vec3 deepNight = vec3(0.015, 0.032, 0.065);
    vec3 deepDay = vec3(0.055, 0.165, 0.235);
    vec3 baseWater = mix(deepNight, deepDay, uDaylight);

    // Bridge & skyline specular shimmer strip
    float centerGlow = exp(-abs(vWorldPos.x) * 0.022);
    vec3 bridgeLights = mix(vec3(0.95, 0.55, 0.18), vec3(0.25, 0.72, 1.0), smoothstep(0.2, 0.8, ripple));
    float nightFactor = 1.0 - uDaylight;

    vec3 color = mix(baseWater, uSkyColor * 0.55, 0.22 + ripple * 0.14);
    color += bridgeLights * centerGlow * (0.18 + ripple * 0.48) * nightFactor;

    // Moon / Sun specular highlight band
    float spec = pow(ripple, 6.0) * (0.28 + uDaylight * 0.35);
    color += vec3(0.85, 0.92, 1.0) * spec * centerGlow;

    gl_FragColor = vec4(color, 0.96);
  }
`;

/**
 * Animated Hooghly River flowing underneath Howrah Bridge with dynamic
 * day/night sky & bridge-light reflections + river ferry silhouettes.
 */
export default function HooghlyRiver() {
  const matRef = useRef();
  const ferry1Ref = useRef();
  const ferry2Ref = useRef();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDaylight: { value: 0 },
      uSkyColor: { value: new THREE.Color('#040711') },
    }),
    []
  );

  useFrame((state, dt) => {
    const p = simState.timeProgress;
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);

    if (matRef.current) {
      matRef.current.uniforms.uTime.value += dt;
      matRef.current.uniforms.uDaylight.value = daylight;
      if (state.scene.background instanceof THREE.Color) {
        matRef.current.uniforms.uSkyColor.value.copy(state.scene.background);
      }
    }

    // Gentle river boats cruising under Howrah Bridge
    if (ferry1Ref.current) {
      ferry1Ref.current.position.x += dt * 4.5;
      if (ferry1Ref.current.position.x > 220) ferry1Ref.current.position.x = -220;
    }
    if (ferry2Ref.current) {
      ferry2Ref.current.position.x -= dt * 3.2;
      if (ferry2Ref.current.position.x < -220) ferry2Ref.current.position.x = 220;
    }
  });

  return (
    <group>
      {/* River Surface */}
      <mesh position={[0, -12, -160]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[900, 380, 96, 64]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={waterVertexShader}
          fragmentShader={waterFragmentShader}
          uniforms={uniforms}
          transparent
        />
      </mesh>

      {/* Stone Riverbanks / Ghats */}
      <mesh position={[0, -6.5, 36]} receiveShadow>
        <boxGeometry args={[900, 13, 14]} />
        <meshStandardMaterial color="#2a2d34" roughness={0.9} />
      </mesh>
      <mesh position={[0, -6.5, -356]} receiveShadow>
        <boxGeometry args={[900, 13, 14]} />
        <meshStandardMaterial color="#2a2d34" roughness={0.9} />
      </mesh>

      {/* River Ferry 1 */}
      <group ref={ferry1Ref} position={[-90, -11.2, -120]}>
        <mesh castShadow>
          <boxGeometry args={[18, 2.2, 5.2]} />
          <meshStandardMaterial color="#1f3a52" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.0, 0]}>
          <boxGeometry args={[10, 2.0, 3.8]} />
          <meshStandardMaterial color="#d8dde4" roughness={0.5} />
        </mesh>
        <mesh position={[7.5, 2.4, 0]}>
          <sphereGeometry args={[0.4, 8, 8]} />
          <meshBasicMaterial color="#ffaa44" toneMapped={false} />
        </mesh>
      </group>

      {/* River Ferry 2 */}
      <group ref={ferry2Ref} position={[110, -11.2, -210]}>
        <mesh castShadow>
          <boxGeometry args={[14, 1.8, 4.4]} />
          <meshStandardMaterial color="#3c2a24" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.6, 0]}>
          <boxGeometry args={[7, 1.6, 3.2]} />
          <meshStandardMaterial color="#c9b49a" roughness={0.6} />
        </mesh>
        <mesh position={[-5.5, 2.1, 0]}>
          <sphereGeometry args={[0.35, 8, 8]} />
          <meshBasicMaterial color="#00e5ff" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
