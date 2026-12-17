import React, { useEffect, useRef } from 'react';

/**
 * Theme-Adaptive Pixel Landscape Background
 * - 'xmas': Crisp winter daytime sky, snowy hills, pine trees with holiday lights, cozy snow cottage, gentle falling snow.
 * - 'meadow': Kizupi-inspired pastel sky, pixel clouds, pixel sun, rolling green hills, wooden fence, sunflowers, study cottage.
 * - 'night': Calm deep indigo sky, crescent moon, twinkling stars, dark pine hills, warm lit cottage window.
 *
 * When `compact` is true (Quiz Arena & Results), the scenery gracefully recedes
 * to a calm, low-profile strip along the bottom so exam reading stays 100% distraction-free.
 */
export default function LivePixelBackground({ theme = 'xmas', compact = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const PIXEL_SCALE = 4;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let width = 0;
    let height = 0;
    let particles = [];
    let stars = [];
    let animationId = 0;

    const seedScene = (w, h) => {
      const starCount = Math.max(36, Math.floor((w * h) / 1500));
      stars = Array.from({ length: starCount }, (_, i) => ({
        x: Math.floor((((i * 73 + 17) % 997) / 997) * w),
        y: Math.floor((((i * 191 + 53) % 991) / 991) * (h * 0.52)),
        phase: (i * 0.87) % (Math.PI * 2),
        speed: 0.9 + (i % 4) * 0.35,
        tint: i % 4 === 0 ? '#ffe58f' : '#ffffff',
      }));

      const count = compact ? 22 : 55;
      particles = Array.from({ length: count }, (_, i) => ({
        x: (((i * 137 + 29) % 1009) / 1009) * w,
        y: (((i * 263 + 71) % 1013) / 1013) * h,
        speedY: 4 + (i % 5) * 1.8,
        drift: 1.2 + (i % 3) * 0.8,
        phase: (i * 0.65) % (Math.PI * 2),
        size: i % 5 === 0 ? 2 : 1,
      }));
    };

    const resize = () => {
      width = Math.max(160, Math.ceil(window.innerWidth / PIXEL_SCALE));
      height = Math.max(120, Math.ceil(window.innerHeight / PIXEL_SCALE));
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingEnabled = false;
      seedScene(width, height);
    };

    const drawCloud = (x, y, scale = 1, color = '#ffffff') => {
      ctx.fillStyle = color;
      const w = Math.round(14 * scale);
      ctx.fillRect(x, y, w, Math.round(2 * scale));
      ctx.fillRect(x + Math.round(2 * scale), y - Math.round(2 * scale), Math.round(9 * scale), Math.round(2 * scale));
      ctx.fillRect(x + Math.round(4 * scale), y - Math.round(3 * scale), Math.round(5 * scale), Math.round(1 * scale));
    };

    const drawSun = (x, y) => {
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x - 4, y - 4, 9, 9);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x - 3, y - 3, 7, 7);
      // Pixel rays
      ctx.fillStyle = '#fcd34d';
      ctx.fillRect(x, y - 6, 1, 1);
      ctx.fillRect(x, y + 6, 1, 1);
      ctx.fillRect(x - 6, y, 1, 1);
      ctx.fillRect(x + 6, y, 1, 1);
      ctx.fillRect(x - 5, y - 5, 1, 1);
      ctx.fillRect(x + 5, y - 5, 1, 1);
      ctx.fillRect(x - 5, y + 5, 1, 1);
      ctx.fillRect(x + 5, y + 5, 1, 1);
    };

    const drawPine = (x, baseY, scale, snowy, withLights, timeSec) => {
      const th = Math.max(2, Math.round(3 * scale));
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(x - 1, baseY - th, 2, th);
      const green = theme === 'night' ? '#1b3b36' : snowy ? '#256b45' : '#2e854d';
      const cap = snowy ? '#f1f7fc' : '#4fa865';

      for (let tier = 0; tier < 3; tier += 1) {
        const tierW = Math.round((11 - tier * 3) * scale);
        const tierH = Math.round(4 * scale);
        const yStart = baseY - th - Math.round(tier * 3.2 * scale);
        for (let r = 0; r < tierH; r += 1) {
          const rw = Math.max(1, tierW - r * 2);
          ctx.fillStyle = r >= tierH - 1 ? cap : green;
          ctx.fillRect(x - Math.floor(rw / 2), yStart - r, rw, 1);
        }
      }

      if (withLights) {
        const blink = Math.floor(timeSec * 2 + x) % 2 === 0;
        ctx.fillStyle = blink ? '#e63946' : '#ffd166';
        ctx.fillRect(x - 2, baseY - th - Math.round(4 * scale), 1, 1);
        ctx.fillStyle = blink ? '#ffd166' : '#38b764';
        ctx.fillRect(x + 1, baseY - th - Math.round(6 * scale), 1, 1);
      }
    };

    const drawCottage = (x, baseY, snowy) => {
      // Walls
      ctx.fillStyle = theme === 'night' ? '#2c3347' : '#f4ebd9';
      ctx.fillRect(x, baseY - 12, 18, 12);
      // Roof
      const roofColor = snowy ? '#c92a37' : theme === 'night' ? '#3f2e3e' : '#b84233';
      for (let r = 0; r < 6; r += 1) {
        ctx.fillStyle = snowy && r === 5 ? '#ffffff' : roofColor;
        ctx.fillRect(x - 2 + r, baseY - 12 - r, 22 - r * 2, 1);
      }
      if (snowy) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 2, baseY - 12, 22, 1);
      }
      // Door
      ctx.fillStyle = '#7c4d2b';
      ctx.fillRect(x + 3, baseY - 7, 4, 7);
      // Warm Window
      ctx.fillStyle = theme === 'night' ? '#facc15' : '#fde68a';
      ctx.fillRect(x + 10, baseY - 8, 5, 4);
      ctx.fillStyle = '#7c4d2b';
      ctx.fillRect(x + 12, baseY - 8, 1, 4);
      ctx.fillRect(x + 10, baseY - 6, 5, 1);
    };

    const drawFence = (y, w) => {
      const postColor = theme === 'night' ? '#36415c' : '#9c7149';
      const railColor = theme === 'night' ? '#2a334a' : '#b6895c';
      ctx.fillStyle = railColor;
      ctx.fillRect(0, y - 3, w, 1);
      ctx.fillRect(0, y - 1, w, 1);
      ctx.fillStyle = postColor;
      for (let px = 4; px < w; px += 8) {
        ctx.fillRect(px, y - 5, 2, 5);
      }
    };

    const drawFrame = (timeMs) => {
      const timeSec = timeMs * 0.001;
      const w = width;
      const h = height;

      // 1. Sky / Canvas Backdrop
      if (theme === 'night') {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#0b0e17');
        grad.addColorStop(0.65, '#111520');
        grad.addColorStop(1, '#161c2c');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      } else if (theme === 'meadow') {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, compact ? '#f3efe2' : '#dcf0f5');
        grad.addColorStop(0.52, '#f3efe2');
        grad.addColorStop(1, '#f3efe2');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      } else {
        // Xmas bright crisp winter sky
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, compact ? '#f6f4ec' : '#dceefb');
        grad.addColorStop(0.55, '#f6f4ec');
        grad.addColorStop(1, '#f6f4ec');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Sky accents (only in full Upload/Home mode, or subtle stars on Night)
      if (!compact) {
        if (theme === 'meadow') {
          const drift = prefersReducedMotion ? 0 : Math.floor((timeSec * 1.4) % (w + 30)) - 15;
          drawCloud((Math.floor(w * 0.14) + drift) % w, Math.floor(h * 0.2), 1.1, '#ffffff');
          drawCloud((Math.floor(w * 0.34) + Math.floor(drift * 0.6)) % w, Math.floor(h * 0.14), 0.75, '#ffffff');
          drawSun(Math.floor(w * 0.82), Math.floor(h * 0.2));
        } else if (theme === 'xmas') {
          const drift = prefersReducedMotion ? 0 : Math.floor((timeSec * 1.1) % (w + 30)) - 15;
          drawCloud((Math.floor(w * 0.16) + drift) % w, Math.floor(h * 0.18), 1.0, '#ffffff');
          drawCloud((Math.floor(w * 0.78) + Math.floor(drift * 0.5)) % w, Math.floor(h * 0.16), 0.85, '#ffffff');
        }
      }

      if (theme === 'night') {
        for (const st of stars) {
          const tw = prefersReducedMotion
            ? 0.75
            : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(timeSec * st.speed + st.phase));
          if (tw > 0.35) {
            ctx.fillStyle = st.tint;
            ctx.fillRect(st.x, st.y, 1, 1);
          }
        }
        if (!compact) {
          // Crescent Moon
          const mx = Math.floor(w * 0.84);
          const my = Math.floor(h * 0.18);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(mx - 3, my - 3, 6, 6);
          ctx.fillStyle = '#0b0e17';
          ctx.fillRect(mx - 1, my - 4, 5, 5);
        }
      }

      // 3. Ground / Rolling Pixel Hills
      const groundY = compact ? h - 8 : Math.floor(h * 0.8);

      // Far hills (only full mode)
      if (!compact) {
        const farColor =
          theme === 'xmas' ? '#d7e8f5' : theme === 'meadow' ? '#b8db98' : '#1b2338';
        ctx.fillStyle = farColor;
        for (let x = 0; x < w; x += 1) {
          const hill = Math.floor(Math.sin(x * 0.032) * 6 + Math.cos(x * 0.017) * 4);
          const yTop = groundY - 6 + hill;
          ctx.fillRect(x, yTop, 1, h - yTop);
        }
      }

      // Near ground strip
      const groundColor =
        theme === 'xmas' ? '#e7f1f9' : theme === 'meadow' ? '#95cc6e' : '#182133';
      const groundEdge =
        theme === 'xmas' ? '#c8ddf0' : theme === 'meadow' ? '#79b553' : '#25324d';

      ctx.fillStyle = groundColor;
      ctx.fillRect(0, groundY, w, h - groundY);
      ctx.fillStyle = groundEdge;
      for (let x = 0; x < w; x += 1) {
        const bump = Math.floor(Math.sin(x * 0.09) * 1.5);
        ctx.fillRect(x, groundY + bump, 1, 2);
      }

      // Full-mode foreground details (Fence, Trees, Cottage, Sunflowers)
      if (!compact) {
        if (theme === 'meadow') {
          drawFence(groundY + 1, w);
          drawCottage(Math.floor(w * 0.78), groundY + 4, false);
          // Scattered pixel sunflowers
          for (let fx = 10; fx < w - 10; fx += 24) {
            if (Math.abs(fx - w * 0.78) < 28) continue;
            const fy = groundY + 6 + ((fx * 7) % 8);
            ctx.fillStyle = '#3d8b40';
            ctx.fillRect(fx, fy, 1, 4);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(fx - 1, fy - 2, 3, 3);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(fx, fy - 1, 1, 1);
          }
        } else if (theme === 'xmas') {
          drawFence(groundY + 1, w);
          drawCottage(Math.floor(w * 0.78), groundY + 4, true);
          for (let tx = 14; tx < w - 12; tx += 26) {
            if (Math.abs(tx - w * 0.78) < 30 || Math.abs(tx - w * 0.5) < 35) continue;
            drawPine(tx, groundY + 2, tx % 2 === 0 ? 1.0 : 0.85, true, true, timeSec);
          }
        } else {
          drawCottage(Math.floor(w * 0.78), groundY + 4, false);
          for (let tx = 14; tx < w - 12; tx += 28) {
            if (Math.abs(tx - w * 0.78) < 30) continue;
            drawPine(tx, groundY + 2, 0.9, false, false, timeSec);
          }
        }
      } else {
        // Subtle tiny wildflowers / snow tufts on the compact bottom strip
        for (let fx = 12; fx < w - 12; fx += 22) {
          ctx.fillStyle =
            theme === 'xmas' ? '#ffffff' : theme === 'meadow' ? '#fde047' : '#334155';
          ctx.fillRect(fx, groundY + 3, 1, 1);
        }
      }

      // 4. Gentle falling pixel snow on Xmas theme
      if (theme === 'xmas') {
        ctx.fillStyle = '#ffffff';
        for (const p of particles) {
          const py = prefersReducedMotion ? p.y : (p.y + timeSec * p.speedY) % h;
          const px = prefersReducedMotion
            ? p.x
            : (p.x + Math.sin(timeSec * 0.9 + p.phase) * p.drift + w) % w;
          ctx.fillRect(Math.floor(px), Math.floor(py), p.size, p.size);
        }
      }
    };

    const tick = (now) => {
      drawFrame(now);
      if (!prefersReducedMotion) {
        animationId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    animationId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationId);
    };
  }, [theme, compact]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0 pixelated-canvas"
    />
  );
}
