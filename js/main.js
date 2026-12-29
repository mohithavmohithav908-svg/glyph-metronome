(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  const STATUS_LABELS = {
    title: "Title",
    playing: "Playing",
    paused: "Paused",
    level_complete: "Level Clear",
    won: "Victory",
    lost: "Defeated"
  };

  function init() {
    const canvas = document.getElementById("game-canvas");
    const hudLevel = document.getElementById("hud-level");
    const hudScore = document.getElementById("hud-score");
    const hudTimer = document.getElementById("hud-timer");
    const hudTempo = document.getElementById("hud-tempo");
    const hudWind = document.getElementById("hud-wind");
    const hudState = document.getElementById("hud-state");

    const btnPause = document.getElementById("btn-pause");
    const btnRestart = document.getElementById("btn-restart");

    const overlay = document.getElementById("overlay");
    const overlayKicker = document.getElementById("overlay-kicker");
    const overlayTitle = document.getElementById("overlay-title");
    const overlayMessage = document.getElementById("overlay-message");
    const overlayMeta = document.getElementById("overlay-meta");
    const btnPrimary = document.getElementById("btn-primary");
    const btnSecondary = document.getElementById("btn-secondary");
    const btnSelectL1 = document.getElementById("btn-select-l1");
    const btnSelectL2 = document.getElementById("btn-select-l2");

    let game = null;

    function syncLevelButtons(activeIndex) {
      btnSelectL1.classList.toggle("is-active", activeIndex === 0);
      btnSelectL2.classList.toggle("is-active", activeIndex === 1);
    }

    function updateUI(state) {
      const { TITLE, PLAYING, PAUSED, LEVEL_COMPLETE, WON, LOST } = GM.CONFIG.GAME_STATES;

      hudLevel.textContent = `${state.levelProgression.currentLevel + 1} / ${state.levelProgression.totalLevels}`;
      hudScore.textContent = String(state.score.current);
      hudTimer.textContent = `${state.timer.remaining.toFixed(1)}s`;
      hudTempo.textContent = `${state.platformTempo.bpm} BPM`;
      hudWind.textContent = state.desertWinds.label;
      hudState.textContent = STATUS_LABELS[state.status] || state.status;

      btnPause.disabled = state.status !== PLAYING && state.status !== PAUSED;
      btnPause.textContent = state.status === PAUSED ? "Resume" : "Pause";
      btnRestart.disabled = state.status === TITLE;

      syncLevelButtons(state.levelProgression.currentLevel);

      if (state.status === PLAYING) {
        overlay.classList.add("is-hidden");
        return;
      }

      overlay.classList.remove("is-hidden");
      overlayMeta.classList.toggle("is-hidden", state.status !== TITLE);
      btnSecondary.hidden = true;

      if (state.status === TITLE) {
        overlayKicker.textContent = "Milestone 2 • Horror Temple Visuals";
        overlayTitle.textContent = "Glyph Metronome";
        overlayMessage.textContent = `${state.levelProgression.levelSubtitle} — Ancient sandstone monoliths, animated carved glyphs, pendulum mechanisms, fog, dust, and cinematic lighting.`;
        btnPrimary.textContent = `Start Level ${state.levelProgression.currentLevel + 1}`;
      } else if (state.status === PAUSED) {
        overlayKicker.textContent = state.levelProgression.levelName;
        overlayTitle.textContent = "Paused";
        overlayMessage.textContent = "Simulation paused. Resume to continue or restart the current level.";
        btnPrimary.textContent = "Resume";
        btnSecondary.textContent = "Restart";
        btnSecondary.hidden = false;
      } else if (state.status === LEVEL_COMPLETE) {
        overlayKicker.textContent = state.levelProgression.levelName;
        overlayTitle.textContent = "Level Complete";
        overlayMessage.textContent = state.statusReason || "Proceed to the next level.";
        btnPrimary.textContent = "Next Level";
        btnSecondary.textContent = "Replay";
        btnSecondary.hidden = false;
      } else if (state.status === WON) {
        overlayKicker.textContent = "All Levels Complete";
        overlayTitle.textContent = "Victory";
        overlayMessage.textContent = state.statusReason || "Both levels cleared.";
        btnPrimary.textContent = "Play Again";
      } else if (state.status === LOST) {
        overlayKicker.textContent = state.levelProgression.levelName;
        overlayTitle.textContent = "Run Lost";
        overlayMessage.textContent = state.statusReason || "Try again.";
        btnPrimary.textContent = "Retry Level";
      }
    }

    game = new GM.GlyphMetronomeGame(canvas, updateUI);
    root.__glyphMetronomeGame = game;

    btnPause.addEventListener("click", () => game.togglePause());
    btnRestart.addEventListener("click", () => game.restartLevel());

    btnSelectL1.addEventListener("click", () => game.loadLevel(0, GM.CONFIG.GAME_STATES.TITLE));
    btnSelectL2.addEventListener("click", () => game.loadLevel(1, GM.CONFIG.GAME_STATES.TITLE));

    btnPrimary.addEventListener("click", () => {
      const { TITLE, PAUSED, LEVEL_COMPLETE, WON, LOST } = GM.CONFIG.GAME_STATES;
      const st = game.state.status;
      if (st === TITLE) {
        game.startGame();
      } else if (st === PAUSED) {
        game.togglePause();
      } else if (st === LEVEL_COMPLETE) {
        game.nextLevel();
      } else if (st === WON) {
        game.startGame(0);
      } else if (st === LOST) {
        game.restartLevel();
      }
    });

    btnSecondary.addEventListener("click", () => {
      game.restartLevel();
    });

    game.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
