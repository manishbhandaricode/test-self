import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, ChromaticAberration } from '@react-three/postprocessing';
import * as THREE from 'three';
import { createProceduralTextures } from '../../graphics/proceduralTextures';
import SkyAndLighting from './SkyAndLighting';
import KolkataWorld from './KolkataWorld';
import HowrahStation from './HowrahStation';
import HowrahBridge from './HowrahBridge';
import HooghlyRiver from './HooghlyRiver';
import NpcTraffic from './NpcTraffic';
import BmwM4 from '../car/BmwM4';
import DriftEffects from '../car/DriftEffects';
import CameraRig from '../car/CameraRig';

function SceneContent() {
  const textures = useMemo(() => createProceduralTextures(), []);

  return (
    <>
      <SkyAndLighting />
      <KolkataWorld textures={textures} />
      <HowrahStation textures={textures} />
      <HowrahBridge />
      <HooghlyRiver />
      <NpcTraffic />
      <BmwM4 textures={textures} />
      <DriftEffects />
      <CameraRig />

      <EffectComposer multisampling={0}>
        <Bloom
          intensity={0.72}
          luminanceThreshold={0.92}
          luminanceSmoothing={0.35}
          mipmapBlur
        />
        <Vignette eskil={false} offset={0.18} darkness={0.44} />
        <ChromaticAberration offset={[0.00045, 0.00045]} />
      </EffectComposer>
    </>
  );
}

export default function GameCanvas() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [3.0, 1.13, 215.2], fov: 64, near: 0.1, far: 700 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
    >
      <SceneContent />
    </Canvas>
  );
}
