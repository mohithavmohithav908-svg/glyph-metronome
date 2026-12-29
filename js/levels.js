(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  // Foundational data architecture for two playable levels.
  // Puzzle progression, hazard damage, and wind-force tuning belong to later milestones.
  GM.LEVELS = [
    {
      index: 0,
      id: "level-1",
      name: "Sunwell Courtyard",
      subtitle: "Level 1 — Introduction Stage (Calm Winds & Steady Tempo)",
      timeLimit: 150,
      playerSpawn: { x: 112, y: 514 },
      platformTempo: {
        bpm: 92,
        targetBpm: 92,
        syncTolerance: 14,
        nearTolerance: 28,
        shiftInterval: 24,
        tempoShifts: [92, 100, 92]
      },
      desertWinds: {
        enabled: false,
        direction: 1,
        baseStrength: 0,
        maxStrength: 0,
        gustInterval: 999,
        gustDuration: 0,
        label: "Calm"
      },
      sandstone: {
        skyVariant: "dawn",
        bounds: { left: 38, right: 1242, top: 24, bottom: 720 },
        duneLayers: [
          { baseY: 465, amplitude: 32, frequency: 0.0045, phase: 0.2, color: "#321f14" },
          { baseY: 515, amplitude: 24, frequency: 0.0065, phase: 1.7, color: "#4a2f1d" },
          { baseY: 560, amplitude: 16, frequency: 0.0085, phase: 3.1, color: "#68442a" }
        ],
        backgroundPillars: [
          { x: 170, y: 310, width: 38, height: 270 },
          { x: 430, y: 260, width: 46, height: 320 },
          { x: 860, y: 280, width: 42, height: 300 },
          { x: 1090, y: 320, width: 36, height: 260 }
        ],
        groundBlocks: [
          { id: "ground-start", x: 0, y: 570, width: 360, height: 150, kind: "floor" },
          { id: "ledge-mid", x: 360, y: 540, width: 150, height: 180, kind: "step" },
          { id: "ledge-far", x: 820, y: 540, width: 160, height: 180, kind: "step" },
          { id: "ground-goal", x: 980, y: 570, width: 300, height: 150, kind: "floor" },
          { id: "platform-upper-left", x: 250, y: 482, width: 150, height: 24, kind: "ledge" },
          { id: "platform-upper-right", x: 930, y: 476, width: 150, height: 24, kind: "ledge" }
        ]
      },
      obelisks: [
        { id: "obelisk-start", x: 64, y: 430, width: 40, height: 140, rune: "sun", isGoal: false },
        { id: "obelisk-mid", x: 622, y: 120, width: 36, height: 108, rune: "pulse", isGoal: false },
        { id: "obelisk-goal", x: 1170, y: 410, width: 46, height: 160, rune: "crown", isGoal: true }
      ],
      pendulumWeights: [
        {
          id: "pendulum-1",
          pivotX: 640,
          pivotY: 160,
          armLength: 190,
          initialAngle: 0.42,
          maxAngle: 0.58,
          swingSpeed: 1.5,
          mass: 18,
          bobRadius: 24,
          phaseOffset: 0
        }
      ],
      metronomeNodes: [
        { id: "node-1", x: 325, y: 422, radius: 20, beatOffset: 0, hitWindow: 0.2 },
        { id: "node-2", x: 640, y: 412, radius: 22, beatOffset: 1, hitWindow: 0.2 },
        { id: "node-3", x: 1005, y: 416, radius: 20, beatOffset: 2, hitWindow: 0.2 }
      ],
      movingPlatforms: [
        {
          id: "mplat-1",
          startX: 525,
          startY: 500,
          endX: 690,
          endY: 500,
          width: 118,
          height: 22,
          speed: 0.48,
          beatsPerCycle: 4,
          tempoSynced: true,
          initialProgress: 0.25
        }
      ],
      tiltingBeams: [
        {
          id: "beam-1",
          fulcrumX: 665,
          fulcrumY: 605,
          length: 250,
          thickness: 18,
          initialAngle: -0.05,
          maxAngle: 0.34,
          damping: 0.94
        }
      ],
      crystalPayload: {
        id: "crystal-1",
        x: 206,
        y: 536,
        radius: 18
      }
    },
    {
      index: 1,
      id: "level-2",
      name: "Windward Arch",
      subtitle: "Level 2 — Final Challenge (Twin Pendulums & Rapid Shifts)",
      timeLimit: 120,
      playerSpawn: { x: 100, y: 494 },
      platformTempo: {
        bpm: 112,
        targetBpm: 112,
        syncTolerance: 8,
        nearTolerance: 18,
        shiftInterval: 10,
        tempoShifts: [112, 136, 88, 128]
      },
      desertWinds: {
        enabled: true,
        direction: -1,
        baseStrength: 38,
        maxStrength: 88,
        gustInterval: 5.5,
        gustDuration: 2.8,
        label: "Crosswind"
      },
      sandstone: {
        skyVariant: "dusk",
        bounds: { left: 38, right: 1242, top: 24, bottom: 720 },
        duneLayers: [
          { baseY: 455, amplitude: 38, frequency: 0.005, phase: 1.1, color: "#271812" },
          { baseY: 505, amplitude: 28, frequency: 0.007, phase: 2.5, color: "#3d261b" },
          { baseY: 562, amplitude: 18, frequency: 0.009, phase: 0.4, color: "#573926" }
        ],
        backgroundPillars: [
          { x: 140, y: 240, width: 40, height: 330 },
          { x: 385, y: 220, width: 52, height: 350 },
          { x: 640, y: 260, width: 44, height: 310 },
          { x: 920, y: 215, width: 50, height: 355 },
          { x: 1120, y: 295, width: 38, height: 275 }
        ],
        groundBlocks: [
          { id: "ground-start", x: 0, y: 550, width: 290, height: 170, kind: "floor" },
          { id: "ledge-island-a", x: 340, y: 465, width: 150, height: 24, kind: "ledge" },
          { id: "ledge-center", x: 580, y: 520, width: 120, height: 200, kind: "step" },
          { id: "ledge-island-b", x: 790, y: 445, width: 155, height: 24, kind: "ledge" },
          { id: "ground-goal", x: 990, y: 550, width: 290, height: 170, kind: "floor" },
          { id: "platform-high", x: 565, y: 382, width: 150, height: 22, kind: "ledge" }
        ]
      },
      obelisks: [
        { id: "obelisk-start", x: 52, y: 405, width: 38, height: 145, rune: "wind", isGoal: false },
        { id: "obelisk-west", x: 400, y: 340, width: 30, height: 125, rune: "pulse", isGoal: false },
        { id: "obelisk-east", x: 852, y: 320, width: 30, height: 125, rune: "pulse", isGoal: false },
        { id: "obelisk-goal", x: 1175, y: 385, width: 48, height: 165, rune: "crown", isGoal: true }
      ],
      pendulumWeights: [
        {
          id: "pendulum-1",
          pivotX: 415,
          pivotY: 110,
          armLength: 205,
          initialAngle: 0.48,
          maxAngle: 0.62,
          swingSpeed: 1.85,
          mass: 22,
          bobRadius: 23,
          phaseOffset: 0
        },
        {
          id: "pendulum-2",
          pivotX: 865,
          pivotY: 110,
          armLength: 205,
          initialAngle: -0.48,
          maxAngle: 0.62,
          swingSpeed: 1.85,
          mass: 22,
          bobRadius: 23,
          phaseOffset: Math.PI
        }
      ],
      metronomeNodes: [
        { id: "node-1", x: 245, y: 420, radius: 19, beatOffset: 0, hitWindow: 0.16 },
        { id: "node-2", x: 640, y: 326, radius: 22, beatOffset: 1, hitWindow: 0.16 },
        { id: "node-3", x: 1030, y: 420, radius: 19, beatOffset: 2, hitWindow: 0.16 }
      ],
      movingPlatforms: [
        {
          id: "mplat-1",
          startX: 255,
          startY: 575,
          endX: 455,
          endY: 515,
          width: 106,
          height: 20,
          speed: 0.78,
          beatsPerCycle: 3,
          tempoSynced: true,
          initialProgress: 0.15
        },
        {
          id: "mplat-2",
          startX: 715,
          startY: 515,
          endX: 880,
          endY: 575,
          width: 106,
          height: 20,
          speed: 0.78,
          beatsPerCycle: 3,
          tempoSynced: true,
          initialProgress: 0.75
        }
      ],
      tiltingBeams: [
        {
          id: "beam-1",
          fulcrumX: 640,
          fulcrumY: 478,
          length: 230,
          thickness: 16,
          initialAngle: 0.08,
          maxAngle: 0.38,
          damping: 0.92
        }
      ],
      crystalPayload: {
        id: "crystal-2",
        x: 195,
        y: 516,
        radius: 18
      }
    }
  ];
})(window);
