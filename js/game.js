(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  class GlyphMetronomeGame {
    constructor(canvas, onStateChange) {
      this.canvas = canvas;
      this.onStateChange = typeof onStateChange === "function" ? onStateChange : function () {};

      this.state = GM.createGameState();
      this.renderer = new GM.Renderer(canvas);
      this.input = new GM.InputManager(
        canvas,
        GM.CONFIG.LOGICAL_WIDTH,
        GM.CONFIG.LOGICAL_HEIGHT
      );

      this._rafId = null;
      this._lastTimestamp = 0;
      this._fpsAccum = 0;
      this._fpsFrames = 0;
      this._lastHudEmit = 0;
      this._running = false;

      this._boundTick = this._tick.bind(this);
      this._boundResize = () => this.renderer.resize();
      window.addEventListener("resize", this._boundResize);

      this.loadLevel(0, GM.CONFIG.GAME_STATES.TITLE);
    }

    start() {
      if (this._running) {
        return;
      }
      this._running = true;
      this._lastTimestamp = performance.now();
      this._rafId = requestAnimationFrame(this._boundTick);
    }

    stop() {
      this._running = false;
      if (this._rafId !== null) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    destroy() {
      this.stop();
      this.input.destroy();
      window.removeEventListener("resize", this._boundResize);
    }

    isLevelUnlocked(levelIndex) {
      return levelIndex >= 0 && levelIndex < GM.LEVELS.length && levelIndex <= this.state.levelProgression.unlockedLevel;
    }

    isLevelCompleted(levelIndex) {
      return this.state.levelProgression.completedLevels.includes(levelIndex);
    }

    loadLevel(levelIndex, nextStatus, options) {
      const opts = options || {};
      const clampedIndex = Math.max(0, Math.min(GM.LEVELS.length - 1, levelIndex));
      if (!opts.force && !this.isLevelUnlocked(clampedIndex)) {
        return false;
      }
      const levelData = GM.LEVELS[clampedIndex];
      GM.applyLevelToState(this.state, levelData, { preserveBest: true });
      this.state.status = nextStatus || GM.CONFIG.GAME_STATES.TITLE;
      this.state.timer.running = this.state.status === GM.CONFIG.GAME_STATES.PLAYING;
      this._emitState(true);
      return true;
    }

    returnToTitle() {
      const current = this.state.levelProgression.currentLevel;
      const safeIndex = this.isLevelUnlocked(current) ? current : 0;
      this.loadLevel(safeIndex, GM.CONFIG.GAME_STATES.TITLE, { force: true });
    }

    startGame(levelIndex) {
      const requested =
        typeof levelIndex === "number" ? levelIndex : this.state.levelProgression.currentLevel;
      const targetIndex = this.isLevelUnlocked(requested) ? requested : 0;
      this.loadLevel(targetIndex, GM.CONFIG.GAME_STATES.PLAYING);
    }

    restartLevel() {
      this.loadLevel(this.state.levelProgression.currentLevel, GM.CONFIG.GAME_STATES.PLAYING);
    }

    nextLevel() {
      const nextIndex = this.state.levelProgression.currentLevel + 1;
      if (nextIndex < GM.LEVELS.length && this.isLevelUnlocked(nextIndex)) {
        this.loadLevel(nextIndex, GM.CONFIG.GAME_STATES.PLAYING);
      } else {
        this.loadLevel(0, GM.CONFIG.GAME_STATES.PLAYING);
      }
    }

    togglePause() {
      const { PLAYING, PAUSED } = GM.CONFIG.GAME_STATES;
      if (this.state.status === PLAYING) {
        this.state.status = PAUSED;
        this.state.timer.running = false;
        this._emitState(true);
      } else if (this.state.status === PAUSED) {
        this.state.status = PLAYING;
        this.state.timer.running = true;
        this._emitState(true);
      }
    }

    // Architectural hooks for win/lose transitions (ready for full gameplay milestones)
    triggerWin(reason) {
      const { LEVEL_COMPLETE, WON } = GM.CONFIG.GAME_STATES;
      const lvl = this.state.levelProgression.currentLevel;
      if (!this.state.levelProgression.completedLevels.includes(lvl)) {
        this.state.levelProgression.completedLevels.push(lvl);
      }
      if (this.state.score.current > this.state.score.best) {
        this.state.score.best = this.state.score.current;
      }
      this.state.timer.running = false;
      this.state.statusReason = reason || "Objective complete.";

      if (lvl + 1 < this.state.levelProgression.totalLevels) {
        this.state.levelProgression.unlockedLevel = Math.max(
          this.state.levelProgression.unlockedLevel,
          lvl + 1
        );
        this.state.status = LEVEL_COMPLETE;
      } else {
        this.state.status = WON;
      }
      this._emitState(true);
    }

    triggerLose(reason) {
      this.state.timer.running = false;
      this.state.status = GM.CONFIG.GAME_STATES.LOST;
      this.state.statusReason = reason || "Run ended.";
      this._emitState(true);
    }

    _tick(timestamp) {
      if (!this._running) {
        return;
      }
      const rawDt = (timestamp - this._lastTimestamp) / 1000;
      this._lastTimestamp = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), GM.CONFIG.MAX_DT);

      this.state.debug.lastDt = dt;
      this.state.debug.frameCount += 1;
      this._fpsAccum += rawDt;
      this._fpsFrames += 1;
      if (this._fpsAccum >= 0.5) {
        this.state.debug.fps = Math.round(this._fpsFrames / this._fpsAccum);
        this._fpsAccum = 0;
        this._fpsFrames = 0;
      }

      this._update(dt);
      this.renderer.render(this.state);

      if (timestamp - this._lastHudEmit >= 80) {
        this._emitState(false);
        this._lastHudEmit = timestamp;
      }

      this.input.endFrame();
      this._rafId = requestAnimationFrame(this._boundTick);
    }

    _update(dt) {
      const { TITLE, PLAYING, PAUSED } = GM.CONFIG.GAME_STATES;

      // Global utility hotkeys
      if (this.input.wasPressed("KeyP") || this.input.wasPressed("Escape")) {
        if (this.state.status === PLAYING || this.state.status === PAUSED) {
          this.togglePause();
        }
      }

      if (this.input.wasPressed("KeyH")) {
        this.state.debug.showHitboxes = !this.state.debug.showHitboxes;
      }

      if (this.input.tempoDownPressed()) {
        this.adjustTempo(-GM.CONFIG.BPM_STEP);
      } else if (this.input.tempoUpPressed()) {
        this.adjustTempo(GM.CONFIG.BPM_STEP);
      }

      if (this.input.wasPressed("Digit1")) {
        this.loadLevel(0, this.state.status === PLAYING ? PLAYING : TITLE);
      } else if (this.input.wasPressed("Digit2") && this.isLevelUnlocked(1)) {
        this.loadLevel(1, this.state.status === PLAYING ? PLAYING : TITLE);
      }

      this._syncPointerState(dt);

      if (this.state.status === PAUSED) {
        return;
      }

      // Ambient loop keeps the sandstone scene alive on title/end screens as well as active play
      this._updateTempo(dt);
      this._updatePendulums(dt);
      this._updateMovingPlatforms(dt);
      this._updateDesertWinds(dt);
      this.state.sandstone.ambientHeatPhase += dt;
      this.state.crystalPayload.bobPhase += dt * 2.6;
      this._updateAmbientAtmosphere(dt);

      if (this.state.status !== PLAYING) {
        return;
      }

      // Active gameplay foundation: timer, player movement, obelisk interaction, collision checks
      this._updateTimer(dt);
      this._updatePlayers(dt);
      this._updateObelisks(dt);
      this._updateWeightSliding(dt);
      this._updateTiltingBeamsAndCrystal(dt);
      this._handleNodeClicks();
      this._updateTutorial(dt);
      this._updateObjectives(dt);
    }

    _syncPointerState(dt) {
      const p = this.state.pointer;
      p.x = this.input.mouse.x;
      p.y = this.input.mouse.y;
      p.inside = this.input.mouse.inside;
      p.down = this.input.mouse.down;
      if (p.clickPulse > 0) {
        p.clickPulse = Math.max(0, p.clickPulse - dt * 2.8);
      }

      p.hoveredNodeId = null;
      for (let i = 0; i < this.state.metronomeNodes.length; i += 1) {
        const node = this.state.metronomeNodes[i];
        if (GM.Collision.pointInCircle(p.x, p.y, { x: node.x, y: node.y, radius: node.radius + 8 })) {
          p.hoveredNodeId = node.id;
          break;
        }
      }
    }

    _updateObelisks(dt) {
      const player = this.state.players[0];
      if (!player) return;

      const wantsInteract = this.input.interactPressed();
      const nearId = this.state.collisions.nearObeliskId;

      for (let i = 0; i < this.state.obelisks.length; i += 1) {
        const o = this.state.obelisks[i];
        o.nearby = o.id === nearId;

        const targetResonance = o.charged ? 1 : o.nearby ? 0.45 : 0;
        o.resonance += (targetResonance - o.resonance) * Math.min(1, dt * 6);

        const targetLever = o.charged ? 0.48 : -0.45;
        o.leverAngle += (targetLever - o.leverAngle) * Math.min(1, dt * 9);

        if (o.charged) {
          o.gearAngle += dt * 1.4;
        } else if (o.nearby) {
          o.gearAngle += dt * 0.35;
        }

        if (o.activationPulse > 0) {
          o.activationPulse = Math.max(0, o.activationPulse - dt * 1.7);
        }

        if (wantsInteract && o.nearby) {
          this.activateObelisk(o, player);
        }
      }
    }

    activateObelisk(obelisk, player) {
      if (!obelisk || !player) return;

      const wasCharged = obelisk.charged;
      obelisk.charged = true;
      obelisk.activationPulse = 1;

      const targetX = obelisk.x + obelisk.width / 2;
      const targetY = obelisk.y + obelisk.height * 0.48;
      player.facing = targetX >= player.x + player.width / 2 ? 1 : -1;
      player.interactTimer = 0.45;
      player.interactTargetX = targetX;
      player.interactTargetY = targetY;
      player.animState = "interact";

      if (!wasCharged) {
        this.state.score.current += 50;
        if (this.state.score.current > this.state.score.best) {
          this.state.score.best = this.state.score.current;
        }
      }
    }

    _handleNodeClicks() {
      const click = this.input.consumeClick();
      if (!click) {
        return;
      }
      this.state.pointer.lastClickX = click.x;
      this.state.pointer.lastClickY = click.y;
      this.state.pointer.clickPulse = 1;

      // Allow mouse click to activate a nearby obelisk
      const player = this.state.players[0];
      if (player) {
        for (let i = 0; i < this.state.obelisks.length; i += 1) {
          const o = this.state.obelisks[i];
          if (o.nearby && GM.Collision.pointInRect(click.x, click.y, { x: o.x - 10, y: o.y - 10, width: o.width + 20, height: o.height + 16 })) {
            this.activateObelisk(o, player);
            return;
          }
        }
      }

      for (let i = 0; i < this.state.metronomeNodes.length; i += 1) {
        const node = this.state.metronomeNodes[i];
        if (GM.Collision.pointInCircle(click.x, click.y, { x: node.x, y: node.y, radius: node.radius + 10 })) {
          node.hitFlash = 1;
          node.synced = !node.synced;
          this.state.score.nodesSynced = this.state.metronomeNodes.filter((n) => n.synced).length;
          break;
        }
      }
    }

    adjustTempo(deltaBpm) {
      const { MIN_BPM, MAX_BPM, PENDULUM_WEIGHT } = GM.CONFIG;
      const tempo = this.state.platformTempo;
      const nextBpm = GM.Collision.clamp(tempo.bpm + deltaBpm, MIN_BPM, MAX_BPM);
      if (nextBpm === tempo.bpm) {
        return;
      }
      const prevPhase = tempo.beatPhase;
      tempo.bpm = nextBpm;
      tempo.beatDuration = 60 / nextBpm;
      tempo.beatTimer = prevPhase * tempo.beatDuration;

      // Sync physical pendulum weight ratio to BPM
      const norm = (MAX_BPM - nextBpm) / (MAX_BPM - MIN_BPM);
      const ratio = PENDULUM_WEIGHT.MIN_RATIO + norm * (PENDULUM_WEIGHT.MAX_RATIO - PENDULUM_WEIGHT.MIN_RATIO);
      for (let i = 0; i < this.state.pendulumWeights.length; i += 1) {
        this.state.pendulumWeights[i].targetWeightRatio = ratio;
      }
      this._emitState(true);
    }

    setPendulumWeightRatio(ratio) {
      const { MIN_BPM, MAX_BPM, PENDULUM_WEIGHT } = GM.CONFIG;
      const clamped = GM.Collision.clamp(ratio, PENDULUM_WEIGHT.MIN_RATIO, PENDULUM_WEIGHT.MAX_RATIO);
      const norm = (clamped - PENDULUM_WEIGHT.MIN_RATIO) / (PENDULUM_WEIGHT.MAX_RATIO - PENDULUM_WEIGHT.MIN_RATIO);
      const nextBpm = Math.round(MAX_BPM - norm * (MAX_BPM - MIN_BPM));

      const tempo = this.state.platformTempo;
      if (nextBpm !== tempo.bpm) {
        const prevPhase = tempo.beatPhase;
        tempo.bpm = nextBpm;
        tempo.beatDuration = 60 / nextBpm;
        tempo.beatTimer = prevPhase * tempo.beatDuration;
      }

      for (let i = 0; i < this.state.pendulumWeights.length; i += 1) {
        this.state.pendulumWeights[i].targetWeightRatio = clamped;
      }
      if (!this.state.pendulumWeights.length) {
        return;
      }
      if (this.state.tutorial && this.state.tutorial.active && this.state.tutorial.stepIndex === 2) {
        this.state.tutorial.didSlideWeight = true;
      }
      if (this.state.objectives) {
        this.state.objectives.weightAdjusted = true;
      }
      this._emitState(true);
    }

    _updateTutorial(dt) {
      const tut = this.state.tutorial;
      if (!tut || !tut.active || tut.completed) {
        return;
      }
      const step = tut.steps[tut.stepIndex];
      if (!step) {
        tut.completed = true;
        tut.active = false;
        return;
      }

      if (step.id === "obelisk") {
        if (this.state.obelisks.some((o) => o.charged)) {
          tut.stepIndex += 1;
        }
      } else if (step.id === "node") {
        if (this.state.score.nodesSynced > 0) {
          tut.stepIndex += 1;
        }
      } else if (step.id === "weight") {
        if (tut.didSlideWeight) {
          tut.stepIndex += 1;
        }
      } else if (step.id === "cadence") {
        if (this.state.platformTempo.syncState === "synced") {
          tut.didMatchSync = true;
          tut.stepIndex += 1;
        }
      } else if (step.id === "balance") {
        const balanced = !this.state.crystalPayload.unsafeWarning && Math.abs(this.state.crystalPayload.beamOffset) < 42;
        if (this.input.getBeamBalanceAxis() !== 0 || balanced) {
          tut.balanceHoldTime += dt;
        }
        if (tut.balanceHoldTime >= 1.5) {
          tut.didBalanceBeam = true;
          tut.completed = true;
          tut.active = false;
        }
      }
    }

    _updateObjectives(dt) {
      const obj = this.state.objectives;
      if (!obj || this.state.status !== GM.CONFIG.GAME_STATES.PLAYING) {
        return;
      }

      if (this.state.score.nodesSynced >= obj.nodesGoal && !obj.nodesDone) {
        obj.nodesDone = true;
        this.state.score.current += 100;
      }

      if (!obj.syncDone && this.state.platformTempo.syncState === "synced") {
        obj.syncTime = Math.min(obj.syncGoal, obj.syncTime + dt);
        if (obj.syncTime >= obj.syncGoal) {
          obj.syncDone = true;
          this.state.score.current += 150;
        }
      }

      const crystal = this.state.crystalPayload;
      if (!obj.balanceDone && !crystal.falling && !crystal.unsafeWarning && crystal.integrity >= 50) {
        obj.balanceTime = Math.min(obj.balanceGoal, obj.balanceTime + dt);
        if (obj.balanceTime >= obj.balanceGoal) {
          obj.balanceDone = true;
          this.state.score.current += 150;
        }
      }

      obj.completedCount =
        (obj.weightAdjusted ? 1 : 0) +
        (obj.syncDone ? 1 : 0) +
        (obj.balanceDone ? 1 : 0) +
        (obj.nodesDone ? 1 : 0);

      if (obj.completedCount >= obj.totalCount) {
        const timeBonus = Math.round(this.state.timer.remaining * (this.state.levelProgression.currentLevel === 1 ? 4 : 2));
        this.state.score.current += timeBonus;
        this.state.crystalPayload.delivered = true;
        if (this.state.levelProgression.currentLevel === 0) {
          this.triggerWin(`All Level 1 objectives complete! Final Score: ${this.state.score.current} (+${timeBonus} time bonus).`);
        } else {
          this.triggerWin(`All Sanctuaries Mastered! Final Score: ${this.state.score.current} (+${timeBonus} time bonus).`);
        }
      }
    }

    _updateWeightSliding(dt) {
      const { PENDULUM_WEIGHT } = GM.CONFIG;
      const p = this.state.pointer;
      const slideAxis = this.input.getWeightSlideAxis();

      if (slideAxis !== 0 && this.state.pendulumWeights.length > 0) {
        const cur = this.state.pendulumWeights[0].targetWeightRatio;
        this.setPendulumWeightRatio(cur + slideAxis * PENDULUM_WEIGHT.KEY_SPEED * dt);
      }

      let anyDragging = false;
      for (let i = 0; i < this.state.pendulumWeights.length; i += 1) {
        const pw = this.state.pendulumWeights[i];
        const wx = pw.pivotX + Math.sin(pw.angle) * (pw.armLength * pw.weightRatio);
        const wy = pw.pivotY + Math.cos(pw.angle) * (pw.armLength * pw.weightRatio);
        const distSq = (p.x - wx) * (p.x - wx) + (p.y - wy) * (p.y - wy);
        pw.hoveredWeight = distSq <= 28 * 28;

        if (!p.down) {
          pw.draggingWeight = false;
        } else if (pw.hoveredWeight && !anyDragging) {
          pw.draggingWeight = true;
        }

        if (pw.draggingWeight) {
          anyDragging = true;
          const dx = p.x - pw.pivotX;
          const dy = p.y - pw.pivotY;
          const proj = dx * Math.sin(pw.angle) + dy * Math.cos(pw.angle);
          const newRatio = proj / pw.armLength;
          this.setPendulumWeightRatio(newRatio);
        }

        // Smooth interpolation of physical weight along the arm
        pw.weightRatio += (pw.targetWeightRatio - pw.weightRatio) * Math.min(1, dt * 12);
      }
    }

    _updateTiltingBeamsAndCrystal(dt) {
      const beam = this.state.tiltingBeams[0];
      const crystal = this.state.crystalPayload;
      if (!beam || !crystal || crystal.delivered) {
        return;
      }

      const player = this.state.players[0];
      const tempo = this.state.platformTempo;
      const halfLen = beam.length / 2;

      // 1. Beam torque from player balance controls, standing position, crystal offset & tempo sync
      let playerTorque = this.input.getBeamBalanceAxis() * 1.15;
      if (player && this.state.collisions.onBeamId === beam.id) {
        const playerOffset = (player.x + player.width / 2 - beam.fulcrumX) / halfLen;
        playerTorque += playerOffset * 0.65;
      }

      const isLevel2 = this.state.levelProgression.currentLevel === 1;
      const desyncAmp = tempo.syncState === "synced"
        ? (isLevel2 ? 0.05 : 0.025)
        : tempo.syncState === "near"
          ? (isLevel2 ? 0.3 : 0.22)
          : (isLevel2 ? 0.56 : 0.46);
      const rhythmTilt = Math.sin((tempo.currentBeat + tempo.beatPhase) * Math.PI * 0.5) * desyncAmp;
      const crystalTorque = (crystal.beamOffset / halfLen) * 0.28;

      // Eroding desert wind pressure on beam & crystal in Level 2 (synced tempo reduces wind force for fair counterplay)
      let windPush = 0;
      let windTorque = 0;
      const wind = this.state.desertWinds;
      if (wind.enabled !== false && wind.currentStrength > 0) {
        const inZone = wind.zones.some((z) => crystal.x >= z.x && crystal.x <= z.x + z.width);
        const zoneFactor = inZone ? 1.0 : 0.35;
        const syncShield = tempo.syncState === "synced" ? 0.55 : tempo.syncState === "near" ? 0.85 : 1.2;
        const pressure = wind.direction * (wind.currentStrength / 88) * zoneFactor * syncShield;
        windPush = pressure * (wind.gustActive ? 135 : 55);
        windTorque = pressure * (wind.gustActive ? 0.34 : 0.14);
      }

      const restoring = -beam.angle * (tempo.syncState === "synced" ? 2.8 : 1.9);
      beam.angularVelocity += (playerTorque + rhythmTilt + crystalTorque + windTorque + restoring) * dt;
      beam.angularVelocity *= Math.pow(beam.damping || 0.92, dt * 60);
      beam.angle = GM.Collision.clamp(beam.angle + beam.angularVelocity * dt, -beam.maxAngle, beam.maxAngle);

      // 2. Crystal balance physics along the tilting beam (clamped for realistic, recoverable feel)
      if (!crystal.falling) {
        if (Math.abs(beam.angle) < 0.045 && Math.abs(crystal.beamOffset) < 28) {
          // Gentle self-centering when beam is nearly balanced
          crystal.beamVelocity += (-crystal.beamOffset * 2.8) * dt;
        } else {
          crystal.beamVelocity += Math.sin(beam.angle) * 340 * dt;
        }
        crystal.beamVelocity += windPush * dt;
        crystal.beamVelocity *= Math.pow(0.93, dt * 60);
        // Prevent unrealistic runaway velocity so small errors are recoverable
        crystal.beamVelocity = GM.Collision.clamp(crystal.beamVelocity, -145, 145);
        crystal.beamOffset += crystal.beamVelocity * dt;

        const normPos = Math.abs(crystal.beamOffset) / halfLen;
        crystal.normOffset = normPos;
        crystal.unsafeWarning = normPos >= 0.62;

        // Stability responds directly to metronome synchronization & beam centering
        if (crystal.unsafeWarning) {
          crystal.integrity = Math.max(0, crystal.integrity - dt * (tempo.syncState === "synced" ? 10 : 22));
        } else if (tempo.syncState === "synced") {
          crystal.integrity = Math.min(crystal.maxIntegrity, crystal.integrity + dt * 10);
        } else if (tempo.syncState === "near") {
          crystal.integrity = Math.max(0, crystal.integrity - dt * 2.5);
        } else {
          crystal.integrity = Math.max(0, crystal.integrity - dt * 6.5);
        }

        if (crystal.integrity <= 0) {
          this.triggerLose("The fragile crystal shattered under instability.");
          return;
        }

        // Project crystal onto beam surface
        const cos = Math.cos(beam.angle);
        const sin = Math.sin(beam.angle);
        const surfaceOffset = beam.thickness / 2 + crystal.radius;
        crystal.x = beam.fulcrumX + crystal.beamOffset * cos + surfaceOffset * sin;
        crystal.y = beam.fulcrumY + crystal.beamOffset * sin - surfaceOffset * cos;

        if (Math.abs(crystal.beamOffset) > halfLen + 6) {
          crystal.falling = true;
          crystal.vx = crystal.beamVelocity * cos;
          crystal.vy = 40;
        }
      } else {
        crystal.vy += GM.CONFIG.PHYSICS.GRAVITY * dt;
        crystal.x += crystal.vx * dt;
        crystal.y += crystal.vy * dt;
        crystal.integrity = Math.max(0, crystal.integrity - dt * 65);
        if (crystal.y > GM.CONFIG.LOGICAL_HEIGHT + 40) {
          this.triggerLose("The fragile crystal fell from the tilting beam.");
        }
      }
    }

    _updateTempo(dt) {
      const tempo = this.state.platformTempo;
      tempo.beatTimer += dt;
      if (tempo.beatTimer >= tempo.beatDuration) {
        tempo.beatTimer -= tempo.beatDuration;
        tempo.currentBeat += 1;
      }
      tempo.beatPhase = tempo.beatTimer / tempo.beatDuration;
      const distFromBeat = Math.min(tempo.beatPhase, 1 - tempo.beatPhase);
      tempo.inBeatWindow = distFromBeat <= tempo.windowHalfWidth;
      tempo.beatPulse = Math.max(0, 1 - tempo.beatPhase * 2.4);

      // Shifting platform target tempo schedule during active play
      if (this.state.status === GM.CONFIG.GAME_STATES.PLAYING && tempo.tempoShifts.length > 1) {
        tempo.shiftTimer += dt;
        if (tempo.shiftTimer >= tempo.shiftInterval) {
          tempo.shiftTimer = 0;
          tempo.shiftIndex = (tempo.shiftIndex + 1) % tempo.tempoShifts.length;
          tempo.targetBpm = tempo.tempoShifts[tempo.shiftIndex];
        }
      }
      const diff = Math.abs(tempo.bpm - tempo.targetBpm);
      tempo.deltaBpm = tempo.bpm - tempo.targetBpm;
      if (diff <= tempo.syncTolerance) {
        tempo.syncState = "synced";
        tempo.inSync = true;
      } else if (diff <= tempo.nearTolerance) {
        tempo.syncState = "near";
        tempo.inSync = false;
      } else {
        tempo.syncState = "desynced";
        tempo.inSync = false;
      }

      if (tempo.syncState !== tempo.lastSyncState) {
        tempo.lastSyncState = tempo.syncState;
        tempo.syncFlash = 1.0;
      }
      if (tempo.syncFlash > 0) {
        tempo.syncFlash = Math.max(0, tempo.syncFlash - dt * 2.2);
      }

      for (let i = 0; i < this.state.metronomeNodes.length; i += 1) {
        const node = this.state.metronomeNodes[i];
        node.active = tempo.currentBeat % 4 === node.beatOffset % 4;
        node.pulse = node.active ? Math.max(tempo.beatPulse, 0.25) : tempo.beatPulse * 0.45;
        if (node.hitFlash > 0) {
          node.hitFlash = Math.max(0, node.hitFlash - dt * 3);
        }
      }
    }

    _updatePendulums(dt) {
      const tempo = this.state.platformTempo;
      // Smoothly swing between the two connected metronome nodes in lockstep with currentBeat + beatPhase
      const continuousBeat = tempo.currentBeat + tempo.beatPhase;
      for (let i = 0; i < this.state.pendulumWeights.length; i += 1) {
        const pw = this.state.pendulumWeights[i];
        const phaseOffset = pw.phaseOffset || 0;
        const nextAngle = Math.cos(continuousBeat * Math.PI + phaseOffset) * pw.maxAngle;
        pw.angularVelocity = dt > 0 ? (nextAngle - pw.angle) / dt : 0;
        pw.angle = nextAngle;
        pw.phase = continuousBeat * Math.PI + phaseOffset;
        pw.bobX = pw.pivotX + Math.sin(pw.angle) * pw.armLength;
        pw.bobY = pw.pivotY + Math.cos(pw.angle) * pw.armLength;
      }
    }

    _updateMovingPlatforms(dt) {
      const tempo = this.state.platformTempo;
      const continuousBeat = tempo.currentBeat + tempo.beatPhase;
      for (let i = 0; i < this.state.movingPlatforms.length; i += 1) {
        const mp = this.state.movingPlatforms[i];
        const prevX = mp.x;
        const prevY = mp.y;

        if (mp.tempoSynced) {
          const beatsPerCycle = mp.beatsPerCycle || 4;
          const isSafe = tempo.syncState === "synced";
          const speedScale = isSafe ? 1 : tempo.syncState === "near" ? 0.55 : 0.25;
          const offset = mp.initialProgress || 0;
          const cycle = ((continuousBeat / beatsPerCycle) * speedScale + offset) % 2;
          const nextProgress = cycle <= 1 ? cycle : 2 - cycle;
          mp.direction = cycle <= 1 ? 1 : -1;
          mp.progress = nextProgress;
          mp.inSync = isSafe;
          mp.safe = isSafe;
          mp.syncState = tempo.syncState;
        } else {
          mp.progress += mp.direction * mp.speed * dt;
          if (mp.progress >= 1) {
            mp.progress = 1;
            mp.direction = -1;
          } else if (mp.progress <= 0) {
            mp.progress = 0;
            mp.direction = 1;
          }
        }

        // Smooth ease-in-out movement along waypoints
        const t = 0.5 - 0.5 * Math.cos(mp.progress * Math.PI);
        mp.x = mp.startX + (mp.endX - mp.startX) * t;
        mp.y = mp.startY + (mp.endY - mp.startY) * t;
        mp.vx = dt > 0 ? (mp.x - prevX) / dt : 0;
        mp.vy = dt > 0 ? (mp.y - prevY) / dt : 0;
      }
    }

    _updateDesertWinds(dt) {
      const wind = this.state.desertWinds;
      const w = GM.CONFIG.LOGICAL_WIDTH;
      const h = GM.CONFIG.LOGICAL_HEIGHT;

      if (wind.enabled === false) {
        wind.gustActive = false;
        wind.warningActive = false;
        wind.gustTimer = 0;
        wind.currentStrength = 0;
        wind.zones = [];
        wind.label = "Calm";
        return;
      }

      wind.gustTimer += dt;
      if (wind.gustActive && wind.gustTimer >= wind.gustDuration) {
        wind.gustActive = false;
        wind.warningActive = false;
        wind.gustTimer = 0;
        // Shift wind direction after each strong gust cycle
        wind.direction *= -1;
      } else if (!wind.gustActive && wind.gustTimer >= wind.gustInterval) {
        wind.gustActive = true;
        wind.warningActive = false;
        wind.gustTimer = 0;
      } else {
        wind.warningActive = !wind.gustActive && wind.gustTimer >= Math.max(0, wind.gustInterval - (wind.warningLead || 2.0));
      }

      // Move eroding desert wind zones across the sandstone court
      for (let i = 0; i < wind.zones.length; i += 1) {
        const z = wind.zones[i];
        const speedMult = wind.gustActive ? 1.75 : 1.0;
        z.x += wind.direction * z.speed * speedMult * dt;
        if (wind.direction > 0 && z.x > w + 40) {
          z.x = -z.width - 40;
        } else if (wind.direction < 0 && z.x + z.width < -40) {
          z.x = w + 40;
        }
      }

      const targetStrength = wind.gustActive ? wind.maxStrength : wind.baseStrength;
      wind.currentStrength += (targetStrength - wind.currentStrength) * Math.min(1, dt * 2.5);
      wind.label = wind.gustActive
        ? `Gust ${wind.direction > 0 ? "→" : "←"}`
        : `${wind.baseStrength >= 28 ? "Breeze" : "Light"} ${wind.direction > 0 ? "→" : "←"}`;

      for (let i = 0; i < wind.particles.length; i += 1) {
        const pt = wind.particles[i];
        pt.x += wind.direction * (24 + wind.currentStrength * 2.2) * pt.speedScale * dt;
        pt.y += Math.sin(this.state.sandstone.ambientHeatPhase * 2 + i) * 6 * dt;

        if (pt.x > w + 16) {
          pt.x = -16;
          pt.y = Math.random() * h;
        } else if (pt.x < -16) {
          pt.x = w + 16;
          pt.y = Math.random() * h;
        }
      }
    }

    _updateAmbientAtmosphere(dt) {
      const w = GM.CONFIG.LOGICAL_WIDTH;
      const windDir = this.state.desertWinds.direction;
      const windScale = 0.65 + Math.abs(this.state.desertWinds.currentStrength) * 0.025;
      const phase = this.state.sandstone.ambientHeatPhase;

      const fogBanks = this.state.sandstone.fogBanks;
      for (let i = 0; i < fogBanks.length; i += 1) {
        const fog = fogBanks[i];
        fog.x += windDir * fog.speed * windScale * dt;
        if (fog.x > w + 120) {
          fog.x = -fog.width - 80;
        } else if (fog.x + fog.width < -120) {
          fog.x = w + 80;
        }
      }

      const glyphs = this.state.sandstone.floatingGlyphs;
      for (let i = 0; i < glyphs.length; i += 1) {
        const g = glyphs[i];
        g.y = g.baseY + Math.sin(phase * g.driftSpeed + g.phase) * 10;
      }
    }

    _updateTimer(dt) {
      if (!this.state.timer.running) {
        return;
      }
      this.state.timer.elapsed += dt;
      this.state.timer.remaining = Math.max(0, this.state.timer.timeLimit - this.state.timer.elapsed);
      if (this.state.timer.remaining <= 0) {
        this.triggerLose("Time expired before reaching the goal obelisk.");
      }
    }

    _updatePlayers(dt) {
      const { PHYSICS, LOGICAL_WIDTH, LOGICAL_HEIGHT } = GM.CONFIG;
      const moveAxis = this.input.getHorizontalAxis();
      const wantsJump = this.input.jumpPressed();

      for (let i = 0; i < this.state.players.length; i += 1) {
        const player = this.state.players[i];
        const prevY = player.y;

        player.vx = moveAxis * PHYSICS.PLAYER_MOVE_SPEED;
        if (moveAxis !== 0) {
          player.facing = moveAxis > 0 ? 1 : -1;
        }

        if (wantsJump && player.onGround) {
          player.vy = -PHYSICS.PLAYER_JUMP_SPEED;
          player.onGround = false;
        }

        player.vy = Math.min(player.vy + PHYSICS.GRAVITY * dt, PHYSICS.MAX_FALL_SPEED);
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        // Court stone wall & ceiling collision boundaries
        const bounds = this.state.sandstone.bounds;
        player.x = GM.Collision.clamp(player.x, bounds.left, bounds.right - player.width);
        if (player.y < bounds.top) {
          player.y = bounds.top;
          if (player.vy < 0) player.vy = 0;
        }

        // Player animation state machine
        player.animTime += dt;
        if (player.interactTimer > 0) {
          player.interactTimer = Math.max(0, player.interactTimer - dt);
          player.animState = "interact";
        } else if (!player.onGround) {
          player.animState = "jump";
        } else if (Math.abs(player.vx) > 10) {
          player.animState = "run";
        } else {
          player.animState = "idle";
        }

        // Collision resolution against sandstone blocks, moving platforms, and tilting beams
        const surface = GM.Collision.resolvePlayerSolidCollisions(
          player,
          prevY,
          this.state.sandstone.groundBlocks,
          this.state.movingPlatforms,
          this.state.tiltingBeams
        );

        // Carry player horizontally with moving platform when standing on it
        if (surface.onPlatformId) {
          const plat = this.state.movingPlatforms.find((mp) => mp.id === surface.onPlatformId);
          if (plat) {
            player.x += plat.vx * dt;
            player.x = GM.Collision.clamp(player.x, bounds.left, bounds.right - player.width);
          }
        }

        const proximity = GM.Collision.detectProximityAndHazards(player, this.state);

        this.state.collisions.playerGrounded = surface.onGround;
        this.state.collisions.onPlatformId = surface.onPlatformId;
        this.state.collisions.onBeamId = surface.onBeamId;
        this.state.collisions.nearNodeId = proximity.nearNodeId;
        this.state.collisions.nearObeliskId = proximity.nearObeliskId;
        this.state.collisions.hitPendulum = proximity.hitPendulum;

        // Basic out-of-bounds lose condition for architecture verification
        if (player.y > LOGICAL_HEIGHT + 80) {
          this.triggerLose("Fell beneath the sandstone basin.");
          return;
        }
      }
    }

    _emitState(force) {
      this.onStateChange(this.state, force);
    }
  }

  GM.GlyphMetronomeGame = GlyphMetronomeGame;
})(window);
