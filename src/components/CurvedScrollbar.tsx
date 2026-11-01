import React, { useRef, useState, useEffect, useCallback, useMemo, useLayoutEffect } from 'react';

/**
 * =========================================================================
 * CURVED SCROLLBAR CONFIGURATION (极简黑白·全屏定制参数字典)
 * =========================================================================
 */
export const CURVED_SCROLLBAR_CONFIG = {
  // 1. 屏幕位置与尺寸 (占满屏幕全高)
  containerClass: 'fixed top-0 bottom-0 right-2 sm:right-4 md:right-6 z-40 select-none hidden sm:block pointer-events-auto touch-none',
  width: 64,            // 画布宽度 (px)，为大幅度弯曲预留充裕左右摆动空间
  verticalPadding: 36,  // 顶部与底部的安全留白 (px)

  // 2. 极简黑白线条粗细与透明度（无光效、无渐变）
  lineWidthIdle: 0.5,   // 平时静止时的细线宽度 (px)
  lineWidthHover: 1.0,  // 悬停/拖拽时的线宽 (px)
  lineAlphaIdle: 0.18,  // 平时静止透明度 (极其克制融入版面)
  lineAlphaHover: 0.80, // 悬停时的清晰黑/白透明度

  // 3. 滑块纯色小圆珠 (Thumb)
  thumbRadiusIdle: 3.0,  // 平时滑块半径 (px)
  thumbRadiusHover: 5, // 悬停/拖拽时微放大的半径 (px)

  // 4. 动效时间
  transitionDuration: '750ms', // 悬停淡入淡出时长
};

interface CurvedScrollbarProps {
  /** 页面当前滚动进度，取值 0 ~ 1 */
  scrollProgress: number;
  /** 点击或拖拽曲线时的滚动跳转回调 */
  onScrollTo?: (progress: number, immediate?: boolean) => void;
  /** 当前的主题模式 (决定纯黑或纯白) */
  themeMode?: 'alabaster' | 'obsidian';
  className?: string;
}

