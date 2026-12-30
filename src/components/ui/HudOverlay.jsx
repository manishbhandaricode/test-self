import React from 'react';
import {
  Camera,
  Sun,
  Moon,
  Lightbulb,
  Volume2,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import {
  useGameUI,
  setCameraMode,
  toggleDayNight,
  toggleIndicator,
  toggleWipers,
  toggleHeadlights,
  resetCarPosition,
  simState,
  inputState,
} from '../../state/gameStore';
import { soundEngine } from '../../audio/SoundEngine';

export default function HudOverlay() {
  const ui = useGameUI();

  const activateAudio = () => {
    if (soundEngine.init()) {
      simState.audioEnabled = true;
    }
  };

  const zoneName =
    simState.z > 40
      ? 'HOWRAH STATION APPROACH'
      : simState.z > -360
        ? 'HOWRAH BRIDGE (RABINDRA SETU)'
        : 'KOLKATA STRAND ROAD';

  return (
    <div className="hud-root" onPointerDown={activateAudio}>
      {/* Top Bar: Brand + Location + Day/Night Time-Lapse + 3 Camera Buttons */}
      <div className="hud-top">
        <div className="hud-panel brand-panel">
          <div className="brand-row">
            <span className="m-stripes">
              <i className="m-blue" />
              <i className="m-indigo" />
              <i className="m-red" />
            </span>
            <div>
              <div className="brand-title">BMW M4 COMPETITION</div>
              <div className="brand-sub">KOLKATA DEMO // {zoneName}</div>
            </div>
          </div>

          <button
            className={`time-switch-btn ${ui.targetTimeMode}`}
            onClick={toggleDayNight}
            title="Smooth Day <-> Dawn <-> Dusk <-> Night Time-Lapse"
          >
            {ui.targetTimeMode === 'night' ? <Moon size={16} /> : <Sun size={16} />}
            <span>
              {ui.isTransitioningTime
                ? `TIME-LAPSE: ${ui.timeLabel}`
                : ui.targetTimeMode === 'night'
                  ? 'NIGHT MODE (SWITCH TO DAY)'
                  : 'DAY MODE (SWITCH TO NIGHT)'}
            </span>
          </button>
        </div>

        {/* 3 Camera Switch Buttons */}
        <div className="hud-panel cam-panel">
          <div className="panel-label">
            <Camera size={14} />
            <span>CAMERA VIEW</span>
          </div>
          <div className="cam-buttons">
            <button
              className={`cam-btn ${ui.cameraMode === 'interior' ? 'active' : ''}`}
              onClick={() => setCameraMode('interior')}
            >
              1 · Interior
            </button>
            <button
              className={`cam-btn ${ui.cameraMode === 'chase' ? 'active' : ''}`}
              onClick={() => setCameraMode('chase')}
            >
              2 · Outside
            </button>
            <button
              className={`cam-btn ${ui.cameraMode === 'cinematic' ? 'active' : ''}`}
              onClick={() => setCameraMode('cinematic')}
            >
              3 · Cinematic
            </button>
            <button
              className="icon-btn"
              onClick={resetCarPosition}
              title="Reset to Howrah Station"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Bar: Controls Legend + Cabin Switches + Speedometer Pill */}
      <div className="hud-bottom">
        <div className="hud-panel controls-legend">
          <div className="key-row">
            <kbd>W A S D</kbd> <span>Drive</span>
            <kbd>SPACE</kbd> <span>Handbrake Drift</span>
            <kbd>H</kbd> <span>Horn</span>
          </div>
          <div className="key-row">
            <kbd>Q / E</kbd> <span>Indicators</span>
            <kbd>V</kbd> <span>Wipers</span>
            <kbd>L</kbd> <span>Lights</span>
            <kbd>1 2 3</kbd> <span>Cam</span>
          </div>
        </div>

        {/* Interactive Vehicle Switches */}
        <div className="hud-panel switches-panel">
          <button
            className={`ctrl-btn ${
              ui.indicators === 'left' || ui.indicators === 'hazard' ? 'ind-active' : ''
            } ${ui.indicatorBlinkOn ? 'blink-on' : ''}`}
            onClick={() => toggleIndicator('left')}
            title="Left Indicator (Q)"
          >
            <ArrowLeft size={16} />
          </button>

          <button
            className={`ctrl-btn ${ui.indicators === 'hazard' ? 'ind-active' : ''}`}
            onClick={() => toggleIndicator('hazard')}
            title="Hazard Lights"
          >
            <AlertTriangle size={15} />
          </button>

          <button
            className={`ctrl-btn ${
              ui.indicators === 'right' || ui.indicators === 'hazard' ? 'ind-active' : ''
            } ${ui.indicatorBlinkOn ? 'blink-on' : ''}`}
            onClick={() => toggleIndicator('right')}
            title="Right Indicator (E)"
          >
            <ArrowRight size={16} />
          </button>

          <span className="divider" />

          <button
            className={`ctrl-btn ${ui.wipers ? 'cyan-active' : ''}`}
            onClick={toggleWipers}
            title="Windshield Wipers (V)"
          >
            <Sparkles size={15} />
            <span>WIPERS</span>
          </button>

          <button
            className={`ctrl-btn ${ui.headlights ? 'cyan-active' : ''}`}
            onClick={toggleHeadlights}
            title="Headlights (L)"
          >
            <Lightbulb size={15} />
            <span>LIGHTS</span>
          </button>

          <button
            className={`ctrl-btn ${ui.horn ? 'red-active' : ''}`}
            onPointerDown={() => {
              activateAudio();
              inputState.h = true;
            }}
            onPointerUp={() => {
              inputState.h = false;
            }}
            onPointerLeave={() => {
              inputState.h = false;
            }}
            title="Horn (H)"
          >
            <Volume2 size={15} />
            <span>HORN</span>
          </button>
        </div>

        {/* Speedometer & Gear Telemetry Pill */}
        <div className={`hud-panel telemetry-panel ${ui.isDrifting ? 'drifting' : ''}`}>
          <div className="gear-box">{ui.gear}</div>
          <div className="speed-box">
            <div className="speed-val">{String(ui.speedKmh).padStart(3, '0')}</div>
            <div className="speed-unit">KM/H · CAP 180</div>
          </div>
          <div className="rpm-track">
            <div
              className="rpm-fill"
              style={{ width: `${Math.min(100, (ui.rpm / 7800) * 100)}%` }}
            />
          </div>
          {ui.isDrifting && <div className="drift-badge">DRIFT</div>}
        </div>
      </div>
    </div>
  );
}
