import { useSyncExternalStore } from 'react';

/**
 * Shared simulation state for high-frequency 60fps Three.js loops
 * paired with lightweight React subscriptions for the HUD.
 */
export const simState = {
  // World transform (car starts near Howrah Station facing -Z with clear view of Howrah Bridge)
  x: 3.4,
  y: 0,
  z: 118,
  heading: 0, // radians; 0 = facing -Z
  vx: 0,
  vz: 0,

  // Telemetry
  speedMs: 0,
  speedKmh: 0,
  rpm: 850,
  gear: '1', // 'R', 'N', '1'..'6'
  throttle: 0,
  brake: 0,
  steerAngle: 0, // radians (-0.55 to +0.55)
  wheelSpin: 0,

  // Chassis & Drift dynamics
  pitch: 0,
  roll: 0,
  isDrifting: false,
  driftIntensity: 0,
  slipAngle: 0,

  // Vehicle Systems
  cameraMode: 'interior', // 'interior' | 'chase' | 'cinematic'
  targetTimeMode: 'night', // 'day' | 'night'
  timeProgress: 0.0, // 0=Night, 0.25=Dawn, 0.5=Day, 0.75=Dusk, 1.0->0.0=Night
  isTransitioningTime: false,

  indicators: 'off', // 'off' | 'left' | 'right' | 'hazard'
  indicatorBlinkOn: false,
  wipers: false,
  wiperPhase: 0,
  headlights: true,
  highBeam: false,
  horn: false,
  audioEnabled: false,
};

export const inputState = {
  w: false,
  s: false,
  a: false,
  d: false,
  space: false,
  h: false,
};

// Lightweight UI snapshot for React components (updated throttled + on discrete actions)
let uiSnapshot = {
  speedKmh: 0,
  rpm: 850,
  gear: '1',
  cameraMode: 'interior',
  targetTimeMode: 'night',
  timeLabel: 'NIGHT',
  timeProgress: 0.0,
  isTransitioningTime: false,
  indicators: 'off',
  indicatorBlinkOn: false,
  wipers: false,
  headlights: true,
  horn: false,
  isDrifting: false,
  audioEnabled: false,
};

const listeners = new Set();

export function getTimeLabel(progress) {
  const p = ((progress % 1) + 1) % 1;
  if (p < 0.14 || p >= 0.86) return 'NIGHT';
  if (p >= 0.14 && p < 0.36) return 'DAWN';
  if (p >= 0.36 && p < 0.64) return 'DAY';
  return 'DUSK';
}

export function notifyUI() {
  uiSnapshot = {
    speedKmh: Math.round(simState.speedKmh),
    rpm: Math.round(simState.rpm),
    gear: simState.gear,
    cameraMode: simState.cameraMode,
    targetTimeMode: simState.targetTimeMode,
    timeLabel: getTimeLabel(simState.timeProgress),
    timeProgress: simState.timeProgress,
    isTransitioningTime: simState.isTransitioningTime,
    indicators: simState.indicators,
    indicatorBlinkOn: simState.indicatorBlinkOn,
    wipers: simState.wipers,
    headlights: simState.headlights,
    horn: simState.horn,
    isDrifting: simState.isDrifting,
    audioEnabled: simState.audioEnabled,
  };
  listeners.forEach((cb) => cb());
}

export function useGameUI() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => uiSnapshot
  );
}

export function setCameraMode(mode) {
  simState.cameraMode = mode;
  notifyUI();
}

export function toggleDayNight() {
  simState.targetTimeMode = simState.targetTimeMode === 'night' ? 'day' : 'night';
  simState.isTransitioningTime = true;
  notifyUI();
}

export function toggleIndicator(side) {
  if (side === 'hazard') {
    simState.indicators = simState.indicators === 'hazard' ? 'off' : 'hazard';
  } else {
    simState.indicators = simState.indicators === side ? 'off' : side;
  }
  notifyUI();
}

export function toggleWipers() {
  simState.wipers = !simState.wipers;
  notifyUI();
}

export function toggleHeadlights() {
  simState.headlights = !simState.headlights;
  notifyUI();
}

export function resetCarPosition() {
  simState.x = 3.4;
  simState.y = 0;
  simState.z = 118;
  simState.heading = 0;
  simState.vx = 0;
  simState.vz = 0;
  simState.speedMs = 0;
  simState.speedKmh = 0;
  simState.rpm = 850;
  simState.gear = '1';
  simState.pitch = 0;
  simState.roll = 0;
  simState.driftIntensity = 0;
  notifyUI();
}