export const CurvedScrollbar: React.FC<CurvedScrollbarProps> = ({
  scrollProgress,
  onScrollTo,
  themeMode = 'alabaster',
  className = '',
}) => {
  const cfg = CURVED_SCROLLBAR_CONFIG;

  const pathRef = useRef<SVGPathElement | null>(null);
  const containerRef = useRef<HTMLElement | null>(null);
  const thumbRef = useRef<SVGGElement | null>(null);

  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [viewportHeight, setViewportHeight] = useState<number>(
    typeof window !== 'undefined' ? window.innerHeight : 900
  );

  // 监听窗口高度变化，确保曲线永远 100% 占满当前屏幕高度
  useEffect(() => {
    const handleResize = () => {
      setViewportHeight(window.innerHeight);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 生成全屏高度的三次贝塞尔曲线路径（法式狂草·书法大回环）
  const pathD = useMemo(() => {
    const cx = cfg.width / 2; // 中轴线 x
    const topY = cfg.verticalPadding;
    const botY = viewportHeight - cfg.verticalPadding;
    const h = Math.max(100, botY - topY);

    const seg1End = topY + h * 0.28;
    const seg2End = topY + h * 0.62;
    const seg3End = topY + h * 0.82;

    return [
      `M ${cx} ${topY}`,
      // 第 1 段：剧烈向右甩出狂放弧度
      `C ${cx + 25} ${topY + h * 0.08}, ${cx + 26} ${topY + h * 0.20}, ${cx + 4} ${seg1End}`,
      // 第 2 段：向左深邃大回旋，形成巨大非对称反差
      `C ${cx - 26} ${topY + h * 0.38}, ${cx - 25} ${topY + h * 0.52}, ${cx - 5} ${seg2End}`,
      // 第 3 段：轻巧向右摆出的书法顿笔回环
      `C ${cx + 10} ${topY + h * 0.68}, ${cx + 5} ${topY + h * 0.78}, ${cx + 2} ${seg3End}`,
      // 第 4 段：舒缓平稳回归中轴
      `C ${cx + 1} ${topY + h * 0.85}, ${cx - 6} ${topY + h * 0.95}, ${cx} ${botY}`,
    ].join(' ');
  }, [cfg.width, cfg.verticalPadding, viewportHeight]);

  // 高性能硬件加速滑块位置同步
  const updateThumbPosition = useCallback((progress: number) => {
    const path = pathRef.current;
    const thumb = thumbRef.current;
    if (!path || !thumb) return;

    try {
      const totalLen = path.getTotalLength();
      if (!totalLen) return;
      const clamped = Math.max(0, Math.min(1, progress || 0));
      const pt = path.getPointAtLength(clamped * totalLen);
      thumb.style.transform = `translate3d(${pt.x.toFixed(2)}px, ${pt.y.toFixed(2)}px, 0)`;
    } catch {
      // 容错
    }
  }, []);

  // 页面滚动同步
  useLayoutEffect(() => {
    updateThumbPosition(scrollProgress);
  }, [scrollProgress, updateThumbPosition]);

  // 视口尺寸改变时，重新校准滑块位置
  useEffect(() => {
    updateThumbPosition(scrollProgress);
  }, [updateThumbPosition, scrollProgress, viewportHeight]);

  // 根据鼠标/触摸在全屏组件内的 Y 映射滚动进度
  const calculateProgressFromY = useCallback(
    (clientY: number) => {
      const topY = cfg.verticalPadding;
      const botY = viewportHeight - cfg.verticalPadding;
      const usableHeight = botY - topY;
      if (usableHeight <= 0) return 0;

      const progress = (clientY - topY) / usableHeight;
      return Math.max(0, Math.min(1, progress));
    },
    [cfg.verticalPadding, viewportHeight]
  );

  // 交互拖拽与点击处理（拖拽 immediate 同步）
  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);

    const progress = calculateProgressFromY(e.clientY);
    updateThumbPosition(progress);
    onScrollTo?.(progress, true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!isDragging) return;
    const progress = calculateProgressFromY(e.clientY);
    updateThumbPosition(progress);
    onScrollTo?.(progress, true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (isDragging) {
      setIsDragging(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  // 纯粹黑白配色（完全随主题切换，无额外金色与光效）
  const isLight = themeMode === 'alabaster';
  const strokeColor = isLight ? '#141414' : '#eae6df';
  const activeOpacity = isHovered || isDragging ? cfg.lineAlphaHover : cfg.lineAlphaIdle;
  const currentLineWidth = isHovered || isDragging ? cfg.lineWidthHover : cfg.lineWidthIdle;
  const currentThumbRadius = isHovered || isDragging ? cfg.thumbRadiusHover : cfg.thumbRadiusIdle;

  return (
    <aside
      ref={containerRef}
      role="scrollbar"
      aria-orientation="vertical"
      aria-valuenow={Math.round((scrollProgress || 0) * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`${cfg.containerClass} ${className} cursor-pointer`}
      style={{
        width: `${cfg.width}px`,
        height: '100vh',
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        if (!isDragging) setIsHovered(false);
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      title="拖拽或点击可沿曲线快速浏览"
    >
      <svg
        className="w-full h-full overflow-visible"
        style={{
          transition: `opacity ${cfg.transitionDuration} ease`,
          opacity: activeOpacity,
        }}
        viewBox={`0 0 ${cfg.width} ${viewportHeight}`}
        fill="none"
      >
        {/* 1. 纯黑/白极简曲线轨迹（无光效、无滤镜、随主题黑白） */}
        <path
          ref={pathRef}
          d={pathD}
          stroke={strokeColor}
          strokeWidth={currentLineWidth}
          strokeLinecap="round"
          className="transition-[stroke-width] duration-300"
        />

        {/* 2. 曲线起止端点极简微刻度点 */}
        <circle
          cx={cfg.width / 2}
          cy={cfg.verticalPadding}
          r={1.2}
          fill={strokeColor}
          opacity={0.6}
        />
        <circle
          cx={cfg.width / 2}
          cy={viewportHeight - cfg.verticalPadding}
          r={1.2}
          fill={strokeColor}
          opacity={0.6}
        />

        {/* 3. 沿曲线滑动的实心纯色小圆珠 (无光晕、纯黑/纯白、硬件加速位移) */}
        <g
          ref={thumbRef}
          className="pointer-events-none will-change-transform"
          style={{
            transform: `translate3d(${cfg.width / 2}px, ${cfg.verticalPadding}px, 0)`,
          }}
        >
          <circle
            cx={0}
            cy={0}
            r={currentThumbRadius}
            fill={strokeColor}
            className="transition-[r] duration-200"
          />
        </g>
      </svg>
    </aside>
  );
};
