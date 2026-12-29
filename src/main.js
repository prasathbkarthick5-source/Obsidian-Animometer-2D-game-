import { Game } from "./engine/Game.js";

const canvas = document.getElementById("gameCanvas");
const game = new Game(canvas);

const mainMenu = document.getElementById("mainMenu");
const menuPanels = [...document.querySelectorAll(".menu-panel")];
const startOverlay = document.getElementById("startOverlay");

function openMenuPanel(panelId) {
  mainMenu.classList.add("panel-open");
  menuPanels.forEach((panel) => panel.classList.toggle("open", panel.id === panelId));
}

function closeMenuPanels() {
  mainMenu.classList.remove("panel-open");
  menuPanels.forEach((panel) => panel.classList.remove("open"));
}

function beginExpedition() {
  closeMenuPanels();
  mainMenu.classList.add("hidden");
  document.querySelector(".topbar").classList.remove("hidden");
  document.querySelector(".game-shell").classList.remove("menu-active");
  startOverlay.classList.add("hidden");
  game.start();
}

document.getElementById("playGameButton").addEventListener("click", () => {
  beginExpedition();
});

document.getElementById("quarryLevelButton").addEventListener("click", () => {
  beginExpedition();
});

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => openMenuPanel(button.dataset.panel));
});

document.querySelectorAll(".panel-back").forEach((button) => {
  button.addEventListener("click", closeMenuPanels);
});

document.getElementById("startButton").addEventListener("click", () => game.start());
document.getElementById("restartButton").addEventListener("click", () => game.restart());
document.getElementById("pauseButton").addEventListener("click", () => game.togglePause());

document.getElementById("effectsToggle").addEventListener("change", (event) => {
  document.body.classList.toggle("atmospheric-off", !event.target.checked);
});

document.getElementById("baseWindRange").addEventListener("input", (event) => {
  game.windPhysics.baseSpeed = Number(event.target.value);
});

document.getElementById("windDirectionRange").addEventListener("input", (event) => {
  game.windPhysics.direction = Number(event.target.value) * Math.PI / 180;
});

document.getElementById("targetSpeedRange").addEventListener("input", (event) => {
  game.windPhysics.targetSpeed = Number(event.target.value);
});

document.getElementById("calibrateTowerButton").addEventListener("click", () => {
  const tower = game.anemometerTowers[game.selectedTower];
  if (!tower || !tower.targetGauge) return;
  const actual = Math.max(0.1, tower.speed);
  tower.manualGain = Math.max(0.3, Math.min(2.5, tower.manualGain * tower.targetGauge / actual));
  game.windPhysics.calibrationFeedback = `TOWER ${game.selectedTower + 1} CALIBRATION APPLIED`;
  game.windPhysics.feedbackTone = "drift";
});

document.getElementById("conduitToggleButton").addEventListener("click", (event) => {
  game.windPhysics.conduitEnabled = !game.windPhysics.conduitEnabled;
  event.target.classList.toggle("active", game.windPhysics.conduitEnabled);
  event.target.textContent = game.windPhysics.conduitEnabled ? "FLOW" : "OFF";
});

window.addEventListener("keydown", (event) => {
  if (event.code === "Escape" || event.code === "KeyP") {
    if (!event.repeat) {
      if (menuPanels.some((panel) => panel.classList.contains("open"))) {
        closeMenuPanels();
      } else if (game.state !== "menu") {
        game.togglePause();
      }
    }
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.state === "running") game.togglePause();
});