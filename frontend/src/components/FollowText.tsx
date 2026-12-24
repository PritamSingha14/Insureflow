import { useEffect, useMemo, useRef, useState } from 'react';

interface FollowTextProps {
  text: string;
  className?: string;
  radius?: number;
  maxShift?: number;
  maxRotate?: number;
}

interface LetterPhysics {
  el: HTMLSpanElement;
  cx: number;
  cy: number;
  x: number;
  y: number;
  rot: number;
  skew: number;
  tx: number;
  ty: number;
  tRot: number;
  tSkew: number;
}

// Subtle magnetic cursor-following typography for selected display headlines.
// Disabled automatically on touch devices and when prefers-reduced-motion is enabled.
export function FollowText({
  text,
  className = '',
  radius = 190,
  maxShift = 5,
  maxRotate = 6.5,
}: FollowTextProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const physicsRef = useRef<LetterPhysics[]>([]);
  const rafRef = useRef<number | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const [interactive, setInteractive] = useState(false);

  // Show plain headline text normally on touch devices or reduced-motion preference
  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const fineQuery = window.matchMedia('(any-pointer: fine)');

    const evaluate = () => {
      const reduced = motionQuery.matches;
      const touchOnly = coarseQuery.matches && !fineQuery.matches;
      setInteractive(!reduced && !touchOnly);
    };

    evaluate();
    motionQuery.addEventListener('change', evaluate);
    coarseQuery.addEventListener('change', evaluate);
    return () => {
      motionQuery.removeEventListener('change', evaluate);
      coarseQuery.removeEventListener('change', evaluate);
    };
  }, []);

  // Keep whitespace outside word wrappers so line breaks wrap naturally at word boundaries
  const tokens = useMemo(() => text.split(/(\s+)/), [text]);

  useEffect(() => {
    if (!interactive || !containerRef.current) return;

    const measureCenters = () => {
      if (!containerRef.current) return;
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      const nodes = Array.from(
        containerRef.current.querySelectorAll<HTMLSpanElement>('[data-follow-char]'),
      );
      physicsRef.current = nodes.map((el, idx) => {
        const rect = el.getBoundingClientRect();
        const prev = physicsRef.current[idx];
        return {
          el,
          cx: rect.left + scrollX + rect.width / 2,
          cy: rect.top + scrollY + rect.height / 2,
          x: prev?.x ?? 0,
          y: prev?.y ?? 0,
          rot: prev?.rot ?? 0,
          skew: prev?.skew ?? 0,
          tx: 0,
          ty: 0,
          tRot: 0,
          tSkew: 0,
        };
      });
    };

    measureCenters();

    const step = () => {
      const states = physicsRef.current;
      let stillMoving = false;
      const lerp = 0.14;

      for (const s of states) {
        s.x += (s.tx - s.x) * lerp;
        s.y += (s.ty - s.y) * lerp;
        s.rot += (s.tRot - s.rot) * lerp;
        s.skew += (s.tSkew - s.skew) * lerp;

        if (
          Math.abs(s.tx - s.x) > 0.02 ||
          Math.abs(s.ty - s.y) > 0.02 ||
          Math.abs(s.tRot - s.rot) > 0.02 ||
          Math.abs(s.x) > 0.02 ||
          Math.abs(s.y) > 0.02 ||
          Math.abs(s.rot) > 0.02
        ) {
          stillMoving = true;
          s.el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) rotate(${s.rot.toFixed(2)}deg) skewX(${s.skew.toFixed(2)}deg)`;
        } else {
          s.x = 0;
          s.y = 0;
          s.rot = 0;
          s.skew = 0;
          s.el.style.transform = '';
        }
      }

      if (stillMoving || pointerRef.current.active) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    const kickLoop = () => {
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(step);
      }
    };

    const updateTargetsFromPointer = (clientX: number, clientY: number) => {
      const container = containerRef.current;
      if (!container) return;

      const box = container.getBoundingClientRect();
      const nearZone =
        clientX >= box.left - radius &&
        clientX <= box.right + radius &&
        clientY >= box.top - radius &&
        clientY <= box.bottom + radius;

      if (!nearZone) {
        if (pointerRef.current.active) {
          pointerRef.current.active = false;
          for (const s of physicsRef.current) {
            s.tx = 0;
            s.ty = 0;
            s.tRot = 0;
            s.tSkew = 0;
          }
          kickLoop();
        }
        return;
      }

      if (!pointerRef.current.active) {
        // Re-measure when pointer approaches so transforms match scrolled coordinates cleanly
        measureCenters();
      }
      pointerRef.current = { x: clientX, y: clientY, active: true };

      const pageX = clientX + window.scrollX;
      const pageY = clientY + window.scrollY;

      for (const s of physicsRef.current) {
        const dx = pageX - s.cx;
        const dy = pageY - s.cy;
        const dist = Math.hypot(dx, dy);

        if (dist < radius && dist > 0.001) {
          const strength = Math.pow(1 - dist / radius, 1.5);
          const nx = dx / dist;
          const ny = dy / dist;

          // Restrained pull, tilt, and lean keeping words easy to read
          s.tx = nx * maxShift * strength;
          s.ty = ny * maxShift * strength;
          s.tRot = nx * maxRotate * strength;
          s.tSkew = -nx * 3.5 * strength;
        } else {
          s.tx = 0;
          s.ty = 0;
          s.tRot = 0;
          s.tSkew = 0;
        }
      }

      kickLoop();
    };

    const onMouseMove = (e: MouseEvent) => {
      updateTargetsFromPointer(e.clientX, e.clientY);
    };

    const onMouseLeaveWindow = () => {
      pointerRef.current.active = false;
      for (const s of physicsRef.current) {
        s.tx = 0;
        s.ty = 0;
        s.tRot = 0;
        s.tSkew = 0;
      }
      kickLoop();
    };

    const onResize = () => {
      measureCenters();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeaveWindow);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeaveWindow);
      window.removeEventListener('resize', onResize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [interactive, text, radius, maxShift, maxRotate]);

  if (!interactive) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span ref={containerRef} aria-label={text} className={className}>
      {tokens.map((token, tokenIdx) => {
        if (/^\s+$/.test(token)) {
          return <span key={`ws-${tokenIdx}`}>{token}</span>;
        }
        return (
          <span
            key={`word-${tokenIdx}`}
            aria-hidden="true"
            className="inline-block whitespace-nowrap"
          >
            {Array.from(token).map((char, chIdx) => (
              <span
                key={`ch-${tokenIdx}-${chIdx}`}
                data-follow-char="true"
                className="inline-block will-change-transform"
              >
                {char}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
}
