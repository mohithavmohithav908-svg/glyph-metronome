(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.logicalWidth = GM.CONFIG.LOGICAL_WIDTH;
      this.logicalHeight = GM.CONFIG.LOGICAL_HEIGHT;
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

      this._drawSky(ctx, state, w, h);
      this._drawDunes(ctx, state, w, h);
      this._drawBackgroundPillars(ctx, state);
      this._drawGroundBlocks(ctx, state);
      this._drawObelisks(ctx, state);
      this._drawTiltingBeams(ctx, state);
      this._drawMovingPlatforms(ctx, state);
      this._drawMetronomeNodes(ctx, state);
      this._drawPendulumWeights(ctx, state);
      this._drawCrystalPayload(ctx, state);
      this._drawPlayers(ctx, state);
      this._drawWindParticles(ctx, state);
      this._drawTempoBar(ctx, state, w);
      this._drawPointerFeedback(ctx, state);

      if (state.debug.showHitboxes) {
        this._drawDebugOverlay(ctx, state);
      }
    }

    _drawSky(ctx, state, w, h) {
      const isDusk = state.sandstone.skyVariant === "dusk";
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (isDusk) {
        grad.addColorStop(0, "#1f1520");
        grad.addColorStop(0.45, "#783f35");
        grad.addColorStop(1, "#e0a268");
      } else {
        grad.addColorStop(0, GM.CONFIG.COLORS.skyTop);
        grad.addColorStop(0.48, GM.CONFIG.COLORS.skyMid);
        grad.addColorStop(1, GM.CONFIG.COLORS.skyBottom);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Desert sun disc + halo
      const sunX = isDusk ? 290 : 960;
      const sunY = isDusk ? 175 : 150;
      const glow = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 190);
      glow.addColorStop(0, "rgba(255, 240, 196, 0.7)");
      glow.addColorStop(0.45, GM.CONFIG.COLORS.sunGlow);
      glow.addColorStop(1, "rgba(255, 210, 130, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = GM.CONFIG.COLORS.sunCore;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
      ctx.fill();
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
      }
    }

    _drawBackgroundPillars(ctx, state) {
      const pillars = state.sandstone.backgroundPillars;
      for (let i = 0; i < pillars.length; i += 1) {
        const p = pillars[i];
        ctx.fillStyle = "rgba(86, 54, 34, 0.42)";
        ctx.fillRect(p.x, p.y, p.width, p.height);
        ctx.fillStyle = "rgba(227, 181, 125, 0.16)";
        ctx.fillRect(p.x, p.y, 7, p.height);
      }
    }

    _drawGroundBlocks(ctx, state) {
      const blocks = state.sandstone.groundBlocks;
      const colors = GM.CONFIG.COLORS;
      for (let i = 0; i < blocks.length; i += 1) {
        const b = blocks[i];

        // Main sandstone body
        ctx.fillStyle = colors.sandstone;
        ctx.fillRect(b.x, b.y, b.width, b.height);

        // Top sunlit cap
        ctx.fillStyle = colors.sandstoneLight;
        ctx.fillRect(b.x, b.y, b.width, 8);

        // Recessed shadow band
        ctx.fillStyle = colors.sandstoneDark;
        ctx.fillRect(b.x, b.y + 8, b.width, 4);

        // Subtle stone block seams
        ctx.strokeStyle = "rgba(74, 46, 26, 0.35)";
        ctx.lineWidth = 1;
        const brickW = 48;
        for (let x = b.x + brickW; x < b.x + b.width; x += brickW) {
          ctx.beginPath();
          ctx.moveTo(x, b.y + 12);
          ctx.lineTo(x, b.y + b.height);
          ctx.stroke();
        }
        for (let y = b.y + 38; y < b.y + b.height; y += 30) {
          ctx.beginPath();
          ctx.moveTo(b.x, y);
          ctx.lineTo(b.x + b.width, y);
          ctx.stroke();
        }

        // Border frame
        ctx.strokeStyle = colors.sandstoneShadow;
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 1, b.y + 1, b.width - 2, b.height - 2);
      }
    }

    _drawObelisks(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      const pulse = state.platformTempo.beatPulse;
      for (let i = 0; i < state.obelisks.length; i += 1) {
        const o = state.obelisks[i];
        const centerX = o.x + o.width / 2;

        // Tapered sandstone monolith
        ctx.fillStyle = colors.obeliskBody;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.height);
        ctx.lineTo(o.x + 6, o.y + 22);
        ctx.lineTo(centerX, o.y);
        ctx.lineTo(o.x + o.width - 6, o.y + 22);
        ctx.lineTo(o.x + o.width, o.y + o.height);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = colors.sandstoneShadow;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Sunlit highlight edge
        ctx.fillStyle = "rgba(231, 191, 132, 0.28)";
        ctx.beginPath();
        ctx.moveTo(o.x + 2, o.y + o.height);
        ctx.lineTo(o.x + 8, o.y + 22);
        ctx.lineTo(centerX, o.y + 2);
        ctx.lineTo(centerX - 3, o.y + o.height);
        ctx.closePath();
        ctx.fill();

        // Vertical glyph strip
        ctx.strokeStyle = o.isGoal
          ? `rgba(69, 216, 200, ${0.55 + pulse * 0.45})`
          : colors.glyphDim;
        ctx.lineWidth = o.isGoal ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(centerX, o.y + 34);
        ctx.lineTo(centerX, o.y + o.height - 22);
        ctx.stroke();

        // Carved diamond emblem
        ctx.fillStyle = o.isGoal || o.charged ? colors.glyphGlow : colors.obeliskTrim;
        ctx.beginPath();
        ctx.moveTo(centerX, o.y + 42);
        ctx.lineTo(centerX + 8, o.y + 54);
        ctx.lineTo(centerX, o.y + 66);
        ctx.lineTo(centerX - 8, o.y + 54);
        ctx.closePath();
        ctx.fill();

        if (o.isGoal) {
          ctx.fillStyle = "rgba(69, 216, 200, 0.85)";
          ctx.font = "600 12px Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("GOAL", centerX, o.y - 10);
        }
      }
    }

    _drawTiltingBeams(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      for (let i = 0; i < state.tiltingBeams.length; i += 1) {
        const beam = state.tiltingBeams[i];

        // Fulcrum pedestal
        ctx.fillStyle = colors.sandstoneDark;
        ctx.beginPath();
        ctx.moveTo(beam.fulcrumX, beam.fulcrumY);
        ctx.lineTo(beam.fulcrumX - 24, beam.fulcrumY + 42);
        ctx.lineTo(beam.fulcrumX + 24, beam.fulcrumY + 42);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = colors.sandstoneShadow;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Pivoting beam plank
        ctx.save();
        ctx.translate(beam.fulcrumX, beam.fulcrumY);
        ctx.rotate(beam.angle);
        ctx.fillStyle = "#8a5c38";
        ctx.fillRect(-beam.length / 2, -beam.thickness / 2, beam.length, beam.thickness);
        ctx.fillStyle = colors.sandstoneLight;
        ctx.fillRect(-beam.length / 2, -beam.thickness / 2, beam.length, 4);
        ctx.strokeStyle = colors.sandstoneShadow;
        ctx.lineWidth = 2;
        ctx.strokeRect(-beam.length / 2, -beam.thickness / 2, beam.length, beam.thickness);
        ctx.restore();

        // Center bronze pivot pin
        ctx.fillStyle = colors.pendulumAccent;
        ctx.beginPath();
        ctx.arc(beam.fulcrumX, beam.fulcrumY, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawMovingPlatforms(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      for (let i = 0; i < state.movingPlatforms.length; i += 1) {
        const mp = state.movingPlatforms[i];

        // Travel guide rail
        ctx.strokeStyle = "rgba(69, 216, 200, 0.25)";
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mp.startX + mp.width / 2, mp.startY + mp.height / 2);
        ctx.lineTo(mp.endX + mp.width / 2, mp.endY + mp.height / 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Platform body
        ctx.fillStyle = "#5c4a3d";
        ctx.fillRect(mp.x, mp.y, mp.width, mp.height);
        ctx.fillStyle = colors.sandstoneLight;
        ctx.fillRect(mp.x, mp.y, mp.width, 5);
        ctx.strokeStyle = colors.glyphGlow;
        ctx.lineWidth = 2;
        ctx.strokeRect(mp.x, mp.y, mp.width, mp.height);

        // Tempo indicator dot
        const alpha = 0.4 + state.platformTempo.beatPulse * 0.6;
        ctx.fillStyle = `rgba(69, 216, 200, ${alpha})`;
        ctx.beginPath();
        ctx.arc(mp.x + mp.width / 2, mp.y + mp.height / 2 + 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawMetronomeNodes(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      for (let i = 0; i < state.metronomeNodes.length; i += 1) {
        const node = state.metronomeNodes[i];
        const isHovered = state.pointer.hoveredNodeId === node.id;
        const ringRadius = node.radius + 6 + node.pulse * 12;

        // Outer beat pulse ring
        ctx.strokeStyle = node.synced
          ? "rgba(69, 216, 200, 0.8)"
          : `rgba(228, 169, 87, ${0.28 + node.pulse * 0.6})`;
        ctx.lineWidth = node.synced ? 3 : 2;
        ctx.beginPath();
        ctx.arc(node.x, node.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Core disc
        ctx.fillStyle = node.synced ? "#225e59" : "#3a291f";
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isHovered ? colors.glyphGlow : colors.pendulumAccent;
        ctx.lineWidth = isHovered ? 3 : 2;
        ctx.stroke();

        // Inner glyph diamond
        ctx.fillStyle = node.synced ? colors.glyphGlow : colors.sandstoneLight;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y - 8);
        ctx.lineTo(node.x + 8, node.y);
        ctx.lineTo(node.x, node.y + 8);
        ctx.lineTo(node.x - 8, node.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawPendulumWeights(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      for (let i = 0; i < state.pendulumWeights.length; i += 1) {
        const pw = state.pendulumWeights[i];

        // Vertical ceiling suspension mount so pivot is anchored to the temple frame
        ctx.strokeStyle = "rgba(63, 50, 41, 0.72)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pw.pivotX, 0);
        ctx.lineTo(pw.pivotX, pw.pivotY);
        ctx.stroke();

        // Arm / chain
        ctx.strokeStyle = colors.pendulumMetal;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pw.pivotX, pw.pivotY);
        ctx.lineTo(pw.bobX, pw.bobY);
        ctx.stroke();

        // Pivot anchor
        ctx.fillStyle = colors.pendulumAccent;
        ctx.beginPath();
        ctx.arc(pw.pivotX, pw.pivotY, 8, 0, Math.PI * 2);
        ctx.fill();

        // Heavy bob weight
        ctx.fillStyle = colors.pendulumMetal;
        ctx.beginPath();
        ctx.arc(pw.bobX, pw.bobY, pw.bobRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = colors.pendulumAccent;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = colors.pendulumAccent;
        ctx.beginPath();
        ctx.arc(pw.bobX, pw.bobY, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawCrystalPayload(ctx, state) {
      const c = state.crystalPayload;
      const colors = GM.CONFIG.COLORS;
      const bobOffset = Math.sin(c.bobPhase) * 4;
      const cx = c.x;
      const cy = c.y + bobOffset;

      // Soft aura
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, c.radius * 2.1);
      aura.addColorStop(0, "rgba(69, 216, 200, 0.45)");
      aura.addColorStop(1, "rgba(69, 216, 200, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, c.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Faceted diamond crystal
      ctx.fillStyle = colors.crystalEdge;
      ctx.beginPath();
      ctx.moveTo(cx, cy - c.radius);
      ctx.lineTo(cx + c.radius * 0.78, cy);
      ctx.lineTo(cx, cy + c.radius);
      ctx.lineTo(cx - c.radius * 0.78, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colors.crystalCore;
      ctx.beginPath();
      ctx.moveTo(cx, cy - c.radius * 0.65);
      ctx.lineTo(cx + c.radius * 0.34, cy - c.radius * 0.05);
      ctx.lineTo(cx, cy + c.radius * 0.55);
      ctx.lineTo(cx - c.radius * 0.34, cy - c.radius * 0.05);
      ctx.closePath();
      ctx.fill();
    }

    _drawPlayers(ctx, state) {
      const colors = GM.CONFIG.COLORS;
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        const centerX = p.x + p.width / 2;

        // Ground shadow
        ctx.fillStyle = "rgba(30, 18, 10, 0.35)";
        ctx.beginPath();
        ctx.ellipse(centerX, p.y + p.height + 2, p.width * 0.55, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Cloak body
        ctx.fillStyle = colors.playerCloak;
        ctx.fillRect(p.x + 3, p.y + 18, p.width - 6, p.height - 18);

        // Hood / head
        ctx.fillStyle = "#223840";
        ctx.beginPath();
        ctx.arc(centerX, p.y + 14, 12, 0, Math.PI * 2);
        ctx.fill();

        // Glowing glyph visor
        ctx.fillStyle = colors.glyphGlow;
        ctx.fillRect(centerX + (p.facing > 0 ? 2 : -8), p.y + 11, 6, 4);

        // Flowing scarf accent
        ctx.fillStyle = colors.playerScarf;
        ctx.fillRect(p.x + 2, p.y + 21, p.width - 4, 6);
        const scarfDir = -p.facing;
        ctx.beginPath();
        ctx.moveTo(centerX + scarfDir * 10, p.y + 23);
        ctx.lineTo(centerX + scarfDir * 24, p.y + 28 + Math.sin(state.sandstone.ambientHeatPhase * 4) * 3);
        ctx.lineTo(centerX + scarfDir * 12, p.y + 30);
        ctx.closePath();
        ctx.fill();
      }
    }

    _drawWindParticles(ctx, state) {
      const particles = state.desertWinds.particles;
      const stretch = 1 + Math.abs(state.desertWinds.currentStrength) * 0.08;
      ctx.fillStyle = GM.CONFIG.COLORS.windParticle;
      for (let i = 0; i < particles.length; i += 1) {
        const pt = particles[i];
        ctx.globalAlpha = pt.alpha;
        ctx.fillRect(pt.x, pt.y, pt.size * stretch, pt.size * 0.65);
      }
      ctx.globalAlpha = 1;
    }

    _drawTempoBar(ctx, state, w) {
      const barW = 240;
      const barH = 8;
      const x = (w - barW) / 2;
      const y = 22;

      ctx.fillStyle = "rgba(28, 19, 13, 0.72)";
      ctx.fillRect(x - 4, y - 4, barW + 8, barH + 8);

      // Center beat window highlight
      const winW = barW * state.platformTempo.windowHalfWidth * 2;
      ctx.fillStyle = "rgba(69, 216, 200, 0.25)";
      ctx.fillRect(x + (barW - winW) / 2, y, winW, barH);

      // Moving beat needle
      const needleX = x + state.platformTempo.beatPhase * barW;
      ctx.fillStyle = state.platformTempo.inBeatWindow
        ? GM.CONFIG.COLORS.glyphGlow
        : GM.CONFIG.COLORS.pendulumAccent;
      ctx.fillRect(needleX - 3, y - 3, 6, barH + 6);
    }

    _drawPointerFeedback(ctx, state) {
      if (state.pointer.clickPulse <= 0 || state.pointer.lastClickX === null) {
        return;
      }
      const p = state.pointer.clickPulse;
      ctx.strokeStyle = `rgba(69, 216, 200, ${p})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.pointer.lastClickX, state.pointer.lastClickY, 8 + (1 - p) * 26, 0, Math.PI * 2);
      ctx.stroke();
    }

    _drawDebugOverlay(ctx, state) {
      ctx.save();
      ctx.strokeStyle = "rgba(69, 216, 200, 0.9)";
      ctx.lineWidth = 1.5;

      // Player bounding box
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        ctx.strokeRect(p.x, p.y, p.width, p.height);
      }

      // Pendulum bob hit circle
      ctx.strokeStyle = "rgba(216, 110, 75, 0.9)";
      for (let i = 0; i < state.pendulumWeights.length; i += 1) {
        const pw = state.pendulumWeights[i];
        ctx.beginPath();
        ctx.arc(pw.bobX, pw.bobY, pw.bobRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Diagnostic box
      ctx.fillStyle = "rgba(20, 14, 10, 0.82)";
      ctx.fillRect(14, 14, 290, 96);
      ctx.strokeStyle = "rgba(228, 169, 87, 0.7)";
      ctx.strokeRect(14, 14, 290, 96);

      ctx.fillStyle = "#f6e7cf";
      ctx.font = "12px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`FPS: ${state.debug.fps}  dt: ${state.debug.lastDt.toFixed(3)}s`, 24, 34);
      ctx.fillText(
        `Player Ground: ${state.collisions.playerGrounded}  Plat: ${state.collisions.onPlatformId || "-"}  Beam: ${state.collisions.onBeamId || "-"}`,
        24,
        52
      );
      ctx.fillText(
        `Beat: ${state.platformTempo.currentBeat}  Wind: ${state.desertWinds.currentStrength.toFixed(1)}  HitPendulum: ${state.collisions.hitPendulum}`,
        24,
        70
      );
      ctx.fillText(
        `Mouse: (${Math.round(state.pointer.x)}, ${Math.round(state.pointer.y)})  State: ${state.status}`,
        24,
        88
      );
      ctx.restore();
    }
  }

  GM.Renderer = Renderer;
})(window);
