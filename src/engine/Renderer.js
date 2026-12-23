import { CONFIG } from "../config.js";
import { CityEnvironment } from "../world/CityEnvironment.js";

/**
 * Handles canvas configuration and 2D rendering passes.
 */
export class Renderer {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.environment = new CityEnvironment();

    this.canvas.width = CONFIG.CANVAS_WIDTH;
    this.canvas.height = CONFIG.CANVAS_HEIGHT;
    this.ctx.imageSmoothingEnabled = false;
  }

  /**
   * Renders the current frame.
   * @param {{
   *   elapsedTime: number,
   *   fps: number,
   *   packagesCollected: number,
   *   packagesDelivered: number,
   *   totalPackages: number,
   *   deliveryMessage: { text: string, timer: number } | null
   * }} state
   * @param {import("../entities/Courier.js").Courier} courier
   * @param {Array<import("../entities/Package.js").Package>} packages
   * @param {Array<import("../entities/Package.js").PickupEffect>} pickupEffects
   * @param {Array<import("../entities/DeliveryZone.js").DeliveryZone>} deliveryZones
   */
  render(state, courier, packages, pickupEffects = [], deliveryZones = []) {
    const { ctx } = this;
    const { CANVAS_WIDTH: width, COLORS } = CONFIG;

    this.environment.render(ctx, state.elapsedTime);

    for (const zone of deliveryZones) {
      zone.draw(ctx, state.elapsedTime);
    }

    for (const pkg of packages) {
      pkg.draw(ctx, state.elapsedTime);
    }

    for (const effect of pickupEffects) {
      effect.draw(ctx);
    }

    courier.draw(ctx);

    // Top HUD bar (positioned in upper sky, clear of rooftops)
    this._drawHUD(ctx, width, state, courier);

    // Level 1 introductory control & objective hint
    if (state.level === 1 && !state.deliveryMessage) {
      ctx.save();
      ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
      ctx.font = "12px monospace";
      ctx.textAlign = "center";
      ctx.fillText(
        "Move: A/D or Arrow Keys  |  Jump: Space / W / Up  |  Collect packages & deliver to DROP ZONE",
        width / 2,
        64
      );
      ctx.restore();
    }

    // Successful delivery banner
    if (state.deliveryMessage) {
      const alpha = Math.min(state.deliveryMessage.timer, 1);
      ctx.save();
      ctx.fillStyle = `rgba(6, 95, 70, ${(0.88 * alpha).toFixed(2)})`;
      ctx.fillRect(width / 2 - 140, 56, 280, 36);
      ctx.strokeStyle = `rgba(52, 211, 153, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(width / 2 - 140, 56, 280, 36);

      ctx.fillStyle = `rgba(236, 253, 245, ${alpha.toFixed(2)})`;
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.deliveryMessage.text, width / 2, 80);
      ctx.restore();
    }

    if (state.status !== "playing") {
      this._drawEndOverlay(ctx, width, CONFIG.CANVAS_HEIGHT, state);
    }
  }

  getActionButtonBounds() {
    return {
      x: CONFIG.CANVAS_WIDTH / 2 - 90,
      y: CONFIG.CANVAS_HEIGHT / 2 + 42,
      w: 180,
      h: 38,
    };
  }

  _drawEndOverlay(ctx, width, height, state) {
    const isWin = state.status === "won";
    const isLevelComplete = state.status === "level_complete";

    ctx.save();
    ctx.fillStyle = "rgba(9, 13, 30, 0.8)";
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = "center";
    if (isLevelComplete) {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 34px system-ui, sans-serif";
      ctx.fillText("LEVEL 1 COMPLETE!", width / 2, height / 2 - 36);
    } else if (isWin) {
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 34px system-ui, sans-serif";
      ctx.fillText("VICTORY! ALL DELIVERIES COMPLETE!", width / 2, height / 2 - 36);
    } else {
      ctx.fillStyle = "#f87171";
      ctx.font = "bold 36px system-ui, sans-serif";
      ctx.fillText("GAME OVER", width / 2, height / 2 - 36);
    }

    if (state.status === "lost" && state.lossReason) {
      ctx.fillStyle = "#fca5a5";
      ctx.font = "16px system-ui, sans-serif";
      ctx.fillText(state.lossReason, width / 2, height / 2 - 6);
    }

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 18px monospace";
    ctx.fillText(`SCORE: ${state.score}`, width / 2, height / 2 + 22);

    // Clickable action button
    const btn = this.getActionButtonBounds();
    ctx.fillStyle = isLevelComplete ? "#0284c7" : "#059669";
    ctx.fillRect(btn.x, btn.y, btn.w, btn.h);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(btn.x, btn.y, btn.w, btn.h);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 14px monospace";
    ctx.textBaseline = "middle";
    ctx.fillText(
      isLevelComplete ? "NEXT LEVEL (ENTER)" : "RESTART (R)",
      width / 2,
      btn.y + btn.h / 2
    );

    ctx.restore();
  }

  _drawHUD(ctx, width, state, courier) {
    ctx.save();

    // Compact semi-transparent bar at the very top
    ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
    ctx.fillRect(16, 12, width - 32, 36);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
    ctx.lineWidth = 1;
    ctx.strokeRect(16, 12, width - 32, 36);

    ctx.font = "bold 13px monospace";
    ctx.textBaseline = "middle";
    const cy = 30;

    // Left: Title & Level
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "left";
    ctx.fillText(`ROOFTOP COURIER  |  LVL ${state.level}`, 28, cy);

    // Center: Packages & Deliveries
    ctx.fillStyle = "#fbbf24";
    ctx.textAlign = "center";
    ctx.fillText(
      `COLLECTED: ${state.packagesCollected}/${state.totalPackages}   DELIVERED: ${state.packagesDelivered}/${state.totalPackages}   CARRYING: ${courier.carriedPackages}`,
      width / 2 + 20,
      cy
    );

    // Right: Score & Remaining Time
    const timeSec = Math.ceil(state.timeRemaining);
    ctx.fillStyle = timeSec <= 10 ? "#f87171" : "#38bdf8";
    ctx.textAlign = "right";
    ctx.fillText(`SCORE: ${state.score}   TIME: ${timeSec}s`, width - 28, cy);

    ctx.restore();
  }
}
