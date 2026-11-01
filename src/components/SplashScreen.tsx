import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CrestIcon } from './Navbar';
import { preloadCoreAssets } from '../utils/assetPreloader';

interface SplashScreenProps {
  /** Called when the entire sequence finishes and the splash can be unmounted */
  onComplete: () => void;
  /** Called when the signature starts flying and the homepage begins to reveal */
  onRevealStart?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete, onRevealStart }) => {
  // Phase management
  const [showProgress, setShowProgress] = useState<boolean>(false);
  const [displayProgress, setDisplayProgress] = useState<number>(0);
  const [isBackgroundFading, setIsBackgroundFading] = useState<boolean>(false);
  const [isFlying, setIsFlying] = useState<boolean>(false);
  const [signatureStyle, setSignatureStyle] = useState<React.CSSProperties>({
    opacity: 0,
    transform: 'scale(0.92)',
    transition: 'opacity 1250ms cubic-bezier(0.16, 1, 0.3, 1), transform 800ms cubic-bezier(0.16, 1, 0.3, 1)',
    willChange: 'transform, opacity',
  });

  const signatureRef = useRef<HTMLDivElement | null>(null);
  const targetProgressRef = useRef<number>(0);
  const isPreloadFinishedRef = useRef<boolean>(false);
  const startTimeRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const hasTriggeredFlyRef = useRef<boolean>(false);

  // 1. Kick off preloader and smooth progress interpolator
  useEffect(() => {
    startTimeRef.current = performance.now();

    // Trigger initial signature fade in on the next micro-frame
    const timer1 = setTimeout(() => {
      setSignatureStyle((prev) => ({
        ...prev,
        opacity: 1,
        transform: 'scale(1)',
      }));
    }, 60);

    // Show hairline progress bar with slight offset
    const timer2 = setTimeout(() => {
      setShowProgress(true);
    }, 280);

    // Start loading critical assets
    preloadCoreAssets((pct) => {
      targetProgressRef.current = pct;
      if (pct >= 100) {
        isPreloadFinishedRef.current = true;
      }
    });

    // Minimum aesthetic duration: 1350ms so user can enjoy the editorial animation
    const MIN_DURATION = 1350;

    let current = 0;
    const updateProgress = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const minProgressCap = Math.min(100, (elapsed / MIN_DURATION) * 100);

      // Desired target is the minimum of actual preloading progress and the elapsed time curve
      let target = Math.min(targetProgressRef.current, minProgressCap);
      if (isPreloadFinishedRef.current && elapsed >= MIN_DURATION) {
        target = 100;
      }

      // Smooth asymptotic glide
      current += (target - current) * 0.09;
      if (Math.abs(100 - current) < 0.3 && target >= 100) {
        current = 100;
      }

      setDisplayProgress(current);

      if (current < 100) {
        rafIdRef.current = requestAnimationFrame(updateProgress);
      } else {
        // Progress reached 100%
        handleLoadComplete();
      }
    };

    rafIdRef.current = requestAnimationFrame(updateProgress);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // 2. Flight transition to CrestIcon
  const executeFlightTransition = useCallback(() => {
    if (hasTriggeredFlyRef.current) return;
    hasTriggeredFlyRef.current = true;

    const signatureEl = signatureRef.current;
    const targetEl = document.getElementById('hero-crest-icon');

    if (!signatureEl || !targetEl) {
      // Graceful fallback if DOM is unexpected
      onRevealStart?.();
      onComplete();
      return;
    }

    // Measure live geometry (sub-pixel precision)
    const currentRect = signatureEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();

    // Fallback if target has 0 dimensions for any reason
    if (targetRect.height === 0 || targetRect.width === 0) {
      onRevealStart?.();
      onComplete();
      return;
    }

    const currentCenterX = currentRect.left + currentRect.width / 2;
    const currentCenterY = currentRect.top + currentRect.height / 2;
    const targetCenterX = targetRect.left + targetRect.width / 2;
    const targetCenterY = targetRect.top + targetRect.height / 2;

    const deltaX = targetCenterX - currentCenterX;
    const deltaY = targetCenterY - currentCenterY;
    const scale = targetRect.height / currentRect.height;

    // Check for prefers-reduced-motion
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setIsFlying(true);
    onRevealStart?.();

    if (prefersReducedMotion) {
      setIsBackgroundFading(true);
      setTimeout(() => {
        onComplete();
      }, 500);
      return;
    }

    // Apply hardware-accelerated GPU 3D transform
    setSignatureStyle({
      opacity: 1,
      transform: `translate3d(${deltaX.toFixed(2)}px, ${deltaY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
      transformOrigin: 'center center',
      transition: 'transform 1600ms cubic-bezier(0.16, 1, 0.3, 1)',
      willChange: 'transform',
    });

    // Background overlay dissolves in parallel
    setIsBackgroundFading(true);

    // When the flight lands precisely into the CrestIcon slot
    setTimeout(() => {
      onComplete();
    }, 900);
  }, [onComplete, onRevealStart]);

  // 3. Triggered when progress reaches 100%
  const handleLoadComplete = useCallback(() => {
    // Hold 100% briefly (160ms) for psychological perception
    setTimeout(() => {
      // Fade out progress bar
      setShowProgress(false);

      // After progress bar finishes fading out (320ms), start the signature flight
      setTimeout(() => {
        executeFlightTransition();
      }, 340);
    }, 200);
  }, [executeFlightTransition]);

  // Allow clicking anywhere during splash to fast-forward
  const handleFastForward = useCallback(() => {
    if (isFlying || hasTriggeredFlyRef.current) return;
    targetProgressRef.current = 100;
    isPreloadFinishedRef.current = true;
    setDisplayProgress(100);
    setShowProgress(false);
    setTimeout(() => {
      executeFlightTransition();
    }, 120);
  }, [isFlying, executeFlightTransition]);

  return (
    <aside
      aria-label="Site Opening Animation"
      className="fixed inset-0 z-[100] select-none"
      style={{
        pointerEvents: isFlying ? 'none' : 'auto',
      }}
      onClick={handleFastForward}
    >
      {/* 1. Alabaster Paper White Background Layer (100% match to homepage light theme) */}
      <div
        className="absolute inset-0 bg-[#eae8e3]"
        style={{
          opacity: isBackgroundFading ? 0 : 1,
          transition: 'opacity 1000ms cubic-bezier(0.16, 1, 0.3, 1)',
          willChange: 'opacity',
        }}
      />

      {/* 2. Centered Signature & Progress Stream */}
      <div className="relative w-full h-full flex flex-col items-center justify-center">
        {/* Monogram Signature in Deep Obsidian Ink */}
        <div
          ref={signatureRef}
          style={signatureStyle}
          className="text-[#141414] cursor-pointer"
        >
          <CrestIcon className="h-20 sm:h-28 md:h-42 w-auto text-[#141414] drop-shadow-[0_2px_12px_rgba(20,20,20,0.04)]" />
        </div>

        {/* Minimalist Architectural Hairline Progress Bar */}
        <div
          className="absolute top-1/2 mt-14 sm:mt-24 flex flex-col items-center transition-opacity duration-300"
          style={{
            opacity: showProgress ? 1 : 0,
            pointerEvents: 'none',
          }}
        >
          {/* Hairline track */}
          <div className="w-44 sm:w-88 h-[1.5px] bg-[#141414]/12 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#141414] rounded-full transition-all duration-75 ease-out"
              style={{
                width: `${Math.min(100, Math.max(0, displayProgress))}%`,
              }}
            />
          </div>

          {/* Minimalist Serif Typography */}
          <div className="flex items-center justify-between w-44 sm:w-56 mt-2.5 text-[10px] tracking-[0.26em] font-serif-display uppercase text-[#141414]/45">
            <span>NOCTURNE</span>
            <span>{Math.round(displayProgress)}%</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
