/**
 * Collectible delivery package placed on rooftops.
 */
export class Package {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 22;
    this.height = 20;
    this.collected = false;
    this.bobPhase = x * 0.05;
  }

  /**
   * Checks AABB collision with the courier and marks as collected if touched.
   * @param {{ x: number, y: number, width: number, height: number }} courier
   * @returns {boolean} True if newly collected this frame.
   */
  checkCollision(courier) {
    if (this.collected) return false;

    const overlaps =
      courier.x < this.x + this.width &&
      courier.x + courier.width > this.x &&
      courier.y < this.y + this.height &&
      courier.y + courier.height > this.y;

    if (overlaps) {
      this.collected = true;
      return true;
    }
    return false;
  }

  /**
   * Draws the package sprite with a gentle hover bob.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsedTime
   */
  draw(ctx, elapsedTime) {
    if (this.collected) return;

    const bob = Math.sin(elapsedTime * 3 + this.bobPhase) * 2.5;
    const x = Math.round(this.x);
    const y = Math.round(this.y + bob);

    // Subtle glow behind package
    ctx.fillStyle = "rgba(251, 191, 36, 0.22)";
    ctx.fillRect(x - 3, y - 3, this.width + 6, this.height + 6);

    // Cardboard box body
    ctx.fillStyle = "#d97706";
    ctx.fillRect(x, y, this.width, this.height);

    // Box top highlight
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x, y, this.width, 6);

    // Packing tape
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(x + 9, y, 4, this.height);

    // Shipping label
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(x + 3, y + 9, 5, 5);
  }
}
