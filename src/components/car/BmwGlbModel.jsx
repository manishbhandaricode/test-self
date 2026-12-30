import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

/**
 * Loads the real 2021 BMW M4 Competition GLB model, normalizes scale/orientation
 * to face -Z with tires resting on y=0, applies Frozen Matte Black paint,
 * connects live steering wheel rotation, wheel spin, projector headlights,
 * taillights, and exposes the real driver eye position for CameraRig.
 */
export default function BmwGlbModel({ textures }) {
  const { scene } = useGLTF('/models/bmw_m4.glb');
  const modelRootRef = useRef();
  const steeringRef = useRef(null);
  const wheelNodesRef = useRef([]);
  const taillightMatsRef = useRef([]);
  const headlightMatsRef = useRef([]);

  const leftHeadlightRef = useRef();
  const rightHeadlightRef = useRef();
  const leftTarget = useMemo(() => new THREE.Object3D(), []);
  const rightTarget = useMemo(() => new THREE.Object3D(), []);

  // Live BMW M Digital Cluster overlay inside the real cockpit
  const clusterCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 200;
    return c;
  }, []);

  const clusterTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(clusterCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [clusterCanvas]);

  const clusterMeshRef = useRef();

  // Normalize GLB scale, ground alignment, and materials
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  useLayoutEffect(() => {
    // Reset transforms before measuring
    clonedScene.position.set(0, 0, 0);
    clonedScene.rotation.set(0, Math.PI, 0); // GLB faces +Z -> rotate 180° to face -Z
    clonedScene.scale.set(1, 1, 1);
    clonedScene.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(clonedScene);
    const rawSize = new THREE.Vector3();
    const rawCenter = new THREE.Vector3();
    rawBox.getSize(rawSize);
    rawBox.getCenter(rawCenter);

    // Scale to real BMW M4 Competition length (~4.79m)
    const targetLength = 4.79;
    const scaleFactor = targetLength / Math.max(0.001, rawSize.z);
    clonedScene.scale.setScalar(scaleFactor);
    clonedScene.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(clonedScene);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    // Center X and Z at 0, place bottom of tires at y = 0
    clonedScene.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
    clonedScene.updateMatrixWorld(true);

    // Collect interactive nodes & tune PBR materials
    const wheels = [];
    const tailMats = [];
    const headMats = [];

    clonedScene.traverse((obj) => {
      if (obj.name === 'Steering Wheel') {
        steeringRef.current = obj;
      }
      if (
        obj.name.startsWith('Rim') ||
        obj.name.startsWith('tire') ||
        obj.name.startsWith('brake disc')
      ) {
        wheels.push(obj);
      }

      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;

        const mat = obj.material;
        if (!mat) return;

        const matName = mat.name || '';

        // Body Paint (Material_692) -> Frozen Matte Black
        if (matName.includes('692')) {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: '#111317',
            metalness: 0.65,
            roughness: 0.38,
            clearcoat: 0.34,
            clearcoatRoughness: 0.32,
          });
        }
        // Glass (Material_699, Material_775) -> Crisp clear cockpit glass
        else if (matName.includes('699') || matName.includes('775')) {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: '#a8c8e8',
            transparent: true,
            opacity: 0.14,
            roughness: 0.05,
            metalness: 0.1,
          });
        }
        // Taillights (Material_739, 738, 740)
        else if (matName.includes('739') || matName.includes('738') || matName.includes('740')) {
          const m = mat.clone();
          m.color = new THREE.Color('#ff1525');
          m.emissive = new THREE.Color('#ff0a1c');
          m.emissiveIntensity = 1.8;
          obj.material = m;
          tailMats.push(m);
        }
        // Headlights / DRLs (Material_708, 718, 716, 776)
        else if (
          obj.parent?.name?.toLowerCase().includes('glsslight') ||
          obj.parent?.name?.toLowerCase().includes('laseralum') ||
          matName.includes('708') ||
          matName.includes('776')
        ) {
          const m = mat.clone();
          m.color = new THREE.Color('#e8f7ff');
          m.emissive = new THREE.Color('#bceeff');
          m.emissiveIntensity = 3.2;
          obj.material = m;
          headMats.push(m);
        }
      }
    });

    wheelNodesRef.current = wheels;
    taillightMatsRef.current = tailMats;
    headlightMatsRef.current = headMats;

    // Locate real Steering Wheel in car-local space to align Cockpit Camera & Cluster
    if (steeringRef.current && modelRootRef.current) {
      const swBox = new THREE.Box3().setFromObject(steeringRef.current);
      const swCenter = new THREE.Vector3();
      swBox.getCenter(swCenter);
      // Save real cockpit coordinates on simState so CameraRig locks accurately
      simState.cockpitEye = {
        x: swCenter.x,
        y: swCenter.y + 0.24,
        z: swCenter.z + 0.44,
      };

      if (clusterMeshRef.current) {
        clusterMeshRef.current.position.set(swCenter.x, swCenter.y + 0.045, swCenter.z - 0.18);
      }
    }
  }, [clonedScene]);

  useFrame(() => {
    // Rotate real GLB Steering Wheel
    if (steeringRef.current) {
      steeringRef.current.rotation.z = simState.steerAngle * 2.1;
    }

    // Dynamic Headlights & Projector Cutoff
    const hlOn = simState.headlights;
    const p = simState.timeProgress;
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);
    const nightBoost = 1.0 - daylight * 0.55;

    if (leftHeadlightRef.current) {
      leftHeadlightRef.current.intensity = hlOn ? 110 * nightBoost : 0;
    }
    if (rightHeadlightRef.current) {
      rightHeadlightRef.current.intensity = hlOn ? 110 * nightBoost : 0;
    }
    headlightMatsRef.current.forEach((m) => {
      m.emissiveIntensity = hlOn ? 3.5 : 0.4;
    });

    // Dynamic Brake Lights
    const braking = simState.brake > 0 || simState.driftIntensity > 0.2;
    taillightMatsRef.current.forEach((m) => {
      m.emissiveIntensity = braking ? 5.0 : 1.8;
    });

    // Update Live Digital Cluster Canvas
    const ctx = clusterCanvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 200);
    ctx.fillStyle = 'rgba(4, 7, 15, 0.92)';
    ctx.fillRect(0, 0, 512, 200);

    ctx.strokeStyle = 'rgba(0, 229, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 504, 192);

    const rpmFrac = Math.min(1, simState.rpm / 7800);
    const activeShift = Math.floor(rpmFrac * 10);
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle =
        i < activeShift ? (i < 5 ? '#00e5ff' : i < 8 ? '#ffaa00' : '#ff1e3c') : '#131d2e';
      ctx.fillRect(96 + i * 32, 14, 24, 9);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff2a4b';
    ctx.font = 'bold 30px monospace';
    ctx.fillText(`M${simState.gear}`, 110, 108);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 74px monospace';
    ctx.fillText(String(Math.round(simState.speedKmh)).padStart(3, '0'), 256, 122);

    ctx.fillStyle = '#7e97bd';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('KM/H · CAP 180', 256, 148);

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`${Math.round(simState.rpm)}`, 404, 106);

    const blink = simState.indicatorBlinkOn;
    const leftOn = blink && (simState.indicators === 'left' || simState.indicators === 'hazard');
    const rightOn = blink && (simState.indicators === 'right' || simState.indicators === 'hazard');
    ctx.fillStyle = leftOn ? '#00ff88' : '#162233';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('◀', 56, 62);
    ctx.fillStyle = rightOn ? '#00ff88' : '#162233';
    ctx.fillText('▶', 456, 62);

    clusterTexture.needsUpdate = true;
  });

  return (
    <group ref={modelRootRef}>
      <primitive object={clonedScene} />

      {/* Live BMW M Cluster Display positioned inside real cockpit */}
      <mesh ref={clusterMeshRef} position={[-0.38, 0.94, -0.58]} rotation={[-0.1, 0, 0]}>
        <planeGeometry args={[0.31, 0.12]} />
        <meshBasicMaterial map={clusterTexture} toneMapped={false} />
      </mesh>

      {/* Headlight Projector SpotLights pointing forward (-Z) */}
      <primitive object={leftTarget} position={[-0.72, 0.05, -28]} />
      <primitive object={rightTarget} position={[0.72, 0.05, -28]} />

      <spotLight
        ref={leftHeadlightRef}
        position={[-0.72, 0.68, -2.2]}
        target={leftTarget}
        map={textures.projectorMap}
        angle={0.54}
        penumbra={0.5}
        distance={80}
        decay={1.3}
        color="#e8f6ff"
        intensity={110}
      />
      <spotLight
        ref={rightHeadlightRef}
        position={[0.72, 0.68, -2.2]}
        target={rightTarget}
        map={textures.projectorMap}
        angle={0.54}
        penumbra={0.5}
        distance={80}
        decay={1.3}
        color="#e8f6ff"
        intensity={110}
      />
    </group>
  );
}

useGLTF.preload('/models/bmw_m4.glb');
