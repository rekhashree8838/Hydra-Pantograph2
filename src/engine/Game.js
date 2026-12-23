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
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.input = new InputHandler();

    this.isRunning = false;
    this.lastTimestamp = 0;
    this.rafId = null;

    this.state = {
      elapsedTime: 0,
      fps: 0,
      status: "playing", // "playing" | "level_complete" | "lost" | "won"
      lossReason: "",
      level: 1,
      score: 0,
      timeRemaining: 60,
      packagesCollected: 0,
      packagesDelivered: 0,
      totalPackages: 0,
      deliveryMessage: null,
    };

    this._onCanvasClick = this._onCanvasClick.bind(this);
    this.canvas.addEventListener("click", this._onCanvasClick);

    this.loadLevel(1);

    this._frameCount = 0;
    this._fpsTimer = 0;
    this._loop = this._loop.bind(this);
  }

  /**
   * Initializes or transitions to the specified level.
   * @param {number} levelNumber
   */
  loadLevel(levelNumber) {
    this.renderer.environment.loadLevel(levelNumber);
    const rooftops = this.renderer.environment.rooftops;
    const firstRoof = rooftops[0];

    this.courier = new Courier(firstRoof.x + 40, firstRoof.y - 42);

    if (levelNumber === 2) {
      this.packages = [
        new Package(rooftops[1].x + 40, rooftops[1].y - 26, rooftops[1]),
        new Package(rooftops[2].x + 16, rooftops[2].y - 26, rooftops[2]),
        new Package(rooftops[3].x + 36, rooftops[3].y - 26, rooftops[3]),
      ];
      this.state.timeRemaining = 75;
    } else {
      this.packages = rooftops.slice(1).map((roof) => {
        return new Package(roof.x + Math.floor(roof.w / 2) - 11, roof.y - 26);
      });
      this.state.timeRemaining = 60;
    }

    this.pickupEffects = [];
    const lastRoof = rooftops[rooftops.length - 1];
    this.deliveryZones = [
      new DeliveryZone(lastRoof.x + lastRoof.w - 70, lastRoof.y),
    ];

    this.state.level = levelNumber;
    this.state.status = "playing";
    this.state.lossReason = "";
    this.state.packagesCollected = 0;
    this.state.packagesDelivered = 0;
    this.state.totalPackages = this.packages.length;
  }

  /**
   * Resets the entire game back to Level 1 with zero score.
   */
  restartGame() {
    this.state.score = 0;
    this.state.deliveryMessage = null;
    this.loadLevel(1);
  }

  _onCanvasClick(e) {
    if (this.state.status === "playing") return;

    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CONFIG.CANVAS_WIDTH / rect.width;
    const scaleY = CONFIG.CANVAS_HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const btn = this.renderer.getActionButtonBounds();
    if (mx >= btn.x && mx <= btn.x + btn.w && my >= btn.y && my <= btn.y + btn.h) {
      if (this.state.status === "level_complete") {
        this.loadLevel(2);
      } else {
        this.restartGame();
      }
    }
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

    if (this.state.status !== "playing") {
      if (this.state.status === "level_complete" && (this.input.keys.has("Enter") || this.input.keys.has("Space"))) {
        this.loadLevel(2);
      } else if (this.input.keys.has("KeyR") || (this.state.status !== "level_complete" && this.input.keys.has("Enter"))) {
        this.restartGame();
      }
      this._updateFps(dt);
      return;
    }

    this.state.timeRemaining = Math.max(0, this.state.timeRemaining - dt);
    if (this.state.timeRemaining <= 0 && this.state.packagesDelivered < this.state.totalPackages) {
      this.state.status = "lost";
      this.state.lossReason = "Time's up! Delivery incomplete.";
      this._updateFps(dt);
      return;
    }

    this.renderer.environment.update(this.state.elapsedTime);
    this.courier.update(dt, this.renderer.environment.rooftops, this.input);

    if (this.courier.fellOff) {
      this.state.status = "lost";
      this.state.lossReason = "You fell off the rooftops!";
      this._updateFps(dt);
      return;
    }

    for (const h of this.renderer.environment.hazards) {
      const hit =
        this.courier.x < h.x + h.w &&
        this.courier.x + this.courier.width > h.x &&
        this.courier.y < h.y + h.h &&
        this.courier.y + this.courier.height > h.y;
      if (hit) {
        this.state.status = "lost";
        this.state.lossReason = "Hit a rooftop hazard!";
        this._updateFps(dt);
        return;
      }
    }

    for (const pkg of this.packages) {
      pkg.update();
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

        if (this.state.packagesDelivered >= this.state.totalPackages) {
          if (this.state.level === 1) {
            this.state.status = "level_complete";
          } else {
            this.state.status = "won";
          }
        }
      }
    }

    if (this.state.deliveryMessage) {
      this.state.deliveryMessage.timer -= dt;
      if (this.state.deliveryMessage.timer <= 0) {
        this.state.deliveryMessage = null;
      }
    }

    this._updateFps(dt);
  }

  _updateFps(dt) {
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
