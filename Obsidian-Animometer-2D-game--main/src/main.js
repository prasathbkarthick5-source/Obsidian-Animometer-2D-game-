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

function hideLevelBriefings() {
  [
    "tutorialOverlay",
    "level2BriefingOverlay",
    "level3BriefingOverlay",
    "level4BriefingOverlay",
    "level5BriefingOverlay",
  ].forEach((id) => document.getElementById(id).classList.add("hidden"));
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
  hideLevelBriefings();
  game.setLevel("level1");
  game.resetCalibrationChallenge();
  game.playOpeningCinematic(() => {
    closeMenuPanels();
    mainMenu.classList.add("hidden");
    document.querySelector(".topbar").classList.remove("hidden");
    document.querySelector(".game-shell").classList.remove("menu-active");
    document.getElementById("tutorialOverlay").classList.remove("hidden");
  });
});

document.getElementById("quarryLevelButton").addEventListener("click", () => {
  hideLevelBriefings();
  game.setLevel("level2");
  game.resetCalibrationChallenge();
  closeMenuPanels();
  mainMenu.classList.add("hidden");
  document.querySelector(".topbar").classList.remove("hidden");
  document.querySelector(".game-shell").classList.remove("menu-active");
  document.getElementById("level2BriefingOverlay").classList.remove("hidden");
});

document.getElementById("ashenLevelButton").addEventListener("click", () => {
  hideLevelBriefings();
  game.setLevel("level1");
  game.resetCalibrationChallenge();
  closeMenuPanels();
  mainMenu.classList.add("hidden");
  document.querySelector(".topbar").classList.remove("hidden");
  document.querySelector(".game-shell").classList.remove("menu-active");
  document.getElementById("tutorialOverlay").classList.remove("hidden");
});

document.getElementById("tutorialStartButton").addEventListener("click", () => {
  document.getElementById("tutorialOverlay").classList.add("hidden");
  startOverlay.classList.add("hidden");
  game.start();
});

document.getElementById("level2StartButton").addEventListener("click", () => {
  document.getElementById("level2BriefingOverlay").classList.add("hidden");
  startOverlay.classList.add("hidden");
  game.start();
});

document.getElementById("azureLevelButton").addEventListener("click", () => {
  hideLevelBriefings();
  game.setLevel("level3");
  game.resetCalibrationChallenge();
  closeMenuPanels();
  mainMenu.classList.add("hidden");
  document.querySelector(".topbar").classList.remove("hidden");
  document.querySelector(".game-shell").classList.remove("menu-active");
  document.getElementById("level3BriefingOverlay").classList.remove("hidden");
});

document.getElementById("level3StartButton").addEventListener("click", () => {
  document.getElementById("level3BriefingOverlay").classList.add("hidden");
  startOverlay.classList.add("hidden");
  game.start();
});

document.getElementById("crosswindLevelButton").addEventListener("click", () => {
  hideLevelBriefings();
  game.setLevel("level4");
  game.resetCalibrationChallenge();
  closeMenuPanels();
  mainMenu.classList.add("hidden");
  document.querySelector(".topbar").classList.remove("hidden");
  document.querySelector(".game-shell").classList.remove("menu-active");
  document.getElementById("level4BriefingOverlay").classList.remove("hidden");
});

document.getElementById("level4StartButton").addEventListener("click", () => {
  document.getElementById("level4BriefingOverlay").classList.add("hidden");
  game.start();
});

document.getElementById("obsidianLevelButton").addEventListener("click", () => {
  hideLevelBriefings();
  game.setLevel("level5");
  game.resetCalibrationChallenge();
  closeMenuPanels();
  mainMenu.classList.add("hidden");
  document.querySelector(".topbar").classList.remove("hidden");
  document.querySelector(".game-shell").classList.remove("menu-active");
  document.getElementById("level5BriefingOverlay").classList.remove("hidden");
});

document.getElementById("level5StartButton").addEventListener("click", () => {
  document.getElementById("level5BriefingOverlay").classList.add("hidden");
  game.start();
});

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => openMenuPanel(button.dataset.panel));
});

document.querySelectorAll(".panel-back").forEach((button) => {
  button.addEventListener("click", closeMenuPanels);
});

document.getElementById("startButton").addEventListener("click", () => game.start());
document.getElementById("restartButton").addEventListener("click", () => game.restart());
document.getElementById("restartTopButton").addEventListener("click", () => {
  game.resetCalibrationChallenge();
  game.restart();
});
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
  game.windPhysics.targetSpeed = Number(event.target.value) * 0.514444;
});

document.getElementById("calibrateTowerButton").addEventListener("click", () => {
  game.calibrateSelectedTower();
});

document.getElementById("conduitToggleButton").addEventListener("click", (event) => {
  game.windPhysics.conduitEnabled = !game.windPhysics.conduitEnabled;
  event.target.classList.toggle("active", game.windPhysics.conduitEnabled);
  event.target.textContent = game.windPhysics.conduitEnabled ? "FLOW" : "OFF";
});

document.getElementById("challengeRestartButton").addEventListener("click", () => {
  game.resetCalibrationChallenge();
  game.restart();
});

window.addEventListener("keydown", (event) => {
  if (event.code === "KeyR" && !event.repeat && game.state === "running") {
    game.resetCalibrationChallenge();
    game.restart();
  }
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