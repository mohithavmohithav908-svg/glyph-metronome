(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  function pseudoRand(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function createStoneGrainPattern(ctx) {
    const tile = document.createElement("canvas");
    tile.width = 96;
    tile.height = 96;
    const tctx = tile.getContext("2d");

    for (let i = 0; i < 420; i += 1) {
      const rx = pseudoRand(i + 1.3) * 96;
      const ry = pseudoRand(i + 9.7) * 96;
      const sz = 1 + pseudoRand(i + 4.1) * 2;
      const bright = pseudoRand(i + 2.9) > 0.5;
      tctx.fillStyle = bright
        ? `rgba(230, 200, 154, ${0.04 + pseudoRand(i) * 0.05})`
        : `rgba(18, 10, 5, ${0.08 + pseudoRand(i + 5.5) * 0.08})`;
      tctx.fillRect(rx, ry, sz, sz);
    }

    // Subtle horizontal sandstone sedimentary striations
    for (let y = 8; y < 96; y += 16) {
      tctx.fillStyle = "rgba(20, 11, 6, 0.08)";
      tctx.fillRect(0, y, 96, 1.5);
      tctx.fillStyle = "rgba(222, 190, 140, 0.04)";
      tctx.fillRect(0, y + 1.5, 96, 1);
    }

    return ctx.createPattern(tile, "repeat");
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.logicalWidth = GM.CONFIG.LOGICAL_WIDTH;
      this.logicalHeight = GM.CONFIG.LOGICAL_HEIGHT;
      this.stonePattern = createStoneGrainPattern(this.ctx);
      this.resize();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(this.logicalWidth * dpr);
      this.canvas.height = Math.round(this.logicalHeight * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(state) {
      const ctx = this.ctx;
      const w = this.logicalWidth;
      const h = this.logicalHeight;

      ctx.clearRect(0, 0, w, h);

      // Background atmosphere & distant temple ruins
      this._drawSkyAndEclipse(ctx, state, w, h);
      this._drawGodRays(ctx, state, w, h);
      this._drawDistantMonoliths(ctx, state, w, h);
      this._drawDunes(ctx, state, w, h);
      this._drawDesertGroundStrata(ctx, state, w, h);
      this._drawBackgroundPillars(ctx, state);
      this._drawMechanicalStructures(ctx, state);
      this._drawMetronomeNetwork(ctx, state);
      this._drawFloatingGlyphs(ctx, state);
      this._drawFogBanks(ctx, state, "mid");
      this._drawWindParticles(ctx, state, "back");

      // Core playable geometry & temple mechanisms
      this._drawGroundBlocks(ctx, state);
      this._drawCrystalRoute(ctx, state);
      this._drawCrystalAltar(ctx, state);
      this._drawObelisks(ctx, state);
      this._drawCourtWallsAndArch(ctx, state, w, h);
      this._drawTiltingBeams(ctx, state);
      this._drawMovingPlatforms(ctx, state);
      this._drawMetronomeNodes(ctx, state);
      this._drawPendulumMechanisms(ctx, state);
      this._drawCrystalPayload(ctx, state);
      this._drawPlayers(ctx, state);

      // Foreground atmosphere & cinematic lighting pass
      this._drawFogBanks(ctx, state, "front");
      this._drawWindParticles(ctx, state, "front");
      this._drawCinematicLighting(ctx, state, w, h);
      this._drawVignette(ctx, w, h);

      // Crisp diegetic HUD elements on top of lighting
      this._drawTempoBar(ctx, state, w);
      this._drawTutorialCallout(ctx, state);
      this._drawPointerFeedback(ctx, state);

      if (state.debug.showHitboxes) {
        this._drawDebugOverlay(ctx, state);
      }
    }

    _drawSkyAndEclipse(ctx, state, w, h) {
      const isDusk = state.sandstone.skyVariant === "dusk";
      const phase = state.sandstone.ambientHeatPhase;
      const grad = ctx.createLinearGradient(0, 0, 0, h);

      if (isDusk) {
        grad.addColorStop(0, "#0a0709");
        grad.addColorStop(0.32, "#241618");
        grad.addColorStop(0.68, "#523125");
        grad.addColorStop(1, "#8c5c39");
      } else {
        grad.addColorStop(0, "#0d0705");
        grad.addColorStop(0.34, "#2c1810");
        grad.addColorStop(0.7, "#643c24");
        grad.addColorStop(1, "#a67647");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Faint temple starlight / haze specks in upper sky
      for (let i = 0; i < 34; i += 1) {
        const sx = pseudoRand(i * 3.1) * w;
        const sy = pseudoRand(i * 7.3) * 230;
        const twinkle = 0.14 + 0.16 * Math.sin(phase * 1.4 + i);
        ctx.fillStyle = `rgba(229, 194, 123, ${twinkle})`;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Eclipsed sun / cursed moon disc
      const sunX = isDusk ? 280 : 975;
      const sunY = isDusk ? 168 : 148;
      const breathe = 1 + Math.sin(phase * 0.8) * 0.04;

      const outerGlow = ctx.createRadialGradient(sunX, sunY, 22, sunX, sunY, 250 * breathe);
      outerGlow.addColorStop(0, isDusk ? "rgba(218, 179, 118, 0.36)" : "rgba(232, 174, 92, 0.42)");
      outerGlow.addColorStop(0.35, isDusk ? "rgba(128, 86, 56, 0.16)" : "rgba(182, 108, 48, 0.19)");
      outerGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 250 * breathe, 0, Math.PI * 2);
      ctx.fill();

      // Muted gold corona ring
      ctx.strokeStyle = isDusk ? "rgba(220, 190, 134, 0.72)" : "rgba(235, 190, 110, 0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
      ctx.stroke();

      // Dark eclipse core
      const coreGrad = ctx.createRadialGradient(sunX - 10, sunY - 10, 6, sunX, sunY, 45);
      coreGrad.addColorStop(0, "#2d1d14");
      coreGrad.addColorStop(0.65, "#140c08");
      coreGrad.addColorStop(1, "#0b0604");
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
      ctx.fill();

      // Thin temple horizon mist glow
      const horizon = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.78);
      horizon.addColorStop(0, "rgba(0,0,0,0)");
      horizon.addColorStop(0.6, "rgba(196, 140, 82, 0.14)");
      horizon.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = horizon;
      ctx.fillRect(0, h * 0.42, w, h * 0.36);
    }

    _drawGodRays(ctx, state, w, h) {
      const isDusk = state.sandstone.skyVariant === "dusk";
      const phase = state.sandstone.ambientHeatPhase;
      const anchorX = isDusk ? 280 : 975;
      const slant = isDusk ? 1 : -1;

      ctx.save();
      const rays = [
        { offset: -120, width: 110, alpha: 0.055 },
        { offset: 40, width: 155, alpha: 0.068 },
        { offset: 210, width: 95, alpha: 0.04 }
      ];
      for (let i = 0; i < rays.length; i += 1) {
        const r = rays[i];
        const flicker = 0.8 + Math.sin(phase * 0.7 + i * 2.1) * 0.2;
        const grad = ctx.createLinearGradient(anchorX + r.offset, 0, anchorX + r.offset + slant * 280, h);
        grad.addColorStop(0, `rgba(229, 186, 114, ${r.alpha * flicker})`);
        grad.addColorStop(0.65, `rgba(182, 128, 72, ${r.alpha * 0.55 * flicker})`);
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(anchorX + r.offset, 0);
        ctx.lineTo(anchorX + r.offset + r.width, 0);
        ctx.lineTo(anchorX + r.offset + r.width + slant * 310, h);
        ctx.lineTo(anchorX + r.offset + slant * 180, h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawDistantMonoliths(ctx, state, w) {
      const isDusk = state.sandstone.skyVariant === "dusk";
      const silhouettes = isDusk
        ? [
            { x: 40, y: 210, width: 88, height: 320, tilt: -8 },
            { x: 220, y: 270, width: 64, height: 240, tilt: 6 },
            { x: 520, y: 195, width: 112, height: 340, tilt: -4 },
            { x: 760, y: 260, width: 72, height: 250, tilt: 9 },
            { x: 1050, y: 185, width: 120, height: 360, tilt: -7 }
          ]
        : [
            { x: 75, y: 225, width: 92, height: 320, tilt: -5 },
            { x: 300, y: 280, width: 72, height: 250, tilt: 8 },
            { x: 700, y: 245, width: 86, height: 280, tilt: -6 },
            { x: 960, y: 295, width: 70, height: 220, tilt: 4 },
            { x: 1130, y: 195, width: 105, height: 350, tilt: -9 }
          ];

      for (let i = 0; i < silhouettes.length; i += 1) {
        const m = silhouettes[i];
        ctx.fillStyle = "rgba(30, 18, 12, 0.62)";
        ctx.beginPath();
        ctx.moveTo(m.x, m.y + m.height);
        ctx.lineTo(m.x + 12 + m.tilt, m.y + 18);
        ctx.lineTo(m.x + m.width * 0.5 + m.tilt, m.y);
        ctx.lineTo(m.x + m.width - 10 + m.tilt, m.y + 24);
        ctx.lineTo(m.x + m.width, m.y + m.height);
        ctx.closePath();
        ctx.fill();

        // Eroded rim light facing the eclipse
        const rimX = isDusk ? m.x + 12 + m.tilt : m.x + m.width - 10 + m.tilt;
        ctx.strokeStyle = "rgba(214, 165, 96, 0.14)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rimX, m.y + 20);
        ctx.lineTo(isDusk ? m.x : m.x + m.width, m.y + m.height * 0.65);
        ctx.stroke();

        // Faint etched vertical fissure glyph
        const cx = m.x + m.width * 0.5 + m.tilt * 0.6;
        ctx.strokeStyle = `rgba(82, 229, 212, ${0.06 + state.platformTempo.beatPulse * 0.08})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, m.y + 58);
        ctx.lineTo(cx, m.y + 135);
        ctx.stroke();
      }

      // Upper temple lintel shadow band framing the cavern/courtyard ceiling
      const topShadow = ctx.createLinearGradient(0, 0, 0, 42);
      topShadow.addColorStop(0, "rgba(10, 6, 4, 0.92)");
      topShadow.addColorStop(1, "rgba(10, 6, 4, 0)");
      ctx.fillStyle = topShadow;
      ctx.fillRect(0, 0, w, 42);
    }

    _drawDunes(ctx, state, w, h) {
      const layers = state.sandstone.duneLayers;
      for (let i = 0; i < layers.length; i += 1) {
        const layer = layers[i];
        ctx.fillStyle = layer.color;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 24) {
          const y = layer.baseY + Math.sin(x * layer.frequency + layer.phase) * layer.amplitude;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Subtle sandstone crest highlight
        ctx.strokeStyle = `rgba(218, 178, 124, ${0.08 + i * 0.04})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const y = layer.baseY + Math.sin(x * layer.frequency + layer.phase) * layer.amplitude;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    _drawBackgroundPillars(ctx, state) {
      const pillars = state.sandstone.backgroundPillars;
      const pulse = state.platformTempo.beatPulse;
      const symbols = GM.CONFIG.GLYPH_SYMBOLS;

      for (let i = 0; i < pillars.length; i += 1) {
        const p = pillars[i];
        const grad = ctx.createLinearGradient(p.x, 0, p.x + p.width, 0);
        grad.addColorStop(0, "rgba(32, 20, 12, 0.85)");
        grad.addColorStop(0.55, "rgba(58, 38, 23, 0.72)");
        grad.addColorStop(1, "rgba(22, 13, 8, 0.88)");
        ctx.fillStyle = grad;
        ctx.fillRect(p.x, p.y, p.width, p.height);

        // Weathered capital cap
        ctx.fillStyle = "rgba(88, 61, 38, 0.65)";
        ctx.fillRect(p.x - 6, p.y, p.width + 12, 14);
        ctx.fillStyle = "rgba(214, 172, 114, 0.16)";
        ctx.fillRect(p.x - 6, p.y, p.width + 12, 3);

        // Faint carved glyphs running down the column
        ctx.font = "14px Georgia, serif";
        ctx.textAlign = "center";
        for (let g = 0; g < 3; g += 1) {
          const gy = p.y + 48 + g * 58;
          const glow = 0.08 + pulse * 0.14;
          ctx.fillStyle = `rgba(207, 160, 85, ${glow})`;
          ctx.fillText(symbols[(i * 3 + g) % symbols.length], p.x + p.width / 2, gy);
        }
      }
    }

    _drawFloatingGlyphs(ctx, state) {
      const glyphs = state.sandstone.floatingGlyphs;
      const pulse = state.platformTempo.beatPulse;
      const phase = state.sandstone.ambientHeatPhase;

      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < glyphs.length; i += 1) {
        const g = glyphs[i];
        const flicker = 0.55 + 0.45 * Math.sin(phase * 1.6 + g.phase);
        const alpha = (0.1 + pulse * 0.14) * flicker;
        ctx.font = `${g.size}px Georgia, serif`;
        ctx.fillStyle = g.tint === "teal"
          ? `rgba(82, 229, 212, ${alpha})`
          : `rgba(214, 172, 98, ${alpha * 1.1})`;
        ctx.fillText(g.symbol, g.x, g.y);
      }
      ctx.restore();
    }

    _drawGroundBlocks(ctx, state) {
      const blocks = state.sandstone.groundBlocks;
      const colors = GM.CONFIG.COLORS;

      for (let i = 0; i < blocks.length; i += 1) {
        const b = blocks[i];

        // Drop shadow under floating ledges for unmistakable depth separation
        if (b.kind === "ledge") {
          ctx.fillStyle = "rgba(8, 4, 2, 0.55)";
          ctx.fillRect(b.x + 6, b.y + 10, b.width - 6, b.height + 6);
        }

        // Rich weathered sandstone gradient
        const bodyGrad = ctx.createLinearGradient(0, b.y, 0, b.y + b.height);
        bodyGrad.addColorStop(0, colors.sandstone);
        bodyGrad.addColorStop(0.28, colors.sandstoneMid);
        bodyGrad.addColorStop(1, colors.sandstoneDark);
        ctx.fillStyle = bodyGrad;
        ctx.fillRect(b.x, b.y, b.width, b.height);

        // Procedural sandstone noise texture overlay
        if (this.stonePattern) {
          ctx.save();
          ctx.fillStyle = this.stonePattern;
          ctx.fillRect(b.x, b.y, b.width, b.height);
          ctx.restore();
        }

        // High-contrast beveled sandstone beige walkable top ledge
        ctx.fillStyle = colors.sandstoneLight;
        ctx.fillRect(b.x, b.y, b.width, 6);
        ctx.fillStyle = colors.sandstoneBeige;
        ctx.fillRect(b.x, b.y + 6, b.width, 4);
        ctx.fillStyle = "rgba(24, 14, 8, 0.65)";
        ctx.fillRect(b.x, b.y + 10, b.width, 4);

        // Ashlar masonry joints (staggered courses)
        ctx.strokeStyle = "rgba(26, 15, 8, 0.45)";
        ctx.lineWidth = 1.25;
        const rowH = 30;
        const brickW = 54;
        for (let row = 0, y = b.y + 14; y < b.y + b.height; row += 1, y += rowH) {
          if (row > 0) {
            ctx.beginPath();
            ctx.moveTo(b.x, y);
            ctx.lineTo(b.x + b.width, y);
            ctx.stroke();
          }
          const offset = (row % 2) * (brickW / 2);
          for (let x = b.x + offset + brickW; x < b.x + b.width; x += brickW) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, Math.min(y + rowH, b.y + b.height));
            ctx.stroke();
          }
        }

        // Subtle deterministic stone cracks & gold frieze dot on ledges
        ctx.strokeStyle = "rgba(18, 10, 5, 0.55)";
        ctx.lineWidth = 1.2;
        const crackCount = Math.max(1, Math.floor(b.width / 150));
        for (let c = 0; c < crackCount; c += 1) {
          const cx = b.x + 28 + pseudoRand(i * 11 + c * 3.7) * Math.max(20, b.width - 56);
          const cy = b.y + 12;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx - 5, cy + 12);
          ctx.lineTo(cx + 3, Math.min(cy + 24, b.y + b.height));
          ctx.stroke();
        }

        // Subtle eroded corbel brackets & muted gold trim on floating ancient platforms
        if (b.kind === "ledge") {
          ctx.fillStyle = colors.sandstoneDark;
          ctx.beginPath();
          ctx.moveTo(b.x + 10, b.y + b.height);
          ctx.lineTo(b.x + 28, b.y + b.height);
          ctx.lineTo(b.x + 14, b.y + b.height + 10);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(b.x + b.width - 10, b.y + b.height);
          ctx.lineTo(b.x + b.width - 28, b.y + b.height);
          ctx.lineTo(b.x + b.width - 14, b.y + b.height + 10);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = colors.goldMuted;
          ctx.fillRect(b.x + 8, b.y + b.height - 5, b.width - 16, 2);
          ctx.fillRect(b.x + 18, b.y + 11, 6, 8);
          ctx.fillRect(b.x + b.width - 24, b.y + 11, 6, 8);
        }

        // Crisp dark outline
        ctx.strokeStyle = colors.sandstoneShadow;
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 1, b.y + 1, b.width - 2, b.height - 2);
      }
    }

    _drawObelisks(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      const pulse = state.platformTempo.beatPulse;
      const phase = state.sandstone.ambientHeatPhase;
      const symbols = GM.CONFIG.GLYPH_SYMBOLS;

      for (let i = 0; i < state.obelisks.length; i += 1) {
        const o = state.obelisks[i];
        const centerX = o.x + o.width / 2;

        // Grounded stepped plinth base
        ctx.fillStyle = colors.sandstoneDark;
        ctx.fillRect(o.x - 8, o.y + o.height - 12, o.width + 16, 12);
        ctx.fillStyle = colors.sandstoneBeige;
        ctx.fillRect(o.x - 8, o.y + o.height - 12, o.width + 16, 2);

        // Proximity / activation highlight aura behind obelisk
        if (o.isGoal || o.nearby || o.charged) {
          const strength = o.charged ? 0.24 : o.nearby ? 0.16 : 0.12;
          const beamGrad = ctx.createLinearGradient(centerX, o.y - 110, centerX, o.y + o.height);
          beamGrad.addColorStop(0, "rgba(82, 229, 212, 0)");
          beamGrad.addColorStop(0.55, `rgba(82, 229, 212, ${strength + pulse * 0.08})`);
          beamGrad.addColorStop(1, `rgba(82, 229, 212, ${strength + 0.12})`);
          ctx.fillStyle = beamGrad;
          ctx.fillRect(centerX - 38, o.y - 110, 76, o.height + 110);
        }

        // Expanding shockwave ring on activation
        if (o.activationPulse > 0) {
          const r = 24 + (1 - o.activationPulse) * 86;
          ctx.save();
          ctx.strokeStyle = `rgba(184, 255, 246, ${o.activationPulse})`;
          ctx.lineWidth = 3 * o.activationPulse;
          ctx.beginPath();
          ctx.arc(centerX, o.y + o.height * 0.45, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Tapered monolith body with dramatic side shading
        const monoGrad = ctx.createLinearGradient(o.x, 0, o.x + o.width, 0);
        monoGrad.addColorStop(0, "#7c5b3e");
        monoGrad.addColorStop(0.45, colors.obeliskBody);
        monoGrad.addColorStop(1, "#2a1b12");
        ctx.fillStyle = monoGrad;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.height - 12);
        ctx.lineTo(o.x + 6, o.y + 24);
        ctx.lineTo(centerX, o.y);
        ctx.lineTo(o.x + o.width - 6, o.y + 24);
        ctx.lineTo(o.x + o.width, o.y + o.height - 12);
        ctx.closePath();
        ctx.fill();

        // Weathered grain clipped to obelisk silhouette
        if (this.stonePattern) {
          ctx.save();
          ctx.clip();
          ctx.fillStyle = this.stonePattern;
          ctx.fillRect(o.x, o.y, o.width, o.height);
          ctx.restore();
        }

        ctx.strokeStyle = o.nearby
          ? "rgba(82, 229, 212, 0.92)"
          : o.charged
            ? "rgba(229, 194, 123, 0.85)"
            : colors.sandstoneShadow;
        ctx.lineWidth = o.nearby ? 2.6 : 2;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.height - 12);
        ctx.lineTo(o.x + 6, o.y + 24);
        ctx.lineTo(centerX, o.y);
        ctx.lineTo(o.x + o.width - 6, o.y + 24);
        ctx.lineTo(o.x + o.width, o.y + o.height - 12);
        ctx.closePath();
        ctx.stroke();

        // Embedded mechanical bronze dial gear on plinth
        const gearY = o.y + o.height - 18;
        ctx.save();
        ctx.translate(centerX, gearY);
        ctx.rotate(o.gearAngle || 0);
        ctx.fillStyle = "#2b1f18";
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = o.charged ? colors.glyphGlow : colors.goldMuted;
        ctx.lineWidth = 1.6;
        for (let t = 0; t < 6; t += 1) {
          const a = (t * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
          ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
          ctx.stroke();
        }
        ctx.restore();

        // Mechanical lever handle projecting from the right side of the plinth
        const leverPivotX = o.x + o.width + 6;
        const leverPivotY = o.y + o.height - 10;
        const leverLen = 20;
        const leverTipX = leverPivotX + Math.sin(o.leverAngle || -0.45) * leverLen;
        const leverTipY = leverPivotY - Math.cos(o.leverAngle || -0.45) * leverLen;
        ctx.strokeStyle = colors.goldMuted;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(leverPivotX, leverPivotY);
        ctx.lineTo(leverTipX, leverTipY);
        ctx.stroke();
        ctx.fillStyle = o.charged ? colors.glyphGlow : colors.danger;
        ctx.beginPath();
        ctx.arc(leverTipX, leverTipY, 4, 0, Math.PI * 2);
        ctx.fill();

        // Pyramidion muted-gold cap inlay
        ctx.fillStyle = o.isGoal ? colors.goldBright : colors.obeliskTrim;
        ctx.globalAlpha = o.isGoal ? 0.85 : 0.45;
        ctx.beginPath();
        ctx.moveTo(o.x + 8, o.y + 24);
        ctx.lineTo(centerX, o.y + 3);
        ctx.lineTo(o.x + o.width - 8, o.y + 24);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        // Animated carved rune channel running vertically
        ctx.strokeStyle = o.isGoal
          ? `rgba(82, 229, 212, ${0.65 + pulse * 0.35})`
          : `rgba(207, 160, 85, ${0.28 + pulse * 0.25})`;
        ctx.lineWidth = o.isGoal ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.moveTo(centerX, o.y + 30);
        ctx.lineTo(centerX, o.y + o.height - 22);
        ctx.stroke();

        // Flowing animated glyph runes along the shaft
        ctx.font = "12px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const glyphCount = o.height > 125 ? 3 : 2;
        for (let g = 0; g < glyphCount; g += 1) {
          const gy = o.y + 48 + g * 28;
          const wave = 0.45 + 0.55 * Math.sin(phase * 3 - g * 1.2 + i);
          ctx.fillStyle = o.isGoal || o.charged
            ? `rgba(184, 255, 246, ${0.45 + wave * 0.55})`
            : `rgba(229, 194, 123, ${0.3 + wave * 0.5})`;
          ctx.fillText(symbols[(i + g * 2) % symbols.length], centerX, gy);
        }

        // Goal beacon label & rotating diamond crown
        if (o.isGoal) {
          const floatY = o.y - 24 + Math.sin(phase * 2.5) * 4;
          ctx.fillStyle = colors.glyphGlow;
          ctx.beginPath();
          ctx.moveTo(centerX, floatY - 9);
          ctx.lineTo(centerX + 7, floatY);
          ctx.lineTo(centerX, floatY + 9);
          ctx.lineTo(centerX - 7, floatY);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = "#b8fff6";
          ctx.font = "700 11px Segoe UI, sans-serif";
          ctx.fillText("GOAL", centerX, floatY - 18);
        }

        // Diegetic proximity prompt when player approaches obelisk
        if (o.nearby) {
          const promptY = o.isGoal ? o.y - 60 : o.y - 22;
          const label = o.charged ? "Activated ✓" : "[E] Activate";
          ctx.font = "700 11px Segoe UI, sans-serif";
          const tw = ctx.measureText(label).width;
          const bx = centerX - tw / 2 - 9;
          const by = promptY - 11;
          ctx.fillStyle = "rgba(18, 11, 7, 0.92)";
          ctx.fillRect(bx, by, tw + 18, 22);
          ctx.strokeStyle = o.charged ? colors.glyphGlow : colors.goldBright;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(bx, by, tw + 18, 22);
          ctx.fillStyle = o.charged ? "#b8fff6" : colors.goldBright;
          ctx.fillText(label, centerX, promptY + 1);
        }
      }
    }

    _drawTiltingBeams(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      for (let i = 0; i < state.tiltingBeams.length; i += 1) {
        const beam = state.tiltingBeams[i];

        // Grounded triangular stone fulcrum pedestal
        ctx.fillStyle = colors.sandstoneDark;
        ctx.beginPath();
        ctx.moveTo(beam.fulcrumX, beam.fulcrumY);
        ctx.lineTo(beam.fulcrumX - 28, beam.fulcrumY + 42);
        ctx.lineTo(beam.fulcrumX + 28, beam.fulcrumY + 42);
        ctx.closePath();
        ctx.fill();

        // Fulcrum highlight facet
        ctx.fillStyle = "rgba(201, 166, 121, 0.25)";
        ctx.beginPath();
        ctx.moveTo(beam.fulcrumX, beam.fulcrumY);
        ctx.lineTo(beam.fulcrumX - 26, beam.fulcrumY + 42);
        ctx.lineTo(beam.fulcrumX - 4, beam.fulcrumY + 42);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = colors.sandstoneShadow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(beam.fulcrumX, beam.fulcrumY);
        ctx.lineTo(beam.fulcrumX - 28, beam.fulcrumY + 42);
        ctx.lineTo(beam.fulcrumX + 28, beam.fulcrumY + 42);
        ctx.closePath();
        ctx.stroke();

        // Pivoting carved balance plank
        ctx.save();
        ctx.translate(beam.fulcrumX, beam.fulcrumY);
        ctx.rotate(beam.angle);

        const plankGrad = ctx.createLinearGradient(0, -beam.thickness / 2, 0, beam.thickness / 2);
        plankGrad.addColorStop(0, "#a87e52");
        plankGrad.addColorStop(0.55, "#6b492c");
        plankGrad.addColorStop(1, "#3b2514");
        ctx.fillStyle = plankGrad;
        ctx.fillRect(-beam.length / 2, -beam.thickness / 2, beam.length, beam.thickness);

        // High-visibility sandstone top strip
        ctx.fillStyle = colors.sandstoneLight;
        ctx.fillRect(-beam.length / 2, -beam.thickness / 2, beam.length, 3.5);

        // Brass end-caps with rivets
        ctx.fillStyle = colors.goldMuted;
        ctx.fillRect(-beam.length / 2, -beam.thickness / 2, 12, beam.thickness);
        ctx.fillRect(beam.length / 2 - 12, -beam.thickness / 2, 12, beam.thickness);

        // Subtle etched glyph dots along beam + unsafe edge warning glow
        const crystalUnsafe = state.crystalPayload && state.crystalPayload.unsafeWarning;
        ctx.fillStyle = crystalUnsafe
          ? `rgba(201, 91, 60, ${0.6 + state.platformTempo.beatPulse * 0.4})`
          : `rgba(82, 229, 212, ${0.4 + state.platformTempo.beatPulse * 0.45})`;
        ctx.fillRect(-beam.length * 0.28, -2, 10, 4);
        ctx.fillRect(beam.length * 0.28 - 10, -2, 10, 4);

        ctx.strokeStyle = crystalUnsafe ? colors.danger : colors.sandstoneShadow;
        ctx.lineWidth = crystalUnsafe ? 2.6 : 2;
        ctx.strokeRect(-beam.length / 2, -beam.thickness / 2, beam.length, beam.thickness);
        ctx.restore();

        // Bronze pivot seal
        ctx.fillStyle = colors.pendulumMetal;
        ctx.beginPath();
        ctx.arc(beam.fulcrumX, beam.fulcrumY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = colors.goldBright;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = colors.goldBright;
        ctx.beginPath();
        ctx.arc(beam.fulcrumX, beam.fulcrumY, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawMovingPlatforms(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      const pulse = state.platformTempo.beatPulse;

      for (let i = 0; i < state.movingPlatforms.length; i += 1) {
        const mp = state.movingPlatforms[i];
        const railY = mp.startY + mp.height / 2;

        // Etched rune guide rail
        ctx.strokeStyle = "rgba(82, 229, 212, 0.28)";
        ctx.setLineDash([7, 7]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mp.startX + 12, railY);
        ctx.lineTo(mp.endX + mp.width - 12, railY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Bronze rail end-anchors
        ctx.fillStyle = colors.goldDark;
        ctx.fillRect(mp.startX + 8, railY - 5, 5, 10);
        ctx.fillRect(mp.endX + mp.width - 13, railY - 5, 5, 10);

        // Spectral levitation underglow
        const under = ctx.createRadialGradient(
          mp.x + mp.width / 2,
          mp.y + mp.height + 2,
          4,
          mp.x + mp.width / 2,
          mp.y + mp.height + 6,
          mp.width * 0.55
        );
        under.addColorStop(0, `rgba(82, 229, 212, ${0.28 + pulse * 0.2})`);
        under.addColorStop(1, "rgba(82, 229, 212, 0)");
        ctx.fillStyle = under;
        ctx.fillRect(mp.x - 10, mp.y + mp.height - 2, mp.width + 20, 26);

        // Ancient relic slab body
        const grad = ctx.createLinearGradient(0, mp.y, 0, mp.y + mp.height);
        grad.addColorStop(0, "#7c6047");
        grad.addColorStop(1, "#2f2218");
        ctx.fillStyle = grad;
        ctx.fillRect(mp.x, mp.y, mp.width, mp.height);

        // High-contrast beige landing deck
        ctx.fillStyle = colors.sandstoneLight;
        ctx.fillRect(mp.x, mp.y, mp.width, 5);

        // Gold corner brackets
        ctx.fillStyle = colors.goldMuted;
        ctx.fillRect(mp.x, mp.y + 5, 8, mp.height - 5);
        ctx.fillRect(mp.x + mp.width - 8, mp.y + 5, 8, mp.height - 5);

        // Glowing cyan outline (safe) vs amber (near) vs coral (desynced)
        const syncState = mp.syncState || (mp.inSync !== false ? "synced" : "desynced");
        const platSynced = syncState === "synced";
        const platNear = syncState === "near";
        ctx.strokeStyle = platSynced
          ? `rgba(82, 229, 212, ${0.65 + pulse * 0.35})`
          : platNear
            ? `rgba(226, 162, 70, ${0.78 + pulse * 0.22})`
            : `rgba(201, 91, 60, ${0.85 + pulse * 0.15})`;
        ctx.lineWidth = platSynced ? 1.8 : 2.4;
        ctx.strokeRect(mp.x, mp.y, mp.width, mp.height);

        // Embedded cadence progress bar along bottom edge of platform
        ctx.fillStyle = "rgba(12, 8, 5, 0.7)";
        ctx.fillRect(mp.x + 10, mp.y + mp.height - 5, mp.width - 20, 3);
        ctx.fillStyle = platSynced ? colors.glyphGlow : platNear ? colors.goldBright : colors.danger;
        ctx.fillRect(mp.x + 10, mp.y + mp.height - 5, (mp.width - 20) * mp.progress, 3);

        ctx.fillStyle = platSynced
          ? `rgba(184, 255, 246, ${0.5 + pulse * 0.5})`
          : platNear
            ? `rgba(255, 212, 130, ${0.6 + pulse * 0.4})`
            : `rgba(255, 142, 107, ${0.7 + pulse * 0.3})`;
        ctx.beginPath();
        ctx.moveTo(mp.x + mp.width / 2, mp.y + mp.height / 2 - 4);
        ctx.lineTo(mp.x + mp.width / 2 + 6, mp.y + mp.height / 2 + 2);
        ctx.lineTo(mp.x + mp.width / 2, mp.y + mp.height / 2 + 7);
        ctx.lineTo(mp.x + mp.width / 2 - 6, mp.y + mp.height / 2 + 2);
        ctx.closePath();
        ctx.fill();

        // Compact cadence label above platform showing safe/unsafe state
        ctx.font = "700 9px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = platSynced ? "rgba(184, 255, 246, 0.85)" : platNear ? "#ffd282" : "#ff9b7d";
        const dir = mp.direction >= 0 ? "→" : "←";
        const tag = platSynced
          ? `SAFE • SYNC ${dir}`
          : platNear
            ? `NEAR • TUNE ${state.platformTempo.targetBpm} ${dir}`
            : `UNSAFE • TUNE ${state.platformTempo.targetBpm} ${dir}`;
        ctx.fillText(tag, mp.x + mp.width / 2, mp.y - 5);
      }
    }

    _drawMetronomeNodes(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      const phase = state.sandstone.ambientHeatPhase;

      for (let i = 0; i < state.metronomeNodes.length; i += 1) {
        const node = state.metronomeNodes[i];
        const isHovered = state.pointer.hoveredNodeId === node.id;
        const ringRadius = node.radius + 7 + node.pulse * 12;

        // Soft ambient radial glow
        const halo = ctx.createRadialGradient(node.x, node.y, 4, node.x, node.y, ringRadius + 18);
        halo.addColorStop(
          0,
          node.synced
            ? "rgba(82, 229, 212, 0.35)"
            : `rgba(207, 160, 85, ${0.14 + node.pulse * 0.16})`
        );
        halo.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(node.x, node.y, ringRadius + 18, 0, Math.PI * 2);
        ctx.fill();

        // Outer beat pulse ring
        ctx.strokeStyle = node.synced
          ? "rgba(82, 229, 212, 0.85)"
          : `rgba(214, 169, 92, ${0.32 + node.pulse * 0.55})`;
        ctx.lineWidth = node.synced ? 2.5 : 1.8;
        ctx.beginPath();
        ctx.arc(node.x, node.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating notched astrolabe ring
        ctx.save();
        ctx.translate(node.x, node.y);
        ctx.rotate(phase * (node.synced ? 0.9 : -0.45) + i);
        ctx.strokeStyle = node.synced ? colors.glyphGlow : colors.goldMuted;
        ctx.lineWidth = 1.6;
        for (let t = 0; t < 4; t += 1) {
          const a = (t * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * (node.radius + 2), Math.sin(a) * (node.radius + 2));
          ctx.lineTo(Math.cos(a) * (node.radius + 7), Math.sin(a) * (node.radius + 7));
          ctx.stroke();
        }
        ctx.restore();

        // Dark carved stone dial core
        ctx.fillStyle = node.synced ? "#143d39" : "#22160f";
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isHovered ? colors.glyphGlow : colors.goldBright;
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.stroke();

        // Inner rune sigil diamond
        ctx.fillStyle = node.synced ? "#b8fff6" : colors.sandstoneLight;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y - 8);
        ctx.lineTo(node.x + 8, node.y);
        ctx.lineTo(node.x, node.y + 8);
        ctx.lineTo(node.x - 8, node.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawPendulumMechanisms(ctx, state) {
      const colors = GM.CONFIG.COLORS;

      for (let i = 0; i < state.pendulumWeights.length; i += 1) {
        const pw = state.pendulumWeights[i];

        // Connected two-node metronome endpoints at the pendulum's swing extremes
        const leftNodeX = pw.pivotX + Math.sin(-pw.maxAngle) * pw.armLength;
        const leftNodeY = pw.pivotY + Math.cos(-pw.maxAngle) * pw.armLength;
        const rightNodeX = pw.pivotX + Math.sin(pw.maxAngle) * pw.armLength;
        const rightNodeY = pw.pivotY + Math.cos(pw.maxAngle) * pw.armLength;

        const atLeft = pw.angle < -pw.maxAngle * 0.78;
        const atRight = pw.angle > pw.maxAngle * 0.78;

        // Glowing swing-arc conduit connecting both metronome nodes
        ctx.strokeStyle = "rgba(82, 229, 212, 0.22)";
        ctx.setLineDash([5, 7]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
          pw.pivotX,
          pw.pivotY,
          pw.armLength,
          Math.PI / 2 - pw.maxAngle,
          Math.PI / 2 + pw.maxAngle
        );
        ctx.stroke();
        ctx.setLineDash([]);

        const drawEndpointNode = (nx, ny, active) => {
          ctx.fillStyle = active ? "#174843" : "#22160f";
          ctx.beginPath();
          ctx.arc(nx, ny, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = active ? colors.glyphGlow : colors.goldMuted;
          ctx.lineWidth = active ? 2.4 : 1.6;
          ctx.stroke();
          ctx.fillStyle = active ? "#b8fff6" : colors.goldBright;
          ctx.beginPath();
          ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
          ctx.fill();
        };
        drawEndpointNode(leftNodeX, leftNodeY, atLeft);
        drawEndpointNode(rightNodeX, rightNodeY, atRight);

        // Vertical ceiling suspension mount anchored to temple frame
        ctx.strokeStyle = "#362820";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(pw.pivotX, 0);
        ctx.lineTo(pw.pivotX, pw.pivotY);
        ctx.stroke();
        ctx.strokeStyle = "rgba(207, 160, 85, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pw.pivotX - 1.5, 0);
        ctx.lineTo(pw.pivotX - 1.5, pw.pivotY);
        ctx.stroke();

        // Top iron housing bracket
        ctx.fillStyle = colors.pendulumMetal;
        ctx.fillRect(pw.pivotX - 18, 0, 36, 10);
        ctx.fillStyle = colors.goldDark;
        ctx.fillRect(pw.pivotX - 14, 10, 28, 3);

        // Rotating bronze cogwheel behind pivot
        ctx.save();
        ctx.translate(pw.pivotX, pw.pivotY);
        ctx.rotate(pw.angle * 1.8);
        ctx.fillStyle = colors.pendulumIron;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = colors.goldMuted;
        ctx.lineWidth = 2;
        for (let t = 0; t < 8; t += 1) {
          const a = (t * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
          ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
          ctx.stroke();
        }
        ctx.restore();

        // Forged pendulum arm with riveted center rod
        ctx.strokeStyle = "#1d1612";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(pw.pivotX, pw.pivotY);
        ctx.lineTo(pw.bobX, pw.bobY);
        ctx.stroke();
        ctx.strokeStyle = "rgba(200, 155, 84, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pw.pivotX, pw.pivotY);
        ctx.lineTo(pw.bobX, pw.bobY);
        ctx.stroke();

        // Pivot cap
        ctx.fillStyle = colors.goldBright;
        ctx.beginPath();
        ctx.arc(pw.pivotX, pw.pivotY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Calibration tick marks along the pendulum arm showing valid slide range
        const { MIN_RATIO, MAX_RATIO } = GM.CONFIG.PENDULUM_WEIGHT;
        ctx.save();
        ctx.strokeStyle = "rgba(229, 194, 123, 0.42)";
        ctx.lineWidth = 1.2;
        for (let step = 0; step <= 4; step += 1) {
          const r = MIN_RATIO + (step / 4) * (MAX_RATIO - MIN_RATIO);
          const tx = pw.pivotX + Math.sin(pw.angle) * (pw.armLength * r);
          const ty = pw.pivotY + Math.cos(pw.angle) * (pw.armLength * r);
          const nx = Math.cos(pw.angle) * 6;
          const ny = -Math.sin(pw.angle) * 6;
          ctx.beginPath();
          ctx.moveTo(tx - nx, ty - ny);
          ctx.lineTo(tx + nx, ty + ny);
          ctx.stroke();
        }

        // Slide-driven movable metronome weight collar
        const ratio = pw.weightRatio || 0.7;
        const wx = pw.pivotX + Math.sin(pw.angle) * (pw.armLength * ratio);
        const wy = pw.pivotY + Math.cos(pw.angle) * (pw.armLength * ratio);
        ctx.translate(wx, wy);
        ctx.rotate(-pw.angle);

        ctx.fillStyle = pw.draggingWeight
          ? "#1e5953"
          : pw.hoveredWeight
            ? "#36281c"
            : "#2a1f16";
        ctx.strokeStyle = pw.draggingWeight || pw.hoveredWeight ? colors.glyphGlow : colors.goldBright;
        ctx.lineWidth = pw.draggingWeight ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.roundRect(-14, -8, 28, 16, 4);
        ctx.fill();
        ctx.stroke();

        // Center indicator jewel on sliding weight
        ctx.fillStyle = pw.draggingWeight || pw.hoveredWeight ? "#b8fff6" : colors.goldBright;
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Diegetic numerical feedback while dragging or hovering weight
        if (pw.draggingWeight || pw.hoveredWeight) {
          const intervalMs = Math.round(state.platformTempo.beatDuration * 1000);
          const label = `${Math.round(ratio * 100)}% • ${intervalMs}ms`;
          ctx.font = "700 10px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = "rgba(16, 10, 6, 0.9)";
          ctx.fillRect(wx - tw / 2 - 6, wy - 28, tw + 12, 16);
          ctx.strokeStyle = colors.glyphGlow;
          ctx.lineWidth = 1;
          ctx.strokeRect(wx - tw / 2 - 6, wy - 28, tw + 12, 16);
          ctx.fillStyle = "#b8fff6";
          ctx.fillText(label, wx, wy - 17);
        }

        // Heavy carved pendulum weight bob
        const bobGrad = ctx.createRadialGradient(
          pw.bobX - 6,
          pw.bobY - 6,
          4,
          pw.bobX,
          pw.bobY,
          pw.bobRadius
        );
        bobGrad.addColorStop(0, "#5a4638");
        bobGrad.addColorStop(0.65, "#261d18");
        bobGrad.addColorStop(1, "#120c08");
        ctx.fillStyle = bobGrad;
        ctx.beginPath();
        ctx.arc(pw.bobX, pw.bobY, pw.bobRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = colors.goldMuted;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner concentric warning ring & glowing ember eye
        ctx.strokeStyle = "rgba(201, 91, 60, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pw.bobX, pw.bobY, pw.bobRadius * 0.58, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = colors.danger;
        ctx.beginPath();
        ctx.arc(pw.bobX, pw.bobY, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawCrystalPayload(ctx, state) {
      const c = state.crystalPayload;
      const colors = GM.CONFIG.COLORS;
      const phase = state.sandstone.ambientHeatPhase;
      const bobOffset = Math.sin(c.bobPhase) * 5;
      const cx = c.x;
      const cy = c.y + bobOffset;

      // Ground light reflection pool beneath floating crystal
      const pool = ctx.createRadialGradient(cx, c.y + 30, 3, cx, c.y + 30, 48);
      pool.addColorStop(0, "rgba(82, 229, 212, 0.34)");
      pool.addColorStop(1, "rgba(82, 229, 212, 0)");
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.ellipse(cx, c.y + 30, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Luminous outer aura (shifts to coral warning when crystal approaches beam edge)
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, c.radius * 2.8);
      if (c.unsafeWarning || c.falling) {
        aura.addColorStop(0, "rgba(255, 164, 130, 0.72)");
        aura.addColorStop(0.45, "rgba(201, 91, 60, 0.35)");
        aura.addColorStop(1, "rgba(201, 91, 60, 0)");
      } else {
        aura.addColorStop(0, "rgba(184, 255, 246, 0.65)");
        aura.addColorStop(0.45, "rgba(82, 229, 212, 0.25)");
        aura.addColorStop(1, "rgba(82, 229, 212, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, c.radius * 2.8, 0, Math.PI * 2);
      ctx.fill();

      if (c.unsafeWarning && !c.falling) {
        ctx.font = "700 10px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ff9b7d";
        ctx.fillText("UNSTABLE!", cx, cy - c.radius - 10);
      }

      // Orbiting rune shards
      for (let i = 0; i < 3; i += 1) {
        const angle = phase * 2.1 + (i * Math.PI * 2) / 3;
        const sx = cx + Math.cos(angle) * (c.radius + 11);
        const sy = cy + Math.sin(angle) * 8;
        ctx.fillStyle = "#b8fff6";
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Faceted crystal body (dark edge + bright core for maximum clarity)
      ctx.fillStyle = colors.crystalEdge;
      ctx.beginPath();
      ctx.moveTo(cx, cy - c.radius - 2);
      ctx.lineTo(cx + c.radius * 0.82, cy);
      ctx.lineTo(cx, cy + c.radius + 2);
      ctx.lineTo(cx - c.radius * 0.82, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colors.crystalMid;
      ctx.beginPath();
      ctx.moveTo(cx, cy - c.radius);
      ctx.lineTo(cx + c.radius * 0.2, cy);
      ctx.lineTo(cx, cy + c.radius);
      ctx.lineTo(cx - c.radius * 0.72, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colors.crystalCore;
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy - c.radius * 0.7);
      ctx.lineTo(cx + 4, cy - c.radius * 0.08);
      ctx.lineTo(cx - 2, cy + c.radius * 0.55);
      ctx.lineTo(cx - 7, cy - c.radius * 0.08);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#d9fffb";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - c.radius - 2);
      ctx.lineTo(cx + c.radius * 0.82, cy);
      ctx.lineTo(cx, cy + c.radius + 2);
      ctx.lineTo(cx - c.radius * 0.82, cy);
      ctx.closePath();
      ctx.stroke();
    }

    _drawPlayers(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      const phase = state.sandstone.ambientHeatPhase;

      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        const centerX = p.x + p.width / 2;
        const animT = p.animTime || phase;
        const isRunning = p.animState === "run";
        const isJumping = p.animState === "jump";
        const isInteracting = p.animState === "interact" && p.interactTimer > 0;

        // Idle breathe / run bob offset
        const bobY = isRunning
          ? Math.abs(Math.sin(animT * 14)) * -3.5
          : isJumping
            ? -2
            : Math.sin(animT * 3.2) * 1.6;
        const lean = isRunning ? p.facing * 2.5 : 0;

        // Interaction energy tether arc from raised hand to obelisk
        if (isInteracting && p.interactTargetX !== null) {
          const handX = centerX + p.facing * 18;
          const handY = p.y + 24 + bobY;
          const alpha = Math.min(1, p.interactTimer / 0.45);
          ctx.save();
          ctx.strokeStyle = `rgba(82, 229, 212, ${alpha * 0.9})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(handX, handY);
          ctx.quadraticCurveTo(
            (handX + p.interactTargetX) / 2,
            Math.min(handY, p.interactTargetY) - 24,
            p.interactTargetX,
            p.interactTargetY
          );
          ctx.stroke();
          ctx.fillStyle = `rgba(184, 255, 246, ${alpha})`;
          ctx.beginPath();
          ctx.arc(handX, handY, 6 + (1 - alpha) * 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Subtle rim aura so player never melts into dark temple corners
        const rim = ctx.createRadialGradient(centerX, p.y + 22 + bobY, 4, centerX, p.y + 26 + bobY, 40);
        rim.addColorStop(0, isInteracting ? "rgba(82, 229, 212, 0.34)" : "rgba(229, 194, 123, 0.22)");
        rim.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = rim;
        ctx.beginPath();
        ctx.arc(centerX, p.y + 26 + bobY, 40, 0, Math.PI * 2);
        ctx.fill();

        // Ground shadow
        ctx.fillStyle = "rgba(8, 4, 2, 0.55)";
        ctx.beginPath();
        ctx.ellipse(centerX, p.y + p.height + 2, p.width * (isJumping ? 0.44 : 0.62), 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Animated boots / stride
        const stride = isRunning ? Math.sin(animT * 14) * 6 : isJumping ? 4 : 0;
        ctx.fillStyle = "#16110e";
        ctx.fillRect(centerX - 8 + stride * 0.6, p.y + p.height - 6, 6, 6);
        ctx.fillRect(centerX + 2 - stride * 0.6, p.y + p.height - 6, 6, 6);

        // Tattered cloak body
        ctx.fillStyle = colors.playerCloak;
        ctx.beginPath();
        ctx.moveTo(p.x + 4 + lean, p.y + 20 + bobY);
        ctx.lineTo(p.x + p.width - 4 + lean, p.y + 20 + bobY);
        ctx.lineTo(p.x + p.width + (isRunning ? -p.facing * 4 : 0), p.y + p.height - 3);
        ctx.lineTo(p.x + p.width - 8, p.y + p.height - 6);
        ctx.lineTo(centerX, p.y + p.height - 2);
        ctx.lineTo(p.x + 8, p.y + p.height - 7);
        ctx.lineTo(p.x + (isRunning ? -p.facing * 4 : 0), p.y + p.height - 3);
        ctx.closePath();
        ctx.fill();

        // Subtle side highlight for crisp silhouette
        ctx.fillStyle = colors.playerCloakLight;
        ctx.fillRect(p.x + 6 + lean, p.y + 22 + bobY, 6, p.height - 30);

        // Outstretched arm during interaction
        if (isInteracting) {
          ctx.strokeStyle = colors.playerScarf;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(centerX + p.facing * 6, p.y + 28 + bobY);
          ctx.lineTo(centerX + p.facing * 18, p.y + 24 + bobY);
          ctx.stroke();
        }

        // Hooded head
        ctx.fillStyle = "#16242b";
        ctx.beginPath();
        ctx.arc(centerX + lean, p.y + 14 + bobY, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(229, 194, 123, 0.45)";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Eerie glowing visor eyes
        ctx.fillStyle = colors.glyphGlow;
        ctx.fillRect(centerX + lean + (p.facing > 0 ? 2 : -8), p.y + 11 + bobY, 6, 3.5);

        // Muted gold desert mantle & flowing scarf
        ctx.fillStyle = colors.playerScarf;
        ctx.fillRect(p.x + 2 + lean, p.y + 20 + bobY, p.width - 4, 6);
        const scarfDir = -p.facing;
        const flutter = Math.sin(animT * (isRunning ? 12 : 5.2)) * (isRunning ? 6 : 3.5);
        ctx.beginPath();
        ctx.moveTo(centerX + lean + scarfDir * 10, p.y + 22 + bobY);
        ctx.lineTo(centerX + lean + scarfDir * (isRunning ? 34 : 28), p.y + 28 + bobY + flutter);
        ctx.lineTo(centerX + lean + scarfDir * 12, p.y + 30 + bobY);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawFogBanks(ctx, state, targetLayer) {
      const banks = state.sandstone.fogBanks;
      for (let i = 0; i < banks.length; i += 1) {
        const f = banks[i];
        if (f.layer !== targetLayer) continue;

        const cx = f.x + f.width / 2;
        const cy = f.y + f.height / 2;
        const grad = ctx.createRadialGradient(cx, cy, f.height * 0.1, cx, cy, f.width * 0.52);
        grad.addColorStop(
          0,
          targetLayer === "front"
            ? `rgba(196, 152, 102, ${f.alpha})`
            : `rgba(148, 108, 72, ${f.alpha})`
        );
        grad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(f.x, f.y, f.width, f.height);
      }
    }

    _drawWindParticles(ctx, state, depth) {
      const wind = state.desertWinds;
      if (depth === "back" && wind.enabled !== false && Array.isArray(wind.zones)) {
        const dir = wind.direction >= 0 ? 1 : -1;
        const alphaBase = wind.gustActive ? 0.19 : wind.warningActive ? 0.13 : 0.08;
        ctx.save();
        for (let z = 0; z < wind.zones.length; z += 1) {
          const zone = wind.zones[z];
          const grad = ctx.createLinearGradient(zone.x, 0, zone.x + zone.width, 0);
          grad.addColorStop(0, "rgba(218, 168, 108, 0)");
          grad.addColorStop(0.5, `rgba(218, 168, 108, ${alphaBase})`);
          grad.addColorStop(1, "rgba(218, 168, 108, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(zone.x, zone.y, zone.width, zone.height);

          // Visible wind direction streaks & arrows
          ctx.strokeStyle = wind.gustActive
            ? "rgba(255, 198, 128, 0.55)"
            : "rgba(229, 194, 123, 0.28)";
          ctx.lineWidth = 1.5;
          for (let r = 0; r < 4; r += 1) {
            const ry = zone.y + 70 + r * 98;
            const cx = zone.x + zone.width / 2;
            ctx.beginPath();
            ctx.moveTo(cx - dir * 32, ry);
            ctx.lineTo(cx + dir * 32, ry);
            ctx.lineTo(cx + dir * 22, ry - 6);
            ctx.moveTo(cx + dir * 32, ry);
            ctx.lineTo(cx + dir * 22, ry + 6);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      const particles = wind.particles;
      const stretch = 1 + Math.abs(wind.currentStrength) * 0.09;
      ctx.fillStyle = GM.CONFIG.COLORS.windParticle;

      for (let i = 0; i < particles.length; i += 1) {
        const pt = particles[i];
        if (pt.depth !== depth) continue;
        ctx.globalAlpha = depth === "front" ? pt.alpha * 1.1 : pt.alpha * 0.65;
        ctx.fillRect(pt.x, pt.y, pt.size * stretch, pt.size * 0.55);
      }
      ctx.globalAlpha = 1;
    }

    _drawCinematicLighting(ctx, state, w, h) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      // Soft crystal bounce light
      const c = state.crystalPayload;
      const cGlow = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 92);
      cGlow.addColorStop(0, "rgba(82, 229, 212, 0.12)");
      cGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = cGlow;
      ctx.fillRect(c.x - 92, c.y - 92, 184, 184);

      // Subtle goal obelisk glow
      for (let i = 0; i < state.obelisks.length; i += 1) {
        const o = state.obelisks[i];
        if (!o.isGoal) continue;
        const gx = o.x + o.width / 2;
        const gy = o.y + 40;
        const gGlow = ctx.createRadialGradient(gx, gy, 8, gx, gy, 130);
        gGlow.addColorStop(0, "rgba(82, 229, 212, 0.14)");
        gGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = gGlow;
        ctx.fillRect(gx - 130, gy - 130, 260, 260);
      }

      // Soft visual flash when synchronization state changes (teal = synced, coral = desynced)
      if (state.platformTempo.syncFlash > 0) {
        const isGood = state.platformTempo.syncState === "synced";
        ctx.save();
        ctx.fillStyle = isGood
          ? `rgba(82, 229, 212, ${state.platformTempo.syncFlash * 0.14})`
          : `rgba(201, 91, 60, ${state.platformTempo.syncFlash * 0.14})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Faint warm bottom haze lift to preserve chasm contrast
      const lift = ctx.createLinearGradient(0, h - 180, 0, h);
      lift.addColorStop(0, "rgba(0, 0, 0, 0)");
      lift.addColorStop(1, "rgba(110, 72, 38, 0.06)");
      ctx.fillStyle = lift;
      ctx.fillRect(0, h - 180, w, 180);

      ctx.restore();
    }

    _drawVignette(ctx, w, h) {
      const vig = ctx.createRadialGradient(
        w / 2,
        h * 0.48,
        w * 0.28,
        w / 2,
        h / 2,
        w * 0.68
      );
      vig.addColorStop(0, "rgba(0, 0, 0, 0)");
      vig.addColorStop(0.7, "rgba(12, 7, 4, 0.22)");
      vig.addColorStop(1, "rgba(6, 3, 2, 0.62)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    _drawTempoBar(ctx, state, w) {
      const barW = 244;
      const barH = 8;
      const x = (w - barW) / 2;
      const y = 20;

      ctx.fillStyle = "rgba(14, 9, 6, 0.85)";
      ctx.fillRect(x - 5, y - 5, barW + 10, barH + 10);
      ctx.strokeStyle = "rgba(182, 136, 66, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 5, y - 5, barW + 10, barH + 10);

      const winW = barW * state.platformTempo.windowHalfWidth * 2;
      ctx.fillStyle = "rgba(82, 229, 212, 0.28)";
      ctx.fillRect(x + (barW - winW) / 2, y, winW, barH);

      const needleX = x + state.platformTempo.beatPhase * barW;
      ctx.fillStyle = state.platformTempo.inBeatWindow
        ? GM.CONFIG.COLORS.glyphGlow
        : GM.CONFIG.COLORS.goldBright;
      ctx.fillRect(needleX - 3, y - 3, 6, barH + 6);
    }

    _drawTutorialCallout(ctx, state) {
      if (state.status !== GM.CONFIG.GAME_STATES.PLAYING) {
        return;
      }

      // Level 2 high-pressure combined hazard cue
      if (state.levelProgression.currentLevel === 1 && (state.desertWinds.gustActive || state.desertWinds.warningActive || state.platformTempo.syncState === "desynced")) {
        const dir = state.desertWinds.direction > 0 ? "→" : "←";
        const msg = state.desertWinds.gustActive
          ? `GUST ${dir} • TUNE ${state.platformTempo.targetBpm} BPM • BALANCE [J/L]`
          : state.desertWinds.warningActive
            ? `WIND SHIFT INCOMING ${dir} • HOLD CRYSTAL CENTER`
            : `DESYNCED! SLIDE WEIGHT TO ${state.platformTempo.targetBpm} BPM`;
        ctx.save();
        ctx.font = "700 11px Segoe UI, sans-serif";
        const tw = ctx.measureText(msg).width;
        const bx = this.logicalWidth / 2 - tw / 2 - 12;
        const by = 42;
        ctx.fillStyle = "rgba(28, 12, 8, 0.9)";
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 24, 22, 6);
        ctx.fill();
        ctx.strokeStyle = state.desertWinds.gustActive ? GM.CONFIG.COLORS.danger : GM.CONFIG.COLORS.goldBright;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = state.desertWinds.gustActive ? "#ffd3c4" : "#f7d594";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(msg, this.logicalWidth / 2, by + 11.5);
        ctx.restore();
        return;
      }

      const tut = state.tutorial;
      if (!tut || !tut.active || tut.completed) {
        return;
      }
      const step = tut.steps[tut.stepIndex];
      if (!step) return;

      // Anchor instruction near the relevant gameplay object
      let ax = 640;
      let ay = 92;
      if (step.id === "obelisk" && state.obelisks[0]) {
        ax = state.obelisks[0].x + state.obelisks[0].width / 2 + 78;
        ay = state.obelisks[0].y - 18;
      } else if (step.id === "node" && state.metronomeNodes[0]) {
        ax = state.metronomeNodes[0].x;
        ay = state.metronomeNodes[0].y - 52;
      } else if (step.id === "weight" && state.pendulumWeights[0]) {
        ax = state.pendulumWeights[0].pivotX;
        ay = state.pendulumWeights[0].pivotY + 92;
      } else if (step.id === "cadence" && state.movingPlatforms[0]) {
        ax = state.movingPlatforms[0].x + state.movingPlatforms[0].width / 2;
        ay = state.movingPlatforms[0].y - 34;
      } else if (step.id === "balance" && state.crystalPayload) {
        ax = state.crystalPayload.x;
        ay = state.crystalPayload.y - 46;
      }

      const label = `STEP ${tut.stepIndex + 1}/${tut.steps.length}: ${step.text}`;
      ctx.save();
      ctx.font = "700 11px Segoe UI, sans-serif";
      const tw = ctx.measureText(label).width;
      const bw = tw + 20;
      const bh = 24;
      const bx = Math.max(48, Math.min(this.logicalWidth - 48 - bw, ax - bw / 2));
      const by = Math.max(36, Math.min(this.logicalHeight - 40 - bh, ay - bh / 2));

      ctx.fillStyle = "rgba(18, 11, 7, 0.92)";
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 6);
      ctx.fill();
      ctx.strokeStyle = GM.CONFIG.COLORS.glyphGlow;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = "#c9fff7";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(label, bx + 10, by + bh / 2 + 0.5);
      ctx.restore();
    }

    _drawPointerFeedback(ctx, state) {
      if (state.pointer.clickPulse <= 0 || state.pointer.lastClickX === null) {
        return;
      }
      const p = state.pointer.clickPulse;
      ctx.strokeStyle = `rgba(82, 229, 212, ${p})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.pointer.lastClickX, state.pointer.lastClickY, 8 + (1 - p) * 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    _drawDesertGroundStrata(ctx, state, w, h) {
      // Sunken chasm desert sand floor visible beneath ledges & tilting beam
      const sandGrad = ctx.createLinearGradient(0, 622, 0, h);
      sandGrad.addColorStop(0, "rgba(62, 39, 24, 0.35)");
      sandGrad.addColorStop(0.42, "#593822");
      sandGrad.addColorStop(1, "#2a190f");
      ctx.fillStyle = sandGrad;
      ctx.fillRect(0, 622, w, h - 622);

      // Subtle rolling desert floor crest & fallen rubble silhouettes
      ctx.fillStyle = "#3a2416";
      const rubble = [
        { x: 540, y: 652, rw: 44, rh: 24 },
        { x: 598, y: 668, rw: 26, rh: 16 },
        { x: 742, y: 656, rw: 50, rh: 22 },
        { x: 468, y: 672, rw: 34, rh: 18 },
        { x: 896, y: 666, rw: 38, rh: 20 }
      ];
      for (let i = 0; i < rubble.length; i += 1) {
        const rb = rubble[i];
        ctx.fillRect(rb.x, rb.y, rb.rw, rb.rh);
        ctx.fillStyle = "rgba(218, 178, 124, 0.12)";
        ctx.fillRect(rb.x, rb.y, rb.rw, 3);
        ctx.fillStyle = "#3a2416";
      }

      // Faint chasm warning depth haze
      const chasmMist = ctx.createLinearGradient(0, 608, 0, 668);
      chasmMist.addColorStop(0, "rgba(18, 11, 7, 0)");
      chasmMist.addColorStop(1, "rgba(18, 11, 7, 0.5)");
      ctx.fillStyle = chasmMist;
      ctx.fillRect(0, 608, w, 60);
    }

    _drawMechanicalStructures(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      const phase = state.sandstone.ambientHeatPhase;

      ctx.save();
      for (let i = 0; i < state.pendulumWeights.length; i += 1) {
        const pw = state.pendulumWeights[i];

        // Vertical flanking iron guide rails & truss crossbars
        ctx.strokeStyle = "rgba(74, 54, 38, 0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pw.pivotX - 30, 20);
        ctx.lineTo(pw.pivotX - 30, pw.pivotY - 12);
        ctx.moveTo(pw.pivotX + 30, 20);
        ctx.lineTo(pw.pivotX + 30, pw.pivotY - 12);
        ctx.stroke();

        // Background interlocking bronze clockwork gear pair
        const gears = [
          { gx: pw.pivotX - 28, gy: 58, r: 22, teeth: 10, dir: 1 },
          { gx: pw.pivotX + 26, gy: 72, r: 16, teeth: 8, dir: -1.25 }
        ];
        for (let g = 0; g < gears.length; g += 1) {
          const gr = gears[g];
          ctx.save();
          ctx.translate(gr.gx, gr.gy);
          ctx.rotate(phase * 0.45 * gr.dir + pw.angle * 0.6 * gr.dir);
          ctx.fillStyle = "rgba(44, 31, 22, 0.78)";
          ctx.beginPath();
          ctx.arc(0, 0, gr.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(182, 136, 66, 0.45)";
          ctx.lineWidth = 3;
          for (let t = 0; t < gr.teeth; t += 1) {
            const a = (t * Math.PI * 2) / gr.teeth;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (gr.r - 2), Math.sin(a) * (gr.r - 2));
            ctx.lineTo(Math.cos(a) * (gr.r + 5), Math.sin(a) * (gr.r + 5));
            ctx.stroke();
          }
          ctx.fillStyle = colors.sandstoneShadow;
          ctx.beginPath();
          ctx.arc(0, 0, gr.r * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    _drawMetronomeNetwork(ctx, state) {
      const nodes = state.metronomeNodes;
      if (nodes.length === 0) return;

      const goal = state.obelisks.find((o) => o.isGoal);
      const chain = nodes.map((n) => ({ x: n.x, y: n.y, synced: n.synced }));
      if (goal) {
        chain.push({ x: goal.x + goal.width / 2, y: goal.y + 54, synced: false });
      }

      const phase = state.platformTempo.beatPhase;
      ctx.save();
      for (let i = 0; i < chain.length - 1; i += 1) {
        const a = chain[i];
        const b = chain[i + 1];
        const activeLink = a.synced;

        ctx.strokeStyle = activeLink
          ? "rgba(82, 229, 212, 0.36)"
          : "rgba(207, 160, 85, 0.14)";
        ctx.lineWidth = activeLink ? 2 : 1.4;
        ctx.setLineDash([5, 8]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Travelling rhythm pulse bead along the network conduit
        const t = (phase + i * 0.33) % 1;
        const px = a.x + (b.x - a.x) * t;
        const py = a.y + (b.y - a.y) * t;
        ctx.fillStyle = activeLink
          ? "rgba(184, 255, 246, 0.78)"
          : "rgba(229, 194, 123, 0.38)";
        ctx.beginPath();
        ctx.arc(px, py, activeLink ? 3.5 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawCrystalRoute(ctx, state) {
      const blocks = state.sandstone.groundBlocks;
      const pulse = 0.25 + state.platformTempo.beatPulse * 0.32;

      ctx.save();
      ctx.strokeStyle = `rgba(82, 229, 212, ${pulse})`;
      ctx.lineWidth = 1.8;
      for (let i = 0; i < blocks.length; i += 1) {
        const b = blocks[i];
        if (b.width < 110) continue;
        // Subtle directional chevron etched near top edge guiding right toward the Goal Obelisk
        const cx = b.x + b.width * 0.5;
        const cy = b.y + 4;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 11);
        ctx.lineTo(cx, cy - 6);
        ctx.lineTo(cx - 6, cy - 1);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawCrystalAltar(ctx, state) {
      const c = state.crystalPayload;
      const colors = GM.CONFIG.COLORS;
      const floorY = c.homeY + 34;

      // Grounded sandstone relic cradle beneath crystal start point
      ctx.fillStyle = colors.sandstoneDark;
      ctx.fillRect(c.homeX - 24, floorY - 8, 48, 8);
      ctx.fillStyle = colors.sandstoneBeige;
      ctx.fillRect(c.homeX - 24, floorY - 8, 48, 2);
      ctx.fillStyle = colors.goldMuted;
      ctx.fillRect(c.homeX - 18, floorY - 12, 36, 4);

      // Bronze cradle prongs curving softly up toward crystal
      ctx.strokeStyle = colors.goldBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.homeX - 14, floorY - 12);
      ctx.lineTo(c.homeX - 18, floorY - 22);
      ctx.moveTo(c.homeX + 14, floorY - 12);
      ctx.lineTo(c.homeX + 18, floorY - 22);
      ctx.stroke();
    }

    _drawCourtWallsAndArch(ctx, state, w, h) {
      const colors = GM.CONFIG.COLORS;
      const bounds = state.sandstone.bounds || { left: 38, right: w - 38, top: 24, bottom: h };
      const leftW = bounds.left;
      const rightX = bounds.right;
      const rightW = w - rightX;
      const phase = state.sandstone.ambientHeatPhase;

      // Left & right carved boundary sandstone walls
      const drawSideWall = (x, width, isLeft) => {
        const grad = ctx.createLinearGradient(x, 0, x + width, 0);
        if (isLeft) {
          grad.addColorStop(0, "#190f09");
          grad.addColorStop(0.75, "#4f341f");
          grad.addColorStop(1, "#825d3b");
        } else {
          grad.addColorStop(0, "#825d3b");
          grad.addColorStop(0.25, "#4f341f");
          grad.addColorStop(1, "#190f09");
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, 0, width, h);

        if (this.stonePattern) {
          ctx.fillStyle = this.stonePattern;
          ctx.fillRect(x, 0, width, h);
        }

        // Masonry horizontal courses
        ctx.strokeStyle = "rgba(18, 10, 5, 0.58)";
        ctx.lineWidth = 1.5;
        for (let y = 44; y < h; y += 44) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + width, y);
          ctx.stroke();
        }

        // Inner bevel rim highlighting collision boundary cleanly
        const rimX = isLeft ? x + width - 3 : x;
        ctx.fillStyle = colors.goldMuted;
        ctx.fillRect(rimX, 0, 3, h);

        // Mounted flickering temple brazier sconce
        const sconceX = isLeft ? x + width : x;
        const sconceY = 300;
        const dir = isLeft ? 1 : -1;
        const flicker = 0.85 + Math.sin(phase * 8.5 + (isLeft ? 0 : 2)) * 0.15;

        const fireGlow = ctx.createRadialGradient(
          sconceX + dir * 10,
          sconceY - 6,
          2,
          sconceX + dir * 10,
          sconceY - 6,
          64 * flicker
        );
        fireGlow.addColorStop(0, "rgba(255, 198, 102, 0.42)");
        fireGlow.addColorStop(0.45, "rgba(209, 118, 44, 0.16)");
        fireGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = fireGlow;
        ctx.beginPath();
        ctx.arc(sconceX + dir * 10, sconceY - 6, 64 * flicker, 0, Math.PI * 2);
        ctx.fill();

        // Iron sconce bracket & flame tip
        ctx.fillStyle = colors.pendulumMetal;
        ctx.fillRect(isLeft ? sconceX : sconceX - 14, sconceY, 14, 5);
        ctx.fillStyle = "#ffcb6b";
        ctx.beginPath();
        ctx.moveTo(sconceX + dir * 4, sconceY);
        ctx.lineTo(sconceX + dir * 9, sconceY - 12 * flicker);
        ctx.lineTo(sconceX + dir * 13, sconceY);
        ctx.closePath();
        ctx.fill();
      };

      drawSideWall(0, leftW, true);
      drawSideWall(rightX, rightW, false);

      // Massive overhead temple stone lintel / ceiling collision beam
      const topGrad = ctx.createLinearGradient(0, 0, 0, bounds.top);
      topGrad.addColorStop(0, "#140c08");
      topGrad.addColorStop(0.7, "#3a2517");
      topGrad.addColorStop(1, "#6b4a2e");
      ctx.fillStyle = topGrad;
      ctx.fillRect(0, 0, w, bounds.top);
      ctx.fillStyle = colors.goldMuted;
      ctx.fillRect(leftW, bounds.top - 2, rightX - leftW, 2);
    }

    _drawDebugOverlay(ctx, state) {
      ctx.save();
      const bounds = state.sandstone.bounds || { left: 38, right: this.logicalWidth - 38, top: 24, bottom: this.logicalHeight };

      // Outer court collision bounds (amber dashed)
      ctx.strokeStyle = "rgba(236, 208, 140, 0.85)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
      ctx.setLineDash([]);

      // Static sandstone ground & floating platform collision boxes
      ctx.strokeStyle = "rgba(82, 229, 212, 0.55)";
      for (let i = 0; i < state.sandstone.groundBlocks.length; i += 1) {
        const b = state.sandstone.groundBlocks[i];
        ctx.strokeRect(b.x, b.y, b.width, b.height);
      }

      // Moving platforms
      ctx.strokeStyle = "rgba(120, 255, 240, 0.9)";
      for (let i = 0; i < state.movingPlatforms.length; i += 1) {
        const mp = state.movingPlatforms[i];
        ctx.strokeRect(mp.x, mp.y, mp.width, mp.height);
      }

      // Tilting beam top surface line
      ctx.strokeStyle = "rgba(229, 194, 123, 0.95)";
      ctx.lineWidth = 2;
      for (let i = 0; i < state.tiltingBeams.length; i += 1) {
        const ep = GM.Collision.getTiltedBeamEndpoints(state.tiltingBeams[i]);
        ctx.beginPath();
        ctx.moveTo(ep.leftX, ep.leftY - state.tiltingBeams[i].thickness / 2);
        ctx.lineTo(ep.rightX, ep.rightY - state.tiltingBeams[i].thickness / 2);
        ctx.stroke();
      }

      // Crystal hit circle
      ctx.strokeStyle = "rgba(82, 229, 212, 0.9)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(state.crystalPayload.x, state.crystalPayload.y, state.crystalPayload.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Player bounding box
      ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        ctx.strokeRect(p.x, p.y, p.width, p.height);
      }

      // Pendulum bob hit circle
      ctx.strokeStyle = "rgba(201, 91, 60, 0.95)";
      for (let i = 0; i < state.pendulumWeights.length; i += 1) {
        const pw = state.pendulumWeights[i];
        ctx.beginPath();
        ctx.arc(pw.bobX, pw.bobY, pw.bobRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = "rgba(14, 9, 6, 0.88)";
      ctx.fillRect(50, 34, 300, 96);
      ctx.strokeStyle = "rgba(207, 160, 85, 0.7)";
      ctx.strokeRect(50, 34, 300, 96);

      ctx.fillStyle = "#e9d7bc";
      ctx.font = "12px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`FPS: ${state.debug.fps}  dt: ${state.debug.lastDt.toFixed(3)}s`, 60, 54);
      ctx.fillText(
        `Player Ground: ${state.collisions.playerGrounded}  Plat: ${state.collisions.onPlatformId || "-"}  Beam: ${state.collisions.onBeamId || "-"}`,
        60,
        72
      );
      ctx.fillText(
        `Beat: ${state.platformTempo.currentBeat}  Wind: ${state.desertWinds.currentStrength.toFixed(1)}  HitPendulum: ${state.collisions.hitPendulum}`,
        60,
        90
      );
      ctx.fillText(
        `Bounds: [${bounds.left}, ${bounds.right}]  Mouse: (${Math.round(state.pointer.x)}, ${Math.round(state.pointer.y)})`,
        60,
        108
      );
      ctx.restore();
    }
  }

  GM.Renderer = Renderer;
})(window);
