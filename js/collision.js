(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  function circleOverlap(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const radiusSum = a.radius + b.radius;
    return dx * dx + dy * dy <= radiusSum * radiusSum;
  }

  function circleVsAabb(circle, rect) {
    const closestX = clamp(circle.x, rect.x, rect.x + rect.width);
    const closestY = clamp(circle.y, rect.y, rect.y + rect.height);
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  function pointInCircle(px, py, circle) {
    const dx = px - circle.x;
    const dy = py - circle.y;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.width && py >= rect.y && py <= rect.y + rect.height;
  }

  function getTiltedBeamEndpoints(beam) {
    const half = beam.length / 2;
    const cos = Math.cos(beam.angle);
    const sin = Math.sin(beam.angle);
    return {
      leftX: beam.fulcrumX - cos * half,
      leftY: beam.fulcrumY - sin * half,
      rightX: beam.fulcrumX + cos * half,
      rightY: beam.fulcrumY + sin * half
    };
  }

  function getTiltedBeamSurfaceY(beam, worldX) {
    const half = beam.length / 2;
    const cos = Math.cos(beam.angle);
    if (Math.abs(cos) < 0.001) {
      return null;
    }
    const localX = (worldX - beam.fulcrumX) / cos;
    if (Math.abs(localX) > half) {
      return null;
    }
    const centerY = beam.fulcrumY + localX * Math.sin(beam.angle);
    return centerY - beam.thickness / 2;
  }

  function resolvePlayerSolidCollisions(player, prevY, solids, movingPlatforms, tiltingBeams) {
    let onGround = false;
    let onPlatformId = null;
    let onBeamId = null;

    // 1. Static sandstone blocks & ledges
    for (let i = 0; i < solids.length; i += 1) {
      const block = solids[i];
      if (!aabbOverlap(player, block)) {
        continue;
      }

      const prevBottom = prevY + player.height;
      const overlapLeft = player.x + player.width - block.x;
      const overlapRight = block.x + block.width - player.x;
      const overlapTop = player.y + player.height - block.y;
      const overlapBottom = block.y + block.height - player.y;

      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

      if (minOverlap === overlapTop && player.vy >= 0 && prevBottom <= block.y + 18) {
        player.y = block.y - player.height;
        player.vy = 0;
        onGround = true;
      } else if (minOverlap === overlapBottom && player.vy < 0) {
        player.y = block.y + block.height;
        player.vy = 0;
      } else if (minOverlap === overlapLeft) {
        player.x = block.x - player.width;
        player.vx = 0;
      } else {
        player.x = block.x + block.width;
        player.vx = 0;
      }
    }

    // 2. Moving platforms (one-way top landing for foundational traversal)
    for (let i = 0; i < movingPlatforms.length; i += 1) {
      const platform = movingPlatforms[i];
      const prevBottom = prevY + player.height;
      const withinX = player.x + player.width > platform.x && player.x < platform.x + platform.width;
      if (withinX && player.vy >= 0 && prevBottom <= platform.y + 14 && player.y + player.height >= platform.y) {
        player.y = platform.y - player.height;
        player.vy = 0;
        onGround = true;
        onPlatformId = platform.id;
      }
    }

    // 3. Tilting beam top surface projection
    const playerCenterX = player.x + player.width / 2;
    const prevBottom = prevY + player.height;
    for (let i = 0; i < tiltingBeams.length; i += 1) {
      const beam = tiltingBeams[i];
      const surfaceY = getTiltedBeamSurfaceY(beam, playerCenterX);
      if (surfaceY === null) {
        continue;
      }
      if (player.vy >= 0 && prevBottom <= surfaceY + 18 && player.y + player.height >= surfaceY) {
        player.y = surfaceY - player.height;
        player.vy = 0;
        onGround = true;
        onBeamId = beam.id;
      }
    }

    player.onGround = onGround;
    return { onGround, onPlatformId, onBeamId };
  }

  function detectProximityAndHazards(player, state) {
    const playerCenter = {
      x: player.x + player.width / 2,
      y: player.y + player.height / 2
    };

    let nearNodeId = null;
    for (let i = 0; i < state.metronomeNodes.length; i += 1) {
      const node = state.metronomeNodes[i];
      const dx = playerCenter.x - node.x;
      const dy = playerCenter.y - node.y;
      if (dx * dx + dy * dy <= (node.radius + 46) * (node.radius + 46)) {
        nearNodeId = node.id;
        break;
      }
    }

    let nearObeliskId = null;
    for (let i = 0; i < state.obelisks.length; i += 1) {
      const obelisk = state.obelisks[i];
      const expanded = {
        x: obelisk.x - 16,
        y: obelisk.y - 16,
        width: obelisk.width + 32,
        height: obelisk.height + 16
      };
      if (aabbOverlap(player, expanded)) {
        nearObeliskId = obelisk.id;
        break;
      }
    }

    let hitPendulum = false;
    for (let i = 0; i < state.pendulumWeights.length; i += 1) {
      const pw = state.pendulumWeights[i];
      const bobCircle = { x: pw.bobX, y: pw.bobY, radius: pw.bobRadius };
      if (circleVsAabb(bobCircle, player)) {
        hitPendulum = true;
        break;
      }
    }

    return { nearNodeId, nearObeliskId, hitPendulum };
  }

  GM.Collision = {
    clamp,
    aabbOverlap,
    circleOverlap,
    circleVsAabb,
    pointInCircle,
    pointInRect,
    getTiltedBeamEndpoints,
    getTiltedBeamSurfaceY,
    resolvePlayerSolidCollisions,
    detectProximityAndHazards
  };
})(window);
