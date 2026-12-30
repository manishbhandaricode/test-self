import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

const WHEEL_GROUPS = [
  { key: 'fl', isFront: true, spinNames: ['Rim', 'tire07', 'tire06', 'brake disc'], caliper: 'Brake' },
  { key: 'fr', isFront: true, spinNames: ['Rim002', 'tire012', 'tire013', 'brake disc002'], caliper: 'Brake002' },
  { key: 'rl', isFront: false, spinNames: ['Rim001', 'tire008', 'tire009', 'brake disc001'], caliper: 'Brake001' },
  { key: 'rr', isFront: false, spinNames: ['Rim003', 'tire010', 'tire011', 'brake disc003'], caliper: 'Brake003' },
];

/**
 * Loads the real 2021 BMW M4 Competition GLB model, normalizes scale/orientation
 * to face -Z with tires resting on y=0, reparents all 4 wheels and the steering
 * wheel onto centered pivot groups for true spinning & steering, and hooks up
 * Frozen Matte Black paint, headlights, brake lights, and live cockpit cluster.
 */
export default function BmwGlbModel({ textures }) {
  const { scene } = useGLTF('/models/bmw_m4.glb');
  const modelRootRef = useRef();
  const steeringPivotRef = useRef(null);
  const wheelPivotsRef = useRef([]); // { steerPivot, spinPivot, isFront }[]
  const taillightMatsRef = useRef([]);
  const headlightMatsRef = useRef([]);

  const leftHeadlightRef = useRef();
  const rightHeadlightRef = useRef();
  const leftTarget = useMemo(() => new THREE.Object3D(), []);
  const rightTarget = useMemo(() => new THREE.Object3D(), []);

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
  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  useLayoutEffect(() => {
    const root = modelRootRef.current;
    if (!root) return;

    // Clean up any previously attached dynamic pivots on hot-reload
    wheelPivotsRef.current.forEach(({ steerPivot }) => {
      if (steerPivot.parent) steerPivot.parent.remove(steerPivot);
    });
    wheelPivotsRef.current = [];
    if (steeringPivotRef.current?.parent) {
      steeringPivotRef.current.parent.remove(steeringPivotRef.current);
      steeringPivotRef.current = null;
    }

    // Reset transforms before measuring
    clonedScene.position.set(0, 0, 0);
    clonedScene.rotation.set(0, Math.PI, 0); // GLB faces +Z -> rotate 180° to face -Z
    clonedScene.scale.set(1, 1, 1);
    clonedScene.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(clonedScene);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);

    const targetLength = 4.79;
    const scaleFactor = targetLength / Math.max(0.001, rawSize.z);
    clonedScene.scale.setScalar(scaleFactor);
    clonedScene.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(clonedScene);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    // Center X/Z and place bottom of tires at y = 0
    clonedScene.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
    clonedScene.updateMatrixWorld(true);
    root.updateMatrixWorld(true);

    // Name lookup & material upgrades
    const nodesByName = {};
    const tailMats = [];
    const headMats = [];

    clonedScene.traverse((obj) => {
      if (obj.name) nodesByName[obj.name] = obj;

      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;

        const mat = obj.material;
        if (!mat) return;
        const matName = mat.name || '';

        if (matName.includes('692')) {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: '#111317',
            metalness: 0.65,
            roughness: 0.38,
            clearcoat: 0.34,
            clearcoatRoughness: 0.32,
          });
        } else if (matName.includes('699') || matName.includes('775')) {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: '#a8c8e8',
            transparent: true,
            opacity: 0.14,
            roughness: 0.05,
            metalness: 0.1,
          });
        } else if (matName.includes('739') || matName.includes('738') || matName.includes('740')) {
          const m = mat.clone();
          m.color = new THREE.Color('#ff1525');
          m.emissive = new THREE.Color('#ff0a1c');
          m.emissiveIntensity = 1.8;
          obj.material = m;
          tailMats.push(m);
        } else if (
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

    taillightMatsRef.current = tailMats;
    headlightMatsRef.current = headMats;

    // Build centered pivot groups for all 4 wheels (using root.attach to preserve world transforms)
    const builtWheels = [];
    WHEEL_GROUPS.forEach((wg) => {
      const spinNodes = wg.spinNames.map((n) => nodesByName[n]).filter(Boolean);
      if (spinNodes.length === 0) return;

      const wheelBox = new THREE.Box3();
      spinNodes.forEach((node) => wheelBox.expandByObject(node));
      const wheelCenter = new THREE.Vector3();
      wheelBox.getCenter(wheelCenter);

      // Convert world center to modelRootRef local space
      root.worldToLocal(wheelCenter);

      const steerPivot = new THREE.Group();
      steerPivot.position.copy(wheelCenter);
      root.add(steerPivot);
      steerPivot.updateMatrixWorld(true);

      const spinPivot = new THREE.Group();
      steerPivot.add(spinPivot);
      spinPivot.updateMatrixWorld(true);

      spinNodes.forEach((node) => spinPivot.attach(node));

      const caliperNode = nodesByName[wg.caliper];
      if (caliperNode && wg.isFront) {
        steerPivot.attach(caliperNode);
      }

      builtWheels.push({ steerPivot, spinPivot, isFront: wg.isFront });
    });
    wheelPivotsRef.current = builtWheels;

    // Build centered tilted pivot for Steering Wheel
    const swNode = nodesByName['Steering Wheel'];
    if (swNode) {
      const swBox = new THREE.Box3().setFromObject(swNode);
      const swCenterWorld = new THREE.Vector3();
      swBox.getCenter(swCenterWorld);

      const swCenterLocal = swCenterWorld.clone();
      root.worldToLocal(swCenterLocal);

      // Outer tilt group aligns Z axis with BMW steering column (~20 deg upward)
      const swTiltGroup = new THREE.Group();
      swTiltGroup.position.copy(swCenterLocal);
      swTiltGroup.rotation.x = -0.35;
      root.add(swTiltGroup);
      swTiltGroup.updateMatrixWorld(true);

      const swSpinPivot = new THREE.Group();
      swTiltGroup.add(swSpinPivot);
      swSpinPivot.updateMatrixWorld(true);
      swSpinPivot.attach(swNode);

      steeringPivotRef.current = swSpinPivot;

      // Position Cockpit Eye & Digital Cluster relative to real steering wheel
      simState.cockpitEye = {
        x: swCenterLocal.x,
        y: swCenterLocal.y + 0.25,
        z: swCenterLocal.z + 0.45,
      };
      if (clusterMeshRef.current) {
        clusterMeshRef.current.position.set(
          swCenterLocal.x,
          swCenterLocal.y + 0.045,
          swCenterLocal.z - 0.19
        );
      }
    }
  }, [clonedScene]);

  useFrame(() => {
    // 1. Spin all 4 wheels & steer front 2 wheels
    wheelPivotsRef.current.forEach(({ steerPivot, spinPivot, isFront }) => {
      spinPivot.rotation.x = -simState.wheelSpin;
      if (isFront) {
        steerPivot.rotation.y = simState.steerAngle;
      }
    });

    // 2. Rotate real GLB Steering Wheel cleanly around its hub
    if (steeringPivotRef.current) {
      steeringPivotRef.current.rotation.z = simState.steerAngle * 2.2;
    }

    // 3. Dynamic Headlights & Projector Cutoff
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

    // 4. Dynamic Brake Lights
    const braking = simState.brake > 0 || simState.driftIntensity > 0.2;
    taillightMatsRef.current.forEach((m) => {
      m.emissiveIntensity = braking ? 5.0 : 1.8;
    });

    // 5. Update Live Digital Cluster Canvas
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

      <mesh ref={clusterMeshRef} position={[-0.38, 0.94, -0.58]} rotation={[-0.1, 0, 0]}>
        <planeGeometry args={[0.31, 0.12]} />
        <meshBasicMaterial map={clusterTexture} toneMapped={false} />
      </mesh>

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
