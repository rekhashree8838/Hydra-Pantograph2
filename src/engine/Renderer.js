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

    // Basic HUD / status text
    ctx.fillStyle = COLORS.TEXT;
    ctx.font = "bold 20px system-ui, sans-serif";
    ctx.fillText("ROOFTOP COURIER", 24, 38);

    ctx.fillStyle = COLORS.ACCENT;
    ctx.font = "14px monospace";
    ctx.fillText(
      `Delivered: ${state.packagesDelivered}/${state.totalPackages} | Carrying: ${courier.carriedPackages} | FPS: ${state.fps}`,
      24,
      62
    );

    // Successful delivery banner
    if (state.deliveryMessage) {
      const alpha = Math.min(state.deliveryMessage.timer, 1);
      ctx.save();
      ctx.fillStyle = `rgba(6, 95, 70, ${(0.88 * alpha).toFixed(2)})`;
      ctx.fillRect(width / 2 - 140, 22, 280, 38);
      ctx.strokeStyle = `rgba(52, 211, 153, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(width / 2 - 140, 22, 280, 38);

      ctx.fillStyle = `rgba(236, 253, 245, ${alpha.toFixed(2)})`;
      ctx.font = "bold 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.deliveryMessage.text, width / 2, 47);
      ctx.restore();
    }
  }
}
