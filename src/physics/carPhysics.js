import { simState, inputState, notifyUI } from '../state/gameStore';
import { soundEngine } from '../audio/SoundEngine';

const MAX_SPEED_KMH = 180;
const MAX_SPEED_MS = MAX_SPEED_KMH / 3.6; // 50 m/s
const MAX_REVERSE_MS = 11; // ~40 km/h

// 6-speed gear thresholds (m/s)
const GEAR_THRESHOLDS = [0, 10, 19, 28, 37, 44, 51];

let uiSyncTimer = 0;
let indicatorTimer = 0;

/**
 * Updates BMW M4 vehicle kinematics, 180 km/h cap, Spacebar handbrake drift,
 * suspension squat/roll, wipers, and indicator blink cycle.
 */
export function stepCarPhysics(dt) {
  const clampedDt = Math.min(dt, 0.05);

  const throttleIn = inputState.w ? 1 : 0;
  const brakeIn = inputState.s ? 1 : 0;
  const steerIn = (inputState.a ? 1 : 0) - (inputState.d ? 1 : 0);
  const handbrake = inputState.space;

  simState.throttle = throttleIn;
  simState.brake = brakeIn;
  simState.horn = inputState.h;

  // Forward and right unit vectors (heading = 0 -> facing -Z)
  const fx = -Math.sin(simState.heading);
  const fz = -Math.cos(simState.heading);
  const rx = Math.cos(simState.heading);
  const rz = -Math.sin(simState.heading);

  let forwardVel = simState.vx * fx + simState.vz * fz;
  let lateralVel = simState.vx * rx + simState.vz * rz;

  // Smooth steering angle with speed-sensitive reduction at high speed
  const speedNorm = Math.min(1, Math.abs(forwardVel) / MAX_SPEED_MS);
  const maxSteer = 0.56 - speedNorm * 0.28;
  const targetSteer = steerIn * maxSteer;
  simState.steerAngle += (targetSteer - simState.steerAngle) * Math.min(1, clampedDt * 9.5);

  // Longitudinal acceleration / braking / reverse
  if (throttleIn > 0) {
    // Strong twin-turbo/V8 torque curve tapering near 180 km/h cap
    const accel = 18.5 * (1 - Math.pow(Math.max(0, forwardVel) / MAX_SPEED_MS, 1.8));
    forwardVel += accel * clampedDt;
  } else if (brakeIn > 0) {
    if (forwardVel > 0.8) {
      forwardVel -= 28.0 * clampedDt; // Strong M-compound brakes
    } else {
      forwardVel -= 10.5 * clampedDt; // Reverse
    }
  } else {
    // Natural rolling resistance + aerodynamic drag
    forwardVel *= Math.pow(0.62, clampedDt);
    if (Math.abs(forwardVel) < 0.08) forwardVel = 0;
  }

  // Handbrake deceleration + rear slip
  if (handbrake) {
    forwardVel *= Math.pow(0.45, clampedDt);
  }

  // Hard cap at 180 km/h forward, 40 km/h reverse
  forwardVel = Math.max(-MAX_REVERSE_MS, Math.min(MAX_SPEED_MS, forwardVel));

  // Steering & Drift Yaw
  const speedForTurn = Math.min(1, Math.abs(forwardVel) / 6.5);
  const dirSign = forwardVel >= -0.2 ? 1 : -1;
  const driftYawBoost = handbrake && Math.abs(forwardVel) > 5 ? 1.65 : 1.0;
  const angularVel = simState.steerAngle * 2.55 * speedForTurn * dirSign * driftYawBoost;
  simState.heading += angularVel * clampedDt;

  // Lateral grip: tight when normal driving, loose when Spacebar handbrake is held
  const lateralGrip = handbrake ? 1.75 : 9.2;
  lateralVel *= Math.exp(-lateralGrip * clampedDt);

  // Recompute world velocity from updated heading
  const nfx = -Math.sin(simState.heading);
  const nfz = -Math.cos(simState.heading);
  const nrx = Math.cos(simState.heading);
  const nrz = -Math.sin(simState.heading);

  simState.vx = nfx * forwardVel + nrx * lateralVel;
  simState.vz = nfz * forwardVel + nrz * lateralVel;

  simState.x += simState.vx * clampedDt;
  simState.z += simState.vz * clampedDt;

  // Clamp car within the Kolkata avenue / Howrah Bridge guardrails
  const maxRoadX = 9.8;
  if (simState.x > maxRoadX) {
    simState.x = maxRoadX;
    simState.vx *= -0.25;
  } else if (simState.x < -maxRoadX) {
    simState.x = -maxRoadX;
    simState.vx *= -0.25;
  }

  if (simState.z > 240) {
    simState.z = 240;
    simState.vz = Math.min(0, simState.vz);
  } else if (simState.z < -580) {
    simState.z = -580;
    simState.vz = Math.max(0, simState.vz);
  }

  // Telemetry calculations
  const totalSpeed = Math.hypot(simState.vx, simState.vz);
  simState.speedMs = Math.min(MAX_SPEED_MS, totalSpeed);
  simState.speedKmh = Math.min(MAX_SPEED_KMH, simState.speedMs * 3.6);
  simState.wheelSpin += (forwardVel / 0.34) * clampedDt;

  // Drift state (handbrake + speed + lateral slip)
  const slip = Math.abs(lateralVel);
  simState.slipAngle = Math.atan2(lateralVel, Math.max(1, Math.abs(forwardVel)));
  const driftingNow = (handbrake && simState.speedKmh > 18) || (slip > 3.2 && simState.speedKmh > 25);
  simState.isDrifting = driftingNow;
  simState.driftIntensity += ((driftingNow ? Math.min(1, slip / 10 + 0.35) : 0) - simState.driftIntensity) * Math.min(1, clampedDt * 8);

  // Suspension pitch (squat/dive) and roll (body lean)
  const targetPitch = (throttleIn * 0.022 - brakeIn * 0.028) * (1 - speedNorm * 0.3);
  const targetRoll = -simState.steerAngle * Math.min(1, simState.speedKmh / 65) * 0.095;
  simState.pitch += (targetPitch - simState.pitch) * Math.min(1, clampedDt * 7);
  simState.roll += (targetRoll - simState.roll) * Math.min(1, clampedDt * 7);

  // 6-speed Gearbox & RPM
  if (forwardVel < -0.5) {
    simState.gear = 'R';
    simState.rpm = 1100 + (Math.abs(forwardVel) / MAX_REVERSE_MS) * 4200;
  } else if (simState.speedKmh < 1 && throttleIn === 0) {
    simState.gear = 'N';
    simState.rpm = 850 + Math.sin(performance.now() * 0.01) * 25;
  } else {
    let g = 1;
    for (let i = 1; i < GEAR_THRESHOLDS.length; i++) {
      if (simState.speedMs >= GEAR_THRESHOLDS[i]) g = Math.min(6, i + 1);
    }
    simState.gear = String(g);
    const low = GEAR_THRESHOLDS[g - 1];
    const high = GEAR_THRESHOLDS[g];
    const gearRatio = Math.max(0, Math.min(1, (simState.speedMs - low) / (high - low)));
    const targetRpm = 2100 + gearRatio * 5400 + throttleIn * 350;
    simState.rpm += (targetRpm - simState.rpm) * Math.min(1, clampedDt * 10);
  }

  // Wipers sweep oscillation
  if (simState.wipers) {
    simState.wiperPhase = (simState.wiperPhase + clampedDt * 3.6) % (Math.PI * 2);
  } else if (simState.wiperPhase > 0.02) {
    simState.wiperPhase += clampedDt * 3.6;
    if (simState.wiperPhase >= Math.PI * 2) simState.wiperPhase = 0;
  }

  // Indicator blink timer (1.4 Hz)
  if (simState.indicators !== 'off') {
    indicatorTimer += clampedDt;
    if (indicatorTimer >= 0.38) {
      indicatorTimer = 0;
      simState.indicatorBlinkOn = !simState.indicatorBlinkOn;
      soundEngine.playIndicatorClick(simState.indicatorBlinkOn);
      notifyUI();
    }
  } else if (simState.indicatorBlinkOn) {
    simState.indicatorBlinkOn = false;
    indicatorTimer = 0;
  }

  // Day/Night smooth time-lapse transition
  if (simState.isTransitioningTime) {
    const target = simState.targetTimeMode === 'day' ? 0.5 : 1.0;
    const step = clampedDt * 0.055; // ~9 seconds for full half-cycle (Night->Dawn->Day or Day->Dusk->Night)
    if (simState.targetTimeMode === 'day') {
      if (simState.timeProgress < 0.5) {
        simState.timeProgress = Math.min(0.5, simState.timeProgress + step);
      } else {
        simState.timeProgress = (simState.timeProgress + step) % 1.0;
        if (Math.abs(simState.timeProgress - 0.5) < 0.02) simState.timeProgress = 0.5;
      }
      if (simState.timeProgress === 0.5) simState.isTransitioningTime = false;
    } else {
      if (simState.timeProgress >= 0.5 && simState.timeProgress < 1.0) {
        simState.timeProgress += step;
        if (simState.timeProgress >= 1.0) {
          simState.timeProgress = 0.0;
          simState.isTransitioningTime = false;
        }
      } else if (simState.timeProgress > 0.0 && simState.timeProgress < 0.5) {
        simState.timeProgress = Math.max(0.0, simState.timeProgress - step);
        if (simState.timeProgress === 0.0) simState.isTransitioningTime = false;
      } else {
        simState.timeProgress = 0.0;
        simState.isTransitioningTime = false;
      }
    }
    // Auto-enable headlights at dusk/night
    const isDark = simState.timeProgress < 0.22 || simState.timeProgress > 0.78;
    if (isDark && !simState.headlights) simState.headlights = true;
  }

  // Update Web Audio
  soundEngine.update(simState.rpm, throttleIn, simState.driftIntensity, inputState.h, simState.gear);

  // Throttled UI update (~15fps)
  uiSyncTimer += clampedDt;
  if (uiSyncTimer >= 0.066) {
    uiSyncTimer = 0;
    notifyUI();
  }
}
