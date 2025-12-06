import React, { useEffect, useRef, useState } from 'react';
import { Scene } from './components/Scene';
import { initializeHandTracking, detectGesture } from './services/gestureService';
import { GestureState } from './types';

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const requestRef = useRef<number>(0);
  const [gestureState, setGestureState] = useState<GestureState>({
    isHandDetected: false,
    gesture: 'UNKNOWN',
    handPosition: { x: 0, y: 0 }
  });
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const setupCamera = async () => {
      try {
        await initializeHandTracking();
        
        const constraints = {
          video: {
            width: 320,
            height: 240,
            frameRate: { ideal: 30 }
          }
        };
        
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener('loadeddata', () => {
             setIsCameraReady(true);
             setLoading(false);
          });
        }
      } catch (err) {
        console.error("Camera/MediaPipe Error:", err);
        setError("Camera access denied or MediaPipe failed. The visuals will still work in 'Auto' mode.");
        setLoading(false);
      }
    };

    setupCamera();

    return () => {
       if (videoRef.current && videoRef.current.srcObject) {
         const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
         tracks.forEach(track => track.stop());
       }
    };
  }, []);

  // Detection Loop
  useEffect(() => {
    const loop = () => {
      if (isCameraReady && videoRef.current) {
        const result = detectGesture(videoRef.current);
        // Optimize React updates: only update if changed significantly to prevent render thrashing?
        // Actually Scene loop handles physics, React state handles the props. 
        // 30-60 updates per second is fine for React 18 concurrent mode usually, but lets throttle slightly if needed.
        setGestureState(result);
      }
      requestRef.current = requestAnimationFrame(loop);
    };
    
    if (isCameraReady) {
        loop();
    }
    
    return () => cancelAnimationFrame(requestRef.current);
  }, [isCameraReady]);


  return (
    <div className="relative w-full h-screen bg-black">
      {/* 3D Scene */}
      <div className="absolute inset-0 z-0">
        <Scene gestureState={gestureState} />
      </div>

      {/* UI Overlay */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-8">
        
        {/* Header */}
        <div className="flex justify-between items-start">
            <div className="text-amber-400 font-serif">
                <h1 className="text-4xl font-bold tracking-widest drop-shadow-[0_0_10px_rgba(255,215,0,0.8)]">
                    GRAND LUXURY
                </h1>
                <h2 className="text-xl text-emerald-400 tracking-wider">INTERACTIVE TREE</h2>
            </div>
            
            {/* Status Indicator */}
            <div className="flex flex-col items-end gap-2">
                 <div className={`px-4 py-2 border ${gestureState.isHandDetected ? 'border-amber-400 text-amber-400 bg-amber-900/20' : 'border-gray-600 text-gray-500'} rounded backdrop-blur-md transition-colors duration-300`}>
                    <span className="font-mono text-xs uppercase tracking-widest">
                        {gestureState.isHandDetected ? "Controller Active" : "Scanning for Hand..."}
                    </span>
                 </div>
                 {gestureState.isHandDetected && (
                     <div className="text-xs text-white font-mono bg-black/50 p-2 rounded">
                        GESTURE: <span className="text-amber-300 font-bold">{gestureState.gesture}</span>
                     </div>
                 )}
            </div>
        </div>

        {/* Loading / Error Messages */}
        {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur z-50">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-amber-200 font-serif tracking-widest">INITIALIZING EXPERIENCE...</p>
                    <p className="text-xs text-gray-400 mt-2">Please allow camera access</p>
                </div>
            </div>
        )}
        
        {error && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-900/80 border border-red-500 p-6 rounded max-w-md text-center backdrop-blur z-50">
                <p className="text-white mb-2 font-bold">⚠️ Connection Issue</p>
                <p className="text-gray-200 text-sm">{error}</p>
                <button 
                    onClick={() => setError(null)}
                    className="mt-4 px-6 py-2 bg-red-700 hover:bg-red-600 text-white rounded pointer-events-auto"
                >
                    Dismiss
                </button>
            </div>
        )}

        {/* Footer Instructions */}
        <div className="flex justify-between items-end text-white/60 text-sm font-sans">
            <div className="max-w-md space-y-2">
                <p className="flex items-center gap-2">
                    <span className="w-6 h-6 border border-white/30 rounded-full flex items-center justify-center text-xs">✋</span>
                    <span className="text-amber-100">OPEN PALM to UNLEASH Chaos</span>
                </p>
                <p className="flex items-center gap-2">
                    <span className="w-6 h-6 border border-white/30 rounded-full flex items-center justify-center text-xs">✊</span>
                    <span className="text-emerald-100">CLOSE FIST to FORM Tree</span>
                </p>
                <p className="flex items-center gap-2">
                    <span className="w-6 h-6 border border-white/30 rounded-full flex items-center justify-center text-xs">↔</span>
                    <span>MOVE HAND to Rotate View</span>
                </p>
            </div>
            
            {/* Webcam Preview (Small) */}
            <div className="relative w-32 h-24 border border-amber-900/50 bg-black/50 rounded overflow-hidden shadow-[0_0_15px_rgba(255,215,0,0.1)]">
                <video 
                    ref={videoRef} 
                    className="w-full h-full object-cover opacity-80 scale-x-[-1]" // Mirror
                    autoPlay 
                    playsInline 
                    muted 
                />
                <div className="absolute inset-0 ring-1 ring-inset ring-amber-500/20 pointer-events-none"></div>
            </div>
        </div>

      </div>
    </div>
  );
};

export default App;
