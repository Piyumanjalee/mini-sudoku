import React, { useState, useEffect } from 'react';

/**
 * SplashScreen Component
 * Renders a loading screen with a custom radial glow background, title, and a sleek animated progress bar.
 * Runs for 2 seconds and fades out smoothly when loading is complete.
 * 
 * Props:
 * - onComplete: callback fired when the loading finishes and the splash screen fades out.
 */
const SplashScreen = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const startTime = Date.now();
    const duration = 2000; // 2 seconds simulated loading time

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(Math.floor((elapsed / duration) * 100), 100);
      
      setProgress(pct);

      if (pct >= 100) {
        clearInterval(interval);
        // Stay at 100% briefly, then trigger transition
        setTimeout(() => {
          setFadeOut(true);
          // Wait for the opacity fade transition (500ms) to complete before unmounting
          setTimeout(() => {
            onComplete();
          }, 500);
        }, 300);
      }
    }, 30); // 30ms interval ticks for smooth updates

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-50 transition-opacity duration-500 ease-out select-none ${
        fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Soft background radial glow */}
      <div className="absolute w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative flex flex-col items-center z-10">
        {/* Title / Logo */}
        <h1 className="font-playful font-black text-4xl sm:text-5xl tracking-wide bg-gradient-to-b from-slate-100 via-blue-300 to-indigo-500 bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(59,130,246,0.35)]">
          Mini Sudoku
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm mt-2 font-medium tracking-widest uppercase">
          6x6 Grid Edition
        </p>

        {/* Sleek Modern Progress Bar */}
        <div className="w-64 h-2 bg-slate-900 border border-slate-800/80 rounded-full overflow-hidden mt-8 shadow-inner relative">
          <div
            style={{ width: `${progress}%` }}
            className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-100 ease-out shadow-[0_0_12px_rgba(59,130,246,0.5)]"
          />
        </div>

        {/* Progress text */}
        <span className="text-slate-400 font-mono text-xs mt-3 tracking-wider">
          {progress < 100 ? `Loading... ${progress}%` : 'Ready!'}
        </span>
      </div>
    </div>
  );
};

export default SplashScreen;
