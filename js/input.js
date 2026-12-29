(function (root) {
  "use strict";

  const GM = (root.GlyphMetronome = root.GlyphMetronome || {});

  const PREVENT_DEFAULT_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space"
  ]);

  class InputManager {
    constructor(canvas, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;

      this.heldKeys = new Set();
      this.pressedKeys = new Set();

      this.mouse = {
        x: 0,
        y: 0,
        inside: false,
        down: false,
        clicked: false,
        clickX: 0,
        clickY: 0
      };

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onMouseMove = this._handleMouseMove.bind(this);
      this._onMouseDown = this._handleMouseDown.bind(this);
      this._onMouseUp = this._handleMouseUp.bind(this);
      this._onMouseLeave = this._handleMouseLeave.bind(this);
      this._onBlur = this._handleBlur.bind(this);

      window.addEventListener("keydown", this._onKeyDown);
      window.addEventListener("keyup", this._onKeyUp);
      window.addEventListener("blur", this._onBlur);

      this.canvas.addEventListener("mousemove", this._onMouseMove);
      this.canvas.addEventListener("mousedown", this._onMouseDown);
      window.addEventListener("mouseup", this._onMouseUp);
      this.canvas.addEventListener("mouseleave", this._onMouseLeave);
    }

    _handleKeyDown(event) {
      if (PREVENT_DEFAULT_KEYS.has(event.code)) {
        event.preventDefault();
      }
      if (!this.heldKeys.has(event.code)) {
        this.pressedKeys.add(event.code);
      }
      this.heldKeys.add(event.code);
    }

    _handleKeyUp(event) {
      this.heldKeys.delete(event.code);
    }

    _mapPointer(event) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        return { x: 0, y: 0 };
      }
      return {
        x: ((event.clientX - rect.left) / rect.width) * this.logicalWidth,
        y: ((event.clientY - rect.top) / rect.height) * this.logicalHeight
      };
    }

    _handleMouseMove(event) {
      const pos = this._mapPointer(event);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      this.mouse.inside = true;
    }

    _handleMouseDown(event) {
      if (event.button !== 0) {
        return;
      }
      const pos = this._mapPointer(event);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      this.mouse.inside = true;
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouse.clickX = pos.x;
      this.mouse.clickY = pos.y;
    }

    _handleMouseUp() {
      this.mouse.down = false;
    }

    _handleMouseLeave() {
      this.mouse.inside = false;
    }

    _handleBlur() {
      this.heldKeys.clear();
      this.pressedKeys.clear();
      this.mouse.down = false;
    }

    isDown(code) {
      return this.heldKeys.has(code);
    }

    wasPressed(code) {
      return this.pressedKeys.has(code);
    }

    getHorizontalAxis() {
      const left = this.isDown("ArrowLeft") || this.isDown("KeyA") ? 1 : 0;
      const right = this.isDown("ArrowRight") || this.isDown("KeyD") ? 1 : 0;
      return right - left;
    }

    jumpPressed() {
      return this.wasPressed("Space") || this.wasPressed("ArrowUp") || this.wasPressed("KeyW");
    }

    interactPressed() {
      return this.wasPressed("KeyE") || this.wasPressed("Enter");
    }

    tempoDownPressed() {
      return this.wasPressed("BracketLeft") || this.wasPressed("Minus") || this.wasPressed("KeyQ");
    }

    tempoUpPressed() {
      return this.wasPressed("BracketRight") || this.wasPressed("Equal") || this.wasPressed("KeyR");
    }

    getWeightSlideAxis() {
      // Z slides weight UP (faster BPM), X slides weight DOWN (slower BPM)
      const up = this.isDown("KeyZ") ? -1 : 0;
      const down = this.isDown("KeyX") ? 1 : 0;
      return up + down;
    }

    getBeamBalanceAxis() {
      // J / Comma tilts beam left, L / Period tilts beam right to center the crystal
      const left = this.isDown("KeyJ") || this.isDown("Comma") ? -1 : 0;
      const right = this.isDown("KeyL") || this.isDown("Period") ? 1 : 0;
      return left + right;
    }

    consumeClick() {
      if (!this.mouse.clicked) {
        return null;
      }
      this.mouse.clicked = false;
      return { x: this.mouse.clickX, y: this.mouse.clickY };
    }

    endFrame() {
      this.pressedKeys.clear();
      this.mouse.clicked = false;
    }

    destroy() {
      window.removeEventListener("keydown", this._onKeyDown);
      window.removeEventListener("keyup", this._onKeyUp);
      window.removeEventListener("blur", this._onBlur);
      this.canvas.removeEventListener("mousemove", this._onMouseMove);
      this.canvas.removeEventListener("mousedown", this._onMouseDown);
      window.removeEventListener("mouseup", this._onMouseUp);
      this.canvas.removeEventListener("mouseleave", this._onMouseLeave);
    }
  }

  GM.InputManager = InputManager;
})(window);
