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
    this.maxFallSpeed = 850;

    this.facing = 1; // 1 = right, -1 = left
    this.onGround = false;
    this.animState = "idle"; // "idle" | "running" | "jumping"
    this.runTimer = 0;
    this.idleTimer = 0;
    this.carriedPackages = 0;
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

    // 1. Horizontal movement & side-wall collision
    this.x += this.vx * dt;

    if (this.x < 0) {
      this.x = 0;
    } else if (this.x + this.width > CONFIG.CANVAS_WIDTH) {
      this.x = CONFIG.CANVAS_WIDTH - this.width;
    }

    for (const roof of rooftops) {
      const overlapsY = this.y + this.height > roof.y + 4;
      const overlapsX = this.x + this.width > roof.x && this.x < roof.x + roof.w;
      if (overlapsY && overlapsX) {
        if (this.vx > 0) {
          this.x = roof.x - this.width;
        } else if (this.vx < 0) {
          this.x = roof.x + roof.w;
        }
      }
    }

    // 2. Vertical movement (gravity + terminal velocity) & ground detection
    this.vy = Math.min(this.vy + this.gravity * dt, this.maxFallSpeed);
    const prevBottom = this.y + this.height;
    this.y += this.vy * dt;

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
      const crossedTop = prevBottom <= roof.y + 2 && nextBottom >= roof.y;

      if (withinX && this.vy >= 0 && crossedTop) {
        this.y = roof.y - this.height;
        this.vy = 0;
        this.onGround = true;
        if (roof.dx) {
          this.x += roof.dx;
        }
        break;
      }
    }

    if (!this.onGround) {
      this.animState = "jumping";
      this.runTimer = 0;
    } else if (Math.abs(this.vx) > 5) {
      this.animState = "running";
      this.runTimer += dt * 12;
      this.idleTimer = 0;
    } else {
      this.animState = "idle";
      this.runTimer = 0;
      this.idleTimer += dt;
    }
  }

  /**
   * Draws the courier character on the 2D canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    const x = Math.round(this.x);
    const y = Math.round(this.y);

    const isRunning = this.animState === "running";
    const isJumping = this.animState === "jumping";
    const stride = isRunning ? Math.sin(this.runTimer) * 4 : 0;
    const idleBob = this.animState === "idle" ? Math.round(Math.sin(this.idleTimer * 3) * 1) : 0;
    const runBob = isRunning ? Math.round(Math.abs(Math.sin(this.runTimer)) * -2) : 0;
    const bodyY = y + idleBob + runBob;

    ctx.save();

    // Flip horizontally when facing left
    if (this.facing === -1) {
      ctx.translate(x + this.width / 2, 0);
      ctx.scale(-1, 1);
      ctx.translate(-(x + this.width / 2), 0);
    }

    // Delivery backpack (behind torso)
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(x + 1, bodyY + 14, 9, 16);
    ctx.fillStyle = "#d97706";
    ctx.fillRect(x + 1, bodyY + 14, 9, 4);

    // Legs & shoes by animation state
    if (isJumping) {
      // Tucked front leg, trailing back leg
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(x + 7, y + 29, 5, 10);
      ctx.fillRect(x + 16, y + 26, 5, 10);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(x + 7, y + 37, 7, 3);
      ctx.fillRect(x + 16, y + 34, 7, 3);
    } else {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(x + 8 + stride, y + 30, 5, 12);
      ctx.fillRect(x + 15 - stride, y + 30, 5, 12);
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(x + 8 + stride, y + 39, 7, 3);
      ctx.fillRect(x + 15 - stride, y + 39, 7, 3);
    }

    // Torso / courier jacket
    ctx.fillStyle = "#0ea5e9";
    ctx.fillRect(x + 7, bodyY + 14, 14, 16);

    // Jacket stripe
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(x + 16, bodyY + 16, 4, 12);

    // Head
    ctx.fillStyle = "#fde68a";
    ctx.fillRect(x + 8, bodyY + 4, 12, 10);

    // Courier cap + visor
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(x + 7, bodyY + 1, 14, 5);
    ctx.fillRect(x + 17, bodyY + 4, 7, 2);

    // Goggles / eye
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(x + 16, bodyY + 7, 4, 3);

    // Carried package(s) stacked on the courier's backpack
    if (this.carriedPackages > 0) {
      const boxW = 12;
      const boxH = 10;
      const visibleCount = Math.min(this.carriedPackages, 4);

      for (let i = 0; i < visibleCount; i++) {
        const bx = x - 2;
        const by = bodyY + 4 - i * (boxH + 1);

        ctx.fillStyle = "#d97706";
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(bx, by, boxW, 3);
        ctx.fillStyle = "#fef3c7";
        ctx.fillRect(bx + 5, by, 2, boxH);
      }
    }

    ctx.restore();
  }
}
