import { useEffect, useRef, useState } from 'react';

interface AccidentCartoonVideoProps {
  onProgress?: (progress: number) => void;
}

// Duration of one complete cartoon accident loop in milliseconds
const LOOP_MS = 11000;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

// Draws a top-down / isometric cartoon car facing right (+1) or left (-1) with headlights and hazard blinkers
function drawCartoonCar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  dir: 1 | -1,
  bodyColor: string,
  roofColor: string,
  tiltRad: number,
  hazardsOn: boolean,
  blinkPhase: boolean,
  length = 128,
  width = 58,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  if (dir === -1) ctx.scale(-1, 1);

  // Soft headlight beam cone on the dark navy highway
  const beam = ctx.createLinearGradient(length * 0.45, 0, length * 1.9, 0);
  beam.addColorStop(0, 'rgba(207, 238, 242, 0.24)');
  beam.addColorStop(1, 'rgba(207, 238, 242, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(length * 0.44, -width * 0.34);
  ctx.lineTo(length * 1.9, -width * 0.9);
  ctx.lineTo(length * 1.9, width * 0.9);
  ctx.lineTo(length * 0.44, width * 0.34);
  ctx.closePath();
  ctx.fill();

  // Drop shadow on road
  ctx.fillStyle = 'rgba(2, 8, 15, 0.55)';
  drawRoundedRect(ctx, -length / 2 + 4, -width / 2 + 6, length, width, 16);
  ctx.fill();

  // Tires protruding slightly for crisp cartoon silhouette
  ctx.fillStyle = '#0b1320';
  drawRoundedRect(ctx, -length * 0.35, -width * 0.56, 26, 8, 3);
  ctx.fill();
  drawRoundedRect(ctx, length * 0.14, -width * 0.56, 26, 8, 3);
  ctx.fill();
  drawRoundedRect(ctx, -length * 0.35, width * 0.48, 26, 8, 3);
  ctx.fill();
  drawRoundedRect(ctx, length * 0.14, width * 0.48, 26, 8, 3);
  ctx.fill();

  // Main cartoon body
  ctx.fillStyle = bodyColor;
  drawRoundedRect(ctx, -length / 2, -width / 2, length, width, 15);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(242, 246, 248, 0.22)';
  ctx.stroke();

  // Windshield & rear glass
  ctx.fillStyle = '#091826';
  drawRoundedRect(ctx, -length * 0.28, -width * 0.36, length * 0.52, width * 0.72, 10);
  ctx.fill();

  // Cabin roof
  ctx.fillStyle = roofColor;
  drawRoundedRect(ctx, -length * 0.2, -width * 0.3, length * 0.34, width * 0.6, 8);
  ctx.fill();

  // Front headlights
  ctx.fillStyle = '#cfeef2';
  drawRoundedRect(ctx, length * 0.45, -width * 0.34, 6, 11, 2);
  ctx.fill();
  drawRoundedRect(ctx, length * 0.45, width * 0.15, 6, 11, 2);
  ctx.fill();

  // Rear brake lights + blinking amber hazard corner lights
  ctx.fillStyle = hazardsOn && blinkPhase ? '#facc15' : '#ef4444';
  drawRoundedRect(ctx, -length * 0.51, -width * 0.34, 6, 10, 2);
  ctx.fill();
  drawRoundedRect(ctx, -length * 0.51, width * 0.17, 6, 10, 2);
  ctx.fill();

  if (hazardsOn && blinkPhase) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.beginPath();
    ctx.arc(-length * 0.5, -width * 0.3, 14, 0, Math.PI * 2);
    ctx.arc(-length * 0.5, width * 0.24, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

// Draws stylized non-violent comic collision starburst
function drawComicBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  alpha: number,
) {
  if (alpha <= 0 || scale <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#04111c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const spikes = 12;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 44 : 21;
    const angle = (i * Math.PI) / spikes;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner comic highlight ring
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Full-screen animated cartoon road-accident scene.
 * Plays smoothly, pauses on hidden tab, holds final frame on reduced-motion,
 * dips into #04111c before looping cleanly, and emits 0..1 progress per frame.
 */
export function AccidentCartoonVideo({ onProgress }: AccidentCartoonVideoProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dipDark, setDipDark] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderScene = (p: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const targetW = Math.max(1, Math.floor(w * dpr));
      const targetH = Math.max(1, Math.floor(h * dpr));

      // Keep physical backing buffer synced to actual CSS dimensions on every frame
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      // Clear entire physical canvas buffer cleanly so no pixels can ever streak outside viewport
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#04111c';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const midY = h * 0.53;
      const roadH = Math.min(230, Math.max(150, h * 0.27));
      const roadTop = midY - roadH / 2;

      // Subtle atmospheric road glow spread evenly from left edge to right edge
      const glow = ctx.createRadialGradient(w * 0.5, midY, 40, w * 0.5, midY, w * 0.85);
      glow.addColorStop(0, 'rgba(32, 69, 232, 0.16)');
      glow.addColorStop(0.65, 'rgba(14, 42, 68, 0.12)');
      glow.addColorStop(1, 'rgba(4, 17, 28, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Full-width roadside curbs spanning 100% edge-to-edge
      ctx.fillStyle = '#071928';
      ctx.fillRect(0, roadTop - 16, w, roadH + 32);

      // Full-width highway asphalt band spanning 100% edge-to-edge
      ctx.fillStyle = '#0c1c2c';
      ctx.fillRect(0, roadTop, w, roadH);

      // Edge-to-edge curb strokes
      ctx.strokeStyle = 'rgba(207, 238, 242, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, roadTop);
      ctx.lineTo(w, roadTop);
      ctx.moveTo(0, roadTop + roadH);
      ctx.lineTo(w, roadTop + roadH);
      ctx.stroke();

      // Animated dashed highway divider line edge-to-edge
      const dashScroll = Math.min(p, 0.44) * 320;
      ctx.strokeStyle = 'rgba(207, 238, 242, 0.34)';
      ctx.lineWidth = 3;
      ctx.setLineDash([34, 26]);
      ctx.lineDashOffset = dashScroll;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(w, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Soft warm streetlight pools evenly spaced across the full road including rightmost edge
      for (const ratio of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        const x = w * ratio;
        const lamp = ctx.createRadialGradient(x, roadTop, 2, x, roadTop + 26, 75);
        lamp.addColorStop(0, 'rgba(207, 238, 242, 0.13)');
        lamp.addColorStop(1, 'rgba(207, 238, 242, 0)');
        ctx.fillStyle = lamp;
        ctx.beginPath();
        ctx.arc(x, roadTop + 26, 75, 0, Math.PI * 2);
        ctx.fill();
      }

      // Animation timeline phases:
      // 0.00 -> 0.42 : Blue sedan glides cleanly from left, Silver hatchback ahead slows gently
      // 0.42 -> 0.48 : Light comic rear-fender bump + starburst impact at ~36% screen width
      // 0.48 -> 1.00 : Hazard lights blink, digital aqua InsureFlow scan sweeps vehicle & tow-assist arrives smoothly
      const impactPointX = w < 640 ? w * 0.46 : w * 0.38;
      const carLen = w < 640 ? 94 : 126;
      const carWid = w < 640 ? 44 : 56;
      const upperLaneY = midY - roadH * 0.24;

      const tMove = Math.min(1, p / 0.43);
      // Ease out smoothly into bumper contact
      const easeMove = 1 - Math.pow(1 - tMove, 2.2);

      // Left cobalt blue cartoon sedan glides in cleanly from offscreen left
      const startLeftX = -carLen * 0.7;
      const endLeftX = impactPointX - carLen * 0.52;
      const blueX =
        p < 0.43
          ? startLeftX + (endLeftX - startLeftX) * easeMove
          : endLeftX - Math.sin(Math.min(1, (p - 0.43) / 0.1) * Math.PI) * 7;
      const blueTilt =
        p > 0.42 && p < 0.55 ? Math.sin((p - 0.42) * 48) * 0.035 : 0.01;

      // Second silver hatchback gently rolling on upper-middle lane and bumping cleanly forward
      const startSilverX = impactPointX + carLen * 0.25;
      const endSilverX = impactPointX + carLen * 0.56;
      const silverX =
        p < 0.43
          ? startSilverX + (endSilverX - startSilverX) * (tMove * 0.7)
          : endSilverX +
            Math.min(1, (p - 0.43) / 0.14) * 26;
      const silverTilt =
        p > 0.43 && p < 0.56 ? -Math.sin((p - 0.43) * 44) * 0.045 : -0.02;

      const hazardsOn = p >= 0.44;
      const blinkPhase = Math.floor(p * 18) % 2 === 0;

      // Draw skid marks slightly behind blue car when braking into contact
      if (p > 0.3 && p < 0.92) {
        const skidAlpha = Math.min(0.4, (p - 0.3) * 2);
        ctx.strokeStyle = `rgba(4, 12, 22, ${skidAlpha})`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(endLeftX - 110, upperLaneY - 14);
        ctx.lineTo(Math.min(blueX - 20, endLeftX - 18), upperLaneY - 14);
        ctx.moveTo(endLeftX - 110, upperLaneY + 14);
        ctx.lineTo(Math.min(blueX - 20, endLeftX - 18), upperLaneY + 14);
        ctx.stroke();
      }

      // Silver hatchback & Cobalt blue sedan
      drawCartoonCar(
        ctx,
        silverX,
        upperLaneY,
        1,
        '#94a3b8',
        '#cbd5e1',
        silverTilt,
        hazardsOn,
        blinkPhase,
        carLen,
        carWid,
      );
      drawCartoonCar(
        ctx,
        blueX,
        upperLaneY + 2,
        1,
        '#2045E8',
        '#3b82f6',
        blueTilt,
        hazardsOn,
        blinkPhase,
        carLen,
        carWid,
      );

      // Subtle comic collision burst at contact moment
      if (p >= 0.41 && p <= 0.64) {
        const bProgress = (p - 0.41) / 0.23;
        const burstScale = Math.sin(bProgress * Math.PI) * 1.1;
        const burstAlpha = bProgress < 0.7 ? 1 : (1 - bProgress) / 0.3;
        drawComicBurst(
          ctx,
          impactPointX + 4,
          upperLaneY,
          Math.max(0.15, burstScale),
          Math.max(0, burstAlpha),
        );
      }

      // Soft cartoon puff circles after impact
      if (p >= 0.45 && p <= 0.78) {
        const puffT = (p - 0.45) / 0.33;
        const puffAlpha = (1 - puffT) * 0.45;
        ctx.fillStyle = `rgba(207, 238, 242, ${puffAlpha})`;
        for (let k = 0; k < 4; k++) {
          const ang = k * 1.6 + 0.4;
          const dist = 16 + puffT * 46;
          ctx.beginPath();
          ctx.arc(
            impactPointX + Math.cos(ang) * dist,
            upperLaneY + Math.sin(ang) * (dist * 0.65),
            8 + puffT * 10,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }

      // Digital InsureFlow aqua verification scan sweep over the stopped incident (0.58 -> 0.88)
      if (p >= 0.56 && p <= 0.92) {
        const scanT = (p - 0.56) / 0.36;
        const scanX = impactPointX - 110 + scanT * 240;
        const scanGrad = ctx.createLinearGradient(scanX - 24, 0, scanX + 24, 0);
        scanGrad.addColorStop(0, 'rgba(207, 238, 242, 0)');
        scanGrad.addColorStop(0.5, 'rgba(207, 238, 242, 0.45)');
        scanGrad.addColorStop(1, 'rgba(207, 238, 242, 0)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(scanX - 24, roadTop + 8, 48, roadH * 0.56);
      }

      // Calm opposing-lane cruiser far right passing safely with headlights
      const passerX = w - (p * (w + 260)) + 130;
      drawCartoonCar(
        ctx,
        passerX,
        midY + roadH * 0.27,
        -1,
        '#1e3a5f',
        '#334155',
        0,
        false,
        false,
        carLen * 0.9,
        carWid * 0.9,
      );
    };

    if (reducedMotion) {
      renderScene(0.95);
      onProgress?.(1);
      return;
    }

    let startTs = performance.now();
    let pausedAt = 0;
    let dipping = false;
    let rafId = 0;

    // Reveal first frame smoothly from deep navy
    const revealTimer = window.setTimeout(() => setDipDark(false), 60);

    const onVisibilityChange = () => {
      if (document.hidden) {
        pausedAt = performance.now();
        window.cancelAnimationFrame(rafId);
      } else {
        if (pausedAt > 0) {
          startTs += performance.now() - pausedAt;
          pausedAt = 0;
        }
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      const elapsed = (now - startTs) % LOOP_MS;
      const progress = elapsed / LOOP_MS;

      // Seamless navy dip at end of loop matching OceanVideo specification
      if (progress > 0.89 && !dipping) {
        dipping = true;
        setDipDark(true);
      } else if (progress <= 0.12 && dipping) {
        dipping = false;
        setDipDark(false);
      }

      renderScene(progress);
      onProgress?.(progress);
      rafId = window.requestAnimationFrame(loop);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.clearTimeout(revealTimer);
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [reducedMotion, onProgress]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 -z-[3] h-full w-full"
      />
      {/* Navy dip at the loop seam so loop restarts invisibly */}
      <div
        className={`pointer-events-none absolute inset-0 -z-[2] bg-[#04111c] transition-opacity duration-[1100ms] motion-reduce:transition-none ${
          !reducedMotion && dipDark ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {/* Top and bottom deep navy shades keep Instrument Serif typography readable while highway stays clear */}
      <div
        className="pointer-events-none absolute inset-0 -z-[1]"
        style={{
          background:
            'linear-gradient(to bottom, rgba(4,17,28,.82) 0%, rgba(4,17,28,.38) 26%, rgba(4,17,28,0) 42%), linear-gradient(to top, rgba(4,17,28,.9) 0%, rgba(4,17,28,.48) 24%, rgba(4,17,28,0) 44%), radial-gradient(120% 80% at 0% 100%, rgba(4,17,28,.55), transparent 60%)',
        }}
      />
    </>
  );
}
