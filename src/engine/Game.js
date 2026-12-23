import { CONFIG } from "../config.js";
import { Courier } from "../entities/Courier.js";
import { DeliveryEffect, DeliveryZone } from "../entities/DeliveryZone.js";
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

    const lastRoof = rooftops[rooftops.length - 1];
    this.deliveryZones = [
      new DeliveryZone(lastRoof.x + lastRoof.w - 70, lastRoof.y),
    ];

    this.isRunning = false;
    this.lastTimestamp = 0;
    this.rafId = null;

    this.state = {
      elapsedTime: 0,
      fps: 0,
      level: 1,
      score: 0,
      timeRemaining: 60,
      packagesCollected: 0,
      packagesDelivered: 0,
      totalPackages: this.packages.length,
      deliveryMessage: null,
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
    this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
    this.courier.update(dt, this.renderer.environment.rooftops, this.input);

    for (const pkg of this.packages) {
      if (pkg.checkCollision(this.courier)) {
        this.state.packagesCollected += 1;
        this.state.score += 100;
        this.courier.carriedPackages += 1;
        this.pickupEffects.push(
          new PickupEffect(pkg.x + pkg.width / 2, pkg.y + pkg.height / 2)
        );
      }
    }
    this.packages = this.packages.filter((pkg) => !pkg.collected);
    this.pickupEffects = this.pickupEffects.filter((effect) => effect.update(dt));

    for (const zone of this.deliveryZones) {
      const delivered = zone.checkDelivery(this.courier);
      if (delivered > 0) {
        this.state.packagesDelivered += delivered;
        this.state.score += delivered * 250;
        this.pickupEffects.push(
          new DeliveryEffect(zone.x + zone.width / 2, zone.groundY - 18)
        );
        this.state.deliveryMessage = {
          text: delivered === 1 ? "Package Delivered!" : `${delivered} Packages Delivered!`,
          timer: 2.2,
        };
      }
    }

    if (this.state.deliveryMessage) {
      this.state.deliveryMessage.timer -= dt;
      if (this.state.deliveryMessage.timer <= 0) {
        this.state.deliveryMessage = null;
      }
    }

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
    this.renderer.render(
      this.state,
      this.courier,
      this.packages,
      this.pickupEffects,
      this.deliveryZones
    );
  }
}
