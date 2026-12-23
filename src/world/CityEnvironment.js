import { CONFIG } from "../config.js";

/**
 * Draws the 2D rooftop city environment: twilight sky, distant skyline,
 * lit mid-ground buildings, and foreground playable rooftops.
 */
export class CityEnvironment {
  constructor() {
    this.stars = this._createStars(48);
    this.farBuildings = this._createFarSkyline();
    this.midBuildings = this._createMidSkyline();
    this.rooftops = [];
    this.hazards = [];
    this.loadLevel(1);
  }

  /**
   * Configures rooftop geometry for the given level.
   * @param {number} level
   */
  loadLevel(level) {
    if (level === 2) {
      this.rooftops = [
        { x: 0, w: 135, y: 425, props: ["ac"], dx: 0 },
        {
          x: 205,
          baseX: 205,
          w: 105,
          y: 380,
          baseY: 380,
          moveX: 35,
          speed: 1.6,
          phase: 0,
          props: ["vent"],
          dx: 0,
        },
        { x: 400, w: 115, y: 325, props: [], dx: 0, dy: 0 },
        {
          x: 585,
          baseX: 585,
          w: 95,
          y: 360,
          baseY: 360,
          moveY: 32,
          speed: 2.0,
          phase: 1.2,
          props: [],
          dx: 0,
        },
        { x: 765, w: 195, y: 310, props: ["antenna", "ac"], dx: 0 },
      ];
      this.hazards = [
        { x: 482, y: 325 - 14, w: 24, h: 14 },
        { x: 790, y: 310 - 14, w: 24, h: 14 },
      ];
    } else {
      this.rooftops = [
        { x: 0, w: 210, y: 410, props: ["ac"], dx: 0 },
        { x: 245, w: 175, y: 390, props: ["vent"], dx: 0 },
        { x: 460, w: 185, y: 365, props: ["waterTower"], dx: 0 },
        { x: 685, w: 130, y: 385, props: ["ac"], dx: 0 },
        { x: 850, w: 110, y: 365, props: ["antenna"], dx: 0 },
      ];
      this.hazards = [];
    }
  }

  /**
   * Updates shifting rooftop platforms.
   * @param {number} elapsedTime
   */
  update(elapsedTime) {
    for (const roof of this.rooftops) {
      const prevX = roof.x;
      const prevY = roof.y;
      if (roof.moveX) {
        roof.x = roof.baseX + Math.sin(elapsedTime * roof.speed + roof.phase) * roof.moveX;
      }
      if (roof.moveY) {
        roof.y = roof.baseY + Math.sin(elapsedTime * roof.speed + roof.phase) * roof.moveY;
      }
      roof.dx = roof.x - prevX;
      roof.dy = roof.y - prevY;
    }
  }

