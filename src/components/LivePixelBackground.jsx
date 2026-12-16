import React, { useEffect, useRef } from 'react';

/**
 * LivePixelBackground (8-Bit Christmas Edition)
 * Renders a vibrant 8-bit winter night sky with twinkling stars, crescent moon,
 * snow-covered pine trees with Christmas lights, a pixel snowman & gift boxes,
 * snowy hills, top festive lights garland, and falling pixel snow.
 */
export default function LivePixelBackground() {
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
    let stars = [];
    let snowflakes = [];
    let trees = [];
    let animationId = 0;

    const seedScene = (w, h) => {
      const starCount = Math.max(42, Math.floor((w * h) / 1050));
      stars = Array.from({ length: starCount }, (_, i) => ({
        x: Math.floor((((i * 73 + 17) % 997) / 997) * w),
        y: Math.floor((((i * 191 + 53) % 991) / 991) * (h * 0.56)),
        phase: (i * 0.87) % (Math.PI * 2),
        speed: 1.0 + (i % 5) * 0.4,
        big: i % 6 === 0,
        tint: i % 4 === 0 ? '#ffcd75' : i % 7 === 0 ? '#ff7788' : '#ffffff',
      }));

      const flakeCount = Math.max(90, Math.floor((w * h) / 400));
      snowflakes = Array.from({ length: flakeCount }, (_, i) => ({
        x: (((i * 137 + 29) % 1009) / 1009) * w,
        y: (((i * 263 + 71) % 1013) / 1013) * h,
        speedY: 7 + (i % 6) * 2.8,
        driftAmp: 2.0 + (i % 4) * 1.4,
        driftPhase: (i * 0.65) % (Math.PI * 2),
        size: i % 4 === 0 ? 2 : 1,
        bright: i % 4 !== 0,
      }));

      const treeSpacing = 18;
      const treeCount = Math.ceil(w / treeSpacing) + 1;
      trees = Array.from({ length: treeCount }, (_, i) => ({
        x: i * treeSpacing + ((i * 13) % 7) - 3,
        scale: i % 3 === 0 ? 1.35 : i % 2 === 0 ? 1.05 : 0.85,
        ornaments: true,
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

    const drawPineTree = (x, baseY, scale, withLights, timeSec) => {
      const trunkH = Math.max(2, Math.round(3 * scale));

      ctx.fillStyle = '#5d3a2c';
      ctx.fillRect(x - 1, baseY - trunkH, 3, trunkH);

      const tiers = [
        { yOff: trunkH, w: Math.round(13 * scale), th: Math.round(6 * scale) },
        {
          yOff: trunkH + Math.round(4 * scale),
          w: Math.round(10 * scale),
          th: Math.round(6 * scale),
        },
        {
          yOff: trunkH + Math.round(8 * scale),
          w: Math.round(6 * scale),
          th: Math.round(5 * scale),
        },
      ];

      tiers.forEach((tier) => {
        for (let row = 0; row < tier.th; row += 1) {
          const rowW = Math.max(1, tier.w - row * 2);
          const rx = x - Math.floor(rowW / 2);
          const ry = baseY - tier.yOff - row;
          ctx.fillStyle = row >= tier.th - 2 ? '#eef6ff' : '#266b47';
          ctx.fillRect(rx, ry, rowW, 1);
        }
      });

      if (withLights) {
        const blink = Math.floor(timeSec * 2.5 + x) % 2 === 0;
        const topY = baseY - trunkH - Math.round(13 * scale);
        ctx.fillStyle = '#ffcd75';
        ctx.fillRect(x, topY, 1, 1);

        ctx.fillStyle = blink ? '#e43b44' : '#ffcd75';
        ctx.fillRect(x - 2, baseY - trunkH - Math.round(6 * scale), 1, 1);
        ctx.fillStyle = blink ? '#ffcd75' : '#e43b44';
        ctx.fillRect(x + 2, baseY - trunkH - Math.round(4 * scale), 1, 1);
        ctx.fillStyle = blink ? '#73eff7' : '#38b764';
        ctx.fillRect(x, baseY - trunkH - Math.round(2 * scale), 1, 1);
      }
    };

    const drawPixelSnowman = (x, baseY) => {
      // Bottom snowball
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 3, baseY - 5, 7, 5);
      // Middle snowball
      ctx.fillRect(x - 2, baseY - 9, 5, 4);
      // Head
      ctx.fillRect(x - 2, baseY - 13, 5, 4);
      // Red scarf
      ctx.fillStyle = '#e43b44';
      ctx.fillRect(x - 2, baseY - 9, 5, 1);
      ctx.fillRect(x + 2, baseY - 8, 1, 2);
      // Eyes & buttons
      ctx.fillStyle = '#1a1c2c';
      ctx.fillRect(x - 1, baseY - 12, 1, 1);
      ctx.fillRect(x + 1, baseY - 12, 1, 1);
      ctx.fillRect(x, baseY - 7, 1, 1);
      ctx.fillRect(x, baseY - 5, 1, 1);
      // Carrot nose
      ctx.fillStyle = '#ef7d57';
      ctx.fillRect(x, baseY - 11, 2, 1);
      // Top hat
      ctx.fillStyle = '#1a1c2c';
      ctx.fillRect(x - 3, baseY - 14, 7, 1);
      ctx.fillRect(x - 2, baseY - 17, 5, 3);
      ctx.fillStyle = '#e43b44';
      ctx.fillRect(x - 2, baseY - 15, 5, 1);
    };

    const drawGiftBox = (x, baseY, boxColor, ribbonColor) => {
      ctx.fillStyle = boxColor;
      ctx.fillRect(x, baseY - 5, 6, 5);
      ctx.fillStyle = ribbonColor;
      ctx.fillRect(x + 2, baseY - 5, 2, 5);
      ctx.fillRect(x, baseY - 3, 6, 1);
      ctx.fillRect(x + 1, baseY - 6, 4, 1);
    };

    const drawTopGarland = (timeSec) => {
      ctx.fillStyle = '#1b4332';
      ctx.fillRect(0, 0, width, 2);

      const bulbColors = ['#e43b44', '#ffcd75', '#38b764', '#73eff7'];
      const phase = Math.floor(timeSec * 2);
      for (let x = 4; x < width; x += 10) {
        const idx = (Math.floor(x / 10) + phase) % bulbColors.length;
        const drop = Math.floor(x / 10) % 2 === 0 ? 2 : 3;
        ctx.fillStyle = bulbColors[idx];
        ctx.fillRect(x, drop, 2, 2);
      }
    };

    const renderFrame = (timeSec) => {
      const horizonY = Math.floor(height * 0.8);

      // 1. Stepped winter midnight-blue sky
      const skyBands = ['#0f172a', '#16203a', '#1d2b4f', '#243663', '#2c4278'];
      const bandHeight = Math.ceil(horizonY / skyBands.length);
      skyBands.forEach((color, idx) => {
        ctx.fillStyle = color;
        ctx.fillRect(0, idx * bandHeight, width, bandHeight + 1);
      });

      // 2. Pixel crescent moon
      const moonX = Math.floor(width * 0.88);
      const moonY = Math.floor(height * 0.12);
      ctx.fillStyle = '#ffcd75';
      ctx.fillRect(moonX, moonY, 9, 9);
      ctx.fillRect(moonX + 2, moonY - 2, 5, 13);
      ctx.fillRect(moonX - 2, moonY + 2, 13, 5);
      ctx.fillStyle = skyBands[0];
      ctx.fillRect(moonX + 4, moonY - 1, 6, 8);

      // 3. Twinkling festive stars
      for (let i = 0; i < stars.length; i += 1) {
        const st = stars[i];
        const pulse = Math.sin(timeSec * st.speed + st.phase);
        if (pulse < -0.45) continue;
        ctx.fillStyle = st.tint;
        if (st.big && pulse > 0.25) {
          ctx.fillRect(st.x, st.y, 1, 1);
          ctx.fillRect(st.x - 1, st.y, 1, 1);
          ctx.fillRect(st.x + 1, st.y, 1, 1);
          ctx.fillRect(st.x, st.y - 1, 1, 1);
          ctx.fillRect(st.x, st.y + 1, 1, 1);
        } else {
          ctx.fillRect(st.x, st.y, 1, 1);
        }
      }

      // 4. Distant snowy hills
      ctx.fillStyle = '#31477a';
      for (let x = 0; x < width; x += 3) {
        const h = Math.floor(
          10 + Math.sin(x / 18) * 6 + Math.cos(x / 11) * 3
        );
        ctx.fillRect(x, horizonY - h, 3, h + 2);
      }

      // 5. Snow-capped Christmas pine trees
      for (let i = 0; i < trees.length; i += 1) {
        const t = trees[i];
        drawPineTree(t.x, horizonY + 3, t.scale, t.ornaments, timeSec);
      }

      // 6. Bright snowy winter ground
      ctx.fillStyle = '#f0f7ff';
      ctx.fillRect(0, horizonY, width, 4);
      ctx.fillStyle = '#c5dcf2';
      ctx.fillRect(0, horizonY + 4, width, 6);
      ctx.fillStyle = '#8eb1d6';
      ctx.fillRect(0, horizonY + 10, width, height - horizonY - 10);

      // Snowman on left & festive gift boxes on right (visible on wider screens)
      drawPixelSnowman(12, horizonY + 4);
      drawGiftBox(width - 18, horizonY + 4, '#e43b44', '#ffcd75');
      drawGiftBox(width - 10, horizonY + 4, '#38b764', '#f4f1de');

      // Snow sparkles on ground
      ctx.fillStyle = '#ffffff';
      for (let x = 4; x < width; x += 12) {
        if ((x + Math.floor(timeSec * 3)) % 24 < 12) {
          ctx.fillRect(x, horizonY + 2, 1, 1);
        }
      }

      // 7. Falling 8-bit pixel snow
      for (let i = 0; i < snowflakes.length; i += 1) {
        const f = snowflakes[i];
        const fy = (f.y + timeSec * f.speedY) % (height + 4);
        const fx =
          (f.x + Math.sin(timeSec * 1.2 + f.driftPhase) * f.driftAmp + width) %
          width;
        ctx.fillStyle = f.bright ? '#ffffff' : '#cce4ff';
        ctx.fillRect(Math.floor(fx), Math.floor(fy), f.size, f.size);
      }

      // 8. Top festive pixel Christmas lights garland
      drawTopGarland(timeSec);
    };

    resize();
    window.addEventListener('resize', resize);

    const startTime = performance.now();
    const loop = (now) => {
      const elapsed = (now - startTime) / 1000;
      renderFrame(elapsed);
      if (!prefersReducedMotion) {
        animationId = window.requestAnimationFrame(loop);
      }
    };

    if (prefersReducedMotion) {
      renderFrame(0);
    } else {
      animationId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block pixelated-canvas"
      />
      <div className="absolute inset-0 retro-scanlines opacity-30" />
    </div>
  );
}
