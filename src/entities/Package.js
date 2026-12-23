/**
 * Collectible delivery package placed on rooftops.
 */
export class Package {
  /**
   * @param {number} x
   * @param {number} y
   * @param {object} [platform] - Optional moving rooftop to ride on.
   */
  constructor(x, y, platform = null) {
    this.x = x;
    this.y = y;
    this.width = 22;
    this.height = 20;
    this.collected = false;
    this.bobPhase = x * 0.05;
    this.platform = platform;
  }

  /**
   * Keeps the package aligned with its host platform if it moves.
   */
  update() {
    if (this.platform) {
      if (this.platform.dx) this.x += this.platform.dx;
      if (this.platform.dy) this.y += this.platform.dy;
    }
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

/**
 * Short-lived visual burst shown when a package is collected.
 */
export class PickupEffect {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.age = 0;
    this.duration = 0.6;
  }

  /**
   * @param {number} dt
   * @returns {boolean} True while still active.
   */
  update(dt) {
    this.age += dt;
    return this.age < this.duration;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    const t = Math.min(this.age / this.duration, 1);
    const alpha = 1 - t;
    const rise = t * 24;
    const radius = 10 + t * 18;

    ctx.save();
    ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = `rgba(254, 243, 199, ${alpha.toFixed(2)})`;
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("+1", this.x, this.y - 8 - rise);
    ctx.restore();
  }
}