  /**
   * @param {number} count
   */
  _createStars(count) {
    const stars = [];
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 13) % 233280) / 233280;
      stars.push({
        x: Math.floor(r1 * CONFIG.CANVAS_WIDTH),
        y: Math.floor(r2 * (CONFIG.CANVAS_HEIGHT * 0.45)),
        size: i % 5 === 0 ? 2 : 1,
        phase: i * 0.7,
      });
    }
    return stars;
  }

  _createFarSkyline() {
    return [
      { x: 0, w: 68, h: 210, spire: false },
      { x: 64, w: 54, h: 270, spire: true },
      { x: 114, w: 82, h: 190, spire: false },
      { x: 192, w: 60, h: 310, spire: true },
      { x: 248, w: 76, h: 230, spire: false },
      { x: 320, w: 90, h: 260, spire: false },
      { x: 406, w: 58, h: 330, spire: true },
      { x: 460, w: 84, h: 215, spire: false },
      { x: 540, w: 70, h: 285, spire: false },
      { x: 606, w: 96, h: 240, spire: false },
      { x: 698, w: 62, h: 315, spire: true },
      { x: 756, w: 80, h: 205, spire: false },
      { x: 832, w: 66, h: 265, spire: false },
      { x: 894, w: 72, h: 225, spire: false },
    ];
  }

  _createMidSkyline() {
    return [
      { x: 20, w: 88, h: 175, windows: true, beacon: false },
      { x: 130, w: 105, h: 225, windows: true, beacon: true },
      { x: 260, w: 78, h: 165, windows: true, beacon: false },
      { x: 365, w: 115, h: 245, windows: true, beacon: true },
      { x: 510, w: 92, h: 190, windows: true, beacon: false },
      { x: 635, w: 110, h: 235, windows: true, beacon: true },
      { x: 775, w: 86, h: 180, windows: true, beacon: false },
      { x: 880, w: 80, h: 205, windows: true, beacon: false },
    ];
  }

  _createRooftops() {
    return [
      { x: 0, w: 210, y: 410, props: ["ac"] },
      { x: 245, w: 175, y: 390, props: ["vent"] },
      { x: 460, w: 185, y: 365, props: ["waterTower"] },
      { x: 685, w: 130, y: 385, props: ["ac"] },
      { x: 850, w: 110, y: 365, props: ["antenna"] },
    ];
  }

  /**
   * Renders the full city environment.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsedTime
   */
  render(ctx, elapsedTime) {
    this._drawSky(ctx, elapsedTime);
    this._drawFarSkyline(ctx);
    this._drawMidSkyline(ctx, elapsedTime);
    this._drawRooftops(ctx);
    this._drawHazards(ctx, elapsedTime);
  }

  _drawHazards(ctx, elapsedTime) {
    const pulse = 0.6 + 0.4 * Math.sin(elapsedTime * 8);
    for (const h of this.hazards) {
      // Hazard base
      ctx.fillStyle = "#334155";
      ctx.fillRect(h.x, h.y + h.h - 5, h.w, 5);
      // Glowing electric/steam spikes
      ctx.fillStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
      for (let sx = h.x + 2; sx < h.x + h.w - 2; sx += 6) {
        ctx.beginPath();
        ctx.moveTo(sx, h.y + h.h - 5);
        ctx.lineTo(sx + 3, h.y);
        ctx.lineTo(sx + 6, h.y + h.h - 5);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  _drawSky(ctx, elapsedTime) {
    const { CANVAS_WIDTH: w, CANVAS_HEIGHT: h } = CONFIG;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, "#090d1e");
    skyGrad.addColorStop(0.55, "#162040");
    skyGrad.addColorStop(0.85, "#2b2d5c");
    skyGrad.addColorStop(1, "#4c3563");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Twinkling stars
    for (const star of this.stars) {
      const alpha = 0.4 + 0.6 * Math.abs(Math.sin(elapsedTime * 1.4 + star.phase));
      ctx.fillStyle = `rgba(248, 250, 252, ${alpha.toFixed(2)})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }

    // Moon with soft glow
    const moonX = 810;
    const moonY = 92;
    const glow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 64);
    glow.addColorStop(0, "rgba(226, 232, 240, 0.35)");
    glow.addColorStop(1, "rgba(226, 232, 240, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 64, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Subtle crescent shadow
    ctx.fillStyle = "#101730";
    ctx.beginPath();
    ctx.arc(moonX - 7, moonY - 4, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawFarSkyline(ctx) {
    const { CANVAS_HEIGHT: h } = CONFIG;
    ctx.fillStyle = "#131b36";

    for (const b of this.farBuildings) {
      const top = h - b.h;
      ctx.fillRect(b.x, top, b.w, b.h);

      if (b.spire) {
        const spireX = b.x + Math.floor(b.w / 2) - 1;
        ctx.fillRect(spireX, top - 24, 3, 24);
      }
    }
  }

  _drawMidSkyline(ctx, elapsedTime) {
    const { CANVAS_HEIGHT: h } = CONFIG;

    for (const b of this.midBuildings) {
      const top = h - b.h;
      ctx.fillStyle = "#1a2444";
      ctx.fillRect(b.x, top, b.w, b.h);

      // Subtle roof rim
      ctx.fillStyle = "#26345e";
      ctx.fillRect(b.x, top, b.w, 4);

      if (b.windows) {
        this._drawWindowGrid(ctx, b.x, top, b.w, b.h);
      }

      if (b.beacon) {
        const blink = Math.sin(elapsedTime * 3.2 + b.x) > 0.2;
        ctx.fillStyle = "#334155";
        ctx.fillRect(b.x + Math.floor(b.w / 2) - 1, top - 14, 2, 14);
        if (blink) {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(b.x + Math.floor(b.w / 2) - 2, top - 16, 4, 4);
        }
      }
    }
  }

  _drawWindowGrid(ctx, bx, top, bw, bh) {
    const padX = 10;
    const padY = 14;
    const winW = 6;
    const winH = 8;
    const gapX = 14;
    const gapY = 18;

    for (let y = top + padY; y < top + bh - 40; y += gapY) {
      for (let x = bx + padX; x < bx + bw - padX - winW; x += gapX) {
        const hash = (x * 13 + y * 7) % 11;
        if (hash < 4) {
          ctx.fillStyle = hash === 0 ? "#38bdf8" : "#fbbf24";
          ctx.fillRect(x, y, winW, winH);
        } else if (hash < 6) {
          ctx.fillStyle = "#243154";
          ctx.fillRect(x, y, winW, winH);
        }
      }
    }
  }

  _drawRooftops(ctx) {
    const { CANVAS_HEIGHT: h } = CONFIG;

    for (const roof of this.rooftops) {
      const bodyH = h - roof.y;

      // Building facade
      ctx.fillStyle = "#242f49";
      ctx.fillRect(roof.x, roof.y, roof.w, bodyH);

      // Left/right edge shading
      ctx.fillStyle = "#1b2438";
      ctx.fillRect(roof.x + roof.w - 8, roof.y, 8, bodyH);

      // Rooftop concrete ledge
      ctx.fillStyle = "#475569";
      ctx.fillRect(roof.x - 3, roof.y, roof.w + 6, 10);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(roof.x - 3, roof.y, roof.w + 6, 3);

      // Rooftop props
      this._drawRooftopProps(ctx, roof);
    }
  }

  _drawRooftopProps(ctx, roof) {
    let cursorX = roof.x + 22;
    for (const prop of roof.props) {
      if (prop === "ac") {
        ctx.fillStyle = "#334155";
        ctx.fillRect(cursorX, roof.y - 20, 32, 20);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(cursorX + 4, roof.y - 16, 14, 12);
        ctx.fillStyle = "#64748b";
        ctx.fillRect(cursorX + 22, roof.y - 15, 6, 2);
        ctx.fillRect(cursorX + 22, roof.y - 10, 6, 2);
        cursorX += 56;
      } else if (prop === "vent") {
        ctx.fillStyle = "#334155";
        ctx.fillRect(cursorX, roof.y - 14, 22, 14);
        ctx.fillStyle = "#475569";
        ctx.fillRect(cursorX - 2, roof.y - 16, 26, 4);
        cursorX += 44;
      } else if (prop === "antenna") {
        const ax = cursorX + 12;
        ctx.fillStyle = "#475569";
        ctx.fillRect(ax, roof.y - 46, 3, 46);
        ctx.fillRect(ax - 8, roof.y - 38, 19, 2);
        ctx.fillRect(ax - 5, roof.y - 28, 13, 2);
        cursorX += 40;
      } else if (prop === "waterTower") {
        // Legs
        ctx.fillStyle = "#334155";
        ctx.fillRect(cursorX + 6, roof.y - 22, 4, 22);
        ctx.fillRect(cursorX + 30, roof.y - 22, 4, 22);
        // Tank
        ctx.fillStyle = "#475569";
        ctx.fillRect(cursorX, roof.y - 54, 40, 32);
        ctx.fillStyle = "#334155";
        ctx.fillRect(cursorX, roof.y - 46, 40, 3);
        ctx.fillRect(cursorX, roof.y - 34, 40, 3);
        // Conical roof
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.moveTo(cursorX - 3, roof.y - 54);
        ctx.lineTo(cursorX + 20, roof.y - 68);
        ctx.lineTo(cursorX + 43, roof.y - 54);
        ctx.closePath();
        ctx.fill();
        cursorX += 64;
      }
    }
  }
}
