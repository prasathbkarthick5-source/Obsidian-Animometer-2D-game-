import { Player } from "../entities/Player.js";
import { Input } from "../systems/Input.js";
import { Physics } from "../systems/Physics.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.width = 1280;
    this.height = 720;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.input = new Input();
    this.player = new Player(96, 610);
    this.state = "menu";
    this.elapsed = 0;
    this.collected = 0;
    this.platforms = [
      { x: 0, y: 668, width: 320, height: 52 },
      { x: 220, y: 552, width: 350, height: 26 },
      { x: 476, y: 440, width: 310, height: 26 },
      { x: 718, y: 552, width: 350, height: 26 },
      { x: 958, y: 668, width: 322, height: 52 },
      { x: 72, y: 472, width: 184, height: 22 },
      { x: 402, y: 338, width: 184, height: 22 },
      { x: 686, y: 268, width: 194, height: 22 },
      { x: 944, y: 392, width: 204, height: 22 },
    ];
    this.shards = [
      { x: 280, y: 500, collected: false },
      { x: 518, y: 388, collected: false },
      { x: 632, y: 286, collected: false },
      { x: 758, y: 216, collected: false },
      { x: 1000, y: 340, collected: false },
      { x: 1120, y: 616, collected: false },
    ];
    this.beacon = { x: 1124, y: 615, width: 54, height: 53 };
    this.embers = Array.from({ length: 75 }, (_, i) => ({
      x: (i * 193 + 37) % 1280,
      y: (i * 97 + 40) % 720,
      size: 1 + (i % 4),
      speed: 8 + (i % 12),
      drift: (i % 7) - 3,
      phase: i * 0.31,
    }));
    this.fogBands = [
      { y: 410, width: 520, speed: 9, phase: 0 },
      { y: 505, width: 640, speed: -7, phase: 2.4 },
      { y: 625, width: 760, speed: 5, phase: 4.1 },
    ];
    this.crystals = [
      { x: 135, y: 646, scale: 1.2, color: "#72f4e7" },
      { x: 360, y: 530, scale: 0.72, color: "#7ba4ff" },
      { x: 602, y: 418, scale: 0.9, color: "#d95cff" },
      { x: 834, y: 646, scale: 1.1, color: "#72f4e7" },
      { x: 1092, y: 370, scale: 0.78, color: "#a85cff" },
    ];
    this.anemometerTowers = [
      { x: 180, y: 470, scale: 0.82, speed: 0.92, phase: 0.4, angle: 0, direction: 1, mastOffset: 0, component: true, manualGain: 1 },
      { x: 654, y: 370, scale: 1.02, speed: 1.34, phase: 2.1, angle: 0.35, direction: 1, mastOffset: 0, component: true, manualGain: 1 },
      { x: 1118, y: 468, scale: 0.76, speed: 1.08, phase: 4.2, angle: -0.25, direction: -1, mastOffset: 0, component: true, manualGain: 1 },
    ];
    this.levelId = "level1";
    this.selectedTower = 0;
    this.dragMode = null;
    this.dragPointerId = null;
    this.volcanicAsh = Array.from({ length: 110 }, (_, i) => ({
      x: (i * 137 + 71) % 1280,
      y: (i * 83 + 31) % 720,
      size: 0.7 + (i % 5) * 0.45,
      speed: 7 + (i % 9),
      sway: 8 + (i % 18),
      phase: i * 0.43,
    }));
    this.windParticles = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 219 + 40) % 1280,
      y: 120 + ((i * 67) % 470),
      length: 18 + (i % 6) * 7,
      speed: 42 + (i % 8) * 8,
      phase: i * 0.27,
    }));
    this.smokePlumes = [
      { x: 80, y: 330, phase: 0.2 },
      { x: 720, y: 260, phase: 2.1 },
      { x: 1120, y: 330, phase: 4.4 },
    ];
    this.windPhysics = {
      baseSpeed: 8.4,
      direction: Math.PI * 0.06,
      gustPhase: 0.2,
      turbulencePhase: 1.7,
      cupRadiusMeters: 1.8,
      cupSlipRatio: 0.72,
      targetSpeed: 12,
      calibrationStatus: "CALIBRATION REQUIRED",
      calibrationFeedback: "ADJUST TOWER OUTPUT",
      feedbackTone: "warning",
      conduitEfficiency: 0.68,
      conduitEnabled: true,
    };
    this.challenge = {
      active: true,
      duration: 90,
      remaining: 90,
      charges: 8,
      equilibrium: 0,
      equilibriumRequired: 4,
      score: 0,
      bestScore: 0,
      status: "CHALLENGE ACTIVE",
      outcome: "running",
      streak: 0,
    };
    this.savedScores = this.loadSavedScores();
    this.glassHazards = [];
    this.glassParticles = [];
    this.obsidianPlanes = [];
    this.audio = null;
    this.ambientGain = null;
    this.rotorOscillator = null;
    this.rotorGain = null;
    this.lastWarningTone = -10;
    this.victoryTime = 0;
    this.victoryParticles = [];
    this.windConduits = [
      { from: 0, to: 1, efficiency: 0.72, seal: 0.96, phase: 0.2 },
      { from: 1, to: 2, efficiency: 0.76, seal: 0.98, phase: 1.7 },
    ];
    this.setLevel("level1");
    this.bindTouch();
    this.lastTime = performance.now();
    requestAnimationFrame((time) => this.loop(time));
  }

  bindTouch() {
    const bind = (id, code) => {
      const button = document.getElementById(id);
      const down = (event) => {
        event.preventDefault();
        if (event.pointerId !== undefined) button.setPointerCapture?.(event.pointerId);
        this.input.setTouch(code, true);
      };
      const up = (event) => {
        event.preventDefault();
        this.input.setTouch(code, false);
      };
      button.addEventListener("pointerdown", down);
      button.addEventListener("pointerup", up);
      button.addEventListener("pointercancel", up);
      button.addEventListener("pointerleave", up);
    };
    bind("touchLeft", "ArrowLeft");
    bind("touchRight", "ArrowRight");
    bind("touchJump", "Space");
    this.bindTowerControls();
  }

  bindTowerControls() {
    this.canvas.addEventListener("pointerdown", (event) => {
      if (this.state !== "running") return;
      const point = this.canvasPoint(event);
      let hitIndex = -1;
      let hitDistance = Infinity;

      this.anemometerTowers.forEach((tower, index) => {
        const dx = point.x - tower.x;
        const dy = point.y - (tower.y - 208 * tower.scale);
        const distance = Math.hypot(dx, dy);
        if (distance < 74 * tower.scale && distance < hitDistance) {
          hitIndex = index;
          hitDistance = distance;
        }
      });

      if (hitIndex >= 0) {
        this.selectedTower = hitIndex;
        this.dragPointerId = event.pointerId;
        this.dragMode = hitDistance < 58 * this.anemometerTowers[hitIndex].scale ? "rotor" : "mast";
        this.canvas.setPointerCapture?.(event.pointerId);
        event.preventEvent?.();
        this.dragTower(point);
      } else {
        let nearestIndex = 0;
        let nearestDistance = Infinity;
        this.anemometerTowers.forEach((tower, index) => {
          const distance = Math.abs(point.x - tower.x) + Math.abs(point.y - tower.y);
          if (distance < nearestDistance) {
            nearestIndex = index;
            nearestDistance = distance;
          }
        });
        this.selectedTower = nearestIndex;
      }
    });

    this.canvas.addEventListener("pointermove", (event) => {
      if (this.dragPointerId !== event.pointerId) {
        this.canvas.style.cursor = "default";
        return;
      }
      this.dragTower(this.canvasPoint(event));
    });

    const release = (event) => {
      if (this.dragPointerId === event.pointerId) {
        this.dragPointerId = null;
        this.dragMode = null;
      }
    };
    this.canvas.addEventListener("pointerup", release);
    this.canvas.addEventListener("pointercancel", release);
    document.querySelectorAll("[data-tower]").forEach((button) => {
      button.addEventListener("click", () => {
        this.selectedTower = Number(button.dataset.tower);
      });
    });
    document.querySelectorAll("[data-tower-action]").forEach((button) => {
      button.addEventListener("click", () => this.applyTowerAction(button.dataset.towerAction));
    });
  }

  canvasPoint(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (this.width / rect.width),
      y: (event.clientY - rect.top) * (this.height / rect.height),
    };
  }

  dragTower(point) {
    const tower = this.anemometerTowers[this.selectedTower];
    if (!tower) return;

    if (this.dragMode === "mast") {
      tower.x = Math.max(70, Math.min(1210, point.x));
      tower.y = Math.max(300, Math.min(650, point.y + 208 * tower.scale));
      this.constrainTowerNavigation(tower);
    } else if (this.dragMode === "rotor") {
      tower.angle = Math.atan2(point.y - (tower.y - 208 * tower.scale), point.x - tower.x);
    }
  }

  constrainTowerNavigation(tower) {
    if (!tower.navigation) return;
    tower.x = Math.max(
      tower.navigation.minX,
      Math.min(tower.navigation.maxX, tower.x)
    );
    tower.y = Math.max(
      tower.navigation.minY,
      Math.min(tower.navigation.maxY, tower.y)
    );
  }

  updateTowerControls(dt) {
    if (this.input.consume("Digit1")) this.selectedTower = 0;
    if (this.input.consume("Digit2")) this.selectedTower = 1;
    if (this.input.consume("Digit3")) this.selectedTower = 2;
    if (this.input.consume("Digit4")) this.selectedTower = 3;
    if (this.input.consume("Digit5")) this.selectedTower = 4;
    if (this.input.consume("KeyN")) this.applyTowerAction("reverse");
    if (this.input.consume("KeyC")) this.applyTowerAction("component");

    const tower = this.anemometerTowers[this.selectedTower];
    if (!tower) return;
    if (this.input.isDown("KeyQ")) tower.angle -= 1.25 * dt;
    if (this.input.isDown("KeyE")) tower.angle += 1.25 * dt;
    if (this.input.isDown("KeyJ")) tower.x = Math.max(70, tower.x - 150 * dt);
    if (this.input.isDown("KeyL")) tower.x = Math.min(1210, tower.x + 150 * dt);
    if (this.input.isDown("KeyI")) tower.y = Math.max(300, tower.y - 120 * dt);
    if (this.input.isDown("KeyK")) tower.y = Math.min(650, tower.y + 120 * dt);
    this.constrainTowerNavigation(tower);
    if (this.input.isDown("KeyZ")) tower.manualGain = Math.max(0.3, tower.manualGain - 0.9 * dt);
    if (this.input.isDown("KeyX")) tower.manualGain = Math.min(2.5, tower.manualGain + 0.9 * dt);
    if (this.input.isDown("KeyF")) this.windPhysics.baseSpeed = Math.max(0, this.windPhysics.baseSpeed - 5 * dt);
    if (this.input.isDown("KeyG")) this.windPhysics.baseSpeed = Math.min(30, this.windPhysics.baseSpeed + 5 * dt);
    if (this.input.isDown("KeyH")) this.windPhysics.direction = (this.windPhysics.direction - 0.7 * dt) % (Math.PI * 2);
    if (this.input.isDown("KeyV")) this.windPhysics.direction = (this.windPhysics.direction + 0.7 * dt) % (Math.PI * 2);
  }

  applyTowerAction(action) {
    const tower = this.anemometerTowers[this.selectedTower];
    if (!tower) return;
    this.playMechanicalTick();
    if (
      this.challenge.active &&
      this.challenge.outcome === "running" &&
      this.challenge.charges <= 0
    ) return;
    if (
      this.challenge.active &&
      this.challenge.outcome === "running" &&
      this.challenge.charges > 0
    ) {
      this.challenge.charges -= 1;
    }
    if (action === "reverse") tower.direction *= -1;
    if (action === "component") tower.component = !tower.component;
  }

  updateWindPhysics(dt) {
    const wind = this.windPhysics;
    wind.driftAngle = wind.driftEnabled
      ? Math.sin(this.elapsed * 0.31) * 0.38 +
        Math.sin(this.elapsed * 0.71 + 1.2) * 0.14
      : 0;
    const driftedDirection = wind.direction + wind.driftAngle;
    const gust =
      wind.baseSpeed *
      (1 +
        0.14 * Math.sin(this.elapsed * 0.67 + wind.gustPhase) +
        0.06 * Math.sin(this.elapsed * 1.73 + wind.turbulencePhase));
    wind.currentSpeed = Math.max(0, gust);

    const windX = Math.cos(driftedDirection);
    const windY = Math.sin(driftedDirection);

    this.anemometerTowers.forEach((tower) => {
      const rotorY = tower.y - 208 * tower.scale;
      const heightMeters = Math.max(2, (720 - rotorY) / 38);
      const exposure = Math.pow(heightMeters / 10, 0.145);

      const lateralDistance = Math.abs(tower.x - 640) / 640;
      const positionFactor = 0.72 + 0.28 * (1 - lateralDistance * lateralDistance);

      const rotorPlaneNormal = tower.angle + Math.PI / 2;
      const relativeAngle = rotorPlaneNormal - driftedDirection;
      const alignment = 0.12 + 0.88 * Math.pow(Math.cos(relativeAngle), 2);

      const effectiveSpeed =
        wind.currentSpeed * exposure * positionFactor * alignment * (tower.component ? 1 : 0);

      const tipSpeed = effectiveSpeed * wind.cupSlipRatio;
      const angularVelocity = tipSpeed / wind.cupRadiusMeters;
      const targetRPM = (angularVelocity * 60) / (Math.PI * 2);

      tower.measuredSpeed = effectiveSpeed;
      tower.tipSpeed = tipSpeed;
      tower.alignment = alignment;
      tower.exposure = exposure;
      tower.positionFactor = positionFactor;
      tower.targetRPM = targetRPM * tower.manualGain;
      tower.conduitBonus = 0;
      tower.conduitLoss = 0;
      tower.effectiveSpeed = effectiveSpeed;
      tower.speed += (tower.targetRPM - tower.speed) * Math.min(1, dt * 3.2);
    });

    if (wind.conduitEnabled) {
      this.anemometerTowers.forEach((tower) => {
        tower.baseEffectiveSpeed =
          wind.currentSpeed *
          tower.exposure *
          tower.positionFactor *
          tower.alignment *
          (tower.component ? 1 : 0);
        tower.effectiveSpeed = tower.baseEffectiveSpeed;
        tower.conduitBonus = 0;
        tower.conduitLoss = 0;
        tower.conduitFlow = 0;
      });
      for (let pass = 0; pass < 3; pass++) {
        this.anemometerTowers.forEach((tower) => {
          tower.effectiveSpeed = tower.baseEffectiveSpeed;
          tower.conduitBonus = 0;
          tower.conduitLoss = 0;
        });
        this.windConduits.forEach((conduit) => {
          const upstream = this.anemometerTowers[conduit.from];
          const downstream = this.anemometerTowers[conduit.to];
          if (!upstream || !downstream) return;

          const dx = downstream.x - upstream.x;
          const dy = (downstream.y - 208 * downstream.scale) -
            (upstream.y - 208 * upstream.scale);
          const distance = Math.max(1, Math.hypot(dx, dy));
          const pathAlignment = (dx / distance) * windX + (dy / distance) * windY;
          const reverse = pathAlignment < 0;
          const sourceIndex = reverse ? conduit.to : conduit.from;
          const targetIndex = reverse ? conduit.from : conduit.to;
          const source = this.anemometerTowers[sourceIndex];
          const target = this.anemometerTowers[targetIndex];

          const flowAlignment = Math.max(0, Math.abs(pathAlignment));
          if (flowAlignment < 0.12) {
            source.conduitFlow = 0;
            target.conduitFlow = 0;
            return;
          }

          const normalizedDistance = Math.min(1, distance / 650);
          const distanceLoss = 1 - normalizedDistance * 0.38;
          const sealLoss = Math.max(0.35, conduit.seal);
          const transfer =
            source.effectiveSpeed *
            Math.min(conduit.efficiency, wind.conduitEfficiency) *
            sealLoss *
            distanceLoss *
            flowAlignment *
            target.alignment;

          source.conduitLoss = transfer * 0.14;
          target.conduitBonus = transfer * 0.72;
          target.conduitFlow = transfer;
          source.conduitFlow = transfer;

          target.effectiveSpeed = target.effectiveSpeed + target.conduitBonus;
          source.effectiveSpeed = Math.max(0, source.effectiveSpeed - source.conduitLoss);
        });

        this.anemometerTowers.forEach((tower) => {
          tower.measuredSpeed = tower.effectiveSpeed;
          tower.tipSpeed = tower.measuredSpeed * wind.cupSlipRatio;
          tower.targetRPM =
            ((tower.tipSpeed / wind.cupRadiusMeters) * 60 / (Math.PI * 2)) *
            tower.manualGain;
        });
      }
    }

    wind.averageSpeed =
      this.anemometerTowers.reduce((sum, tower) => sum + tower.measuredSpeed, 0) /
      this.anemometerTowers.length;
    this.updateCalibrationStatus();
  }

  updateCalibrationStatus() {
    const wind = this.windPhysics;
    let balanced = 0;
    let warnings = 0;
    const expected =
      wind.targetSpeed *
      (0.92 + 0.08 * Math.sin(this.elapsed * 0.3));

    this.anemometerTowers.forEach((tower) => {
      const actual = tower.speed;
      const targetWind =
        expected * tower.exposure * tower.positionFactor * tower.alignment;
      const targetAngularVelocity =
        (targetWind * wind.cupSlipRatio) / wind.cupRadiusMeters;
      tower.targetGauge =
        ((targetAngularVelocity * 60) / (Math.PI * 2)) * tower.manualGain;
      tower.calibrationError = Math.abs(actual - tower.targetGauge) / Math.max(1, tower.targetGauge);
      tower.calibrationState =
        tower.calibrationError <= 0.08
          ? "balanced"
          : tower.calibrationError <= 0.18
            ? "drift"
            : "warning";

      if (tower.calibrationState === "balanced") balanced += 1;
      if (tower.calibrationState === "warning") warnings += 1;
    });

    if (balanced === this.anemometerTowers.length) {
      wind.calibrationStatus = "SYSTEM BALANCED";
      wind.calibrationFeedback = "ALL TOWER ADJUSTMENTS CORRECT";
      wind.feedbackTone = "correct";
    } else if (warnings > 0) {
      wind.calibrationStatus = "WARNING // TOWER DRIFT";
      wind.calibrationFeedback = "RECALIBRATE OUT-OF-RANGE TOWER";
      wind.feedbackTone = "warning";
    } else {
      wind.calibrationStatus = "CALIBRATING";
      wind.calibrationFeedback = "FINE-TUNE MAST ALIGNMENT";
      wind.feedbackTone = "drift";
    }
  }

  updateCalibrationChallenge(dt) {
    const challenge = this.challenge;
    if (!challenge.active || challenge.outcome !== "running") return;

    challenge.remaining = Math.max(0, challenge.remaining - dt);
    const balanced = this.anemometerTowers.every(
      (tower) => tower.calibrationState === "balanced"
    );

    if (balanced) {
      challenge.equilibrium += dt;
      challenge.streak += dt;
      challenge.score += Math.round(dt * 35 + challenge.charges * 2);
      if (challenge.equilibrium >= challenge.equilibriumRequired) {
        this.finishCalibrationChallenge(true);
        return;
      }
    } else {
      challenge.equilibrium = Math.max(0, challenge.equilibrium - dt * 0.35);
      challenge.streak = 0;
      challenge.score += dt * 4;
    }

    if (challenge.remaining <= 0) {
      this.finishCalibrationChallenge(false, "COUNTDOWN EXPIRED");
    } else if (challenge.charges <= 0 && !balanced) {
      this.finishCalibrationChallenge(false, "NO ADJUSTMENT CHARGES");
    }
  }

  calibrateSelectedTower() {
    const challenge = this.challenge;
    if (!challenge.active || challenge.outcome !== "running") return false;
    if (challenge.charges !== Number.POSITIVE_INFINITY && challenge.charges <= 0) {
      this.windPhysics.calibrationFeedback = "NO CALIBRATION CHARGES REMAIN";
      this.windPhysics.feedbackTone = "warning";
      return false;
    }

    const tower = this.anemometerTowers[this.selectedTower];
    if (!tower || !tower.targetGauge) return false;
    const actual = Math.max(0.1, tower.speed);
    tower.manualGain = Math.max(
      0.3,
      Math.min(2.5, tower.manualGain * tower.targetGauge / actual)
    );
    if (challenge.charges !== Number.POSITIVE_INFINITY) challenge.charges -= 1;
    this.playMechanicalTick();
    challenge.equilibrium = Math.max(0, challenge.equilibrium - 0.18);
    challenge.score = Math.max(0, challenge.score - 20);
    this.windPhysics.calibrationFeedback =
      `TOWER ${this.selectedTower + 1} CALIBRATION APPLIED // UNLIMITED ADJUSTMENTS`;
    this.windPhysics.feedbackTone = "drift";
    return true;
  }

  finishCalibrationChallenge(success, reason = "") {
    const challenge = this.challenge;
    if (challenge.outcome !== "running") return;
    challenge.outcome = success ? "success" : "failure";
    challenge.active = false;

    if (success) {
      this.playVictorySound();
      const timeBonus = Math.round(challenge.remaining * 25);
      const chargeBonus = challenge.charges === Number.POSITIVE_INFINITY
        ? 300
        : challenge.charges * 500;
      const balanceBonus = Math.round(challenge.equilibriumRequired * 100);
      challenge.score = Math.round(challenge.score + timeBonus + chargeBonus + balanceBonus);
      challenge.status = "EQUILIBRIUM ACHIEVED";
      document.getElementById("challengeEyebrow").textContent = "CALIBRATION SUCCESS";
      document.getElementById("challengeTitle").textContent = "WIND SYSTEM BALANCED";
    } else {
      challenge.status = reason || "CALIBRATION FAILED";
      document.getElementById("challengeEyebrow").textContent = "CALIBRATION FAILED";
      document.getElementById("challengeTitle").textContent = reason || "SYSTEM OUT OF BALANCE";
    }

    challenge.bestScore = Math.max(challenge.bestScore, challenge.score);
    this.saveLevelResult(success, challenge.score);
    const chargeText = challenge.charges === Number.POSITIVE_INFINITY
      ? "Unlimited"
      : challenge.charges;
    document.getElementById("challengeMessage").textContent =
      `Score ${challenge.score} // Time ${challenge.remaining.toFixed(1)}s // Adjustments ${chargeText}`;
    document.getElementById("challengeOverlay").classList.remove("hidden");
  }

  loadSavedScores() {
    try {
      return JSON.parse(localStorage.getItem("obsidianAnemometerScores") || "{}");
    } catch {
      return {};
    }
  }

  saveLevelResult(success, score) {
    if (!success) return;
    const previous = Number(this.savedScores[this.levelId] || 0);
    if (score > previous) this.savedScores[this.levelId] = Math.round(score);
    const levelNumber = Number(this.levelId.replace("level", ""));
    const unlocked = Number(this.savedScores.unlockedLevel || 1);
    if (levelNumber < 5 && levelNumber + 1 > unlocked) {
      this.savedScores.unlockedLevel = levelNumber + 1;
    }
    try {
      localStorage.setItem("obsidianAnemometerScores", JSON.stringify(this.savedScores));
    } catch {
      // Persistent storage may be unavailable in restricted browser contexts.
    }
  }

  resetCalibrationChallenge() {
    this.challenge.remaining = this.challenge.duration;
    this.challenge.charges = this.levelId === "level1"
      ? Number.POSITIVE_INFINITY
      : this.levelId === "level2"
        ? 10
        : this.levelId === "level3"
          ? 12
          : this.levelId === "level4"
            ? 12
            : this.levelId === "level5"
              ? 14
              : 8;
    this.challenge.equilibrium = 0;
    this.challenge.score = 0;
    this.challenge.streak = 0;
    this.challenge.status = "CHALLENGE ACTIVE";
    this.challenge.outcome = "running";
    this.challenge.active = true;
    this.challenge.bestScore = Number(this.savedScores[this.levelId] || 0);
    document.getElementById("challengeOverlay").classList.add("hidden");
  }

  setLevel(levelId) {
    this.levelId = levelId;
    if (levelId !== "level5") {
      this.glassHazards = [];
      this.glassParticles = [];
      this.obsidianPlanes = [];
    }
    if (levelId === "level1") {
      this.windPhysics.driftEnabled = false;
      this.anemometerTowers = [
        { x: 360, y: 520, scale: 0.88, speed: 0.6, phase: 0.3, angle: 0, direction: 1, mastOffset: 0, component: true, manualGain: 1 },
        { x: 900, y: 520, scale: 0.88, speed: 0.6, phase: 1.8, angle: 0, direction: 1, mastOffset: 0, component: true, manualGain: 1 },
      ];
      this.windConduits = [
        { from: 0, to: 1, efficiency: 0.84, seal: 1, phase: 0.4 },
      ];
      this.windPhysics.baseSpeed = 20.576;
      this.windPhysics.targetSpeed = 20.576;
      this.windPhysics.direction = 0;
      this.challenge.duration = 120;
      this.challenge.remaining = 120;
      this.challenge.charges = Number.POSITIVE_INFINITY;
      this.challenge.equilibriumRequired = 3;
      this.challenge.status = "LEVEL 1 // BEGINNER";
    } else if (levelId === "level2") {
      this.windPhysics.driftEnabled = false;
      this.anemometerTowers = [
        { x: 180, y: 470, scale: 0.82, speed: 1.12, phase: 0.4, angle: -0.35, direction: 1, mastOffset: 0, component: true, manualGain: 1 },
        { x: 654, y: 370, scale: 1.02, speed: 1.34, phase: 2.1, angle: 0.65, direction: 1, mastOffset: 0, component: true, manualGain: 1 },
        { x: 1118, y: 468, scale: 0.76, speed: 1.08, phase: 4.2, angle: 2.15, direction: -1, mastOffset: 0, component: true, manualGain: 1 },
      ];
      this.windConduits = [
        { from: 0, to: 1, efficiency: 0.64, seal: 0.88, phase: 0.2 },
        { from: 1, to: 2, efficiency: 0.68, seal: 0.91, phase: 1.7 },
        { from: 2, to: 0, efficiency: 0.58, seal: 0.84, phase: 3.1 },
      ];
      this.windPhysics.baseSpeed = 23.148;
      this.windPhysics.targetSpeed = 23.148;
      this.windPhysics.direction = Math.PI * 0.5;
      this.challenge.duration = 90;
      this.challenge.remaining = 90;
      this.challenge.charges = 10;
      this.challenge.equilibriumRequired = 5;
      this.challenge.status = "LEVEL 2 // INTERMEDIATE";
    } else if (levelId === "level3") {
      this.anemometerTowers = [
        { x: 250, y: 430, scale: 0.92, speed: 1.25, phase: 0.6, angle: -0.8, direction: 1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 170, maxX: 330, minY: 390, maxY: 530 } },
        { x: 640, y: 330, scale: 1.06, speed: 1.42, phase: 2.4, angle: 0.2, direction: -1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 540, maxX: 740, minY: 300, maxY: 470 } },
        { x: 1030, y: 450, scale: 0.84, speed: 1.18, phase: 4.1, angle: 1.8, direction: 1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 950, maxX: 1110, minY: 390, maxY: 550 } },
      ];
      this.windConduits = [
        { from: 0, to: 1, efficiency: 0.56, seal: 0.82, phase: 0.3 },
        { from: 1, to: 2, efficiency: 0.60, seal: 0.86, phase: 1.9 },
        { from: 2, to: 0, efficiency: 0.52, seal: 0.78, phase: 3.5 },
      ];
      this.windPhysics.baseSpeed = 25.722;
      this.windPhysics.targetSpeed = 25.722;
      this.windPhysics.direction = Math.PI * 1.5;
      this.windPhysics.driftEnabled = true;
      this.challenge.duration = 75;
      this.challenge.remaining = 75;
      this.challenge.charges = 12;
      this.challenge.equilibriumRequired = 6;
      this.challenge.status = "LEVEL 3 // HARD";
    } else if (levelId === "level4") {
      this.windPhysics.driftEnabled = true;
      this.anemometerTowers = [
        { x: 220, y: 440, scale: 0.90, speed: 1.08, phase: 0.4, angle: -0.55, direction: 1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 140, maxX: 300, minY: 390, maxY: 540 } },
        { x: 520, y: 350, scale: 1.00, speed: 1.31, phase: 1.7, angle: 0.85, direction: -1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 440, maxX: 600, minY: 300, maxY: 450 } },
        { x: 760, y: 420, scale: 0.96, speed: 1.24, phase: 3.2, angle: 1.72, direction: 1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 680, maxX: 840, minY: 340, maxY: 520 } },
        { x: 1040, y: 340, scale: 1.04, speed: 1.38, phase: 4.8, angle: -1.95, direction: -1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 960, maxX: 1120, minY: 290, maxY: 440 } },
      ];
      this.windConduits = [
        { from: 0, to: 1, efficiency: 0.60, seal: 0.84, phase: 0.3 },
        { from: 1, to: 2, efficiency: 0.62, seal: 0.86, phase: 1.4 },
        { from: 2, to: 3, efficiency: 0.58, seal: 0.82, phase: 2.6 },
        { from: 3, to: 0, efficiency: 0.54, seal: 0.78, phase: 3.8 },
      ];
      this.windPhysics.baseSpeed = 28.29442;
      this.windPhysics.targetSpeed = 28.29442;
      this.windPhysics.direction = Math.PI * 0.18;
      this.challenge.duration = 70;
      this.challenge.remaining = 70;
      this.challenge.charges = 12;
      this.challenge.equilibriumRequired = 7;
      this.challenge.status = "LEVEL 4 // VOLCANIC CROSSWIND";
    } else if (levelId === "level5") {
      this.windPhysics.driftEnabled = true;
      this.anemometerTowers = [
        { x: 170, y: 500, scale: 0.88, speed: 1.08, phase: 0.5, angle: -0.95, direction: 1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 110, maxX: 270, minY: 430, maxY: 570 } },
        { x: 430, y: 360, scale: 1.02, speed: 1.36, phase: 1.8, angle: 0.42, direction: -1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 350, maxX: 510, minY: 300, maxY: 460 } },
        { x: 640, y: 280, scale: 1.12, speed: 1.55, phase: 3.2, angle: 1.48, direction: 1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 560, maxX: 720, minY: 240, maxY: 400 } },
        { x: 850, y: 390, scale: 0.96, speed: 1.22, phase: 4.6, angle: -2.18, direction: -1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 770, maxX: 930, minY: 320, maxY: 500 } },
        { x: 1110, y: 510, scale: 0.84, speed: 1.14, phase: 5.8, angle: 2.72, direction: 1, mastOffset: 0, component: true, manualGain: 1,
          navigation: { minX: 1030, maxX: 1190, minY: 420, maxY: 580 } },
      ];
      this.windConduits = [
        { from: 0, to: 1, efficiency: 0.52, seal: 0.76, phase: 0.2 },
        { from: 1, to: 2, efficiency: 0.58, seal: 0.82, phase: 1.1 },
        { from: 2, to: 3, efficiency: 0.55, seal: 0.80, phase: 2.0 },
        { from: 3, to: 4, efficiency: 0.60, seal: 0.84, phase: 3.0 },
        { from: 4, to: 0, efficiency: 0.48, seal: 0.72, phase: 4.1 },
        { from: 0, to: 3, efficiency: 0.44, seal: 0.68, phase: 4.8 },
        { from: 1, to: 4, efficiency: 0.46, seal: 0.70, phase: 5.5 },
      ];
      this.windPhysics.baseSpeed = 30.86664;
      this.windPhysics.targetSpeed = 30.86664;
      this.windPhysics.direction = Math.PI * 1.12;
      this.challenge.duration = 65;
      this.challenge.remaining = 65;
      this.challenge.charges = 14;
      this.challenge.equilibriumRequired = 8;
      this.challenge.status = "LEVEL 5 // OBSIDIAN MASTERY";
      this.fogBands = [
        { y: 560, width: 820, speed: 12, phase: 0.2 },
        { y: 610, width: 920, speed: -9, phase: 2.1 },
        { y: 650, width: 1000, speed: 7, phase: 4.5 },
      ];
      this.glassHazards = [
        { x: 260, y: 620, baseX: 260, width: 28, height: 38, speed: 82, phase: 0.4 },
        { x: 510, y: 540, baseX: 510, width: 34, height: 44, speed: 105, phase: 1.7 },
        { x: 730, y: 590, baseX: 730, width: 30, height: 40, speed: 92, phase: 3.1 },
        { x: 965, y: 560, baseX: 965, width: 36, height: 46, speed: 118, phase: 4.4 },
      ];
      this.glassParticles = [];
      this.obsidianPlanes = [
        { x: 310, y: 440, width: 180, height: 18, angle: -0.48, phase: 0.2, period: 6.2, linkedTower: 0,
          safePosition: { x: 170, y: 500, angle: -0.95, manualGain: 1 } },
        { x: 545, y: 350, width: 150, height: 16, angle: 0.58, phase: 1.7, period: 5.8, linkedTower: 1,
          safePosition: { x: 430, y: 360, angle: 0.42, manualGain: 1 } },
        { x: 710, y: 310, width: 170, height: 18, angle: -0.62, phase: 3.1, period: 6.6, linkedTower: 2,
          safePosition: { x: 640, y: 280, angle: 1.48, manualGain: 1 } },
        { x: 900, y: 470, width: 155, height: 16, angle: 0.46, phase: 4.2, period: 5.6, linkedTower: 3,
          safePosition: { x: 850, y: 390, angle: -2.18, manualGain: 1 } },
        { x: 1080, y: 550, width: 190, height: 18, angle: -0.36, phase: 5.1, period: 6.4, linkedTower: 4,
          safePosition: { x: 1110, y: 510, angle: 2.72, manualGain: 1 } },
      ];
    }
    this.selectedTower = 0;
    const targetRange = document.getElementById("targetSpeedRange");
    const baseRange = document.getElementById("baseWindRange");
    if (targetRange) targetRange.value = String(Math.round(this.windPhysics.targetSpeed / 0.514444));
    if (baseRange) baseRange.value = String((this.windPhysics.baseSpeed / 0.514444).toFixed(1));
    this.updateHud();
  }

  resize() {
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  initAudio() {
    if (this.audio) {
      if (this.audio.state === "suspended") this.audio.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.audio = new AudioContext();

    const master = this.audio.createGain();
    master.gain.value = 0.28;
    master.connect(this.audio.destination);
    this.masterGain = master;

    const ambient = this.audio.createOscillator();
    const ambientGain = this.audio.createGain();
    ambient.type = "sawtooth";
    ambient.frequency.value = 43;
    ambientGain.gain.value = 0.025;
    ambient.connect(ambientGain);
    ambientGain.connect(master);
    ambient.start();
    this.ambientGain = ambientGain;

    const rumble = this.audio.createOscillator();
    const rumbleGain = this.audio.createGain();
    rumble.type = "triangle";
    rumble.frequency.value = 31;
    rumbleGain.gain.value = 0.018;
    rumble.connect(rumbleGain);
    rumbleGain.connect(master);
    rumble.start();
    this.rumbleGain = rumbleGain;

    const rotor = this.audio.createOscillator();
    const rotorGain = this.audio.createGain();
    rotor.type = "sine";
    rotor.frequency.value = 68;
    rotorGain.gain.value = 0.012;
    rotor.connect(rotorGain);
    rotorGain.connect(master);
    rotor.start();
    this.rotorOscillator = rotor;
    this.rotorGain = rotorGain;
  }

  playTone(frequency, duration = 0.25, type = "sine", volume = 0.07, delay = 0) {
    this.initAudio();
    if (!this.audio) return;
    const start = this.audio.currentTime + delay;
    const oscillator = this.audio.createOscillator();
    const gain = this.audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  playMechanicalTick() {
    this.playTone(180, 0.08, "square", 0.025);
  }

  playWarningSound() {
    if (this.elapsed - this.lastWarningTone < 2.5) return;
    this.lastWarningTone = this.elapsed;
    this.playTone(126, 0.18, "sawtooth", 0.06);
    this.playTone(96, 0.28, "sawtooth", 0.045, 0.24);
  }

  playVictorySound() {
    [262, 330, 392, 523].forEach((frequency, index) => {
      this.playTone(frequency, 0.72, "triangle", 0.09, index * 0.11);
    });
  }

  playShardSound() {
    this.playTone(660, 0.18, "sine", 0.055);
    this.playTone(880, 0.26, "triangle", 0.04, 0.08);
  }

  playOpeningCinematic(onComplete) {
    this.initAudio();
    this.playTone(58, 2.8, "sine", 0.09);
    this.playTone(87, 2.2, "triangle", 0.055, 0.4);

    const overlay = document.getElementById("storyCinematic");
    const eyebrow = document.getElementById("cinematicEyebrow");
    const title = document.getElementById("cinematicTitle");
    const text = document.getElementById("cinematicText");
    const scenes = [
      ["THE LAST SURVEY // CHAPTER I", "THE WIND WENT SILENT", "Beneath the obsidian crown, the ancient anemometers waited for a hand brave enough to wake them."],
      ["VOLCANIC GLASS // CHAPTER II", "THE QUARRY REMEMBERED", "Its furnace doors opened. Prism light returned to the forgotten instruments—one tower at a time."],
      ["AETHER GUILD // FINAL DIRECTIVE", "BRING THE SKY BACK", "Tune the rotors. Bind the wind. Restore the balance before the quarry falls still."],
    ];

    overlay.classList.remove("hidden");
    let sceneIndex = 0;
    const progress = overlay.querySelector(".cinematic-progress i");
    progress.style.animation = "none";
    void progress.offsetWidth;
    progress.style.animation = "cinematicProgress 5s linear both";

    const showScene = () => {
      const scene = scenes[sceneIndex];
      eyebrow.textContent = scene[0];
      title.textContent = scene[1];
      text.textContent = scene[2];
      const copy = overlay.querySelector(".cinematic-copy");
      copy.style.animation = "none";
      void copy.offsetWidth;
      copy.style.animation = "cinematicCopy 900ms 160ms cubic-bezier(.2,.7,.2,1) both";
      progress.style.animation = "none";
      void progress.offsetWidth;
      progress.style.animation = "cinematicProgress 5s linear both";
      if (sceneIndex < scenes.length - 1) {
        this.cinematicTimer = window.setTimeout(() => {
          sceneIndex += 1;
          showScene();
        }, 5000);
      } else {
        this.cinematicTimer = window.setTimeout(finish, 5000);
      }
    };

    const finish = () => {
      window.clearTimeout(this.cinematicTimer);
      overlay.classList.add("hidden");
      if (onComplete) onComplete();
    };

    document.getElementById("skipCinematicButton").onclick = finish;
    showScene();
  }

  start() {
    this.initAudio();
    document.getElementById("startOverlay").classList.add("hidden");
    this.resetCalibrationChallenge();
    this.lastTime = performance.now();
    document.getElementById("pauseButton").textContent = "II";
    document.getElementById("pauseButton").setAttribute("aria-label", "Pause game");
    this.state = "running";
  }

  restart() {
    this.initAudio();
    document.getElementById("endOverlay").classList.add("hidden");
    this.setLevel(this.levelId);
    this.player.reset();
    this.elapsed = 0;
    this.collected = 0;
    this.shards.forEach((shard) => { shard.collected = false; });
    this.resetCalibrationChallenge();
    this.lastTime = performance.now();
    document.getElementById("pauseButton").textContent = "II";
    document.getElementById("pauseButton").setAttribute("aria-label", "Pause game");
    this.state = "running";
  }

  togglePause() {
    if (this.state === "start" || this.state === "complete") return;
    this.state = this.state === "paused" ? "running" : "paused";
    const pauseButton = document.getElementById("pauseButton");
    if (this.state === "paused") {
      pauseButton.textContent = "▶";
      pauseButton.setAttribute("aria-label", "Resume game");
    } else {
      this.lastTime = performance.now();
      pauseButton.textContent = "II";
      pauseButton.setAttribute("aria-label", "Pause game");
    }
  }

  updateAtmosphericAudio() {
    if (!this.audio) return;
    const now = this.audio.currentTime;
    const speed = this.windPhysics.currentSpeed || this.windPhysics.baseSpeed;
    const windLevel = Math.max(0.006, Math.min(0.04, speed / 1000));
    if (this.ambientGain) {
      this.ambientGain.gain.setTargetAtTime(windLevel, now, 0.12);
    }
    if (this.rotorOscillator && this.rotorGain) {
      const averageTowerSpeed = this.anemometerTowers.reduce((sum, tower) => sum + (tower.speed || 0), 0) /
        Math.max(1, this.anemometerTowers.length);
      this.rotorOscillator.frequency.setTargetAtTime(48 + averageTowerSpeed * 5, now, 0.08);
      this.rotorGain.gain.setTargetAtTime(0.008 + averageTowerSpeed * 0.002, now, 0.08);
    }
  }

  updateHud() {
    const levelNames = {
      level1: "01 // ASHEN RIDGE",
      level2: "02 // GLASS QUARRY",
      level3: "03 // AZURE PEAK",
      level4: "04 // VOLCANIC CROSSWIND",
      level5: "05 // OBSIDIAN MASTERY",
    };
    const levelName = levelNames[this.levelId] || levelNames.level1;
    const targetKnots = this.windPhysics.targetSpeed / 0.514444;
    const liveKnots = (this.windPhysics.averageSpeed || this.windPhysics.baseSpeed) / 0.514444;
    const balanced = this.anemometerTowers.filter(
      (tower) => tower.calibrationState === "balanced"
    ).length;
    const charges = this.challenge.charges === Number.POSITIVE_INFINITY
      ? "∞ CHARGES"
      : `${this.challenge.charges} CHARGES`;
    const minutes = Math.floor(this.challenge.remaining / 60);
    const seconds = Math.floor(this.challenge.remaining % 60);
    const visibility = this.levelId === "level5"
      ? Math.max(38, 100 - Math.min(62, this.elapsed * 0.75))
      : Math.max(76, 100 - this.volcanicAsh.filter((ash) => ash.y > 580).length * 0.08);

    document.getElementById("hudLevel").textContent = levelName;
    document.getElementById("levelName").textContent =
      this.levelId === "level1" ? "ASHEN RIDGE // 01"
        : this.levelId === "level2" ? "GLASS QUARRY // 02"
          : this.levelId === "level3" ? "AZURE PEAK // 03"
            : this.levelId === "level4" ? "VOLCANIC CROSSWIND // 04"
              : "OBSIDIAN MASTERY // 05";
    document.getElementById("hudTarget").textContent = targetKnots.toFixed(1);
    document.getElementById("hudWind").textContent = liveKnots.toFixed(1);
    document.getElementById("hudTime").textContent =
      `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    document.getElementById("hudCharges").textContent = charges;
    document.getElementById("hudBalanced").textContent = String(balanced);
    document.getElementById("hudTowerCount").textContent = String(this.anemometerTowers.length);
    document.getElementById("hudVisibility").textContent = `${Math.round(visibility)}%`;
    document.getElementById("hudScore").textContent =
      String(Math.round(this.challenge.score)).padStart(6, "0");

    const status = document.getElementById("liveStatus");
    if (status) {
      status.innerHTML = this.windPhysics.feedbackTone === "correct"
        ? "<i></i> SYSTEM BALANCED"
        : this.windPhysics.feedbackTone === "warning"
          ? "<i></i> WIND WARNING"
          : "<i></i> CALIBRATING";
    }
  }

  loop(time) {
    const dt = Math.min((time - this.lastTime) / 1000, 1 / 20);
    this.lastTime = time;
    if (this.state === "running") this.update(dt);
    if (this.state === "complete") this.updateVictory(dt);
    this.draw();
    this.input.endFrame();
    requestAnimationFrame((nextTime) => this.loop(nextTime));
  }

  update(dt) {
    this.elapsed += dt;
    this.updateTowerControls(dt);
    this.updateWindPhysics(dt);
    this.updateCalibrationChallenge(dt);
    this.updateLevelFiveHazards(dt);
    this.updateAtmosphericAudio();
    this.updateHud();
    if (this.windPhysics.feedbackTone === "warning" && this.challenge.remaining < 20) {
      this.playWarningSound();
    }
    this.player.update(this.input, dt);
    this.player.vy += 1800 * dt;
    Physics.resolvePlayer(this.player, this.platforms, dt);

    for (const shard of this.shards) {
      if (shard.collected) continue;
      const dx = this.player.x + this.player.width / 2 - shard.x;
      const dy = this.player.y + this.player.height / 2 - shard.y;
      if (Math.hypot(dx, dy) < 44) {
        shard.collected = true;
        this.collected += 1;
        this.playShardSound();
      }
    }

    if (this.player.y > 760) this.player.reset();

    if (
      this.collected === this.shards.length &&
      this.player.x + this.player.width > this.beacon.x &&
      this.player.x < this.beacon.x + this.beacon.width &&
      this.player.y + this.player.height > this.beacon.y
    ) {
      this.complete();
    }
  }

  updateLevelFiveHazards(dt) {
    if (this.levelId !== "level5") return;

    const fogLine = Math.max(300, 560 - this.elapsed * 1.8);
    if (this.player.y + this.player.height > fogLine) this.player.reset();

    this.glassHazards.forEach((hazard) => {
      hazard.y += hazard.speed * dt;
      hazard.x = hazard.baseX + Math.sin(this.elapsed * 1.25 + hazard.phase) * 26;
      const hit =
        this.player.x + this.player.width > hazard.x - hazard.width / 2 &&
        this.player.x < hazard.x + hazard.width / 2 &&
        this.player.y + this.player.height > hazard.y - hazard.height / 2 &&
        this.player.y < hazard.y + hazard.height / 2;
      if (hit) {
        for (let i = 0; i < 18; i++) {
          this.glassParticles.push({
            x: hazard.x,
            y: hazard.y,
            vx: (Math.random() - 0.5) * 260,
            vy: -80 - Math.random() * 220,
            life: 0.7 + Math.random() * 0.6,
            angle: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 8,
          });
        }
        this.player.reset();
      }
      if (hazard.y > 730) {
        hazard.y = 480 + Math.random() * 100;
        hazard.baseX = 180 + ((hazard.baseX * 3) % 940);
      }
    });

    this.obsidianPlanes.forEach((plane) => {
      const cycle = (this.elapsed + plane.phase) % plane.period;
      plane.warning = cycle >= plane.period - 2 && cycle < plane.period - 0.75;
      plane.active = cycle < 1.15;
      if (!plane.active) {
        plane.triggered = false;
        return;
      }
      if (!plane.triggered && this.playerIntersectsPlane(plane)) {
        plane.triggered = true;
        for (let i = 0; i < 32; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 120 + Math.random() * 280;
          this.glassParticles.push({
            x: plane.x,
            y: plane.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 80,
            life: 0.8 + Math.random() * 1.1,
            angle: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 12,
            obsidian: true,
          });
        }
        const tower = this.anemometerTowers[plane.linkedTower];
        if (tower) {
          Object.assign(tower, plane.safePosition);
          tower.repositionFlash = 1;
        }
        this.player.reset();
      }
    });

    this.anemometerTowers.forEach((tower) => {
      if (tower.repositionFlash !== undefined) {
        tower.repositionFlash = Math.max(0, tower.repositionFlash - dt * 1.8);
      }
    });
    this.glassParticles.forEach((particle) => {
      particle.life -= dt;
      particle.vy += 620 * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.angle += particle.spin * dt;
    });
    this.glassParticles = this.glassParticles.filter((particle) => particle.life > 0);
  }

  playerIntersectsPlane(plane) {
    const cos = Math.cos(plane.angle);
    const sin = Math.sin(plane.angle);
    const planePolygon = [
      [-plane.width / 2, -plane.height / 2],
      [plane.width / 2, -plane.height / 2],
      [plane.width / 2, plane.height / 2],
      [-plane.width / 2, plane.height / 2],
    ].map(([x, y]) => ({ x: plane.x + x * cos - y * sin, y: plane.y + x * sin + y * cos }));
    const playerPolygon = [
      { x: this.player.x, y: this.player.y },
      { x: this.player.x + this.player.width, y: this.player.y },
      { x: this.player.x + this.player.width, y: this.player.y + this.player.height },
      { x: this.player.x, y: this.player.y + this.player.height },
    ];
    for (const polygon of [planePolygon, playerPolygon]) {
      for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i];
        const b = polygon[(i + 1) % polygon.length];
        const edgeX = b.x - a.x;
        const edgeY = b.y - a.y;
        const axisX = -edgeY;
        const axisY = edgeX;
        const length = Math.hypot(axisX, axisY) || 1;
        const x = axisX / length;
        const y = axisY / length;
        const project = (shape) => shape.map((point) => point.x * x + point.y * y);
        const pa = project(planePolygon);
        const pb = project(playerPolygon);
        if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
      }
    }
    return true;
  }

  complete() {
    this.state = "complete";
    this.playVictorySound();
    this.victoryTime = 0;
    this.victoryParticles = Array.from({ length: 180 }, (_, i) => ({
      x: 640 + (Math.random() - 0.5) * 180,
      y: 360 + (Math.random() - 0.5) * 140,
      vx: (Math.random() - 0.5) * 520,
      vy: -180 - Math.random() * 420,
      life: 1.8 + Math.random() * 2,
      size: 2 + Math.random() * 5,
      color: i % 3 === 0 ? "#9de5df" : i % 3 === 1 ? "#f5c57b" : "#fff1b8",
    }));
    document.getElementById("endMessage").textContent =
      `Expedition time  ${this.elapsed.toFixed(1)}s`;
    this.saveLevelResult(true, Math.round(this.challenge.score + this.challenge.remaining * 25));
    document.getElementById("endOverlay").classList.remove("hidden");
  }

  updateVictory(dt) {
    this.victoryTime += dt;
    this.victoryParticles.forEach((particle) => {
      particle.life -= dt;
      particle.vy += 520 * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
    });
    this.victoryParticles = this.victoryParticles.filter((particle) => particle.life > 0);
  }

  drawVictory(ctx) {
    if (this.state !== "complete" || document.body.classList.contains("atmospheric-off")) return;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    this.victoryParticles.forEach((particle) => {
      ctx.globalAlpha = Math.min(1, particle.life);
      ctx.fillStyle = particle.color;
      ctx.shadowColor = particle.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    });

    const pulse = 0.5 + Math.sin(this.victoryTime * 4) * 0.5;
    ctx.globalAlpha = 0.12 + pulse * 0.12;
    ctx.strokeStyle = "#a7fff5";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(640, 360, 120 + pulse * 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawLevelFiveHazards(ctx) {
    if (this.levelId !== "level5") return;
    ctx.save();
    this.obsidianPlanes.forEach((plane, index) => {
      ctx.save();
      ctx.translate(plane.x, plane.y);
      ctx.rotate(plane.angle);
      const pulse = 0.5 + (Math.sin(this.elapsed * 9 + index * 1.8) + 1) * 0.25;
      ctx.fillStyle = plane.active
        ? "rgba(191, 62, 54, 0.78)"
        : plane.warning
          ? `rgba(255, 156, 54, ${0.32 + pulse * 0.32})`
          : "rgba(48, 43, 50, 0.78)";
      ctx.strokeStyle = plane.active ? "#ffb066" : plane.warning ? "#ffca62" : "#7c4f3d";
      ctx.lineWidth = plane.active ? 3 : plane.warning ? 2 : 1;
      ctx.shadowColor = plane.active ? "#ff5a38" : "#ffad45";
      ctx.shadowBlur = plane.active ? 26 : plane.warning ? 18 * pulse : 8;
      ctx.fillRect(-plane.width / 2, -plane.height / 2, plane.width, plane.height);
      ctx.strokeRect(-plane.width / 2, -plane.height / 2, plane.width, plane.height);
      ctx.fillStyle = plane.active ? "#ffe7ba" : plane.warning ? "#ffd56e" : "#b66c4a";
      ctx.font = "700 8px Rajdhani, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(plane.active ? "CLEAVAGE" : plane.warning ? "WARNING" : `PLANE 0${index + 1}`, 0, -plane.height / 2 - 16);
      ctx.restore();
    });

    this.glassHazards.forEach((hazard) => {
      ctx.save();
      ctx.translate(hazard.x, hazard.y);
      ctx.rotate(Math.sin(this.elapsed + hazard.phase) * 0.18);
      ctx.shadowColor = "#80e2df";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#a7fff5";
      ctx.beginPath();
      ctx.moveTo(0, -hazard.height / 2);
      ctx.lineTo(hazard.width / 2, hazard.height / 2);
      ctx.lineTo(-hazard.width / 2, hazard.height / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    this.glassParticles.forEach((particle) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, particle.life * 2);
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.angle);
      ctx.fillStyle = particle.obsidian ? "#ff9b58" : "#a7fff5";
      ctx.shadowBlur = particle.obsidian ? 8 : 0;
      ctx.fillRect(-5, -3, 10, 6);
      ctx.restore();
    });
    ctx.restore();
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.drawQuarrySky(ctx);
    this.drawParallaxRidges(ctx);
    this.drawSmoke(ctx);
    this.drawLavaRiver(ctx);
    this.drawObsidianBackdrops(ctx);
    this.drawSteamPipes(ctx);
    this.drawWindConduits(ctx);
    this.drawNavigationPaths(ctx);
    this.anemometerTowers.forEach((tower) => this.drawAnemometerTower(ctx, tower));
    this.drawTowerSelection(ctx);
    this.drawFog(ctx);
    this.crystals.forEach((crystal) => this.drawCrystal(ctx, crystal));
    this.drawBeacon(ctx);
    this.platforms.forEach((platform) => this.drawPlatform(ctx, platform));
    this.shards.forEach((shard) => {
      if (!shard.collected) this.drawShard(ctx, shard);
    });
    this.drawLevelFiveHazards(ctx);
    this.drawEmbers(ctx);
    this.drawVolcanicAsh(ctx);
    this.drawWindParticles(ctx);
    this.drawPlayer(ctx);
    this.drawHeatVignette(ctx);
    this.drawHud(ctx);
    this.drawVictory(ctx);

    if (this.state === "paused") {
      ctx.fillStyle = "rgba(3, 9, 17, 0.62)";
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = "#dffcff";
      ctx.font = "700 30px Rajdhani, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("EXPEDITION PAUSED", this.width / 2, this.height / 2);
      ctx.textAlign = "start";
    }
  }

  drawPlatform(ctx, platform) {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#090d14";
    ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const top = ctx.createLinearGradient(platform.x, platform.y, platform.x, platform.y + 18);
    top.addColorStop(0, "#5b6271");
    top.addColorStop(0.18, "#242b38");
    top.addColorStop(1, "#11141d");
    ctx.fillStyle = top;
    ctx.fillRect(platform.x, platform.y, platform.width, 10);
    ctx.fillStyle = "rgba(185, 190, 205, 0.42)";
    ctx.fillRect(platform.x + 8, platform.y + 2, platform.width - 16, 1);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = platform.x + 18; x < platform.x + platform.width; x += 42) {
      ctx.moveTo(x, platform.y + 10);
      ctx.lineTo(x - 14, platform.y + platform.height);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawShard(ctx, shard) {
    const pulse = 1 + Math.sin(performance.now() / 240 + shard.x) * 0.08;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.scale(pulse, pulse);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "#80eff1";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#a78cff";
    ctx.fillRect(-10, -10, 20, 20);
    ctx.strokeStyle = "#e2ffff";
    ctx.lineWidth = 2;
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  }

  drawBeacon(ctx) {
    const b = this.beacon;
    ctx.save();
    ctx.translate(b.x + b.width / 2, b.y + b.height);
    ctx.fillStyle = "rgba(105, 188, 207, 0.12)";
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    ctx.lineTo(-16, -54);
    ctx.lineTo(16, -54);
    ctx.lineTo(38, 0);
    ctx.fill();
    ctx.strokeStyle = this.collected === this.shards.length ? "#9de7e7" : "#3b5e79";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-10, -53);
    ctx.lineTo(10, -53);
    ctx.lineTo(16, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  drawPlayer(ctx) {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x + p.width / 2, p.y + p.height / 2);
    ctx.scale(p.facing, 1);
    ctx.fillStyle = "#75d5dc";
    ctx.beginPath();
    ctx.ellipse(0, 4, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d1fbfa";
    ctx.beginPath();
    ctx.arc(-5, -18, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b1a29";
    ctx.fillRect(-12, 12, 24, 8);
    ctx.restore();
  }

  drawHud(ctx) {
    ctx.fillStyle = "rgba(9, 20, 34, 0.88)";
    ctx.fillRect(24, 22, 214, 92);
    ctx.strokeStyle = "rgba(72, 145, 173, 0.28)";
    ctx.strokeRect(24.5, 22.5, 213, 91);
    ctx.fillStyle = "#76b9c8";
    ctx.font = "700 11px Rajdhani, sans-serif";
    ctx.fillText("PRISM SHARDS", 40, 49);
    ctx.fillStyle = "#ecffff";
    ctx.font = "800 19px Manrope, sans-serif";
    ctx.fillText(`${this.collected} / ${this.shards.length}`, 40, 78);
    ctx.textAlign = "right";
    ctx.fillStyle = "#d9f4f5";
    ctx.font = "700 15px Rajdhani, sans-serif";
    ctx.fillText(`${this.elapsed.toFixed(1)}s`, 221, 78);
    ctx.textAlign = "left";
    ctx.fillStyle = "#263b50";
    ctx.fillRect(40, 91, 180, 8);
    ctx.fillStyle = "#65cbd1";
    ctx.fillRect(40, 91, 180 * (this.collected / this.shards.length), 8);

    const wind = this.windPhysics;
    const directionDeg = ((wind.direction * 180 / Math.PI) + 360) % 360;
    ctx.fillStyle = "rgba(9, 20, 34, 0.88)";
    ctx.fillRect(this.width - 238, 22, 214, 92);
    ctx.strokeStyle = "rgba(205, 150, 91, 0.28)";
    ctx.strokeRect(this.width - 237.5, 22.5, 213, 91);
    ctx.fillStyle = "#c09a69";
    ctx.font = "700 11px Rajdhani, sans-serif";
    ctx.fillText("WIND TELEMETRY", this.width - 222, 49);
    ctx.fillStyle = "#ecffff";
    ctx.font = "800 19px Manrope, sans-serif";
    ctx.fillText(`${wind.averageSpeed?.toFixed(1) || "0.0"} m/s`, this.width - 222, 78);
    ctx.textAlign = "right";
    ctx.fillStyle = "#d9b985";
    ctx.font = "700 12px Rajdhani, sans-serif";
    ctx.fillText(`${directionDeg.toFixed(0)}°`, this.width - 42, 78);
    ctx.textAlign = "left";
    ctx.fillStyle = "#263b50";
    ctx.fillRect(this.width - 222, 91, 180, 8);
    ctx.fillStyle = "#c77d48";
    ctx.fillRect(this.width - 222, 91, 180 * Math.min(1, (wind.averageSpeed || 0) / 30), 8);

    this.drawCalibrationConsole(ctx);
    this.drawChallengeHud(ctx);
  }

  drawChallengeHud(ctx) {
    const challenge = this.challenge;
    const x = this.width / 2 - 122;
    const y = 22;
    const width = 244;
    ctx.save();
    ctx.fillStyle = "rgba(8, 11, 16, 0.92)";
    ctx.fillRect(x, y, width, 78);
    ctx.strokeStyle =
      challenge.outcome === "success"
        ? "#78d6a2"
        : challenge.remaining <= 15
          ? "#e16a58"
          : "#b58a5b";
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, 77);

    ctx.fillStyle = "#b18a60";
    ctx.font = "700 8px Rajdhani, sans-serif";
    ctx.fillText("CALIBRATION CHALLENGE", x + 12, y + 15);
    ctx.fillStyle = challenge.remaining <= 15 ? "#e16a58" : "#e8d2a8";
    ctx.font = "700 18px Rajdhani, sans-serif";
    ctx.fillText(`${challenge.remaining.toFixed(1)}s`, x + 12, y + 39);

    ctx.fillStyle = "#d7ddd9";
    ctx.textAlign = "right";
    ctx.font = "700 12px Rajdhani, sans-serif";
    const chargeText = challenge.charges === Number.POSITIVE_INFINITY
      ? "UNLIMITED"
      : `${challenge.charges} CHARGES`;
    ctx.fillText(chargeText, x + width - 12, y + 39);
    ctx.textAlign = "left";

    ctx.fillStyle = "#263b50";
    ctx.fillRect(x + 12, y + 48, width - 24, 7);
    ctx.fillStyle = "#78bdb0";
    ctx.fillRect(
      x + 12,
      y + 48,
      (width - 24) *
        Math.min(1, challenge.equilibrium / challenge.equilibriumRequired),
      7
    );
    ctx.fillStyle = "#9d886f";
    ctx.font = "700 8px Rajdhani, sans-serif";
    ctx.fillText(
      `EQUILIBRIUM ${challenge.equilibrium.toFixed(1)} / ${challenge.equilibriumRequired}s`,
      x + 12,
      y + 68
    );
    ctx.textAlign = "right";
    ctx.fillText(`SCORE ${challenge.score}`, x + width - 12, y + 68);
    ctx.restore();
  }

  drawCalibrationConsole(ctx) {
    const wind = this.windPhysics;
    const x = this.width / 2 - 265;
    const y = this.height - 136;
    const width = 530;
    ctx.save();
    ctx.fillStyle = "rgba(8, 11, 16, 0.91)";
    ctx.fillRect(x, y, width, 112);
    ctx.strokeStyle =
      wind.feedbackTone === "correct"
        ? "rgba(105, 220, 159, 0.64)"
        : wind.feedbackTone === "drift"
          ? "rgba(221, 169, 85, 0.64)"
          : "rgba(235, 92, 70, 0.72)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 0.5, y + 0.5, width - 1, 111);

    ctx.fillStyle = "#b18a60";
    ctx.font = "700 9px Rajdhani, sans-serif";
    ctx.fillText(
      `${String(this.anemometerTowers.length).padStart(2, "0")}-TOWER CALIBRATION MATRIX`,
      x + 16,
      y + 19
    );
    ctx.fillStyle =
      wind.feedbackTone === "correct"
        ? "#78d6a2"
        : wind.feedbackTone === "drift"
          ? "#d9ad67"
          : "#e16a58";
    ctx.fillText(wind.calibrationStatus, x + 300, y + 19);

    this.anemometerTowers.forEach((tower, index) => {
      const gx = x + 16 + index * 168;
      const gy = y + 38;
      const gaugeWidth = 148;
      const gaugeHeight = 54;
      const stateColor =
        tower.calibrationState === "balanced"
          ? "#78d6a2"
          : tower.calibrationState === "drift"
            ? "#d9ad67"
            : "#e16a58";

      ctx.fillStyle = "rgba(42, 45, 50, 0.9)";
      ctx.fillRect(gx, gy, gaugeWidth, gaugeHeight);
      ctx.strokeStyle = "rgba(174, 134, 91, 0.28)";
      ctx.strokeRect(gx + 0.5, gy + 0.5, gaugeWidth - 1, gaugeHeight - 1);

      ctx.fillStyle = "#8e7964";
      ctx.font = "700 8px Rajdhani, sans-serif";
      ctx.fillText(`TOWER 0${index + 1}`, gx + 8, gy + 12);
      ctx.fillStyle = stateColor;
      ctx.textAlign = "right";
      ctx.fillText(tower.calibrationState?.toUpperCase() || "SYNC", gx + gaugeWidth - 8, gy + 12);
      ctx.textAlign = "left";

      const maxGauge = Math.max(12, wind.targetSpeed * 2);
      const actualRatio = Math.max(0, Math.min(1, tower.speed / maxGauge));
      const targetRatio = Math.max(0, Math.min(1, tower.targetGauge / maxGauge));
      ctx.fillStyle = "#252b32";
      ctx.fillRect(gx + 8, gy + 23, gaugeWidth - 16, 7);
      ctx.fillStyle = "#57aeb2";
      ctx.fillRect(gx + 8, gy + 23, (gaugeWidth - 16) * actualRatio, 7);
      ctx.fillStyle = "#f0c27a";
      ctx.fillRect(
        gx + 8 + (gaugeWidth - 16) * targetRatio - 1,
        gy + 19,
        2,
        15
      );

      ctx.fillStyle = "#d7ddd9";
      ctx.font = "700 10px Rajdhani, sans-serif";
      ctx.fillText(`${tower.speed?.toFixed(1) || "0.0"} RPM`, gx + 8, gy + 46);
      ctx.fillStyle = "#9d886f";
      ctx.textAlign = "right";
      ctx.fillText(`TGT ${tower.targetGauge?.toFixed(1) || "0.0"}`, gx + gaugeWidth - 8, gy + 46);
      ctx.textAlign = "left";
    });

    ctx.fillStyle =
      wind.feedbackTone === "correct"
        ? "#78d6a2"
        : wind.feedbackTone === "drift"
          ? "#d9ad67"
          : "#e16a58";
    ctx.font = "700 8px Rajdhani, sans-serif";
    ctx.fillText(wind.calibrationFeedback, x + 16, y + 104);
    ctx.restore();
  }

  drawQuarrySky(ctx) {
    const sky = ctx.createRadialGradient(970, 260, 30, 970, 260, 700);
    sky.addColorStop(0, "#4b1715");
    sky.addColorStop(0.28, "#24131a");
    sky.addColorStop(0.68, "#10131e");
    sky.addColorStop(1, "#070911");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = "rgba(255, 126, 58, 0.035)";
    ctx.beginPath();
    ctx.arc(900, 290, 170, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255, 173, 92, 0.035)";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(850 + i * 90, 130 + (i % 2) * 90, 170, 24, -0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawObsidianBackdrops(ctx) {
    ctx.save();
    ctx.fillStyle = "#080a10";
    ctx.strokeStyle = "#171922";
    ctx.lineWidth = 2;

    const formations = [
      [0, 720, 0, 430, 95, 305, 155, 720],
      [170, 720, 150, 470, 242, 535, 302, 720],
      [410, 720, 390, 385, 500, 462, 560, 720],
      [660, 720, 635, 300, 770, 390, 850, 720],
      [920, 720, 905, 430, 1010, 270, 1118, 720],
      [1120, 720, 1080, 350, 1220, 470, 1280, 720],
    ];
    formations.forEach((p, index) => {
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(p[2], p[3]);
      ctx.lineTo(p[4], p[5]);
      ctx.lineTo(p[6], p[7]);
      ctx.closePath();
      const shine = ctx.createLinearGradient(p[2], p[3], p[6], p[7]);
      shine.addColorStop(0, index % 2 ? "#171923" : "#20212b");
      shine.addColorStop(0.55, "#090a10");
      shine.addColorStop(1, "#15151d");
      ctx.fillStyle = shine;
      ctx.fill();
      ctx.stroke();
    });

    ctx.strokeStyle = "rgba(135, 146, 170, 0.12)";
    ctx.beginPath();
    ctx.moveTo(95, 305); ctx.lineTo(155, 720);
    ctx.moveTo(390, 385); ctx.lineTo(500, 462); ctx.lineTo(560, 720);
    ctx.moveTo(635, 300); ctx.lineTo(770, 390); ctx.lineTo(850, 720);
    ctx.moveTo(1010, 270); ctx.lineTo(1118, 720);
    ctx.stroke();
    ctx.restore();
  }

  drawLavaRiver(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-20, 700);
    ctx.bezierCurveTo(180, 650, 310, 690, 460, 620);
    ctx.bezierCurveTo(600, 555, 760, 665, 920, 620);
    ctx.bezierCurveTo(1080, 575, 1190, 650, 1300, 610);
    ctx.lineTo(1300, 720);
    ctx.lineTo(-20, 720);
    ctx.closePath();
    const lava = ctx.createLinearGradient(0, 590, 0, 720);
    lava.addColorStop(0, "#ffb12b");
    lava.addColorStop(0.09, "#ff5a18");
    lava.addColorStop(0.45, "#9a190c");
    lava.addColorStop(1, "#26070a");
    ctx.fillStyle = lava;
    ctx.shadowColor = "#ff4916";
    ctx.shadowBlur = 26;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = "rgba(255, 224, 114, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, 700);
    ctx.bezierCurveTo(180, 650, 310, 690, 460, 620);
    ctx.bezierCurveTo(600, 555, 760, 665, 920, 620);
    ctx.bezierCurveTo(1080, 575, 1190, 650, 1300, 610);
    ctx.stroke();

    ctx.globalAlpha = 0.78;
    ctx.lineCap = "round";
    for (let i = 0; i < 22; i++) {
      const progress = ((i * 61 + this.elapsed * (38 + i % 4 * 7)) % 1280) / 1280;
      const x = progress * 1280;
      const y = 648 - 18 * Math.sin(progress * Math.PI * 2.2) +
        Math.sin(i * 1.7 + this.elapsed * 2) * 12;
      ctx.strokeStyle = i % 3 === 0 ? "#fff1a1" : "#ff9b32";
      ctx.lineWidth = 1.5 + (i % 4);
      ctx.beginPath();
      ctx.moveTo(x - 32 - (i % 3) * 8, y);
      ctx.bezierCurveTo(x - 14, y - 8, x + 12, y + 7, x + 28 + (i % 4) * 5, y - 2);
      ctx.stroke();
    }

    ctx.globalCompositeOperation = "screen";
    ctx.fillStyle = "rgba(255, 188, 68, 0.18)";
    for (let i = 0; i < 13; i++) {
      const x = (i * 113 + this.elapsed * (12 + i % 5)) % 1280;
      const y = 635 + Math.sin(i * 2.1 + this.elapsed * 1.4) * 27;
      ctx.beginPath();
      ctx.arc(x, y, 2 + i % 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawFog(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    this.fogBands.forEach((band) => {
      const offset = Math.sin(this.elapsed * 0.12 + band.phase) * 180 +
        this.elapsed * band.speed;
      const x = ((offset + 700) % (1280 + band.width)) - band.width;
      const risingY = this.levelId === "level5"
        ? Math.max(300, band.y - this.elapsed * 1.8)
        : band.y;
      const fog = ctx.createRadialGradient(x + band.width / 2, risingY, 20, x + band.width / 2, risingY, band.width / 2);
      const centerAlpha = this.levelId === "level5" ? 0.18 : 0.10;
      const midAlpha = this.levelId === "level5" ? 0.095 : 0.055;
      fog.addColorStop(0, `rgba(170, 189, 202, ${centerAlpha})`);
      fog.addColorStop(0.55, `rgba(115, 137, 152, ${midAlpha})`);
      fog.addColorStop(1, "rgba(80, 100, 112, 0)");
      ctx.fillStyle = fog;
      ctx.fillRect(x, risingY - 90, band.width, 180);
    });
    ctx.restore();
  }

  drawEmbers(ctx) {
    ctx.save();
    ctx.fillStyle = "#ff9b42";
    ctx.shadowColor = "#ff5318";
    ctx.shadowBlur = 8;
    this.embers.forEach((ember) => {
      ember.y -= ember.speed * 0.008;
      ember.x += ember.drift * 0.006 + Math.sin(this.elapsed + ember.phase) * 0.12;
      if (ember.y < -10) {
        ember.y = 720;
        ember.x = (ember.x + 137) % 1280;
      }
      ctx.globalAlpha = 0.35 + (Math.sin(this.elapsed * 3 + ember.phase) + 1) * 0.28;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawCrystal(ctx, crystal) {
    ctx.save();
    ctx.translate(crystal.x, crystal.y);
    const shimmer = 1 + Math.sin(this.elapsed * 2.2 + crystal.x * 0.02) * 0.045;
    ctx.scale(crystal.scale * shimmer, crystal.scale * shimmer);
    ctx.shadowColor = crystal.color;
    ctx.shadowBlur = 22 + (Math.sin(this.elapsed * 2 + crystal.x) + 1) * 8;
    ctx.fillStyle = crystal.color;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(18, -8); ctx.lineTo(13, 20);
    ctx.lineTo(-12, 20); ctx.lineTo(-18, -8); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, -38); ctx.lineTo(3, 18); ctx.lineTo(-12, 20);
    ctx.lineTo(-18, -8); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawSteamPipes(ctx) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.strokeStyle = "#090a0d";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(128, 448);
    ctx.bezierCurveTo(230, 448, 300, 418, 390, 448);
    ctx.lineTo(390, 520);
    ctx.stroke();

    ctx.strokeStyle = "#5a3422";
    ctx.lineWidth = 11;
    ctx.stroke();

    ctx.strokeStyle = "#b47b43";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 210, 132, 0.42)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(128, 445);
    ctx.bezierCurveTo(230, 445, 300, 415, 390, 445);
    ctx.stroke();

    ctx.strokeStyle = "#090a0d";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(654, 348);
    ctx.bezierCurveTo(790, 348, 820, 440, 1035, 440);
    ctx.lineTo(1118, 440);
    ctx.stroke();
    ctx.strokeStyle = "#7a4d2e";
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = "#ca9660";
    ctx.lineWidth = 3;
    ctx.stroke();

    for (const point of [[128, 448], [390, 448], [654, 348], [1035, 440], [1118, 440]]) {
      ctx.fillStyle = "#8f5c34";
      ctx.beginPath();
      ctx.arc(point[0], point[1], 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#d7a66d";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWindConduits(ctx) {
    if (!this.windPhysics.conduitEnabled) return;
    const wind = this.windPhysics;
    const windX = Math.cos(wind.direction + (wind.driftAngle || 0));
    const windY = Math.sin(wind.direction + (wind.driftAngle || 0));

    ctx.save();
    ctx.lineCap = "round";
    this.windConduits.forEach((conduit, index) => {
      const source = this.anemometerTowers[conduit.from];
      const target = this.anemometerTowers[conduit.to];
      if (!source || !target) return;

      const sx = source.x;
      const sy = source.y - 208 * source.scale;
      const tx = target.x;
      const ty = target.y - 208 * target.scale;
      const dx = tx - sx;
      const dy = ty - sy;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const pathAlignment = (dx / distance) * windX + (dy / distance) * windY;
      const reverse = pathAlignment < 0;
      const start = reverse ? target : source;
      const end = reverse ? source : target;
      const startX = reverse ? tx : sx;
      const startY = reverse ? ty : sy;
      const endX = reverse ? sx : tx;
      const endY = reverse ? sy : ty;
      const flow = reverse ? target.conduitFlow || 0 : source.conduitFlow || 0;
      const active = flow > 0.2;

      ctx.strokeStyle = "rgba(5, 8, 12, 0.96)";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.bezierCurveTo(
        startX + (endX - startX) * 0.25,
        startY - 58,
        startX + (endX - startX) * 0.75,
        endY - 58,
        endX,
        endY
      );
      ctx.stroke();

      ctx.strokeStyle = active ? "#77a7a8" : "#3d5559";
      ctx.lineWidth = 11;
      ctx.stroke();

      ctx.strokeStyle = "#d0b47f";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = "rgba(240, 200, 125, 0.45)";
      ctx.lineWidth = 1;
      ctx.setLineDash([8, 10]);
      ctx.stroke();
      ctx.setLineDash([]);

      if (active) {
        ctx.strokeStyle = "#7de1df";
        ctx.shadowColor = "#57c7c8";
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const p = ((this.elapsed * (0.12 + conduit.efficiency * 0.08) +
            index * 0.19 + i * 0.19) % 1);
          const inv = 1 - p;
          const c1x = startX + (endX - startX) * 0.25;
          const c1y = startY - 58;
          const c2x = startX + (endX - startX) * 0.75;
          const c2y = endY - 58;
          const px =
            inv * inv * inv * startX +
            3 * inv * inv * p * c1x +
            3 * inv * p * p * c2x +
            p * p * p * endX;
          const py =
            inv * inv * inv * startY +
            3 * inv * inv * p * c1y +
            3 * inv * p * p * c2y +
            p * p * p * endY;
          ctx.moveTo(px - 4, py);
          ctx.lineTo(px + 4, py);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      const midX = (startX + endX) / 2;
      const midY = (startY + endY) / 2 - 58;
      ctx.fillStyle = active ? "#78d1cc" : "#596466";
      ctx.beginPath();
      ctx.arc(midX, midY, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1b2024";
      ctx.beginPath();
      ctx.arc(midX, midY, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  drawAnemometerTower(ctx, tower) {
    ctx.save();
    ctx.translate(tower.x, tower.y);
    ctx.scale(tower.scale, tower.scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.fillStyle = "#090a0d";
    ctx.beginPath();
    ctx.ellipse(0, 8, 82, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    const brass = ctx.createLinearGradient(-48, -220, 48, 30);
    brass.addColorStop(0, "#e6bc72");
    brass.addColorStop(0.22, "#7b4a29");
    brass.addColorStop(0.48, "#dba65a");
    brass.addColorStop(0.72, "#50301f");
    brass.addColorStop(1, "#c79150");

    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(-58, 0);
    ctx.lineTo(-42, -25);
    ctx.lineTo(42, -25);
    ctx.lineTo(58, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#321e15";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.strokeStyle = brass;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(-42, -20);
    ctx.lineTo(-25, -156);
    ctx.moveTo(42, -20);
    ctx.lineTo(25, -156);
    ctx.moveTo(-28, -82);
    ctx.lineTo(28, -82);
    ctx.moveTo(-32, -118);
    ctx.lineTo(32, -118);
    ctx.stroke();

    ctx.strokeStyle = "#412819";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, -18);
    ctx.lineTo(-25, -156);
    ctx.moveTo(42, -18);
    ctx.lineTo(25, -156);
    ctx.stroke();

    ctx.fillStyle = "#161920";
    ctx.fillRect(-38, -150, 76, 24);
    ctx.fillStyle = "#8a5a37";
    ctx.fillRect(-34, -146, 68, 16);
    ctx.fillStyle = "#e9cf98";
    ctx.fillRect(-30, -142, 60, 8);

    ctx.fillStyle = "#101219";
    ctx.beginPath();
    ctx.roundRect(-30, -112, 60, 56, 6);
    ctx.fill();
    ctx.strokeStyle = "#a66f43";
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = "#d3ac68";
    ctx.beginPath();
    ctx.arc(0, -84, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#513421";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#1b1a1a";
    ctx.beginPath();
    ctx.arc(0, -84, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d8b66f";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = -Math.PI * 0.75 + i * (Math.PI * 1.5 / 6);
      ctx.moveTo(Math.cos(a) * 12, -84 + Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 16, -84 + Math.sin(a) * 16);
    }
    ctx.stroke();

    ctx.strokeStyle = "#edc36f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    const needleAngle = tower.angle - 1.25 + Math.sin(this.elapsed * 0.8 + tower.phase) * 0.18;
    ctx.moveTo(0, -84);
    ctx.lineTo(Math.cos(needleAngle) * 13, -84 + Math.sin(needleAngle) * 13);
    ctx.stroke();

    ctx.fillStyle = "#17181e";
    ctx.beginPath();
    ctx.arc(0, -84, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#b57945";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(0, -150);
    ctx.lineTo(0, -202);
    ctx.stroke();

    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.arc(0, -208, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#4a2e1d";
    ctx.lineWidth = 3;
    ctx.stroke();

    if (tower.component) {
      const cupRotation = this.elapsed * tower.speed * tower.direction + tower.phase + tower.angle;
      ctx.save();
      ctx.translate(0, -208);
      ctx.rotate(cupRotation);

      ctx.strokeStyle = "#c89555";
      ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -42);
        ctx.stroke();

        ctx.fillStyle = "#d1a15e";
        ctx.beginPath();
        ctx.ellipse(-8, -45, 13, 9, -0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#62401f";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#e1bd78";
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.drawMechanicalGear(ctx, -31, -34, 15, this.elapsed * 0.7 * tower.direction + tower.phase);
    this.drawMechanicalGear(ctx, 31, -34, 12, -this.elapsed * 0.9 * tower.direction + tower.phase);

    ctx.strokeStyle = "#8e5b35";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-58, -12);
    ctx.bezierCurveTo(-70, -36, -68, -50, -52, -62);
    ctx.moveTo(58, -12);
    ctx.bezierCurveTo(70, -36, 68, -50, 52, -62);
    ctx.stroke();

    ctx.restore();
  }

  drawMechanicalGear(ctx, x, y, radius, rotation) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = "#9a6338";
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const r = i % 2 === 0 ? radius + 4 : radius;
      const px = Math.cos(angle) * r;
      const py = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#d1a15e";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#17181d";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParallaxRidges(ctx) {
    ctx.save();
    const drift = Math.sin(this.elapsed * 0.08) * 18;
    ctx.translate(drift * 0.25, 0);
    ctx.fillStyle = "rgba(17, 19, 27, 0.72)";
    ctx.beginPath();
    ctx.moveTo(-80, 390);
    ctx.lineTo(40, 300); ctx.lineTo(170, 410); ctx.lineTo(310, 260);
    ctx.lineTo(470, 390); ctx.lineTo(620, 230); ctx.lineTo(820, 410);
    ctx.lineTo(980, 280); ctx.lineTo(1160, 390); ctx.lineTo(1360, 250);
    ctx.lineTo(1360, 520); ctx.lineTo(-80, 520);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(189, 105, 62, 0.08)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.translate(-drift * 0.7, 55);
    ctx.fillStyle = "rgba(10, 12, 18, 0.62)";
    ctx.beginPath();
    ctx.moveTo(-80, 430);
    ctx.lineTo(110, 335); ctx.lineTo(250, 425); ctx.lineTo(430, 300);
    ctx.lineTo(610, 430); ctx.lineTo(790, 320); ctx.lineTo(980, 420);
    ctx.lineTo(1180, 315); ctx.lineTo(1360, 420);
    ctx.lineTo(1360, 520); ctx.lineTo(-80, 520);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawSmoke(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    this.smokePlumes.forEach((plume) => {
      for (let i = 0; i < 9; i++) {
        const rise = ((this.elapsed * 12 + i * 36 + plume.phase * 20) % 210);
        const wobble = Math.sin(this.elapsed * 0.7 + plume.phase + i * 0.9) * (12 + i * 1.8);
        const radius = 18 + i * 4;
        const alpha = (1 - rise / 210) * 0.12;
        const x = plume.x + wobble;
        const y = plume.y - rise;
        const smoke = ctx.createRadialGradient(x, y, 2, x, y, radius);
        smoke.addColorStop(0, `rgba(194, 196, 194, ${alpha * 1.4})`);
        smoke.addColorStop(0.55, `rgba(112, 116, 123, ${alpha})`);
        smoke.addColorStop(1, "rgba(72, 76, 84, 0)");
        ctx.fillStyle = smoke;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  drawVolcanicAsh(ctx) {
    if (document.body.classList.contains("atmospheric-off")) return;
    ctx.save();
    ctx.fillStyle = "#a09ba0";
    for (const ash of this.volcanicAsh) {
      ash.y += ash.speed * 0.004;
      ash.x += Math.sin(this.elapsed * 0.55 + ash.phase) * 0.04 -
        0.015;
      if (ash.y > 730) {
        ash.y = -12;
        ash.x = (ash.x + 263) % 1280;
      }
      if (ash.x < -10) ash.x = 1290;
      ctx.globalAlpha = 0.16 + (ash.phase % 1) * 0.28;
      ctx.save();
      ctx.translate(ash.x, ash.y);
      ctx.rotate(ash.phase + this.elapsed * 0.18);
      ctx.fillRect(-ash.size, -ash.size * 0.35, ash.size * 2, ash.size * 0.7);
      ctx.restore();
    }
    ctx.restore();
  }

  drawWindParticles(ctx) {
    if (document.body.classList.contains("atmospheric-off")) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.globalCompositeOperation = "screen";
    for (const particle of this.windParticles) {
      const windVelocity = this.windPhysics.currentSpeed || this.windPhysics.baseSpeed;
      particle.x += particle.speed * 0.016 * (0.35 + windVelocity / 12);
      if (particle.x > 1320) {
        particle.x = -particle.length;
        particle.y = 110 + ((particle.phase * 211) % 480);
      }
      const curve = Math.sin(this.elapsed * 0.8 + particle.phase) * 5;
      ctx.globalAlpha = 0.12 + (particle.phase % 0.4);
      ctx.strokeStyle = "#b9c6c8";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(particle.x - particle.length, particle.y);
      ctx.quadraticCurveTo(
        particle.x - particle.length * 0.45,
        particle.y + curve,
        particle.x,
        particle.y - curve * 0.25
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  drawNavigationPaths(ctx) {
    if (this.levelId !== "level3") return;
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(109, 178, 178, 0.42)";
    this.anemometerTowers.forEach((tower, index) => {
      if (!tower.navigation) return;
      const route = tower.navigation;
      ctx.strokeRect(route.minX, route.minY - 208 * tower.scale,
        route.maxX - route.minX, route.maxY - route.minY);
      ctx.fillStyle = "rgba(109, 178, 178, 0.08)";
      ctx.fillRect(route.minX, route.minY - 208 * tower.scale,
        route.maxX - route.minX, route.maxY - route.minY);
      ctx.fillStyle = "#7eb8b3";
      ctx.font = "700 9px Rajdhani, sans-serif";
      ctx.fillText(`ACCESS 0${index + 1}`, route.minX + 8,
        route.minY - 208 * tower.scale + 16);
    });
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawTowerSelection(ctx) {
    const tower = this.anemometerTowers[this.selectedTower];
    if (!tower) return;
    ctx.save();
    ctx.translate(tower.x, tower.y - 208 * tower.scale);
    ctx.strokeStyle =
      tower.calibrationState === "balanced"
        ? "rgba(105, 220, 159, 0.82)"
        : tower.calibrationState === "drift"
          ? "rgba(221, 169, 85, 0.82)"
          : "rgba(235, 92, 70, 0.82)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 7]);
    ctx.rotate(this.elapsed * 0.16);
    ctx.beginPath();
    ctx.arc(0, 0, 70 * tower.scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.rotate(-this.elapsed * 0.16);
    ctx.fillStyle = "rgba(15, 17, 23, 0.88)";
    ctx.strokeStyle = "#a7794b";
    ctx.fillRect(-78 * tower.scale, -118 * tower.scale, 156 * tower.scale, 34 * tower.scale);
    ctx.strokeRect(-78 * tower.scale, -118 * tower.scale, 156 * tower.scale, 34 * tower.scale);
    ctx.fillStyle = "#e9c98a";
    ctx.font = `700 ${11 * tower.scale}px Rajdhani, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(
      `TOWER ${this.selectedTower + 1}  ${(tower.conduitBonus || 0).toFixed(1)} BONUS  ${tower.measuredSpeed?.toFixed(1) || "0.0"} m/s`,
      0,
      -96 * tower.scale
    );
    ctx.textAlign = "start";
    ctx.restore();
  }

  drawHeatVignette(ctx) {
    ctx.save();
    const vignette = ctx.createRadialGradient(640, 360, 220, 640, 360, 760);
    vignette.addColorStop(0, "rgba(255, 120, 50, 0)");
    vignette.addColorStop(0.72, "rgba(18, 8, 12, 0)");
    vignette.addColorStop(1, "rgba(32, 7, 7, 0.52)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }
}