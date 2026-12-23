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
   * @param {{ elapsedTime: number, fps: number, packagesCollected: number, totalPackages: number }} state
   * @param {import("../entities/Courier.js").Courier} courier
   * @param {Array<import("../entities/Package.js").Package>} packages
   * @param {Array<import("../entities/Package.js").PickupEffect>} pickupEffects
   */
  render(state, courier, packages, pickupEffects = []) {
    const { ctx } = this;
    const { COLORS } = CONFIG;

    this.environment.render(ctx, state.elapsedTime);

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
      `Packages: ${state.packagesCollected}/${state.totalPackages} | FPS: ${state.fps} | Time: ${state.elapsedTime.toFixed(1)}s`,
      24,
      62
    );
  }
}
