import { CONFIG } from "../config.js";
import { Courier } from "../entities/Courier.js";
import { InputHandler } from "./InputHandler.js";
import { Renderer } from "./Renderer.js";

/**
 * Core game controller managing the requestAnimationFrame loop and state.
 */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.input = new InputHandler();
    const firstRoof = this.renderer.environment.rooftops[0];
    this.courier = new Courier(firstRoof.x + 60, firstRoof.y - 42);

    this.isRunning = false;
    this.lastTimestamp = 0;
    this.rafId = null;

    this.state = {
      elapsedTime: 0,
      fps: 0,
    };

    this._frameCount = 0;
    this._fpsTimer = 0;
    this._loop = this._loop.bind(this);
  }

  /**
   * Starts the game loop.
   */
  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  /**
   * Stops the game loop.
   */
  stop() {
    if (!this.isRunning) return;
    this.isRunning = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /**
   * Main animation frame callback.
   * @param {number} timestamp
   */
  _loop(timestamp) {
    if (!this.isRunning) return;

    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(rawDt, CONFIG.MAX_DELTA_TIME);

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this._loop);
  }

  /**
   * Updates game state.
   * @param {number} dt - Delta time in seconds.
   */
  update(dt) {
    this.state.elapsedTime += dt;
    this.courier.update(dt, this.renderer.environment.rooftops, this.input);

    this._frameCount += 1;
    this._fpsTimer += dt;
    if (this._fpsTimer >= 1) {
      this.state.fps = this._frameCount;
      this._frameCount = 0;
      this._fpsTimer -= 1;
    }
  }

  /**
   * Renders the current game state.
   */
  render() {
    this.renderer.render(this.state, this.courier);
  }
}
