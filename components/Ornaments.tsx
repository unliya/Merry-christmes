import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { COLORS, ORNAMENT_COUNT, TREE_HEIGHT, TREE_RADIUS_BASE, CHAOS_RADIUS, POLAROID_COUNT } from '../constants';
import { getRandomSpherePoint, getRandomTreePoint } from '../utils/geometry';

interface OrnamentsProps {
  chaosLevel: number;
}

// Reusable dummy for instance matrix calculation
const dummy = new THREE.Object3D();
const tempPos = new THREE.Vector3();

export const Ornaments: React.FC<OrnamentsProps> = ({ chaosLevel }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  
  // Data for ornaments
  const data = useMemo(() => {
    return Array.from({ length: ORNAMENT_COUNT }).map((_, i) => {
      const treePos = getRandomTreePoint(TREE_HEIGHT, TREE_RADIUS_BASE);
      // Push ornaments slightly outwards to sit ON the leaves, not inside
      const dist = Math.sqrt(treePos.x * treePos.x + treePos.z * treePos.z);
      if (dist > 0) {
        treePos.x *= 1.1;
        treePos.z *= 1.1;
      }
      
      const chaosPos = getRandomSpherePoint(CHAOS_RADIUS);
      const scale = Math.random() * 0.4 + 0.2;
      const color = Math.random() > 0.5 ? COLORS.GOLD_HIGH : COLORS.RED_VELVET;
      
      return { treePos, chaosPos, scale, color, id: i };
    });
  }, []);

  useFrame((state) => {
    if (!meshRef.current) return;
    
    const time = state.clock.elapsedTime;
    // We manually interpolate positions here for InstancedMesh
    // Shader interpolation is faster, but manual gives us easier access to scale/rotation wobbles
    
    data.forEach((item, i) => {
      // Lerp Position
      tempPos.lerpVectors(item.treePos, item.chaosPos, chaosLevel);

      // Add floaty movement
      tempPos.y += Math.sin(time + item.id) * 0.1 * chaosLevel; 
      
      dummy.position.copy(tempPos);
      
      // Rotate constantly in Chaos, settle in Tree
      dummy.rotation.set(
        time * 0.5 * chaosLevel, 
        time * 0.3 * chaosLevel, 
        time * 0.1
      );
      
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      
      meshRef.current!.setMatrixAt(i, dummy.matrix);
      meshRef.current!.setColorAt(i, item.color);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, ORNAMENT_COUNT]}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial 
        roughness={0.1} 
        metalness={0.9} 
        envMapIntensity={1.5}
      />
    </instancedMesh>
  );
};

// Separate component for Polaroids to use a box geometry and texture
export const Polaroids: React.FC<OrnamentsProps> = ({ chaosLevel }) => {
    const meshRef = useRef<THREE.InstancedMesh>(null);
    
    // Placeholder textures logic could go here, but for single file structure 
    // we will simulate the polaroid look with geometry and material mapping if possible,
    // or just white frames with a colored center. 
    // To make it look like a photo, we use a simple texture or UV mapping.
    
    const data = useMemo(() => {
        return Array.from({ length: POLAROID_COUNT }).map((_, i) => {
          const treePos = getRandomTreePoint(TREE_HEIGHT, TREE_RADIUS_BASE * 1.2);
          const chaosPos = getRandomSpherePoint(CHAOS_RADIUS * 0.8);
          return { treePos, chaosPos, id: i, rotationOffset: Math.random() * Math.PI };
        });
    }, []);

    useFrame((state) => {
        if (!meshRef.current) return;
        const time = state.clock.elapsedTime;

        data.forEach((item, i) => {
            tempPos.lerpVectors(item.treePos, item.chaosPos, chaosLevel);
            
            dummy.position.copy(tempPos);
            
            // Look at center (0,0,0) roughly when formed, spin when chaos
            dummy.lookAt(0, tempPos.y, 0);
            dummy.rotateY(Math.PI); // Face outward
            
            // Random spin in chaos
            if (chaosLevel > 0.1) {
                dummy.rotateX(time * 0.5 + item.id);
                dummy.rotateZ(time * 0.3);
            } else {
                // Gentle sway in tree mode
                dummy.rotateZ(Math.sin(time + item.id) * 0.1);
            }

            dummy.scale.set(1.5, 1.8, 0.05); // Polaroid aspect ratio
            dummy.updateMatrix();
            meshRef.current!.setMatrixAt(i, dummy.matrix);
        });
        meshRef.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, POLAROID_COUNT]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#fffff0" roughness={0.8} />
             {/* To do real photos, we'd map UVs to an atlas, but plain white "cards" 
                 reflecting the gold/green lights look elegant enough for "Trump style" luxury 
                 without external assets crashing the build. */}
        </instancedMesh>
    );
}
