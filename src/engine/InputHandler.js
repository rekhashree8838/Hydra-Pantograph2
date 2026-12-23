/**
 * Tracks keyboard input state for player movement and jumping.
 */
export class InputHandler {
  constructor() {
    this.keys = new Set();

    this._onKeyDown = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
  }

  isLeft() {
    return this.keys.has("ArrowLeft") || this.keys.has("KeyA");
  }

  isRight() {
    return this.keys.has("ArrowRight") || this.keys.has("KeyD");
  }

  isJumpPressed() {
    return this.keys.has("Space") || this.keys.has("ArrowUp") || this.keys.has("KeyW");
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
  }
}
