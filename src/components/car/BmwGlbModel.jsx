import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

const WHEEL_GROUPS = [
  { key: 'fl', isFront: true, preSteerRad: -0.34906585, spinNames: ['Rim', 'tire07', 'tire06', 'brake disc', 'brake_disc'], caliper: 'Brake' },
  { key: 'fr', isFront: true, preSteerRad: -0.34906585, spinNames: ['Rim002', 'tire012', 'tire013', 'brake disc002', 'brake_disc002'], caliper: 'Brake002' },
  { key: 'rl', isFront: false, preSteerRad: 0, spinNames: ['Rim001', 'tire008', 'tire009', 'brake disc001', 'brake_disc001'], caliper: 'Brake001' },
  { key: 'rr', isFront: false, preSteerRad: 0, spinNames: ['Rim003', 'tire010', 'tire011', 'brake disc003', 'brake_disc003'], caliper: 'Brake003' },
];

function lookupNode(nodesByKey, name) {
  const k1 = name.toLowerCase();
  const k2 = name.toLowerCase().replace(/ /g, '_');
  return nodesByKey[k1] || nodesByKey[k2] || null;
}

/**
 * Real 2021 BMW M4 Competition GLB loader:
 * - Normalizes orientation (-Z forward) & scale (4.79m) inside pure useMemo
 * - Straightens the GLB's pre-turned (+20 deg) front wheels before reparenting
 *   so all 4 wheels spin true around their axle with zero wobble/clipping
 * - Matches GLTFLoader-sanitized node names (Steering_Wheel, brake_disc)
 * - Applies detailed Frozen Matte Black satin PBR paint without chrome blowout
 */
