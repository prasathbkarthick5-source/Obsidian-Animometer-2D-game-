import { Game } from "./engine/Game.js";

const canvas = document.getElementById("gameCanvas");
const game = new Game(canvas);

document.getElementById("startButton").addEventListener("click", () => game.start());
document.getElementById("restartButton").addEventListener("click", () => game.restart());
document.getElementById("pauseButton").addEventListener("click", () => game.togglePause());

window.addEventListener("keydown", (event) => {
  if (event.code === "Escape" || event.code === "KeyP") {
    if (!event.repeat) game.togglePause();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.state === "running") game.togglePause();
});