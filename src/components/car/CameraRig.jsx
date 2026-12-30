import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

/**
 * 3-Mode Camera Controller:
 * - 'interior': Locked inside BMW M4 driver cockpit with subtle G-force lean
 * - 'chase': Spring-damped outside view with speed-reactive FOV
 * - 'cinematic': Sweeping low-angle fender / Howrah Bridge tracking shots
 */
export default function CameraRig() {
  const { camera } = useThree();
  const smoothPos = useRef(new THREE.Vector3(3.4, 1.13, 215.2));
  const smoothLook = useRef(new THREE.Vector3(3.4, 1.0, 200));
  const cineTime = useRef(0);

  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());

  useFrame((_, dt) => {
    const clampedDt = Math.min(dt, 0.05);
    const sinH = Math.sin(simState.heading);
    const cosH = Math.cos(simState.heading);

    // Helper to convert local car coords (lx, ly, lz) -> world coords
    const toWorld = (lx, ly, lz, out) => {
      out.set(
        simState.x + lx * cosH + lz * sinH,
        simState.y + ly,
        simState.z - lx * sinH + lz * cosH
      );
      return out;
    };

    if (simState.cameraMode === 'interior') {
      // Locked driver eye inside real GLB M4 Competition cockpit
      const eye = simState.cockpitEye || { x: -0.38, y: 1.13, z: 0.12 };
      const gShiftX = -simState.roll * 0.3;
      const gShiftZ = simState.pitch * 0.4;
      toWorld(eye.x + gShiftX, eye.y, eye.z + gShiftZ, targetPos.current);
      // Look slightly into drift/steer direction
      const lookAheadX = eye.x - simState.steerAngle * 1.6 - simState.slipAngle * 2.2;
      toWorld(lookAheadX, eye.y - 0.11, -16.0, targetLook.current);

      camera.position.copy(targetPos.current);
      camera.lookAt(targetLook.current);

      const targetFov = 64 + (simState.speedKmh / 180) * 6;
      camera.fov += (targetFov - camera.fov) * 0.1;
      camera.updateProjectionMatrix();
    } else if (simState.cameraMode === 'chase') {
      toWorld(0, 2.25, 6.1, targetPos.current);
      toWorld(0, 1.05, -6.5, targetLook.current);

      const lerpAlpha = 1 - Math.exp(-9.5 * clampedDt);
      smoothPos.current.lerp(targetPos.current, lerpAlpha);
      smoothLook.current.lerp(targetLook.current, lerpAlpha);

      camera.position.copy(smoothPos.current);
      camera.lookAt(smoothLook.current);

      const targetFov = 55 + (simState.speedKmh / 180) * 14;
      camera.fov += (targetFov - camera.fov) * 0.08;
      camera.updateProjectionMatrix();
    } else {
      // Cinematic sweeping angles (safe radius outside 4.79m car body, no wheel clipping)
      cineTime.current += clampedDt * 0.32;
      const angle = cineTime.current;
      const radius = 6.4 + Math.sin(angle * 0.7) * 1.1;
      const camLx = Math.sin(angle) * radius;
      const camLz = Math.cos(angle) * radius;
      const camLy = 1.65 + Math.sin(angle * 1.3) * 0.55;

      toWorld(camLx, Math.max(1.05, camLy), camLz, targetPos.current);
      toWorld(0, 0.88, -0.4, targetLook.current);

      const lerpAlpha = 1 - Math.exp(-4.5 * clampedDt);
      smoothPos.current.lerp(targetPos.current, lerpAlpha);
      smoothLook.current.lerp(targetLook.current, lerpAlpha);

      camera.position.copy(smoothPos.current);
      camera.lookAt(smoothLook.current);

      camera.fov += (48 - camera.fov) * 0.08;
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
