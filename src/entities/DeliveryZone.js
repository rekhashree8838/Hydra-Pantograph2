/**
 * Designated rooftop drop-off zone for delivering carried packages.
 */
export class DeliveryZone {
  /**
   * @param {number} x
   * @param {number} y - Top surface Y of the rooftop.
   */
  constructor(x, y) {
    this.width = 56;
    this.height = 44;
    this.x = x;
    this.y = y - this.height;
    this.groundY = y;
  }

  /**
   * Checks if the courier is in the zone with carried packages.
   * @param {import("./Courier.js").Courier} courier
   * @returns {number} Number of packages delivered (0 if none).
   */
  checkDelivery(courier) {
    if (courier.carriedPackages <= 0) return 0;

    const overlaps =
      courier.x < this.x + this.width &&
      courier.x + courier.width > this.x &&
      courier.y < this.y + this.height &&
      courier.y + courier.height > this.y;

    if (!overlaps) return 0;

    const delivered = courier.carriedPackages;
    courier.carriedPackages = 0;
    return delivered;
  }

  /**
   * Draws the delivery pad, pulsing beacon, and label.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsedTime
   */
  draw(ctx, elapsedTime) {
    const pulse = 0.55 + 0.45 * Math.sin(elapsedTime * 4);

    // Soft vertical beacon column
    const grad = ctx.createLinearGradient(0, this.y - 16, 0, this.groundY);
    grad.addColorStop(0, "rgba(16, 185, 129, 0)");
    grad.addColorStop(1, `rgba(16, 185, 129, ${(0.28 * pulse).toFixed(2)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(this.x + 4, this.y - 16, this.width - 8, this.height + 16);

    // Landing pad base
    ctx.fillStyle = "#065f46";
    ctx.fillRect(this.x, this.groundY - 6, this.width, 6);
    ctx.fillStyle = "#10b981";
    ctx.fillRect(this.x + 4, this.groundY - 6, this.width - 8, 3);

    // Side posts
    ctx.fillStyle = "#34d399";
    ctx.fillRect(this.x, this.groundY - 14, 3, 14);
    ctx.fillRect(this.x + this.width - 3, this.groundY - 14, 3, 14);

    // Label
    ctx.fillStyle = "#a7f3d0";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.fillText("DROP ZONE", this.x + this.width / 2, this.groundY - 18);
    ctx.textAlign = "left";
  }
}
