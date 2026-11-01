import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CrestIcon } from './Navbar';
import { preloadCoreAssets } from '../utils/assetPreloader';

// ==========================================
// 核心动画可调节参数配置 (Fine-Tuning Configuration)
// ==========================================
export const SPLASH_CONFIG = {
  /** 1. 签名初始淡入时长 (ms) */
  SIGNATURE_FADE_IN_MS: 800,

  /** 2. 进度条最短展示时长 (ms)，控制开屏停留节奏（建议 1000 - 1800ms） */
  MIN_PROGRESS_MS: 1350,

  /** 3. 进度条达到 100% 后的停顿时间 (ms) */
  PROGRESS_HOLD_MS: 160,

  /** 4. 进度条淡出动画时长 (ms) */
  PROGRESS_FADE_OUT_MS: 280,

  /** 5. 签名平移缩小飞向 CrestIcon 的时长 (ms)（建议 750 - 950ms） */
  FLIGHT_DURATION_MS: 2000,

  /** 6. 背景遮罩溶解淡出时长 (ms)（可自由调大，不会被提前截断） */
  DISSOLVE_DURATION_MS: 1600,

  /** 7. 动画缓动曲线：高阶画廊级平滑减速 (Cubic-Bezier) */
  EASING: 'cubic-bezier(0.75, 0.25, 0.5, 0.75)',
};

