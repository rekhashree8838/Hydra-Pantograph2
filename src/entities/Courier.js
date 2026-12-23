import { CONFIG } from "../config.js";

/**
 * Main playable courier character with physics, movement properties, and 2D canvas rendering.
 */
export class Courier {
  /**
   * @param {number} x
   * @param {number} y
   */
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.width = 28;
    this.height = 42;

    this.vx = 0;
    this.vy = 0;
    this.speed = 240;
    this.gravity = 1400;
    this.jumpForce = -520;

    this.facing = 1; // 1 = right, -1 = left
    this.onGround = false;
    this.runTimer = 0;
  }

  /**
   * Updates courier physics and resolves rooftop platform collisions.
   * @param {number} dt
   * @param {Array<{ x: number, y: number, w: number }>} rooftops
   * @param {import("../engine/InputHandler.js").InputHandler} [input]
   */
  update(dt, rooftops, input) {
    if (input) {
      const moveLeft = input.isLeft();
      const moveRight = input.isRight();

      if (moveLeft && !moveRight) {
        this.vx = -this.speed;
        this.facing = -1;
      } else if (moveRight && !moveLeft) {
        this.vx = this.speed;
        this.facing = 1;
      } else {
        this.vx = 0;
      }

      if (input.isJumpPressed() && this.onGround) {
        this.vy = this.jumpForce;
        this.onGround = false;
      }
    }

    // Apply gravity
    this.vy += this.gravity * dt;

    // Integrate position
    this.x += this.vx * dt;
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt;

    // Keep within horizontal canvas bounds
    if (this.x < 0) {
      this.x = 0;
    } else if (this.x + this.width > CONFIG.CANVAS_WIDTH) {
      this.x = CONFIG.CANVAS_WIDTH - this.width;
    }

    // Respawn on first rooftop if fallen below the screen
    if (this.y > CONFIG.CANVAS_HEIGHT + 60 && rooftops.length > 0) {
      const firstRoof = rooftops[0];
      this.x = firstRoof.x + 60;
      this.y = firstRoof.y - this.height;
      this.vx = 0;
      this.vy = 0;
      this.onGround = true;
      return;
    }

    // Resolve landing on rooftops
    this.onGround = false;
    const nextBottom = this.y + this.height;

    for (const roof of rooftops) {
      const withinX = this.x + this.width > roof.x && this.x < roof.x + roof.w;
      const crossedTop = prevBottom <= roof.y + 4 && nextBottom >= roof.y;

      if (withinX && this.vy >= 0 && crossedTop) {
        this.y = roof.y - this.height;
        this.vy = 0;
        this.onGround = true;
        break;
      }
    }

    if (Math.abs(this.vx) > 5 && this.onGround) {
      this.runTimer += dt * 12;
    } else {
      this.runTimer = 0;
    }
  }

  /**
   * Draws the courier character on the 2D canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    const x = Math.round(this.x);
    const y = Math.round(this.y);
    const stride = this.onGround && Math.abs(this.vx) > 5 ? Math.sin(this.runTimer) * 4 : 0;

    ctx.save();

    // Flip horizontally when facing left
    if (this.facing === -1) {
      ctx.translate(x + this.width / 2, 0);
      ctx.scale(-1, 1);
      ctx.translate(-(x + this.width / 2), 0);
    }

    // Delivery backpack (behind torso)
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x + 1, y + 14, 9, 16);
    ctx.fillStyle = "#d97706";
    ctx.fillRect(x + 1, y + 14, 9, 4);

    // Legs
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(x + 8 + stride, y + 30, 5, 12);
    ctx.fillRect(x + 15 - stride, y + 30, 5, 12);

    // Shoes
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(x + 8 + stride, y + 39, 7, 3);
    ctx.fillRect(x + 15 - stride, y + 39, 7, 3);

    // Torso / courier jacket
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(x + 7, y + 14, 14, 16);

    // Jacket stripe
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(x + 16, y + 16, 4, 12);

    // Head
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(x + 8, y + 4, 12, 10);

    // Courier cap + visor
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x + 7, y + 1, 14, 5);
    ctx.fillRect(x + 17, y + 4, 7, 2);

    // Goggles / eye
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + 16, y + 7, 4, 3);

    ctx.restore();
  }
}
