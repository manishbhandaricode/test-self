import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { simState } from '../../state/gameStore';

/**
 * Ultra-Detailed Working BMW M4 Competition Cockpit:
 * - Rotating M-Sport steering wheel + carbon shift paddles + M1/M2 buttons
 * - Live Digital Instrument Cluster (speed 0-180 km/h, RPM bar, gear, blinking arrows)
 * - Curved iDrive Center Screen
 * - Working Indicator Stalk + Animated Windshield Wipers + Handbrake Lever
 * - Ambient M-Tri-Color Cabin Lighting
 */
export default function BmwInterior({ textures }) {
  const wheelRef = useRef();
  const stalkRef = useRef();
  const wiperLeftRef = useRef();
  const wiperRightRef = useRef();
  const handbrakeRef = useRef();

  // Dynamic Digital Cluster CanvasTexture
  const clusterCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    return c;
  }, []);

  const clusterTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(clusterCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [clusterCanvas]);

  // Static iDrive Center Display Texture
  const idriveTexture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 220;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, 512, 220);

    // Cyberpunk / BMW iDrive 8 UI styling
    const grad = ctx.createLinearGradient(0, 0, 512, 220);
    grad.addColorStop(0, '#091529');
    grad.addColorStop(1, '#12081c');
    ctx.fillStyle = grad;
    ctx.fillRect(8, 8, 496, 204);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 492, 200);

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('BMW M4 COMPETITION // iDRIVE', 26, 46);

    ctx.fillStyle = '#ffffff';
    ctx.font = '18px sans-serif';
    ctx.fillText('ROUTE: HOWRAH STN  →  HOWRAH BRIDGE', 26, 86);

    // Mini route graphic
    ctx.strokeStyle = '#ff9d42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, 150);
    ctx.lineTo(240, 150);
    ctx.lineTo(460, 130);
    ctx.stroke();

    ctx.fillStyle = '#ff2a55';
    ctx.beginPath();
    ctx.arc(240, 150, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9aa8c7';
    ctx.font = '15px monospace';
    ctx.fillText('M-DRIFT ANALYZER: ARMED   |   V8 AUDIO: ACTIVE', 26, 192);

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
    // 1. Rotate M-Sport Steering Wheel smoothly with steer input
    if (wheelRef.current) {
      wheelRef.current.rotation.z = simState.steerAngle * 2.25;
    }

    // 2. Pivot Indicator Stalk
    if (stalkRef.current) {
      const targetRot =
        simState.indicators === 'left'
          ? 0.22
          : simState.indicators === 'right'
            ? -0.22
            : 0;
      stalkRef.current.rotation.z += (targetRot - stalkRef.current.rotation.z) * 0.2;
    }

    // 3. Sweep Windshield Wipers
    const sweep = Math.sin(simState.wiperPhase * 0.5) * 0.95;
    if (wiperLeftRef.current) wiperLeftRef.current.rotation.z = -0.15 + sweep;
    if (wiperRightRef.current) wiperRightRef.current.rotation.z = -0.15 + sweep;

    // 4. Handbrake Lever lift on Spacebar
    if (handbrakeRef.current) {
      const targetBrake = simState.isDrifting || simState.driftIntensity > 0.15 ? 0.38 : 0.05;
      handbrakeRef.current.rotation.x += (targetBrake - handbrakeRef.current.rotation.x) * 0.25;
    }

    // 5. Redraw Live Digital Instrument Cluster
    const ctx = clusterCanvas.getContext('2d');
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle M-Sport frame
    ctx.strokeStyle = '#1d2d4a';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 500, 244);

    // RPM Bar (0 to 8000)
    const rpmFrac = Math.min(1, simState.rpm / 7800);
    const barW = 440;
    ctx.fillStyle = '#11192b';
    ctx.fillRect(36, 26, barW, 22);
    const rpmColor = rpmFrac > 0.85 ? '#ff2a4b' : rpmFrac > 0.65 ? '#ffaa00' : '#00e5ff';
    ctx.fillStyle = rpmColor;
    ctx.fillRect(36, 26, barW * rpmFrac, 22);

    // Speedometer Digital Readout (Capped 180 km/h)
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 88px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(simState.speedKmh)).padStart(3, '0'), 256, 152);

    ctx.fillStyle = '#7b92b8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('KM/H  (MAX 180)', 256, 182);

    // Gear Indicator
    ctx.fillStyle = '#ff3b5c';
    ctx.font = 'bold 52px monospace';
    ctx.fillText(`M${simState.gear}`, 96, 150);

    // RPM Numeric
    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText(`${Math.round(simState.rpm)} RPM`, 416, 146);

    // Turn Signal Arrows
    const blink = simState.indicatorBlinkOn;
    const leftOn = blink && (simState.indicators === 'left' || simState.indicators === 'hazard');
    const rightOn = blink && (simState.indicators === 'right' || simState.indicators === 'hazard');

    ctx.fillStyle = leftOn ? '#00ff88' : '#182436';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('◀', 54, 226);

    ctx.fillStyle = rightOn ? '#00ff88' : '#182436';
    ctx.fillText('▶', 458, 226);

    // Status icons (Headlights, Wipers, Drift/Handbrake)
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = simState.headlights ? '#44bbff' : '#243045';
    ctx.fillText('LIGHTS', 155, 224);

    ctx.fillStyle = simState.wipers ? '#00e5ff' : '#243045';
    ctx.fillText('WIPERS', 256, 224);

    ctx.fillStyle = simState.isDrifting ? '#ff3355' : '#243045';
    ctx.fillText('DRIFT', 355, 224);

    clusterTexture.needsUpdate = true;
  });

  return (
    <group>
      {/* Main Leather Dashboard Cowl */}
      <mesh position={[0, 0.78, -0.58]} material={leatherMat}>
        <boxGeometry args={[1.44, 0.26, 0.44]} />
      </mesh>
      {/* Carbon Fiber Dash Trim Strip */}
      <mesh position={[0.14, 0.78, -0.35]} material={carbonMat}>
        <boxGeometry args={[1.1, 0.09, 0.04]} />
      </mesh>

      {/* Ambient M-Tri-Color Cyberpunk Dash Strip */}
      <mesh position={[0.14, 0.73, -0.34]}>
        <boxGeometry args={[1.08, 0.015, 0.02]} />
        <meshBasicMaterial color="#00e5ff" toneMapped={false} />
      </mesh>

      {/* Live Digital Instrument Cluster (in front of driver x=-0.38) */}
      <mesh position={[-0.38, 0.96, -0.49]} rotation={[-0.12, 0, 0]}>
        <planeGeometry args={[0.36, 0.17]} />
        <meshBasicMaterial map={clusterTexture} toneMapped={false} />
      </mesh>

      {/* Curved iDrive Center Infotainment Display */}
      <mesh position={[0.08, 0.97, -0.48]} rotation={[-0.1, -0.18, 0]}>
        <planeGeometry args={[0.42, 0.18]} />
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

      {/* ─── M-Sport Steering Wheel (Rotates with steerAngle) ─── */}
      <group position={[-0.38, 0.87, -0.26]} rotation={[-0.26, 0, 0]}>
        <group ref={wheelRef}>
          {/* Perforated Merino Leather Rim */}
          <mesh material={leatherMat}>
            <torusGeometry args={[0.165, 0.022, 14, 36]} />
          </mesh>
          {/* 12-o'clock Red Motorsport Stripe */}
          <mesh position={[0, 0.165, 0]}>
            <boxGeometry args={[0.018, 0.048, 0.048]} />
            <meshBasicMaterial color="#ff2442" toneMapped={false} />
          </mesh>
          {/* Horizontal Spokes */}
          <mesh material={carbonMat}>
            <boxGeometry args={[0.31, 0.042, 0.022]} />
          </mesh>
          {/* Vertical Lower Spoke */}
          <mesh position={[0, -0.08, 0]} material={carbonMat}>
            <boxGeometry args={[0.052, 0.15, 0.022]} />
          </mesh>
          {/* Center Airbag Hub + BMW Emblem */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.058, 0.058, 0.04, 20]} />
            <meshStandardMaterial color="#15181e" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.022]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.005, 16]} />
            <meshStandardMaterial color="#0066b1" metalness={0.6} roughness={0.2} />
          </mesh>
          {/* Red M1 / M2 Thumb Buttons */}
          {[-0.085, 0.085].map((bx) => (
            <mesh key={bx} position={[bx, 0.028, 0.016]}>
              <boxGeometry args={[0.022, 0.018, 0.01]} />
              <meshBasicMaterial color="#ff2233" toneMapped={false} />
            </mesh>
          ))}
          {/* Carbon Shift Paddles behind wheel */}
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
      {/* Red Start/Stop Button */}
      <mesh position={[-0.07, 0.68, -0.22]}>
        <cylinderGeometry args={[0.016, 0.016, 0.01, 12]} />
        <meshBasicMaterial color="#ff1e38" toneMapped={false} />
      </mesh>
      {/* Handbrake Lever */}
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

      {/* Bucket Seats (Driver + Passenger) */}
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

      {/* ─── Animated Windshield Wipers (visible through front glass) ─── */}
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