export default function BmwGlbModel({ textures }) {
  const { scene } = useGLTF('/models/bmw_m4.glb');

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

  const built = useMemo(() => {
    const rootGroup = new THREE.Group();
    const cloned = scene.clone(true);

    cloned.position.set(0, 0, 0);
    cloned.rotation.set(0, Math.PI, 0); // GLB faces +Z -> rotate 180 deg to face -Z
    cloned.scale.set(1, 1, 1);
    cloned.updateMatrixWorld(true);

    const rawBox = new THREE.Box3().setFromObject(cloned);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);

    const scaleFactor = 4.79 / Math.max(0.001, rawSize.z);
    cloned.scale.setScalar(scaleFactor);
    cloned.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(cloned);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    cloned.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);
    rootGroup.add(cloned);
    rootGroup.updateMatrixWorld(true);

    const nodesByKey = {};
    const tailMats = [];
    const headMats = [];

    cloned.traverse((obj) => {
      if (obj.name) {
        nodesByKey[obj.name.toLowerCase()] = obj;
      }
      if (!obj.isMesh) return;

      obj.castShadow = true;
      obj.receiveShadow = true;

      const mat = obj.material;
      if (!mat) return;
      const matName = mat.name || '';

      // Body Paint -> Rich Frozen Matte Black with subtle satin clearcoat (no glare blowout)
      if (matName.includes('692')) {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#191c22',
          metalness: 0.42,
          roughness: 0.48,
          clearcoat: 0.22,
          clearcoatRoughness: 0.42,
        });
      }
      // Glass -> Crisp subtle tinted glass
      else if (matName.includes('699') || matName.includes('775')) {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: '#9fc5e8',
          transparent: true,
          opacity: 0.14,
          roughness: 0.08,
          metalness: 0.1,
        });
      }
      // Taillights
      else if (matName.includes('739') || matName.includes('738') || matName.includes('740')) {
        const m = mat.clone();
        m.color = new THREE.Color('#ff1525');
        m.emissive = new THREE.Color('#ff0a1c');
        m.emissiveIntensity = 1.4;
        obj.material = m;
        tailMats.push(m);
      }
      // Headlights / DRLs
      else if (
        obj.parent?.name?.toLowerCase().includes('glsslight') ||
        obj.parent?.name?.toLowerCase().includes('laseralum') ||
        matName.includes('708') ||
        matName.includes('776')
      ) {
        const m = mat.clone();
        m.color = new THREE.Color('#e8f7ff');
        m.emissive = new THREE.Color('#bceeff');
        m.emissiveIntensity = 2.0;
        obj.material = m;
        headMats.push(m);
      }
    });

    // Reparent all 4 wheels onto centered pivots (straightening pre-turned front wheels!)
    const wheelPivots = [];
    WHEEL_GROUPS.forEach((wg) => {
      const spinNodes = wg.spinNames.map((n) => lookupNode(nodesByKey, n)).filter(Boolean);
      if (spinNodes.length === 0) return;

      // Compute center primarily from Rim + main tire so wheel center is exact
      const rimNode = lookupNode(nodesByKey, wg.spinNames[0]);
      const wheelBox = new THREE.Box3();
      if (rimNode) {
        wheelBox.expandByObject(rimNode);
      } else {
        spinNodes.forEach((node) => wheelBox.expandByObject(node));
      }
      const wheelCenter = new THREE.Vector3();
      wheelBox.getCenter(wheelCenter);

      const steerPivot = new THREE.Group();
      steerPivot.position.copy(wheelCenter);
      // Pre-rotate steerPivot by the GLB's pre-steered angle before attach()
      // so returning steerPivot.rotation.y to 0 aligns the wheels straight ahead!
      steerPivot.rotation.y = wg.preSteerRad;
      rootGroup.add(steerPivot);
      steerPivot.updateMatrixWorld(true);

      const spinPivot = new THREE.Group();
      steerPivot.add(spinPivot);
      spinPivot.updateMatrixWorld(true);

      spinNodes.forEach((node) => spinPivot.attach(node));

      const caliperNode = lookupNode(nodesByKey, wg.caliper);
      if (caliperNode && wg.isFront) {
        steerPivot.attach(caliperNode);
      }

      // Straighten immediately to 0
      steerPivot.rotation.y = 0;

      wheelPivots.push({ steerPivot, spinPivot, isFront: wg.isFront });
    });

    // Reparent Steering Wheel (matches both 'Steering Wheel' and GLTFLoader 'Steering_Wheel')
    let steeringPivot = null;
    let cockpitEye = { x: -0.38, y: 1.13, z: 0.14 };
    let clusterPos = [-0.38, 0.94, -0.58];

    const swNode = lookupNode(nodesByKey, 'Steering Wheel');
    if (swNode) {
      // Find the BMW center emblem mesh on the steering wheel for exact hub pivot!
      let hubTarget = swNode;
      swNode.traverse((child) => {
        if (child.isMesh && child.name.includes('1063')) {
          hubTarget = child;
        }
      });

      const hubBox = new THREE.Box3().setFromObject(hubTarget);
      const swCenter = new THREE.Vector3();
      hubBox.getCenter(swCenter);

      const swTiltGroup = new THREE.Group();
      swTiltGroup.position.copy(swCenter);
      swTiltGroup.rotation.x = -0.18; // Matches BMW steering column inclination (~10 deg)
      rootGroup.add(swTiltGroup);
      swTiltGroup.updateMatrixWorld(true);

      const swSpinPivot = new THREE.Group();
      swTiltGroup.add(swSpinPivot);
      swSpinPivot.updateMatrixWorld(true);
      swSpinPivot.attach(swNode);

      steeringPivot = swSpinPivot;
      cockpitEye = {
        x: swCenter.x,
        y: swCenter.y + 0.19,
        z: swCenter.z + 0.42,
      };
      clusterPos = [swCenter.x, swCenter.y + 0.055, swCenter.z - 0.19];
    }

    simState.cockpitEye = cockpitEye;

    return {
      rootGroup,
      wheelPivots,
      steeringPivot,
      tailMats,
      headMats,
      clusterPos,
    };
  }, [scene]);

  useFrame(() => {
    // 1. Spin all 4 wheels & steer front 2 wheels cleanly from 0°
    built.wheelPivots.forEach(({ steerPivot, spinPivot, isFront }) => {
      spinPivot.rotation.x = -simState.wheelSpin;
      if (isFront) {
        steerPivot.rotation.y = simState.steerAngle;
      }
    });

    // 2. Rotate real GLB Steering Wheel cleanly around its emblem hub
    if (built.steeringPivot) {
      built.steeringPivot.rotation.z = simState.steerAngle * 2.6;
    }

    // 3. Headlights (balanced intensity so asphalt isn't blown out)
    const hlOn = simState.headlights;
    const p = simState.timeProgress;
    const daylight = Math.max(0, -Math.cos(p * Math.PI * 2) * 0.5 + 0.5);
    const nightBoost = 1.0 - daylight * 0.72;

    if (leftHeadlightRef.current) leftHeadlightRef.current.intensity = hlOn ? 42 * nightBoost : 0;
    if (rightHeadlightRef.current) rightHeadlightRef.current.intensity = hlOn ? 42 * nightBoost : 0;
    built.headMats.forEach((m) => {
      m.emissiveIntensity = hlOn ? 1.85 : 0.3;
    });

    // 4. Brake lights
    const braking = simState.brake > 0 || simState.driftIntensity > 0.2;
    built.tailMats.forEach((m) => {
      m.emissiveIntensity = braking ? 3.2 : 1.25;
    });

    // 5. Live Digital Cluster Canvas
    const ctx = clusterCanvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 200);
    ctx.fillStyle = 'rgba(4, 7, 15, 0.94)';
    ctx.fillRect(0, 0, 512, 200);

    ctx.strokeStyle = 'rgba(0, 229, 255, 0.6)';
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
    <group>
      <primitive object={built.rootGroup} />

      <mesh position={built.clusterPos} rotation={[-0.1, 0, 0]}>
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
        penumbra={0.55}
        distance={72}
        decay={1.4}
        color="#e8f6ff"
        intensity={42}
      />
      <spotLight
        ref={rightHeadlightRef}
        position={[0.72, 0.68, -2.2]}
        target={rightTarget}
        map={textures.projectorMap}
        angle={0.54}
        penumbra={0.55}
        distance={72}
        decay={1.4}
        color="#e8f6ff"
        intensity={42}
      />
    </group>
  );
}

useGLTF.preload('/models/bmw_m4.glb');
