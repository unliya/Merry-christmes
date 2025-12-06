export type TreeState = 'CHAOS' | 'FORMED';

export interface ParticleData {
  initialPos: [number, number, number];
  targetPos: [number, number, number];
  color: string;
  size: number;
}

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface GestureState {
  isHandDetected: boolean;
  gesture: 'OPEN' | 'CLOSED' | 'UNKNOWN';
  handPosition: { x: number; y: number }; // Normalized -1 to 1
}
