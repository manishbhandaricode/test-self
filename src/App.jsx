import React, { useEffect } from 'react';
import GameCanvas from './components/scene/GameCanvas';
import HudOverlay from './components/ui/HudOverlay';
import {
  inputState,
  simState,
  setCameraMode,
  toggleIndicator,
  toggleWipers,
  toggleHeadlights,
  toggleDayNight,
} from './state/gameStore';
import { soundEngine } from './audio/SoundEngine';

export default function App() {
  useEffect(() => {
    const ensureAudio = () => {
      if (soundEngine.init()) {
        simState.audioEnabled = true;
      }
    };

    const onKeyDown = (e) => {
      ensureAudio();
      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') inputState.w = true;
      if (key === 's' || e.key === 'ArrowDown') inputState.s = true;
      if (key === 'a' || e.key === 'ArrowLeft') inputState.a = true;
      if (key === 'd' || e.key === 'ArrowRight') inputState.d = true;
      if (e.code === 'Space') {
        e.preventDefault();
        inputState.space = true;
      }
      if (key === 'h') inputState.h = true;

      if (!e.repeat) {
        if (key === '1') setCameraMode('interior');
        if (key === '2') setCameraMode('chase');
        if (key === '3') setCameraMode('cinematic');
        if (key === 'q') toggleIndicator('left');
        if (key === 'e') toggleIndicator('right');
        if (key === 'v') toggleWipers();
        if (key === 'l') toggleHeadlights();
        if (key === 'n') toggleDayNight();
      }
    };

    const onKeyUp = (e) => {
      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') inputState.w = false;
      if (key === 's' || e.key === 'ArrowDown') inputState.s = false;
      if (key === 'a' || e.key === 'ArrowLeft') inputState.a = false;
      if (key === 'd' || e.key === 'ArrowRight') inputState.d = false;
      if (e.code === 'Space') inputState.space = false;
      if (key === 'h') inputState.h = false;
    };

    const onBlur = () => {
      inputState.w = false;
      inputState.s = false;
      inputState.a = false;
      inputState.d = false;
      inputState.space = false;
      inputState.h = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div className="app-shell">
      <GameCanvas />
      <HudOverlay />
    </div>
  );
}
