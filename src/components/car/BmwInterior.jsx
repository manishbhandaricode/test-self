import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

/**
 * Authentic BMW M Live Cockpit Pro (iDrive 8 Curved Twin-Screen):
 * - Opposing angular M-Sport tachometer & speedo arcs + top M shift-lights
 * - Rotating flat-bottom M-steering wheel + 12-o'clock red stripe + paddles
 * - Working indicator stalk, handbrake lever, and animated windshield wipers
 */
export default function BmwInterior({ textures }) {
  const wheelRef = useRef();
  const stalkRef = useRef();
  const wiperLeftRef = useRef();
  const wiperRightRef = useRef();
  const handbrakeRef = useRef();

  const clusterCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 256;
    return c;
  }, []);

  const clusterTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(clusterCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [clusterCanvas]);

  const idriveTexture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 220;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, 512, 220);

    const grad = ctx.createLinearGradient(0, 0, 512, 220);
    grad.addColorStop(0, '#071426');
    grad.addColorStop(1, '#18091a');
    ctx.fillStyle = grad;
    ctx.fillRect(6, 6, 500, 208);

    ctx.fillStyle = '#0099ff';
    ctx.fillRect(16, 16, 26, 6);
    ctx.fillStyle = '#1f3d99';
    ctx.fillRect(46, 16, 26, 6);
    ctx.fillStyle = '#e61c34';
    ctx.fillRect(76, 16, 26, 6);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('BMW M4 COMPETITION // LIVE COCKPIT', 114, 26);

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('KOLKATA SECTOR: HOWRAH STN → RABINDRA SETU', 24, 72);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(28, 128);
    ctx.lineTo(220, 128);
    ctx.lineTo(360, 102);
    ctx.lineTo(480, 102);
    ctx.stroke();

    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(220, 128, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9db4d8';
    ctx.font = '15px monospace';
    ctx.fillText('M-TRACTION: MDM DRIFT   |   ENGINE: V8 SPORT+', 24, 188);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const leatherMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: textures.leatherMap,
        roughness: 0.72,
        metalness: 0.08,
      }),
    [textures]
  );

  const carbonMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: textures.carbonMap,
        bumpMap: textures.carbonBump,
        bumpScale: 0.012,
        roughness: 0.22,
        metalness: 0.35,
        clearcoat: 0.9,
      }),
    [textures]
  );

  useFrame(() => {
    if (wheelRef.current) {
      wheelRef.current.rotation.z = simState.steerAngle * 2.25;
    }

    if (stalkRef.current) {
      const targetRot =
        simState.indicators === 'left'
          ? 0.22
          : simState.indicators === 'right'
            ? -0.22
            : 0;
      stalkRef.current.rotation.z += (targetRot - stalkRef.current.rotation.z) * 0.2;
    }

    const sweep = Math.sin(simState.wiperPhase * 0.5) * 0.95;
    if (wiperLeftRef.current) wiperLeftRef.current.rotation.z = -0.15 + sweep;
    if (wiperRightRef.current) wiperRightRef.current.rotation.z = -0.15 + sweep;

    if (handbrakeRef.current) {
      const targetBrake = simState.isDrifting || simState.driftIntensity > 0.15 ? 0.38 : 0.05;
      handbrakeRef.current.rotation.x += (targetBrake - handbrakeRef.current.rotation.x) * 0.25;
    }

    const ctx = clusterCanvas.getContext('2d');
    ctx.fillStyle = '#04070e';
    ctx.fillRect(0, 0, 640, 256);

    ctx.strokeStyle = 'rgba(0, 229, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 624, 240);

    // Top BMW M Shift Lights
    const rpmFrac = Math.min(1, simState.rpm / 7800);
    const activeShiftLeds = Math.floor(rpmFrac * 10);
    for (let i = 0; i < 10; i++) {
      const on = i < activeShiftLeds;
      const col = i < 5 ? '#00e5ff' : i < 8 ? '#ffaa00' : '#ff1e3c';
      ctx.fillStyle = on ? col : '#121a2b';
      ctx.fillRect(140 + i * 36, 18, 28, 10);
    }

    // Left BMW Angular Speedometer Bar (0 - 180 km/h)
    const speedFrac = Math.min(1, simState.speedKmh / 180);
    const segs = 16;
    for (let i = 0; i < segs; i++) {
      const frac = i / segs;
      const active = frac <= speedFrac;
      const y = 212 - i * 10.5;
      const x = 36 + i * 6.5;
      ctx.fillStyle = active ? '#00e5ff' : '#141d2e';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 42, y);
      ctx.lineTo(x + 48, y - 7);
      ctx.lineTo(x + 6, y - 7);
      ctx.closePath();
      ctx.fill();
    }

    // Right BMW Angular Reverse-Sweep RPM Tachometer
    for (let i = 0; i < segs; i++) {
      const frac = i / segs;
      const active = frac <= rpmFrac;
      const y = 212 - i * 10.5;
      const x = 604 - i * 6.5;
      const col = frac > 0.82 ? '#ff1e3c' : frac > 0.62 ? '#ffaa00' : '#e62e4d';
      ctx.fillStyle = active ? col : '#1a1524';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 42, y);
      ctx.lineTo(x - 48, y - 7);
      ctx.lineTo(x - 6, y - 7);
      ctx.closePath();
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff2a4b';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(`M${simState.gear}`, 320, 74);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 84px monospace';
    ctx.fillText(String(Math.round(simState.speedKmh)).padStart(3, '0'), 320, 154);

    ctx.fillStyle = '#7e97bd';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('KM/H   |   M-MODE TRACK', 320, 182);

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`${Math.round(simState.rpm)} RPM`, 320, 212);

    const blink = simState.indicatorBlinkOn;
    const leftOn = blink && (simState.indicators === 'left' || simState.indicators === 'hazard');
    const rightOn = blink && (simState.indicators === 'right' || simState.indicators === 'hazard');

    ctx.fillStyle = leftOn ? '#00ff88' : '#162233';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('◀', 210, 72);

    ctx.fillStyle = rightOn ? '#00ff88' : '#162233';
    ctx.fillText('▶', 430, 72);

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = simState.headlights ? '#44bbff' : '#1d2738';
    ctx.fillText('LASER', 235, 238);
    ctx.fillStyle = simState.wipers ? '#00e5ff' : '#1d2738';
    ctx.fillText('WIPER', 320, 238);
    ctx.fillStyle = simState.isDrifting ? '#ff2a55' : '#1d2738';
    ctx.fillText('DSC OFF', 405, 238);

    clusterTexture.needsUpdate = true;
  });

  return (
    <group>
      {/* Sculpted Merino Leather Dashboard Cowl */}
      <mesh position={[0, 0.78, -0.58]} material={leatherMat}>
        <boxGeometry args={[1.44, 0.25, 0.44]} />
      </mesh>
      <mesh position={[0.12, 0.78, -0.35]} material={carbonMat}>
        <boxGeometry args={[1.14, 0.085, 0.04]} />
      </mesh>

      {/* Ambient M-Tri-Color Cyberpunk Dash Strip */}
      <mesh position={[0.12, 0.73, -0.34]}>
        <boxGeometry args={[1.12, 0.014, 0.02]} />
        <meshBasicMaterial color="#00e5ff" toneMapped={false} />
      </mesh>

      {/* Curved Twin-Screen BMW Live Cockpit Pro Housing */}
      <mesh position={[-0.16, 0.965, -0.5]} rotation={[-0.1, -0.06, 0]}>
        <boxGeometry args={[0.92, 0.195, 0.022]} />
        <meshStandardMaterial color="#0a0c10" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[-0.38, 0.965, -0.485]} rotation={[-0.1, 0, 0]}>
        <planeGeometry args={[0.41, 0.175]} />
        <meshBasicMaterial map={clusterTexture} toneMapped={false} />
      </mesh>
      <mesh position={[0.09, 0.965, -0.475]} rotation={[-0.1, -0.14, 0]}>
        <planeGeometry args={[0.41, 0.175]} />
        <meshBasicMaterial map={idriveTexture} toneMapped={false} />
      </mesh>

      {/* Steering Column + Working Indicator Stalk */}
      <mesh position={[-0.38, 0.84, -0.38]} rotation={[0.25, 0, 0]} material={leatherMat}>
        <cylinderGeometry args={[0.045, 0.055, 0.26, 12]} />
      </mesh>
      <group position={[-0.42, 0.86, -0.34]} ref={stalkRef}>
        <mesh position={[-0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.012, 0.15, 8]} />
          <meshStandardMaterial color="#1f232b" roughness={0.4} />
        </mesh>
      </group>

      {/* ─── M-Sport Steering Wheel ─── */}
      <group position={[-0.38, 0.87, -0.26]} rotation={[-0.26, 0, 0]}>
        <group ref={wheelRef}>
          <mesh material={leatherMat}>
            <torusGeometry args={[0.165, 0.022, 14, 36]} />
          </mesh>
          <mesh position={[0, 0.165, 0]}>
            <boxGeometry args={[0.018, 0.048, 0.048]} />
            <meshBasicMaterial color="#ff2442" toneMapped={false} />
          </mesh>
          <mesh material={carbonMat}>
            <boxGeometry args={[0.31, 0.042, 0.022]} />
          </mesh>
          <mesh position={[0, -0.08, 0]} material={carbonMat}>
            <boxGeometry args={[0.052, 0.15, 0.022]} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.058, 0.058, 0.04, 20]} />
            <meshStandardMaterial color="#15181e" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.022]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.005, 16]} />
            <meshStandardMaterial color="#0066b1" metalness={0.6} roughness={0.2} />
          </mesh>
          {[-0.085, 0.085].map((bx) => (
            <mesh key={bx} position={[bx, 0.028, 0.016]}>
              <boxGeometry args={[0.022, 0.018, 0.01]} />
              <meshBasicMaterial color="#ff2233" toneMapped={false} />
            </mesh>
          ))}
          {[-0.125, 0.125].map((px) => (
            <mesh key={`pad-${px}`} position={[px, 0.02, -0.035]} material={carbonMat}>
              <boxGeometry args={[0.038, 0.12, 0.012]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Center Console, Carbon Gear Shifter & Handbrake Lever */}
      <mesh position={[0, 0.56, -0.15]} material={carbonMat}>
        <boxGeometry args={[0.32, 0.22, 0.95]} />
      </mesh>
      <mesh position={[0, 0.72, -0.18]} material={leatherMat}>
        <boxGeometry args={[0.06, 0.12, 0.07]} />
      </mesh>
      <mesh position={[-0.07, 0.68, -0.22]}>
        <cylinderGeometry args={[0.016, 0.016, 0.01, 12]} />
        <meshBasicMaterial color="#ff1e38" toneMapped={false} />
      </mesh>
      <group position={[-0.09, 0.67, -0.02]} ref={handbrakeRef}>
        <mesh position={[0, 0.02, 0.1]} rotation={[0.18, 0, 0]} material={leatherMat}>
          <boxGeometry args={[0.035, 0.035, 0.24]} />
        </mesh>
      </group>

      {/* Door Cards + Ambient Cyan LEDs */}
      {[-0.78, 0.78].map((dx) => (
        <group key={`door-${dx}`} position={[dx, 0.68, 0]}>
          <mesh material={leatherMat}>
            <boxGeometry args={[0.08, 0.42, 1.5]} />
          </mesh>
          <mesh position={[dx > 0 ? -0.045 : 0.045, 0.12, 0]}>
            <boxGeometry args={[0.012, 0.015, 1.2]} />
            <meshBasicMaterial color="#00e5ff" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Bucket Seats */}
      {[-0.38, 0.38].map((sx) => (
        <group key={`seat-${sx}`} position={[sx, 0.54, 0.38]}>
          <mesh material={leatherMat}>
            <boxGeometry args={[0.46, 0.14, 0.5]} />
          </mesh>
          <mesh position={[0, 0.36, 0.22]} rotation={[-0.14, 0, 0]} material={leatherMat}>
            <boxGeometry args={[0.44, 0.68, 0.12]} />
          </mesh>
        </group>
      ))}

      {/* Animated Windshield Wipers */}
      <group position={[-0.32, 0.91, -0.98]} rotation={[-0.95, 0, 0]} ref={wiperLeftRef}>
        <mesh position={[0.28, 0.02, 0]}>
          <boxGeometry args={[0.58, 0.018, 0.018]} />
          <meshStandardMaterial color="#111418" roughness={0.5} />
        </mesh>
      </group>
      <group position={[0.18, 0.91, -0.98]} rotation={[-0.95, 0, 0]} ref={wiperRightRef}>
        <mesh position={[0.26, 0.02, 0]}>
          <boxGeometry args={[0.54, 0.018, 0.018]} />
          <meshStandardMaterial color="#111418" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
}
