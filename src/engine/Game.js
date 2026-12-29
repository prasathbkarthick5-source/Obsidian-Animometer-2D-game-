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
    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);
    gradient.addColorStop(0, "#15243d");
    gradient.addColorStop(0.62, "#0b1728");
    gradient.addColorStop(1, "#07101b");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.strokeStyle = "rgba(76, 121, 151, 0.10)";
    ctx.lineWidth = 1;
    for (let x = 0; x < this.width; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.height); ctx.stroke();
    }
    for (let y = 0; y < this.height; y += 64) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.width, y); ctx.stroke();
    }

    this.drawBeacon(ctx);
    this.platforms.forEach((platform) => this.drawPlatform(ctx, platform));
    this.shards.forEach((shard) => {
      if (!shard.collected) this.drawShard(ctx, shard);
    });
    this.drawPlayer(ctx);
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
    ctx.fillStyle = "#172238";
    ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
    ctx.fillStyle = "#263852";
    ctx.fillRect(platform.x, platform.y, platform.width, 7);
    ctx.strokeStyle = "rgba(87, 160, 184, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(platform.x + 10, platform.y + 12);
    ctx.lineTo(platform.x + platform.width - 10, platform.y + 12);
    ctx.stroke();
  }

  drawShard(ctx, shard) {
    const pulse = 1 + Math.sin(performance.now() / 240 + shard.x) * 0.08;
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.scale(pulse, pulse);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "#80eff1";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#77dbe0";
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
    ctx.fillText("WIND SHARDS", 40, 49);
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
}