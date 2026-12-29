(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  function createWindParticles(count, width, height) {
    const particles = [];
    for (let i = 0; i < count; i += 1) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 1.4 + Math.random() * 2.8,
        speedScale: 0.55 + Math.random() * 0.95,
        alpha: 0.16 + Math.random() * 0.45,
        depth: i % 3 === 0 ? "front" : "back"
      });
    }
    return particles;
  }

  function createFloatingGlyphs(count, width, height) {
    const symbols = GM.CONFIG.GLYPH_SYMBOLS;
    const glyphs = [];
    for (let i = 0; i < count; i += 1) {
      glyphs.push({
        symbol: symbols[i % symbols.length],
        x: ((i + 0.5) / count) * width + Math.sin(i * 2.7) * 32,
        y: 120 + ((i * 89) % (height - 260)),
        baseY: 120 + ((i * 89) % (height - 260)),
        size: 14 + (i % 4) * 5,
        phase: i * 1.15,
        driftSpeed: 0.45 + (i % 3) * 0.18,
        tint: i % 3 === 0 ? "teal" : "gold"
      });
    }
    return glyphs;
  }

  function createFogBanks(width, height) {
    return [
      { x: 0, y: height - 210, width: width * 0.62, height: 120, speed: 12, alpha: 0.14, layer: "mid" },
      { x: width * 0.45, y: height - 245, width: width * 0.58, height: 135, speed: 9, alpha: 0.12, layer: "mid" },
      { x: 140, y: height - 115, width: width * 0.52, height: 110, speed: 18, alpha: 0.17, layer: "front" },
      { x: width * 0.62, y: height - 135, width: width * 0.56, height: 120, speed: 15, alpha: 0.15, layer: "front" }
    ];
  }

  function createGameState() {
    const { LOGICAL_WIDTH, LOGICAL_HEIGHT, TOTAL_LEVELS, DEFAULT_BPM, GAME_STATES } = GM.CONFIG;

    return {
      status: GAME_STATES.TITLE,
      statusMessage: "",
      statusReason: "",

      // Core actor array prepared for single or multi-player expansion
      players: [],

      // Sandstone temple environment state
      sandstone: {
        width: LOGICAL_WIDTH,
        height: LOGICAL_HEIGHT,
        bounds: { left: 38, right: LOGICAL_WIDTH - 38, top: 24, bottom: LOGICAL_HEIGHT },
        skyVariant: "dawn",
        duneLayers: [],
        groundBlocks: [],
        backgroundPillars: [],
        ambientHeatPhase: 0,
        floatingGlyphs: createFloatingGlyphs(14, LOGICAL_WIDTH, LOGICAL_HEIGHT),
        fogBanks: createFogBanks(LOGICAL_WIDTH, LOGICAL_HEIGHT)
      },

      // Carved obelisk monuments and goal altars
      obelisks: [],

      // Swinging pendulum weights
      pendulumWeights: [],

      // Interactive metronome pulse nodes
      metronomeNodes: [],

      // Moving platforms driven by waypoint or tempo synchronization
      movingPlatforms: [],

      // Shared tempo clock for platform movement and metronome nodes
      platformTempo: {
        bpm: DEFAULT_BPM,
        targetBpm: DEFAULT_BPM,
        syncTolerance: 10,
        nearTolerance: 22,
        syncState: "synced",
        inSync: true,
        deltaBpm: 0,
        lastSyncState: "synced",
        syncFlash: 0,
        shiftTimer: 0,
        shiftInterval: 18,
        shiftIndex: 0,
        tempoShifts: [DEFAULT_BPM],
        beatDuration: 60 / DEFAULT_BPM,
        beatTimer: 0,
        currentBeat: 0,
        beatPhase: 0,
        beatPulse: 0,
        multiplier: 1,
        inBeatWindow: false,
        windowHalfWidth: 0.16
      },

      // Crystal payload entity
      crystalPayload: {
        id: "crystal-1",
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 18,
        integrity: 100,
        maxIntegrity: 100,
        carriedBy: null,
        delivered: false,
        restingOn: null,
        homeX: 0,
        homeY: 0,
        bobPhase: 0
      },

      // Balance/tilting beam structures
      tiltingBeams: [],

      // Desert wind cycle and dust particle state
      desertWinds: {
        enabled: true,
        direction: 1,
        baseStrength: 0,
        currentStrength: 0,
        maxStrength: 0,
        gustTimer: 0,
        gustInterval: 7,
        gustDuration: 2.5,
        gustActive: false,
        warningActive: false,
        warningLead: 2.0,
        zones: [],
        label: "Calm",
        particles: createWindParticles(42, LOGICAL_WIDTH, LOGICAL_HEIGHT)
      },

      // Score tracking state
      score: {
        current: 0,
        best: 0,
        combo: 0,
        multiplier: 1,
        nodesSynced: 0,
        bonusTime: 0
      },

      // Timer state
      timer: {
        elapsed: 0,
        timeLimit: 120,
        remaining: 120,
        running: false
      },

      // Two-level progression state (Level 2 starts locked until Level 1 is completed)
      levelProgression: {
        currentLevel: 0,
        totalLevels: TOTAL_LEVELS,
        unlockedLevel: 0,
        completedLevels: [],
        levelName: "",
        levelSubtitle: ""
      },

      // Collision snapshot updated each frame for debugging and later milestones
      collisions: {
        playerGrounded: false,
        onPlatformId: null,
        onBeamId: null,
        nearNodeId: null,
        nearObeliskId: null,
        hitPendulum: false,
        recentEvents: []
      },

      // Pointer feedback state (mouse controls foundation)
      pointer: {
        x: 0,
        y: 0,
        inside: false,
        down: false,
        hoveredNodeId: null,
        lastClickX: null,
        lastClickY: null,
        clickPulse: 0
      },

      // Level 1 interactive step-by-step tutorial state
      tutorial: {
        active: false,
        stepIndex: 0,
        completed: false,
        steps: []
      },

      // Diagnostic & loop metrics
      debug: {
        showHitboxes: false,
        fps: 60,
        frameCount: 0,
        lastDt: 0
      }
    };
  }

  function applyLevelToState(state, levelData, options) {
    const opts = options || {};
    const { PHYSICS } = GM.CONFIG;
    const preserveBest = opts.preserveBest !== false;
    const bestScore = preserveBest ? state.score.best : 0;

    state.levelProgression.currentLevel = levelData.index;
    state.levelProgression.levelName = levelData.name;
    state.levelProgression.levelSubtitle = levelData.subtitle;

    // Player spawn
    state.players = [
      {
        id: "player-1",
        x: levelData.playerSpawn.x,
        y: levelData.playerSpawn.y,
        vx: 0,
        vy: 0,
        width: PHYSICS.PLAYER_WIDTH,
        height: PHYSICS.PLAYER_HEIGHT,
        onGround: false,
        facing: 1,
        carryingCrystalId: null,
        glyphEnergy: 100,
        health: 3,
        maxHealth: 3,
        animState: "idle",
        animTime: 0,
        interactTimer: 0,
        interactTargetX: null,
        interactTargetY: null
      }
    ];

    // Sandstone environment
    state.sandstone.skyVariant = levelData.sandstone.skyVariant;
    state.sandstone.bounds = levelData.sandstone.bounds
      ? { ...levelData.sandstone.bounds }
      : { left: 38, right: GM.CONFIG.LOGICAL_WIDTH - 38, top: 24, bottom: GM.CONFIG.LOGICAL_HEIGHT };
    state.sandstone.duneLayers = levelData.sandstone.duneLayers.map((d) => ({ ...d }));
    state.sandstone.groundBlocks = levelData.sandstone.groundBlocks.map((b) => ({ ...b }));
    state.sandstone.backgroundPillars = levelData.sandstone.backgroundPillars.map((p) => ({ ...p }));
    state.sandstone.ambientHeatPhase = 0;

    // Obelisks
    state.obelisks = levelData.obelisks.map((o) => ({
      ...o,
      charged: false,
      resonance: 0,
      activationPulse: 0,
      leverAngle: -0.45,
      nearby: false,
      gearAngle: 0
    }));

    // Pendulum weights
    const bpmRange = GM.CONFIG.MAX_BPM - GM.CONFIG.MIN_BPM;
    const wCfg = GM.CONFIG.PENDULUM_WEIGHT;
    const initialNorm = Math.max(0, Math.min(1, (GM.CONFIG.MAX_BPM - levelData.platformTempo.bpm) / bpmRange));
    const initialRatio = wCfg.MIN_RATIO + initialNorm * (wCfg.MAX_RATIO - wCfg.MIN_RATIO);

    state.pendulumWeights = levelData.pendulumWeights.map((pw) => {
      const bobX = pw.pivotX + Math.sin(pw.initialAngle) * pw.armLength;
      const bobY = pw.pivotY + Math.cos(pw.initialAngle) * pw.armLength;
      return {
        ...pw,
        angle: pw.initialAngle,
        angularVelocity: 0,
        phase: pw.phaseOffset || 0,
        weightRatio: initialRatio,
        targetWeightRatio: initialRatio,
        draggingWeight: false,
        hoveredWeight: false,
        bobX,
        bobY
      };
    });

    // Metronome nodes
    state.metronomeNodes = levelData.metronomeNodes.map((n) => ({
      ...n,
      pulse: 0,
      active: false,
      synced: false,
      hitFlash: 0
    }));

    // Moving platforms
    state.movingPlatforms = levelData.movingPlatforms.map((mp) => ({
      ...mp,
      x: mp.startX,
      y: mp.startY,
      vx: 0,
      vy: 0,
      progress: mp.initialProgress || 0,
      direction: 1
    }));

    // Platform tempo
    const bpm = levelData.platformTempo.bpm;
    const shifts = Array.isArray(levelData.platformTempo.tempoShifts)
      ? levelData.platformTempo.tempoShifts.slice()
      : [bpm];
    state.platformTempo.bpm = bpm;
    state.platformTempo.targetBpm = levelData.platformTempo.targetBpm || shifts[0] || bpm;
    state.platformTempo.syncTolerance = levelData.platformTempo.syncTolerance || 10;
    state.platformTempo.nearTolerance = levelData.platformTempo.nearTolerance || 22;
    state.platformTempo.syncState = "synced";
    state.platformTempo.inSync = true;
    state.platformTempo.deltaBpm = 0;
    state.platformTempo.shiftTimer = 0;
    state.platformTempo.shiftInterval = levelData.platformTempo.shiftInterval || 18;
    state.platformTempo.shiftIndex = 0;
    state.platformTempo.tempoShifts = shifts;
    state.platformTempo.beatDuration = 60 / bpm;
    state.platformTempo.beatTimer = 0;
    state.platformTempo.currentBeat = 0;
    state.platformTempo.beatPhase = 0;
    state.platformTempo.beatPulse = 0;
    state.platformTempo.multiplier = 1;
    state.platformTempo.inBeatWindow = false;

    // Tilting beams
    state.tiltingBeams = levelData.tiltingBeams.map((tb) => ({
      ...tb,
      angle: 0,
      angularVelocity: 0,
      torque: 0,
      loadLeft: 0,
      loadRight: 0
    }));

    // Crystal payload placed centered on the primary tilting beam
    const primaryBeam = state.tiltingBeams[0];
    const startX = primaryBeam ? primaryBeam.fulcrumX : levelData.crystalPayload.x;
    const startY = primaryBeam
      ? primaryBeam.fulcrumY - primaryBeam.thickness / 2 - levelData.crystalPayload.radius
      : levelData.crystalPayload.y;

    state.crystalPayload = {
      id: levelData.crystalPayload.id,
      x: startX,
      y: startY,
      homeX: startX,
      homeY: startY,
      vx: 0,
      vy: 0,
      radius: levelData.crystalPayload.radius,
      integrity: 100,
      maxIntegrity: 100,
      carriedBy: null,
      delivered: false,
      restingOn: primaryBeam ? primaryBeam.id : null,
      beamOffset: 0,
      beamVelocity: 0,
      unsafeWarning: false,
      falling: false,
      bobPhase: 0
    };

    // Desert winds (preserve particle pool)
    state.desertWinds.enabled = levelData.desertWinds.enabled !== false;
    state.desertWinds.direction = levelData.desertWinds.direction;
    state.desertWinds.baseStrength = levelData.desertWinds.baseStrength;
    state.desertWinds.currentStrength = levelData.desertWinds.baseStrength;
    state.desertWinds.maxStrength = levelData.desertWinds.maxStrength;
    state.desertWinds.gustTimer = 0;
    state.desertWinds.gustInterval = levelData.desertWinds.gustInterval;
    state.desertWinds.gustDuration = levelData.desertWinds.gustDuration;
    state.desertWinds.gustActive = false;
    state.desertWinds.warningActive = false;
    state.desertWinds.zones = state.desertWinds.enabled
      ? [
          { x: 240, width: 220, y: 120, height: 480, speed: 125 },
          { x: 820, width: 200, y: 140, height: 460, speed: 105 }
        ]
      : [];
    state.desertWinds.label = levelData.desertWinds.label;

    // Score reset for the level run
    state.score.current = 0;
    state.score.best = bestScore;
    state.score.combo = 0;
    state.score.multiplier = 1;
    state.score.nodesSynced = 0;
    state.score.bonusTime = 0;

    // Timer reset
    state.timer.elapsed = 0;
    state.timer.timeLimit = levelData.timeLimit;
    state.timer.remaining = levelData.timeLimit;
    state.timer.running = false;

    // Collision snapshot reset
    state.collisions.playerGrounded = false;
    state.collisions.onPlatformId = null;
    state.collisions.onBeamId = null;
    state.collisions.nearNodeId = null;
    state.collisions.nearObeliskId = null;
    state.collisions.hitPendulum = false;
    state.collisions.recentEvents = [];

    // Pointer reset
    state.pointer.hoveredNodeId = null;
    state.pointer.clickPulse = 0;

    // Level 1 interactive tutorial setup (disabled on Level 2)
    if (levelData.index === 0) {
      state.tutorial = {
        active: true,
        stepIndex: 0,
        completed: false,
        didSlideWeight: false,
        didMatchSync: false,
        didBalanceBeam: false,
        balanceHoldTime: 0,
        steps: [
          { id: "obelisk", text: "Approach Obelisk & press [E]" },
          { id: "node", text: "Click a Metronome Node to sync" },
          { id: "weight", text: "Slide Weight [Z / X] or Drag" },
          { id: "cadence", text: "Match Platform Rhythm (SAFE)" },
          { id: "balance", text: "Balance Crystal with [J / L]" }
        ]
      };
    } else {
      state.tutorial = {
        active: false,
        stepIndex: 0,
        completed: true,
        didSlideWeight: false,
        didMatchSync: false,
        didBalanceBeam: false,
        balanceHoldTime: 0,
        steps: []
      };
    }

    // Objective progress tracker for the current level
    state.objectives = {
      weightAdjusted: false,
      syncTime: 0,
      syncGoal: levelData.index === 0 ? 4.0 : 6.0,
      syncDone: false,
      balanceTime: 0,
      balanceGoal: levelData.index === 0 ? 5.0 : 7.0,
      balanceDone: false,
      nodesGoal: levelData.index === 0 ? 1 : 2,
      nodesDone: false,
      completedCount: 0,
      totalCount: 4
    };

    state.statusMessage = "";
    state.statusReason = "";
  }

  GM.createGameState = createGameState;
  GM.applyLevelToState = applyLevelToState;
})(window);