interface SplashScreenProps {
  /** 当整个开屏序列（位移 + 遮罩溶解）全部完成时触发卸载 */
  onComplete: () => void;
  /** 当签名开始平移、背景开始溶解时触发（通知主页显现） */
  onRevealStart?: () => void;
  /** 当签名准确抵达目标 CrestIcon 坐标瞬间触发（无缝交接，防闪烁） */
  onLanding?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  onRevealStart,
  onLanding,
}) => {
  // 状态管理
  const [showProgress, setShowProgress] = useState<boolean>(false);
  const [displayProgress, setDisplayProgress] = useState<number>(0);
  const [isBackgroundFading, setIsBackgroundFading] = useState<boolean>(false);
  const [isFlying, setIsFlying] = useState<boolean>(false);

  // 关键：初始 transform 严格使用 translate3d(0, 0, 0) scale(1) 保持基准无缩放偏移，
  // 杜绝任何中间 matrix 突变与 getBoundingClientRect 尺寸畸变。
  const [signatureStyle, setSignatureStyle] = useState<React.CSSProperties>({
    opacity: 0,
    transform: 'translate3d(0, 0, 0) scale(1)',
    willChange: 'transform, opacity',
    transformOrigin: 'center center',
  });

  const signatureRef = useRef<HTMLDivElement | null>(null);
  const targetProgressRef = useRef<number>(0);
  const isPreloadFinishedRef = useRef<boolean>(false);
  const startTimeRef = useRef<number>(0);
  const rafIdRef = useRef<number | null>(null);
  const hasTriggeredFlyRef = useRef<boolean>(false);
  const timersRef = useRef<number[]>([]);

  const addTimer = (fn: () => void, ms: number) => {
    const t = window.setTimeout(fn, ms);
    timersRef.current.push(t);
    return t;
  };

  // 1. 启动资源预加载与平滑进度条
  useEffect(() => {
    startTimeRef.current = performance.now();

    // 签名纯 Opacity 淡入，transform 严格保持不变，彻底杜绝尺寸误测与闪现
    addTimer(() => {
      setSignatureStyle((prev) => ({
        ...prev,
        opacity: 1,
        transition: `opacity ${SPLASH_CONFIG.SIGNATURE_FADE_IN_MS}ms ${SPLASH_CONFIG.EASING}`,
      }));
    }, 40);

    // 稍作错落展示极简进度条
    addTimer(() => {
      setShowProgress(true);
    }, 240);

    // 核心资源预加载
    preloadCoreAssets((pct) => {
      targetProgressRef.current = pct;
      if (pct >= 100) {
        isPreloadFinishedRef.current = true;
      }
    });

    let current = 0;
    const updateProgress = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const minProgressCap = Math.min(100, (elapsed / SPLASH_CONFIG.MIN_PROGRESS_MS) * 100);

      let target = Math.min(targetProgressRef.current, minProgressCap);
      if (isPreloadFinishedRef.current && elapsed >= SPLASH_CONFIG.MIN_PROGRESS_MS) {
        target = 100;
      }

      current += (target - current) * 0.06;
      if (Math.abs(100 - current) < 0.25 && target >= 100) {
        current = 100;
      }

      setDisplayProgress(current);

      if (current < 100) {
        rafIdRef.current = requestAnimationFrame(updateProgress);
      } else {
        handleLoadComplete();
      }
    };

    rafIdRef.current = requestAnimationFrame(updateProgress);

    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // 2. 飞行动画：无缝等比缩放并位移至页面 CrestIcon
  const executeFlightTransition = useCallback(() => {
    if (hasTriggeredFlyRef.current) return;
    hasTriggeredFlyRef.current = true;

    // 清理所有残留定时器
    timersRef.current.forEach((t) => clearTimeout(t));

    const signatureEl = signatureRef.current;
    const targetEl = document.getElementById('hero-crest-icon');

    if (!signatureEl || !targetEl) {
      onRevealStart?.();
      onLanding?.();
      onComplete();
      return;
    }

    // 此时 signatureEl 是标准的 1.0 未缩放几何尺寸，测量结果 100% 精确
    const currentRect = signatureEl.getBoundingClientRect();
    const targetRect = targetEl.getBoundingClientRect();

    if (targetRect.height === 0 || targetRect.width === 0) {
      onRevealStart?.();
      onLanding?.();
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

    // 辅助检查系统级减弱动态模式
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setIsFlying(true);
    onRevealStart?.();

    if (prefersReducedMotion) {
      setIsBackgroundFading(true);
      addTimer(() => {
        onLanding?.();
        onComplete();
      }, 400);
      return;
    }

    // 采用与初始相同的 translate3d + scale 函数签名，GPU Compositor 直接插值，无 CPU 矩阵计算开销
    setSignatureStyle({
      opacity: 1,
      transform: `translate3d(${deltaX.toFixed(2)}px, ${deltaY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
      transformOrigin: 'center center',
      transition: `transform ${SPLASH_CONFIG.FLIGHT_DURATION_MS}ms ${SPLASH_CONFIG.EASING}`,
      willChange: 'transform',
    });

    // 背景遮罩开始溶解
    setIsBackgroundFading(true);

    // 准确在飞行到达目标位置的瞬间先触发 onLanding 点亮目标图标
    addTimer(() => {
      onLanding?.();
    }, SPLASH_CONFIG.FLIGHT_DURATION_MS - 20);

    // 等待飞行和遮罩溶解两者中【更长的那一个】完全结束后才卸载，绝不提前掐断遮罩过渡
    const totalWaitTime = Math.max(
      SPLASH_CONFIG.FLIGHT_DURATION_MS,
      SPLASH_CONFIG.DISSOLVE_DURATION_MS
    );

    addTimer(() => {
      onComplete();
    }, totalWaitTime + 40);
  }, [onComplete, onRevealStart, onLanding]);

  // 3. 进度达到 100%
  const handleLoadComplete = useCallback(() => {
    addTimer(() => {
      setShowProgress(false);

      addTimer(() => {
        executeFlightTransition();
      }, SPLASH_CONFIG.PROGRESS_FADE_OUT_MS);
    }, SPLASH_CONFIG.PROGRESS_HOLD_MS);
  }, [executeFlightTransition]);

  // 允许点击屏幕任意位置快速跳过/快进
  const handleFastForward = useCallback(() => {
    if (isFlying || hasTriggeredFlyRef.current) return;
    targetProgressRef.current = 100;
    isPreloadFinishedRef.current = true;
    setDisplayProgress(100);
    setShowProgress(false);
    addTimer(() => {
      executeFlightTransition();
    }, 60);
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
      {/* 1. 石膏白背景遮罩层（溶解时间与配置完全联动，绝不被提前截断） */}
      <div
        className="absolute inset-0 bg-[#eae8e3]"
        style={{
          opacity: isBackgroundFading ? 0 : 1,
          transition: `opacity ${SPLASH_CONFIG.DISSOLVE_DURATION_MS}ms ${SPLASH_CONFIG.EASING}`,
          willChange: 'opacity',
        }}
      />

      {/* 2. 居中签名与进度条容器 */}
      <div className="relative w-full h-full flex flex-col items-center justify-center">
        {/* 签名本体：与首页 CrestIcon 渲染保持 100% 相同样式，无滤镜突变 */}
        <div
          ref={signatureRef}
          style={signatureStyle}
          className="text-[#141414] cursor-pointer flex items-center justify-center"
        >
          <CrestIcon className="h-20 sm:h-28 md:h-42 w-auto text-[#141414]" />
        </div>

        {/* 极简发丝级进度条 */}
        <div
          className="absolute top-1/2 mt-16 sm:mt-22 flex flex-col items-center transition-opacity"
          style={{
            opacity: showProgress ? 1 : 0,
            transitionDuration: `${SPLASH_CONFIG.PROGRESS_FADE_OUT_MS}ms`,
            pointerEvents: 'none',
          }}
        >
          <div className="w-44 sm:w-82 h-[1.5px] bg-[#141414]/12 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#141414] rounded-full transition-all duration-75 ease-out"
              style={{
                width: `${Math.min(100, Math.max(0, displayProgress))}%`,
              }}
            />
          </div>

          <div className="flex items-center justify-between w-44 sm:w-56 mt-2.5 text-[10px] tracking-[0.26em] font-serif-display uppercase text-[#141414]/45">
            <span>yzxISUya's </span>
            <span>{Math.round(displayProgress)}%</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
