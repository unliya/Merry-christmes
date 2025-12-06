import * as THREE from 'three';
import { TREE_HEIGHT, TREE_RADIUS_BASE, CHAOS_RADIUS } from '../constants';

// Helper to get a random point inside a sphere
export const getRandomSpherePoint = (radius: number): THREE.Vector3 => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()) * radius;
  const sinPhi = Math.sin(phi);
  return new THREE.Vector3(
    r * sinPhi * Math.cos(theta),
    r * sinPhi * Math.sin(theta),
    r * Math.cos(phi)
  );
};

// Helper to get a random point on a cone volume (Tree shape)
export const getRandomTreePoint = (height: number, baseRadius: number): THREE.Vector3 => {
  const y = Math.random() * height; // Height from bottom (0) to top (height)
  // Radius at this height (linear interpolation)
  const rAtHeight = baseRadius * (1 - y / height);
  
  const angle = Math.random() * Math.PI * 2;
  const r = Math.sqrt(Math.random()) * rAtHeight; // Uniform distribution on disk

  const x = r * Math.cos(angle);
  const z = r * Math.sin(angle);
  
  // Center the tree vertically
  return new THREE.Vector3(x, y - height / 2, z);
};
