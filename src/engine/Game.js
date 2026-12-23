import { CONFIG } from "../config.js";
import { Courier } from "../entities/Courier.js";
import { Package, PickupEffect } from "../entities/Package.js";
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
    const rooftops = this.renderer.environment.rooftops;
    const firstRoof = rooftops[0];
    this.courier = new Courier(firstRoof.x + 60, firstRoof.y - 42);

    this.packages = rooftops.slice(1).map((roof) => {
      return new Package(roof.x + Math.floor(roof.w / 2) - 11, roof.y - 26);
    });
    this.pickupEffects = [];

    this.isRunning = false;
    this.lastTimestamp = 0;
    this.rafId = null;

    this.state = {
      elapsedTime: 0,
      fps: 0,
      packagesCollected: 0,
      totalPackages: this.packages.length,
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

    for (const pkg of this.packages) {
      if (pkg.checkCollision(this.courier)) {
        this.state.packagesCollected += 1;
        this.courier.carriedPackages += 1;
        this.pickupEffects.push(
          new PickupEffect(pkg.x + pkg.width / 2, pkg.y + pkg.height / 2)
        );
      }
    }
    this.packages = this.packages.filter((pkg) => !pkg.collected);
    this.pickupEffects = this.pickupEffects.filter((effect) => effect.update(dt));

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
    this.renderer.render(this.state, this.courier, this.packages, this.pickupEffects);
  }
}
