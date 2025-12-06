import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, FOLIAGE_COUNT, TREE_HEIGHT, TREE_RADIUS_BASE, CHAOS_RADIUS } from '../constants';
import { getRandomSpherePoint, getRandomTreePoint } from '../utils/geometry';

const FoliageShaderMaterial = {
  vertexShader: `
    uniform float uTime;
    uniform float uChaos; // 0 = Tree, 1 = Chaos
    
    attribute vec3 targetPosition;
    attribute vec3 chaosPosition;
    attribute float size;
    attribute vec3 color;
    
    varying vec3 vColor;
    
    // Cubic Ease In Out for smoother transitions
    float easeInOutCubic(float x) {
      return x < 0.5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0;
    }

    void main() {
      vColor = color;
      
      float smoothChaos = easeInOutCubic(uChaos);
      vec3 pos = mix(targetPosition, chaosPosition, smoothChaos);
      
      // Add subtle wind/breathing animation
      float breathe = sin(uTime * 1.5 + pos.y * 0.5) * 0.1;
      pos.y += breathe * (1.0 - smoothChaos); // Only breathe when formed
      
      // Orbit when in Chaos mode
      if (smoothChaos > 0.1) {
         float angle = uTime * 0.2 * (1.0 + chaosPosition.y * 0.1);
         float ca = cos(angle);
         float sa = sin(angle);
         // Rotate around Y
         vec3 rotPos = pos;
         rotPos.x = pos.x * ca - pos.z * sa;
         rotPos.z = pos.x * sa + pos.z * ca;
         pos = mix(pos, rotPos, smoothChaos);
      }

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      
      // Size attenuation
      gl_PointSize = size * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    void main() {
      // Circular particle
      vec2 xy = gl_PointCoord.xy - vec2(0.5);
      float ll = length(xy);
      if (ll > 0.5) discard;
      
      // Shininess gradient
      vec3 finalColor = vColor + (0.5 - ll) * 0.8;
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `
};

interface FoliageProps {
  chaosLevel: number; // 0 to 1
}

export const Foliage: React.FC<FoliageProps> = ({ chaosLevel }) => {
  const shaderRef = useRef<THREE.ShaderMaterial>(null);

  const { positions, targetPositions, chaosPositions, colors, sizes } = useMemo(() => {
    const pos = new Float32Array(FOLIAGE_COUNT * 3);
    const target = new Float32Array(FOLIAGE_COUNT * 3);
    const chaos = new Float32Array(FOLIAGE_COUNT * 3);
    const col = new Float32Array(FOLIAGE_COUNT * 3);
    const siz = new Float32Array(FOLIAGE_COUNT);

    const colorPalette = [COLORS.EMERALD_DEEP, COLORS.EMERALD_LIGHT, COLORS.GOLD_DARK];

    for (let i = 0; i < FOLIAGE_COUNT; i++) {
      // Target (Tree)
      const tP = getRandomTreePoint(TREE_HEIGHT, TREE_RADIUS_BASE);
      target[i * 3] = tP.x;
      target[i * 3 + 1] = tP.y;
      target[i * 3 + 2] = tP.z;

      // Chaos (Sphere)
      const cP = getRandomSpherePoint(CHAOS_RADIUS);
      chaos[i * 3] = cP.x;
      chaos[i * 3 + 1] = cP.y;
      chaos[i * 3 + 2] = cP.z;

      // Initial Position (start at Chaos)
      pos[i * 3] = cP.x;
      pos[i * 3 + 1] = cP.y;
      pos[i * 3 + 2] = cP.z;

      // Color
      const c = colorPalette[Math.floor(Math.random() * colorPalette.length)];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;

      // Size
      siz[i] = Math.random() * 0.4 + 0.1;
    }

    return { positions: pos, targetPositions: target, chaosPositions: chaos, colors: col, sizes: siz };
  }, []);

  // Memoize uniforms so they don't cause shader recompiles or resets on re-render
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uChaos: { value: 1.0 }
  }), []);

  useFrame((state) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      // Smooth interpolation in shader handled via uniform, but we lerp the input prop for extra smoothness outside
      shaderRef.current.uniforms.uChaos.value = THREE.MathUtils.lerp(
        shaderRef.current.uniforms.uChaos.value, 
        chaosLevel, 
        0.05
      );
    }
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={positions.length / 3} array={positions} itemSize={3} />
        <bufferAttribute attach="attributes-targetPosition" count={targetPositions.length / 3} array={targetPositions} itemSize={3} />
        <bufferAttribute attach="attributes-chaosPosition" count={chaosPositions.length / 3} array={chaosPositions} itemSize={3} />
        <bufferAttribute attach="attributes-color" count={colors.length / 3} array={colors} itemSize={3} />
        <bufferAttribute attach="attributes-size" count={sizes.length} array={sizes} itemSize={1} />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        vertexShader={FoliageShaderMaterial.vertexShader}
        fragmentShader={FoliageShaderMaterial.fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};