(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  GM.CONFIG = {
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DT: 0.05,
    TOTAL_LEVELS: 2,
    DEFAULT_BPM: 92,
    MIN_BPM: 60,
    MAX_BPM: 160,
    BPM_STEP: 8,
    PENDULUM_WEIGHT: {
      MIN_RATIO: 0.25,
      MAX_RATIO: 1.0,
      KEY_SPEED: 0.65
    },
    PHYSICS: {
      GRAVITY: 1450,
      PLAYER_MOVE_SPEED: 290,
      PLAYER_JUMP_SPEED: 560,
      PLAYER_WIDTH: 34,
      PLAYER_HEIGHT: 56,
      MAX_FALL_SPEED: 920
    },
    GAME_STATES: {
      TITLE: "title",
      PLAYING: "playing",
      PAUSED: "paused",
      LEVEL_COMPLETE: "level_complete",
      WON: "won",
      LOST: "lost"
    },
    GLYPH_SYMBOLS: ["◈", "⌖", "⌬", "⟁", "⧖", "☩", "ᛟ", "ᛉ", "ᚦ", "☉"],
    COLORS: {
      // Deep ancient temple shadows
      obsidian: "#0d0805",
      deepShadow: "#170e09",
      umberDark: "#24170f",
      umberMid: "#362317",

      // Sky gradients (dawn = eclipsed ember, dusk = cursed twilight)
      skyTop: "#0e0806",
      skyMid: "#3d2215",
      skyBottom: "#9d6e43",
      sunCore: "#1c120d",
      sunCorona: "#e6b86a",
      sunGlow: "rgba(214, 155, 76, 0.24)",

      // Dunes & distant monoliths
      duneFar: "#382418",
      duneMid: "#523522",
      duneNear: "#6e492e",
      monolithFar: "#24170f",
      monolithMid: "#301f14",

      // Weathered sandstone beige & dark brown masonry
      sandstone: "#9a744f",
      sandstoneBeige: "#c9a679",
      sandstoneLight: "#dfc298",
      sandstoneMid: "#7b5839",
      sandstoneDark: "#49311e",
      sandstoneShadow: "#1f130b",

      // Obelisks & muted antique gold
      obeliskBody: "#5f442d",
      obeliskEdge: "#8d6b4a",
      obeliskTrim: "#c89b54",
      goldMuted: "#b68842",
      goldBright: "#e5c27b",
      goldDark: "#6a4c21",

      // Spectral cyan glyph & crystal lighting
      glyphGlow: "#52e5d4",
      glyphSoft: "rgba(82, 229, 212, 0.35)",
      glyphDim: "#2d5c58",
      crystalCore: "#c7fff8",
      crystalMid: "#4de0ce",
      crystalEdge: "#178e83",

      // Pendulum & ancient bronze mechanisms
      pendulumMetal: "#261f1b",
      pendulumIron: "#42352e",
      pendulumAccent: "#c89b54",

      // Player silhouette & rim accents
      playerCloak: "#1e2e36",
      playerCloakLight: "#334d59",
      playerScarf: "#cf9b4d",

      // Atmosphere & danger
      windParticle: "rgba(222, 192, 146, 0.55)",
      fogWarm: "rgba(182, 134, 86, 0.14)",
      fogCool: "rgba(92, 128, 124, 0.08)",
      danger: "#c95b3c"
    }
  };
})(window);
