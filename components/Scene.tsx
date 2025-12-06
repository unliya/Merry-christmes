import React, { useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Ornaments, Polaroids } from './Ornaments';
import { COLORS, LERP_SPEED } from '../constants';
import { GestureState } from '../types';

interface SceneContentProps {
  gestureState: GestureState;
}

const CameraRig: React.FC<{ gestureState: GestureState }> = ({ gestureState }) => {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3(0, 0, 0));

  useFrame((state) => {
    // Basic camera sway
    const time = state.clock.elapsedTime;
    
    // Base position
    // Center oscillation around Y=0 to Y=4 to see full tree
    let x = Math.sin(time * 0.1) * 22;
    let z = Math.cos(time * 0.1) * 22;
    let y = 0; // Look at center

    // Apply Gesture Control override
    // If hand is detected, we map hand X/Y to camera orbit angles
    if (gestureState.isHandDetected) {
       const theta = gestureState.handPosition.x * Math.PI; // -PI to PI
       const phi = gestureState.handPosition.y * 0.5 + 0.2; // Vertical angle
       
       const radius = 22;
       x = radius * Math.sin(theta);
       z = radius * Math.cos(theta);
       y = gestureState.handPosition.y * 10;
    }

    targetPos.current.set(x, y, z);
    camera.position.lerp(targetPos.current, 0.05);
    camera.lookAt(0, 0, 0); // Always look at tree center
  });

  return null;
}

const SceneContent: React.FC<SceneContentProps> = ({ gestureState }) => {
  const [currentChaos, setCurrentChaos] = useState(0); // 0 = Formed, 1 = Chaos

  useFrame((state, delta) => {
    // Determine Target State based on Gesture
    // Open Hand (OPEN) -> Chaos (1)
    // Closed Hand (CLOSED) -> Formed (0)
    // Default -> Formed
    let targetChaos = 0;
    
    if (gestureState.isHandDetected) {
      if (gestureState.gesture === 'OPEN') targetChaos = 1;
      else if (gestureState.gesture === 'CLOSED') targetChaos = 0;
    } else {
        // Auto cycle if no hand for demo purposes
        // const cycle = (Math.sin(state.clock.elapsedTime * 0.5) + 1) / 2;
        // targetChaos = cycle > 0.7 ? 1 : 0;
        targetChaos = 0; // Default to formed
    }

    // Smooth Lerp
    // Use a variable lerp speed: faster to explode, slower to form
    const speed = targetChaos > currentChaos ? LERP_SPEED * 2 : LERP_SPEED;
    
    // Simple lerp calculation
    const diff = targetChaos - currentChaos;
    setCurrentChaos(c => c + diff * speed * 60 * delta); // Frame rate independent-ish
  });

  return (
    <>
      <CameraRig gestureState={gestureState} />
      
      {/* Centered Group */}
      <group position={[0, 0, 0]}>
        <Foliage chaosLevel={currentChaos} />
        <Ornaments chaosLevel={currentChaos} />
        <Polaroids chaosLevel={currentChaos} />
        
        {/* Luxury Floor Reflection - Moved to bottom of tree (approx -6) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, 0]}>
            <circleGeometry args={[20, 64]} />
            <meshStandardMaterial 
                color="#001a0f" 
                roughness={0.1} 
                metalness={0.8} 
            />
        </mesh>

        {/* Cinematic Lighting */}
        <ambientLight intensity={0.2} color={COLORS.EMERALD_LIGHT} />
        <pointLight position={[10, 10, 10]} intensity={1.5} color={COLORS.GOLD_HIGH} />
        <pointLight position={[-10, 5, -10]} intensity={1} color={COLORS.RED_VELVET} />
        <spotLight 
            position={[0, 25, 0]} 
            angle={0.5} 
            penumbra={1} 
            intensity={2} 
            color="#ffffff" 
            castShadow 
        />
      </group>

      <Environment preset="lobby" background={false} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />

      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.6} // Only bright things glow
            mipmapBlur 
            intensity={1.5} 
            radius={0.4}
        />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
        <Noise opacity={0.02} /> 
      </EffectComposer>
    </>
  );
};

export const Scene: React.FC<SceneContentProps> = ({ gestureState }) => {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}
      camera={{ position: [0, 0, 25], fov: 45 }}
    >
      <SceneContent gestureState={gestureState} />
    </Canvas>
  );
};