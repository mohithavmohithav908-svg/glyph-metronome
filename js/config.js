(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  GM.CONFIG = {
    LOGICAL_WIDTH: 1280,
    LOGICAL_HEIGHT: 720,
    MAX_DT: 0.05,
    TOTAL_LEVELS: 2,
    DEFAULT_BPM: 92,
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
    COLORS: {
      skyTop: "#2f1e1a",
      skyMid: "#8f4e32",
      skyBottom: "#e6b472",
      sunCore: "#fff0c4",
      sunGlow: "rgba(255, 210, 130, 0.25)",
      duneFar: "#8f5f3c",
      duneMid: "#b57c4e",
      duneNear: "#d09761",
      sandstone: "#c9925c",
      sandstoneLight: "#e3b57d",
      sandstoneDark: "#6e4628",
      sandstoneShadow: "#4a2e1a",
      obeliskBody: "#9d6c45",
      obeliskTrim: "#e7bf84",
      glyphGlow: "#45d8c8",
      glyphDim: "#2d5f5b",
      pendulumMetal: "#3f3229",
      pendulumAccent: "#e4a957",
      crystalCore: "#98fff3",
      crystalEdge: "#21b8a8",
      playerCloak: "#324f5a",
      playerScarf: "#e4a957",
      windParticle: "rgba(247, 224, 181, 0.55)",
      danger: "#d86e4b"
    }
  };
})(window);
