import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { simState } from '../../state/gameStore';
import { stepCarPhysics } from '../../physics/carPhysics';
import BmwExterior from './BmwExterior';
import BmwInterior from './BmwInterior';

/**
 * Composite BMW M4 Competition Vehicle Controller.
 * Steps physics every frame and applies world position, heading, and suspension pitch/roll.
 */
export default function BmwM4({ textures }) {
  const carRootRef = useRef();
  const chassisRef = useRef();

  useFrame((_, dt) => {
    stepCarPhysics(dt);

    if (carRootRef.current) {
      carRootRef.current.position.set(simState.x, simState.y, simState.z);
      carRootRef.current.rotation.set(0, simState.heading, 0);
    }

    if (chassisRef.current) {
      chassisRef.current.rotation.x = simState.pitch;
      chassisRef.current.rotation.z = simState.roll;
    }
  });

  return (
    <group ref={carRootRef} position={[simState.x, simState.y, simState.z]}>
      <group ref={chassisRef}>
        <BmwExterior textures={textures} />
        <BmwInterior textures={textures} />
      </group>
    </group>
  );
}
