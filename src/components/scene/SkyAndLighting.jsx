import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

// Keyframe colors for smooth Night -> Dawn -> Day -> Dusk -> Night time-lapse
const SKY_NIGHT = new THREE.Color('#040711');
const SKY_DAWN = new THREE.Color('#ff7b54');
const SKY_DAY = new THREE.Color('#5aa9e6');
const SKY_DUSK = new THREE.Color('#c84b6e');

const FOG_NIGHT = new THREE.Color('#070b18');
const FOG_DAWN = new THREE.Color('#ff9d76');
const FOG_DAY = new THREE.Color('#a7d2f2');
const FOG_DUSK = new THREE.Color('#6b3058');

const SUN_NIGHT = new THREE.Color('#7ca7ff');
const SUN_DAWN = new THREE.Color('#ff9457');
const SUN_DAY = new THREE.Color('#fff4e0');
const SUN_DUSK = new THREE.Color('#ff6b4a');

function sampleCycleColor(progress, cNight, cDawn, cDay, cDusk, outColor) {
  const p = ((progress % 1) + 1) % 1;
  if (p < 0.25) {
    return outColor.copy(cNight).lerp(cDawn, p / 0.25);
  }
  if (p < 0.5) {
    return outColor.copy(cDawn).lerp(cDay, (p - 0.25) / 0.25);
  }
  if (p < 0.75) {
    return outColor.copy(cDay).lerp(cDusk, (p - 0.5) / 0.25);
  }
  return outColor.copy(cDusk).lerp(cNight, (p - 0.75) / 0.25);
}

/**
 * Smooth Day <-> Dawn <-> Dusk <-> Night time-lapse lighting & atmospheric sky.
 */
export default function SkyAndLighting() {
  const { scene } = useThree();
  const dirLightRef = useRef();
  const hemiLightRef = useRef();
  const sunMeshRef = useRef();
  const moonMeshRef = useRef();
  const starsGroupRef = useRef();

  const tempSky = useRef(new THREE.Color());
  const tempFog = useRef(new THREE.Color());
  const tempSun = useRef(new THREE.Color());

  useFrame(() => {
    const p = simState.timeProgress; // 0=Night, 0.25=Dawn, 0.5=Day, 0.75=Dusk
    const skyCol = sampleCycleColor(p, SKY_NIGHT, SKY_DAWN, SKY_DAY, SKY_DUSK, tempSky.current);
    const fogCol = sampleCycleColor(p, FOG_NIGHT, FOG_DAWN, FOG_DAY, FOG_DUSK, tempFog.current);
    const sunCol = sampleCycleColor(p, SUN_NIGHT, SUN_DAWN, SUN_DAY, SUN_DUSK, tempSun.current);

    scene.background = skyCol;
    if (scene.fog) {
      scene.fog.color.copy(fogCol);
    }

    // Daylight factor: 0 at midnight, 1 at noon
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);

    // Sun arc across Kolkata sky
    const sunAngle = (p - 0.25) * Math.PI * 2;
    const sunX = Math.cos(sunAngle) * 180;
    const sunY = Math.sin(sunAngle) * 140;
    const sunZ = -180;

    if (sunMeshRef.current) {
      sunMeshRef.current.position.set(sunX, sunY, sunZ);
      sunMeshRef.current.visible = sunY > -15;
      sunMeshRef.current.material.color.copy(sunCol);
    }

    if (moonMeshRef.current) {
      moonMeshRef.current.position.set(-sunX * 0.85, Math.max(-20, -sunY * 0.85 + 25), -220);
      moonMeshRef.current.visible = daylight < 0.45;
    }

    if (dirLightRef.current) {
      if (daylight > 0.15) {
        dirLightRef.current.position.set(sunX, Math.max(18, sunY), sunZ + 80);
        dirLightRef.current.intensity = 0.5 + daylight * 2.6;
        dirLightRef.current.color.copy(sunCol);
      } else {
        // Moonlight
        dirLightRef.current.position.set(-60, 75, -140);
        dirLightRef.current.intensity = 0.45;
        dirLightRef.current.color.set('#7fa8e8');
      }
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = 0.22 + daylight * 0.72;
      hemiLightRef.current.color.copy(skyCol);
      hemiLightRef.current.groundColor.set(daylight > 0.35 ? '#2c333f' : '#090d16');
    }

    if (starsGroupRef.current) {
      starsGroupRef.current.visible = daylight < 0.45;
    }
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#070b18', 0.0011]} />

      {/* Procedural Zero-Cost Studio/Cyberpunk HDRI Environment for Blender-like PBR Reflections */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#1e40af"
          position={[0, 12, -20]}
          scale={[30, 6, 1]}
          rotation={[Math.PI / 4, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={2.5}
          color="#ff8c38"
          position={[-18, 6, -5]}
          scale={[24, 3, 1]}
          rotation={[0, Math.PI / 2, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#00e5ff"
          position={[18, 6, -5]}
          scale={[24, 3, 1]}
          rotation={[0, -Math.PI / 2, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.4}
          color="#dbeafe"
          position={[0, 22, 0]}
          scale={18}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </Environment>

      <hemisphereLight ref={hemiLightRef} args={['#0a1228', '#090d16', 0.35]} />

      <directionalLight
        ref={dirLightRef}
        position={[-60, 75, -140]}
        intensity={0.5}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={420}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={110}
        shadow-camera-bottom={-110}
        shadow-bias={-0.0005}
      />

      {/* Sun Disc */}
      <mesh ref={sunMeshRef} position={[0, -50, -180]}>
        <sphereGeometry args={[12, 32, 32]} />
        <meshBasicMaterial color="#ff9457" toneMapped={false} />
      </mesh>

      {/* Moon Disc */}
      <mesh ref={moonMeshRef} position={[-60, 75, -220]}>
        <sphereGeometry args={[8, 32, 32]} />
        <meshBasicMaterial color="#dbeaff" toneMapped={false} />
      </mesh>

      {/* Night Stars */}
      <group ref={starsGroupRef}>
        <Stars radius={260} depth={80} count={2800} factor={4} saturation={0.2} fade speed={0.2} />
      </group>
    </>
  );
}
