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

    const btnHudTitle = document.getElementById("btn-hud-title");
    const btnPause = document.getElementById("btn-pause");
    const btnRestart = document.getElementById("btn-restart");

    // Title screen elements
    const titleScreen = document.getElementById("title-screen");
    const viewHome = document.getElementById("title-view-home");
    const viewLevels = document.getElementById("title-view-levels");
    const viewControls = document.getElementById("title-view-controls");
    const titleSelectedPill = document.getElementById("title-selected-pill");

    const btnTitlePlay = document.getElementById("btn-title-play");
    const btnTitleLevels = document.getElementById("btn-title-levels");
    const btnTitleControls = document.getElementById("btn-title-controls");
    const btnLevelsBack = document.getElementById("btn-levels-back");
    const btnControlsBack = document.getElementById("btn-controls-back");

    const cardL1 = document.getElementById("card-level-1");
    const cardL2 = document.getElementById("card-level-2");
    const badgeL1 = document.getElementById("badge-level-1");
    const badgeL2 = document.getElementById("badge-level-2");
    const metaL2 = document.getElementById("meta-level-2");
    const btnSelectL1 = document.getElementById("btn-select-l1");
    const btnSelectL2 = document.getElementById("btn-select-l2");

    // Pause / End overlay elements
    const overlay = document.getElementById("overlay");
    const overlayKicker = document.getElementById("overlay-kicker");
    const overlayTitle = document.getElementById("overlay-title");
    const overlayMessage = document.getElementById("overlay-message");
    const btnPrimary = document.getElementById("btn-primary");
    const btnSecondary = document.getElementById("btn-secondary");
    const btnReturnTitle = document.getElementById("btn-return-title");

    let game = null;
    let activeTitleView = "home";

    function setTitleView(viewName) {
      activeTitleView = viewName;
      titleScreen.dataset.view = viewName;

      const views = {
        home: viewHome,
        levels: viewLevels,
        controls: viewControls
      };

      Object.keys(views).forEach((key) => {
        const isTarget = key === viewName;
        views[key].classList.toggle("is-active", isTarget);
        views[key].setAttribute("aria-hidden", isTarget ? "false" : "true");
      });
    }

    function syncLevelSelectionUI(state) {
      const current = state.levelProgression.currentLevel;
      const l1Done = state.levelProgression.completedLevels.includes(0);
      const l2Unlocked = state.levelProgression.unlockedLevel >= 1;
      const l2Done = state.levelProgression.completedLevels.includes(1);

      titleSelectedPill.innerHTML = `Ready: <strong>Level ${current + 1} — ${state.levelProgression.levelName}</strong>`;

      // Level 1 card
      cardL1.classList.toggle("is-selected", current === 0);
      badgeL1.textContent = l1Done ? "Completed" : "Available";
      badgeL1.className = `level-status-badge ${l1Done ? "badge-completed" : "badge-available"}`;
      btnSelectL1.textContent = l1Done ? "Replay Level 1" : "Play Level 1";

      // Level 2 card (locked until Level 1 is completed)
      cardL2.classList.toggle("is-locked", !l2Unlocked);
      cardL2.classList.toggle("is-unlocked", l2Unlocked);
      cardL2.classList.toggle("is-selected", current === 1 && l2Unlocked);
      btnSelectL2.disabled = !l2Unlocked;

      if (l2Unlocked) {
        badgeL2.textContent = l2Done ? "Completed" : "Available";
        badgeL2.className = `level-status-badge ${l2Done ? "badge-completed" : "badge-available"}`;
        metaL2.textContent = "112 BPM • 150s • Twin Pendulums";
        btnSelectL2.textContent = l2Done ? "Replay Level 2" : "Play Level 2";
        btnSelectL2.classList.add("btn-primary");
      } else {
        badgeL2.innerHTML =
          '<svg class="lock-icon" viewBox="0 0 16 16" aria-hidden="true">' +
          '<path d="M4 7V5a4 4 0 0 1 8 0v2h1a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h1zm2 0h4V5a2 2 0 1 0-4 0v2z" fill="currentColor" />' +
          "</svg> Locked";
        badgeL2.className = "level-status-badge badge-locked";
        metaL2.textContent = "Complete Level 1 to unlock";
        btnSelectL2.textContent = "Locked";
        btnSelectL2.classList.remove("btn-primary");
      }
    }

    function updateUI(state) {
      const { TITLE, PLAYING, PAUSED, LEVEL_COMPLETE, WON, LOST } = GM.CONFIG.GAME_STATES;

      hudLevel.textContent = `${state.levelProgression.currentLevel + 1} / ${state.levelProgression.totalLevels}`;
      hudScore.textContent = String(state.score.current);
      hudTimer.textContent = `${state.timer.remaining.toFixed(1)}s`;
      hudTempo.textContent = `${state.platformTempo.bpm} BPM`;
      hudWind.textContent = state.desertWinds.label;
      hudState.textContent = STATUS_LABELS[state.status] || state.status;

      btnHudTitle.disabled = state.status === TITLE;
      btnPause.disabled = state.status !== PLAYING && state.status !== PAUSED;
      btnPause.textContent = state.status === PAUSED ? "Resume" : "Pause";
      btnRestart.disabled = state.status === TITLE;

      syncLevelSelectionUI(state);

      if (state.status === TITLE) {
        titleScreen.classList.add("is-visible");
        titleScreen.setAttribute("aria-hidden", "false");
        overlay.classList.add("is-hidden");
        overlay.setAttribute("aria-hidden", "true");
        return;
      }

      titleScreen.classList.remove("is-visible");
      titleScreen.setAttribute("aria-hidden", "true");

      if (state.status === PLAYING) {
        overlay.classList.add("is-hidden");
        overlay.setAttribute("aria-hidden", "true");
        return;
      }

      overlay.classList.remove("is-hidden");
      overlay.setAttribute("aria-hidden", "false");
      btnSecondary.hidden = true;

      if (state.status === PAUSED) {
        overlayKicker.textContent = state.levelProgression.levelName;
        overlayTitle.textContent = "Paused";
        overlayMessage.textContent = "Simulation paused. Resume to continue or restart the current level.";
        btnPrimary.textContent = "Resume";
        btnSecondary.textContent = "Restart";
        btnSecondary.hidden = false;
      } else if (state.status === LEVEL_COMPLETE) {
        overlayKicker.textContent = state.levelProgression.levelName;
        overlayTitle.textContent = "Level Complete";
        overlayMessage.textContent = `${state.statusReason || "Objective complete."} Level 2: Windward Arch is now unlocked.`;
        btnPrimary.textContent = "Next Level";
        btnSecondary.textContent = "Replay";
        btnSecondary.hidden = false;
      } else if (state.status === WON) {
        overlayKicker.textContent = "All Sanctuaries Cleared";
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

    // HUD buttons
    btnHudTitle.addEventListener("click", () => {
      setTitleView("home");
      game.returnToTitle();
    });
    btnPause.addEventListener("click", () => game.togglePause());
    btnRestart.addEventListener("click", () => game.restartLevel());

    // Title screen navigation & actions
    btnTitlePlay.addEventListener("click", () => {
      game.startGame();
    });
    btnTitleLevels.addEventListener("click", () => {
      setTitleView("levels");
    });
    btnTitleControls.addEventListener("click", () => {
      setTitleView("controls");
    });
    btnLevelsBack.addEventListener("click", () => {
      setTitleView("home");
    });
    btnControlsBack.addEventListener("click", () => {
      setTitleView("home");
    });

    btnSelectL1.addEventListener("click", () => {
      setTitleView("home");
      game.startGame(0);
    });
    btnSelectL2.addEventListener("click", () => {
      if (!game.isLevelUnlocked(1)) {
        return;
      }
      setTitleView("home");
      game.startGame(1);
    });

    // Pause / End overlay buttons
    btnPrimary.addEventListener("click", () => {
      const { PAUSED, LEVEL_COMPLETE, WON, LOST } = GM.CONFIG.GAME_STATES;
      const st = game.state.status;
      if (st === PAUSED) {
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

    btnReturnTitle.addEventListener("click", () => {
      setTitleView("home");
      game.returnToTitle();
    });

    setTitleView("home");
    game.start();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
