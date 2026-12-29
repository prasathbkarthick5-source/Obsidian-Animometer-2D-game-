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
    this.state = "start";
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
  }

  resize() {
    this.canvas.width = this.width;
    this.canvas.height = this.height;
  }

  start() {
    document.getElementById("startOverlay").classList.add("hidden");
    this.lastTime = performance.now();
    document.getElementById("pauseButton").textContent = "II";
    document.getElementById("pauseButton").setAttribute("aria-label", "Pause game");
    this.state = "running";
  }

  restart() {
    document.getElementById("endOverlay").classList.add("hidden");
    this.player.reset();
    this.elapsed = 0;
    this.collected = 0;
    this.shards.forEach((shard) => { shard.collected = false; });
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

  loop(time) {
    const dt = Math.min((time - this.lastTime) / 1000, 1 / 20);
    this.lastTime = time;
    if (this.state === "running") this.update(dt);
    this.draw();
    this.input.endFrame();
    requestAnimationFrame((nextTime) => this.loop(nextTime));
  }

  update(dt) {
    this.elapsed += dt;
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

  complete() {
    this.state = "complete";
    document.getElementById("endMessage").textContent =
      `Expedition time  ${this.elapsed.toFixed(1)}s`;
    document.getElementById("endOverlay").classList.remove("hidden");
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.drawQuarrySky(ctx);
    this.drawLavaRiver(ctx);
    this.drawObsidianBackdrops(ctx);
    this.drawFog(ctx);
    this.crystals.forEach((crystal) => this.drawCrystal(ctx, crystal));
    this.drawBeacon(ctx);
    this.platforms.forEach((platform) => this.drawPlatform(ctx, platform));
    this.shards.forEach((shard) => {
      if (!shard.collected) this.drawShard(ctx, shard);
    });
    this.drawEmbers(ctx);
    this.drawPlayer(ctx);
    this.drawHeatVignette(ctx);
    this.drawHud(ctx);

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

    ctx.globalAlpha = 0.36;
    ctx.fillStyle = "#ffd45a";
    for (let i = 0; i < 18; i++) {
      const x = (i * 89 + this.elapsed * 18) % 1280;
      const y = 650 + Math.sin(i * 1.7 + this.elapsed * 2) * 24;
      ctx.fillRect(x, y, 24 + (i % 3) * 12, 2);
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
      const fog = ctx.createRadialGradient(x + band.width / 2, band.y, 20, x + band.width / 2, band.y, band.width / 2);
      fog.addColorStop(0, "rgba(170, 189, 202, 0.10)");
      fog.addColorStop(0.55, "rgba(115, 137, 152, 0.055)");
      fog.addColorStop(1, "rgba(80, 100, 112, 0)");
      ctx.fillStyle = fog;
      ctx.fillRect(x, band.y - 90, band.width, 180);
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
    ctx.scale(crystal.scale, crystal.scale);
    ctx.shadowColor = crystal.color;
    ctx.shadowBlur = 22;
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