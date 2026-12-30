import React, { useRef, Suspense } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Stars, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

// Keyframe colors for smooth Night -> Dawn -> Day -> Dusk -> Night time-lapse
const SKY_NIGHT = new THREE.Color('#0a1326');
const SKY_DAWN = new THREE.Color('#ff7b54');
const SKY_DAY = new THREE.Color('#5aa9e6');
const SKY_DUSK = new THREE.Color('#c84b6e');

const FOG_NIGHT = new THREE.Color('#0d1830');
const FOG_DAWN = new THREE.Color('#ff9d76');
const FOG_DAY = new THREE.Color('#a7d2f2');
const FOG_DUSK = new THREE.Color('#6b3058');

const SUN_NIGHT = new THREE.Color('#9ec2ff');
const SUN_DAWN = new THREE.Color('#ff9457');
const SUN_DAY = new THREE.Color('#fff4e0');
const SUN_DUSK = new THREE.Color('#ff6b4a');

function sampleCycleColor(progress, cNight, cDawn, cDay, cDusk, outColor) {
  const p = ((progress % 1) + 1) % 1;
  if (p < 0.25) return outColor.copy(cNight).lerp(cDawn, p / 0.25);
  if (p < 0.5) return outColor.copy(cDawn).lerp(cDay, (p - 0.25) / 0.25);
  if (p < 0.75) return outColor.copy(cDay).lerp(cDusk, (p - 0.5) / 0.25);
  return outColor.copy(cDusk).lerp(cNight, (p - 0.75) / 0.25);
}

/**
 * Smooth Day <-> Dawn <-> Dusk <-> Night time-lapse lighting with real
 * 4K Shanghai Bund riverfront HDRI reflections for rich night visibility.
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
    const p = simState.timeProgress;
    const skyCol = sampleCycleColor(p, SKY_NIGHT, SKY_DAWN, SKY_DAY, SKY_DUSK, tempSky.current);
    const fogCol = sampleCycleColor(p, FOG_NIGHT, FOG_DAWN, FOG_DAY, FOG_DUSK, tempFog.current);
    const sunCol = sampleCycleColor(p, SUN_NIGHT, SUN_DAWN, SUN_DAY, SUN_DUSK, tempSun.current);

    scene.background = skyCol;
    if (scene.fog) {
      scene.fog.color.copy(fogCol);
    }

    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);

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
        dirLightRef.current.intensity = 1.0 + daylight * 2.2;
        dirLightRef.current.color.copy(sunCol);
      } else {
        // Strong silver-blue moonlight so bridge & buildings stay clearly visible at night
        dirLightRef.current.position.set(-60, 80, -140);
        dirLightRef.current.intensity = 1.15;
        dirLightRef.current.color.set('#a8c8ff');
      }
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = 0.65 + daylight * 0.6;
      hemiLightRef.current.color.copy(skyCol);
      hemiLightRef.current.groundColor.set(daylight > 0.35 ? '#3b4454' : '#1b2436');
    }

    if (starsGroupRef.current) {
      starsGroupRef.current.visible = daylight < 0.45;
    }

    // Balance HDRI reflection strength between Day and Night
    scene.environmentIntensity = 0.78 - daylight * 0.36;
  });

  return (
    <>
      <fogExp2 attach="fog" args={['#0d1830', 0.001]} />

      {/* Real 4K Riverfront Night/City HDRI for Blender-grade car & water reflections */}
      <Suspense fallback={null}>
        <Environment files="/env/shanghai_bund_4k.hdr" environmentIntensity={1.25} />
      </Suspense>

      <hemisphereLight ref={hemiLightRef} args={['#1a2b4d', '#1b2436', 0.7]} />

      <directionalLight
        ref={dirLightRef}
        position={[-60, 80, -140]}
        intensity={1.15}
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

      <mesh ref={sunMeshRef} position={[0, -50, -180]}>
        <sphereGeometry args={[12, 32, 32]} />
        <meshBasicMaterial color="#ff9457" toneMapped={false} />
      </mesh>

      <mesh ref={moonMeshRef} position={[-60, 75, -220]}>
        <sphereGeometry args={[8, 32, 32]} />
        <meshBasicMaterial color="#dbeaff" toneMapped={false} />
      </mesh>

      <group ref={starsGroupRef}>
        <Stars radius={260} depth={80} count={2800} factor={4} saturation={0.2} fade speed={0.2} />
      </group>
    </>
  );
}
