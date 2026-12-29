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
    const appShell = document.getElementById("app-shell");
    const canvas = document.getElementById("game-canvas");

    // Top HUD
    const hudLevelName = document.getElementById("hud-level-name");
    const hudLevel = document.getElementById("hud-level");
    const hudScore = document.getElementById("hud-score");
    const metricTimer = document.getElementById("metric-timer");
    const hudTimer = document.getElementById("hud-timer");
    const hudTempo = document.getElementById("hud-tempo");
    const hudBeat = document.getElementById("hud-beat");
    const hudTempoDot = document.getElementById("hud-tempo-dot");
    const btnTempoDown = document.getElementById("btn-tempo-down");
    const btnTempoUp = document.getElementById("btn-tempo-up");
    const hudWind = document.getElementById("hud-wind");
    const hudState = document.getElementById("hud-state");
    const hudHazard = document.getElementById("hud-hazard");
    const hudHazardText = document.getElementById("hud-hazard-text");

    const btnHudTitle = document.getElementById("btn-hud-title");
    const btnPause = document.getElementById("btn-pause");
    const btnRestart = document.getElementById("btn-restart");

    // Bottom Telemetry Strip
    const telePendulumVal = document.getElementById("tele-pendulum-val");
    const telePendulumA = document.getElementById("tele-pendulum-a");
    const telePendulumB = document.getElementById("tele-pendulum-b");
    const teleWeightSlider = document.getElementById("tele-weight-slider");
    const teleWeightVal = document.getElementById("tele-weight-val");
    const teleCrystalVal = document.getElementById("tele-crystal-val");
    const teleCrystalBar = document.getElementById("tele-crystal-bar");
    const teleCadenceVal = document.getElementById("tele-cadence-val");
    const teleCadenceFill = document.getElementById("tele-cadence-fill");
    const teleCadenceDot = document.getElementById("tele-cadence-dot");
    const teleBeamVal = document.getElementById("tele-beam-val");
    const teleBeamBar = document.getElementById("tele-beam-bar");
    const teleObjVal = document.getElementById("tele-obj-val");
    const teleObjBar = document.getElementById("tele-obj-bar");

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

    function setTitleView(viewName) {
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

      cardL1.classList.toggle("is-selected", current === 0);
      badgeL1.textContent = l1Done ? "Completed" : "Available";
      badgeL1.className = `level-status-badge ${l1Done ? "badge-completed" : "badge-available"}`;
      btnSelectL1.textContent = l1Done ? "Replay Level 1" : "Play Level 1";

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

    function updateTelemetry(state) {
      // 1. Pendulum position indicator
      const pendulums = state.pendulumWeights;
      if (pendulums.length > 0) {
        const p0 = pendulums[0];
        const norm0 = p0.maxAngle > 0 ? p0.angle / p0.maxAngle : 0;
        const pct0 = 50 + norm0 * 44;
        const deg0 = Math.round((p0.angle * 180) / Math.PI);
        telePendulumA.style.left = `${pct0}%`;

        if (pendulums.length > 1) {
          const p1 = pendulums[1];
          const norm1 = p1.maxAngle > 0 ? p1.angle / p1.maxAngle : 0;
          const pct1 = 50 + norm1 * 44;
          const deg1 = Math.round((p1.angle * 180) / Math.PI);
          telePendulumB.classList.remove("is-hidden");
          telePendulumB.style.left = `${pct1}%`;
          telePendulumVal.textContent = `${deg0 >= 0 ? "+" : ""}${deg0}° / ${deg1 >= 0 ? "+" : ""}${deg1}°`;
        } else {
          telePendulumB.classList.add("is-hidden");
          telePendulumVal.textContent = `${deg0 >= 0 ? "+" : ""}${deg0}°`;
        }

        const ratioPct = Math.round((p0.targetWeightRatio || p0.weightRatio || 0.76) * 100);
        const intervalMs = Math.round(state.platformTempo.beatDuration * 1000);
        if (document.activeElement !== teleWeightSlider) {
          teleWeightSlider.value = String(ratioPct);
        }
        teleWeightVal.textContent = `${ratioPct}% • ${intervalMs}ms`;
      }

      // 2. Crystal stability meter with live balance status
      const stability = Math.max(
        0,
        Math.min(100, Math.round((state.crystalPayload.integrity / state.crystalPayload.maxIntegrity) * 100))
      );
      const statusLabel = state.crystalPayload.unsafeWarning
        ? "CRITICAL"
        : state.platformTempo.syncState === "synced"
          ? "STABLE"
          : "DRIFT";
      teleCrystalVal.textContent = `${statusLabel} • ${stability}%`;
      teleCrystalBar.style.width = `${stability}%`;
      if (stability >= 60 && !state.crystalPayload.unsafeWarning) {
        teleCrystalVal.className = "tele-val tele-teal";
        teleCrystalBar.className = "meter-fill fill-teal";
      } else if (stability >= 30 && !state.crystalPayload.unsafeWarning) {
        teleCrystalVal.className = "tele-val tele-amber";
        teleCrystalBar.className = "meter-fill fill-amber";
      } else {
        teleCrystalVal.className = "tele-val tele-danger";
        teleCrystalBar.className = "meter-fill fill-danger";
      }

      // 3. Platform cadence indicator
      const mp = state.movingPlatforms[0];
      if (mp) {
        const pct = Math.round(mp.progress * 100);
        const dirArrow = mp.direction >= 0 ? "→" : "←";
        const syncState = state.platformTempo.syncState || (state.platformTempo.inSync ? "synced" : "desynced");
        const syncText = syncState === "synced"
          ? "SAFE"
          : syncState === "near"
            ? `NEAR ${state.platformTempo.targetBpm}`
            : `TUNE ${state.platformTempo.targetBpm}`;
        teleCadenceFill.style.width = `${pct}%`;
        teleCadenceVal.textContent = `${syncText} • ${pct}% ${dirArrow}`;
        teleCadenceVal.className = syncState === "synced"
          ? "tele-val tele-teal"
          : syncState === "near"
            ? "tele-val tele-amber"
            : "tele-val tele-danger";
      }
      teleCadenceDot.classList.toggle("is-beat", state.platformTempo.inBeatWindow);

      // 4. Beam balance indicator
      const beam = state.tiltingBeams[0];
      if (beam) {
        const deg = (beam.angle * 180) / Math.PI;
        teleBeamVal.textContent = `${deg >= 0 ? "+" : ""}${deg.toFixed(1)}°`;
        teleBeamBar.style.transform = `rotate(${Math.max(-20, Math.min(20, deg * 1.15))}deg)`;
      }

      // 5. Objective progress tracker
      const obj = state.objectives;
      if (obj) {
        const objPct = Math.round((obj.completedCount / obj.totalCount) * 100);
        teleObjVal.textContent = `${obj.completedCount}/${obj.totalCount} Done`;
        teleObjBar.style.width = `${objPct}%`;
      } else {
        const totalNodes = state.metronomeNodes.length;
        const syncedNodes = state.score.nodesSynced;
        const crystalDelivered = state.crystalPayload.delivered ? 1 : 0;
        const totalObjectives = totalNodes + 1;
        const doneObjectives = syncedNodes + crystalDelivered;
        const objPct = totalObjectives > 0 ? Math.round((doneObjectives / totalObjectives) * 100) : 0;
        teleObjVal.textContent = crystalDelivered
          ? `${syncedNodes}/${totalNodes} • Delivered`
          : `${syncedNodes}/${totalNodes} Nodes`;
        teleObjBar.style.width = `${objPct}%`;
      }

      // Environmental hazard indicator (prominent warning for Level 2)
      const isLevel2 = state.levelProgression.currentLevel === 1;
      const gustActive = state.desertWinds.gustActive;
      const warningActive = state.desertWinds.warningActive;
      if (isLevel2) {
        if (gustActive) {
          hudHazard.className = "hazard-pill is-danger";
          hudHazardText.textContent = "HAZARD: Gust Surge!";
        } else if (warningActive) {
          hudHazard.className = "hazard-pill is-danger";
          hudHazardText.textContent = `WARNING: Gust Incoming ${state.desertWinds.direction > 0 ? "→" : "←"}`;
        } else {
          hudHazard.className = "hazard-pill is-caution";
          hudHazardText.textContent = "HAZARD: Crosswind & Twin Pendulums";
        }
      } else {
        hudHazard.className = "hazard-pill is-calm";
        hudHazardText.textContent = "Hazards: Calm";
      }
    }

    function updateUI(state) {
      const { TITLE, PLAYING, PAUSED, LEVEL_COMPLETE, WON, LOST } = GM.CONFIG.GAME_STATES;

      appShell.dataset.mode = state.status;
      hudLevelName.textContent = state.levelProgression.levelName;
      hudLevel.textContent = `${state.levelProgression.currentLevel + 1} / ${state.levelProgression.totalLevels}`;
      hudScore.textContent = String(state.score.current);
      hudTimer.textContent = `${state.timer.remaining.toFixed(1)}s`;
      metricTimer.classList.toggle("is-warning", state.status === PLAYING && state.timer.remaining <= 20);
      hudTempo.textContent = `${state.platformTempo.bpm} BPM`;
      hudBeat.textContent = `B${(state.platformTempo.currentBeat % 4) + 1}`;
      hudTempoDot.classList.toggle("is-beat", state.platformTempo.inBeatWindow);
      hudWind.textContent = state.desertWinds.label;
      hudState.textContent = STATUS_LABELS[state.status] || state.status;

      btnHudTitle.disabled = state.status === TITLE;
      btnPause.disabled = state.status !== PLAYING && state.status !== PAUSED;
      btnPause.textContent = state.status === PAUSED ? "Resume" : "Pause";
      btnRestart.disabled = state.status === TITLE;

      syncLevelSelectionUI(state);
      updateTelemetry(state);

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
        overlayMessage.textContent = `${state.statusReason || "Objective complete."} Final Score: ${state.score.current}. Level 2: Windward Arch is now unlocked.`;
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
    teleWeightSlider.addEventListener("input", () => {
      const ratio = Number(teleWeightSlider.value) / 100;
      game.setPendulumWeightRatio(ratio);
    });
    btnTempoDown.addEventListener("click", () => game.adjustTempo(-GM.CONFIG.BPM_STEP));
    btnTempoUp.addEventListener("click", () => game.adjustTempo(GM.CONFIG.BPM_STEP));
    btnHudTitle.addEventListener("click", () => {
      setTitleView("home");
      game.returnToTitle();
    });
    btnPause.addEventListener("click", () => game.togglePause());
    btnRestart.addEventListener("click", () => game.restartLevel());

    // Title screen navigation & actions
    btnTitlePlay.addEventListener("click", () => game.startGame());
    btnTitleLevels.addEventListener("click", () => setTitleView("levels"));
    btnTitleControls.addEventListener("click", () => setTitleView("controls"));
    btnLevelsBack.addEventListener("click", () => setTitleView("home"));
    btnControlsBack.addEventListener("click", () => setTitleView("home"));

    btnSelectL1.addEventListener("click", () => {
      setTitleView("home");
      game.startGame(0);
    });
    btnSelectL2.addEventListener("click", () => {
      if (!game.isLevelUnlocked(1)) return;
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

    btnSecondary.addEventListener("click", () => game.restartLevel());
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
