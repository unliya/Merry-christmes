import { HandLandmark, GestureState } from '../types';

// We rely on the script tag in index.html for "FilesetResolver" and "HandLandmarker"
declare global {
  interface Window {
    FilesetResolver: any;
    HandLandmarker: any;
  }
}

let handLandmarker: any = undefined;
let videoElement: HTMLVideoElement | null = null;
let lastVideoTime = -1;

export const initializeHandTracking = async (): Promise<void> => {
  if (!window.FilesetResolver || !window.HandLandmarker) {
    console.warn("MediaPipe not loaded yet.");
    return;
  }

  const vision = await window.FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
  );

  handLandmarker = await window.HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 1
  });
};

export const detectGesture = (video: HTMLVideoElement): GestureState => {
  const defaultState: GestureState = { isHandDetected: false, gesture: 'UNKNOWN', handPosition: { x: 0, y: 0 } };

  if (!handLandmarker || !video) return defaultState;
  
  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const results = handLandmarker.detectForVideo(video, performance.now());

    if (results.landmarks && results.landmarks.length > 0) {
      const landmarks: HandLandmark[] = results.landmarks[0];
      
      // Logic: Check distance between Wrist (0) and Middle Finger Tip (12)
      // Normalized coordinates
      const wrist = landmarks[0];
      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];
      const middleTip = landmarks[12];
      const ringTip = landmarks[16];
      const pinkyTip = landmarks[20];

      // Calculate simple "openness" based on tips distance to wrist
      const avgTipDist = (
        dist(thumbTip, wrist) + 
        dist(indexTip, wrist) + 
        dist(middleTip, wrist) + 
        dist(ringTip, wrist) + 
        dist(pinkyTip, wrist)
      ) / 5;

      // Thresholds need calibration, but generally > 0.4 is open, < 0.25 is closed/fist for normalized
      // Note: Coordinates are normalized 0-1.
      const isClosed = avgTipDist < 0.3; 
      
      // Calculate center of hand for camera control (inverted X because of mirror effect)
      const handX = (wrist.x - 0.5) * -2; // -1 to 1
      const handY = (wrist.y - 0.5) * -2; // -1 to 1

      return {
        isHandDetected: true,
        gesture: isClosed ? 'CLOSED' : 'OPEN',
        handPosition: { x: handX, y: handY }
      };
    }
  }
  return defaultState;
};

const dist = (p1: HandLandmark, p2: HandLandmark) => {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2) + Math.pow(p1.z - p2.z, 2));
};
