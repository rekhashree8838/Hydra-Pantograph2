import { Game } from "./engine/Game.js";

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) {
    throw new Error("Could not find #gameCanvas element.");
  }

  const game = new Game(canvas);
  game.start();
});
