(function () {
  window.LF = window.LF || {};

  function createMusicArt() {
    const rand = window.LF.almanac.mulberry32(8088);

    // Floating gold-leaf & sea-spray motes
    const motes = [];
    for (let i = 0; i < 65; i++) {
      motes.push({
        x: rand(),
        y: 0.25 + rand() * 0.65,
        r: 1 + rand() * 2.4,
        speedY: 0.015 + rand() * 0.035,
        phase: rand() * Math.PI * 2,
        gold: rand() > 0.58
      });
    }

    // Subtle constellations in upper lacquer sky
    const dust = [];
    for (let i = 0; i < 45; i++) {
      dust.push({
        x: rand(),
        y: 0.04 + rand() * 0.48,
        r: 0.6 + rand() * 1.4,
        phase: rand() * Math.PI * 2
      });
    }

    let phaseAccum = 0;
    let lastT = 0;

    function drawWaveLayer(ctx, w, h, yBase, amp, freq, phase, fillColor, foamColor, stripeColor, energy, lineCount) {
      const steps = 68;
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * w;
        // Asymmetric Ukiyo-e swell (sharper crests, sweeping troughs)
        const s1 = Math.sin(nx * freq * Math.PI * 2 + phase);
        const s2 = Math.sin(nx * (freq * 2.15) * Math.PI * 2 - phase * 1.35) * 0.36;
        const s3 = Math.cos(nx * (freq * 0.55) * Math.PI * 2 + phase * 0.5) * 0.28;
        const crestSharp = Math.pow((s1 + 1) * 0.5, 1.45) * 2 - 1;
        const y = yBase - (crestSharp * 0.62 + s2 + s3) * amp * (0.7 + energy * 1.15);
        pts.push({ x, y });
      }

      // Main body of wave
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h + 10);
      for (let i = 0; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.lineTo(w, h + 10);
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();

      // Woodblock combed-water striations following the wave contour
      ctx.strokeStyle = stripeColor;
      ctx.lineWidth = 1.1;
      for (let k = 1; k <= lineCount; k++) {
        const dy = k * (h * 0.022);
        ctx.globalAlpha = Math.max(0.06, 0.24 - k * 0.04);
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const px = pts[i].x;
          const py = pts[i].y + dy + Math.sin(i * 0.4 + phase) * 2;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Mineral cream foam along the ridge crest
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = foamColor;
      ctx.lineWidth = 2.6 + energy * 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
        else ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      // Foam beads near wave peaks
      ctx.fillStyle = foamColor;
      for (let i = 2; i < pts.length - 2; i += 4) {
        if (pts[i].y < pts[i - 2].y && pts[i].y <= pts[i + 2].y) {
          const r = 2.2 + energy * 3.2;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.arc(pts[i].x, pts[i].y - 3, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pts[i].x - r * 2.1, pts[i].y + 1, r * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pts[i].x + r * 2.3, pts[i].y + 2, r * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function render(ctx, w, h, t, env) {
      const dt = lastT ? Math.min(0.05, t - lastT) : 0.016;
      lastT = t;

      const audio = env.audioFrame;
      const track = env.trackInfo;
      const pal = audio.palette;

      // Advance wave phase faster when music energy rises
      phaseAccum += dt * (0.55 + audio.energy * 1.9);

      // 1. Deep Mineral Pigment Lacquer Sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, pal.bgTop);
      sky.addColorStop(0.58, pal.bgBot);
      sky.addColorStop(1, pal.wave1);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Subtle gold dust stars
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 1.3 + d.phase));
        ctx.fillStyle = pal.foam;
        ctx.globalAlpha = tw * (0.18 + audio.treble * 0.4);
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 2. Breathing Celestial Orb & Harmonic Lacquer Rings
      const orbX = w * 0.5;
      const orbY = h * 0.34;
      const baseR = Math.min(w, h) * 0.145;
      const orbR = baseR * (1 + audio.bass * 0.16);

      // Soft warm radial aura
      const aura = ctx.createRadialGradient(orbX, orbY, orbR * 0.5, orbX, orbY, orbR * 3.1);
      aura.addColorStop(0, pal.orb);
      aura.addColorStop(0.28, 'rgba(229, 180, 108, 0.24)');
      aura.addColorStop(1, 'rgba(229, 180, 108, 0)');
      ctx.save();
      ctx.globalAlpha = 0.35 + audio.energy * 0.45;
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Concentric harmonic gold rings pulsing with audio bands
      ctx.save();
      for (let r = 1; r <= 4; r++) {
        const ringR = orbR + r * (Math.min(w, h) * 0.048) + (r % 2 ? audio.mid : audio.bass) * 26;
        ctx.strokeStyle = pal.accent;
        ctx.globalAlpha = Math.max(0.06, 0.28 - r * 0.05 + audio.energy * 0.15);
        ctx.lineWidth = r === 1 ? 1.4 : 0.9;
        ctx.beginPath();
        ctx.arc(orbX, orbY, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Solid mineral sun/moon orb
      const orbGrad = ctx.createLinearGradient(orbX, orbY - orbR, orbX, orbY + orbR);
      orbGrad.addColorStop(0, pal.foam);
      orbGrad.addColorStop(0.55, pal.orb);
      orbGrad.addColorStop(1, pal.accent);
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.fill();

      // 3. Distant Sacred Fuji Peak Silhouette on Horizon
      const horizonY = h * 0.62;
      ctx.save();
      ctx.fillStyle = pal.wave1;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.moveTo(w * 0.18, horizonY + 12);
      ctx.quadraticCurveTo(w * 0.40, horizonY - h * 0.03, w * 0.475, horizonY - h * 0.14);
      ctx.lineTo(w * 0.525, horizonY - h * 0.14);
      ctx.quadraticCurveTo(w * 0.60, horizonY - h * 0.03, w * 0.82, horizonY + 12);
      ctx.closePath();
      ctx.fill();

      // Snow cap on sacred peak
      ctx.fillStyle = pal.foam;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(w * 0.475, horizonY - h * 0.14);
      ctx.lineTo(w * 0.525, horizonY - h * 0.14);
      ctx.lineTo(w * 0.562, horizonY - h * 0.088);
      ctx.lineTo(w * 0.532, horizonY - h * 0.098);
      ctx.lineTo(w * 0.50, horizonY - h * 0.082);
      ctx.lineTo(w * 0.468, horizonY - h * 0.098);
      ctx.lineTo(w * 0.438, horizonY - h * 0.088);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 4. Five Overlapping Kinetic Ukiyo-e Ocean Swells
      const minDim = Math.min(w, h);
      drawWaveLayer(ctx, w, h, h * 0.60, minDim * 0.038, 1.3, phaseAccum * 0.55, pal.wave1, pal.foam, pal.foam, audio.mid, 2);
      drawWaveLayer(ctx, w, h, h * 0.68, minDim * 0.052, 1.05, -phaseAccum * 0.72 + 1.4, pal.wave2, pal.foam, pal.foam, audio.bass, 3);
      drawWaveLayer(ctx, w, h, h * 0.77, minDim * 0.064, 0.85, phaseAccum * 0.92 + 2.8, pal.wave3, pal.foam, pal.bgTop, audio.energy, 4);
      drawWaveLayer(ctx, w, h, h * 0.87, minDim * 0.058, 1.25, -phaseAccum * 1.15 + 0.7, pal.wave2, pal.foam, pal.foam, audio.bass * 1.1, 3);
      drawWaveLayer(ctx, w, h, h * 0.95, minDim * 0.044, 1.5, phaseAccum * 1.3 + 4.1, pal.wave1, pal.accent, pal.foam, audio.treble, 2);

      // 5. Rising Gold-Leaf & Spray Motes reacting to treble
      ctx.save();
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.speedY * dt * (0.7 + audio.energy * 3.0);
        if (m.y < 0.08) {
          m.y = 0.85 + Math.random() * 0.12;
          m.x = Math.random();
        }
        const mx = (m.x + Math.sin(t * 1.1 + m.phase) * 0.018) * w;
        const my = m.y * h;
        ctx.fillStyle = m.gold ? pal.accent : pal.foam;
        ctx.globalAlpha = (0.25 + audio.treble * 0.65) * (0.6 + 0.4 * Math.sin(t * 2.5 + m.phase));
        ctx.beginPath();
        ctx.arc(mx, my, m.r * (0.8 + audio.energy * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 6. Subtle Museum Typography Callout at Top Center (Current Track / Ambient Tide)
      ctx.save();
      const topY = h * 0.075;
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.foam;

      const titleSize = Math.max(15, Math.round(minDim * 0.032));
      ctx.globalAlpha = 0.92;
      ctx.font = '500 ' + titleSize + 'px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif';
      const displayTitle = track.title || '无声观潮';
      ctx.fillText(displayTitle.length > 26 ? displayTitle.slice(0, 25) + '…' : displayTitle, w * 0.5, topY);

      const subSize = Math.max(11, Math.round(minDim * 0.019));
      ctx.globalAlpha = 0.62;
      ctx.font = '400 ' + subSize + 'px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      const subText = track.artist || '静谧潮汐';
      ctx.fillText(subText.length > 34 ? subText.slice(0, 33) + '…' : subText, w * 0.5, topY + titleSize * 1.15);

      // Tiny rhythmic waveform hairlines flanking the subtitle when active
      if (track.playing) {
        const barCount = 7;
        const barW = 2;
        const barGap = 4;
        const totalW = barCount * (barW + barGap);
        const bx0 = w * 0.5 - totalW / 2;
        const by = topY + titleSize * 1.75;
        ctx.fillStyle = pal.accent;
        ctx.globalAlpha = 0.85;
        for (let b = 0; b < barCount; b++) {
          const wave = 0.3 + 0.7 * Math.abs(Math.sin(t * 4.2 + b * 0.85));
          const bh = 3 + wave * (5 + audio.energy * 12);
          ctx.fillRect(bx0 + b * (barW + barGap), by - bh / 2, barW, bh);
        }
      }
      ctx.restore();
    }

    return {
      id: 'music',
      title: '浮世音浪',
      subtitle: '浮世绘矿彩 · 音乐律动画布',
      render
    };
  }

  window.LF.createMusicArt = createMusicArt;
})();
