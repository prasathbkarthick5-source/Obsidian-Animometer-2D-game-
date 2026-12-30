export class Player {
  constructor(x, y) {
    this.width = 46;
    this.height = 58;
    this.spawnX = x;
    this.spawnY = y;
    this.reset();
  }

  reset() {
    this.x = this.spawnX;
    this.y = this.spawnY;
    this.vx = 0;
    this.vy = 0;
    this.grounded = false;
    this.facing = 1;
  }

  update(input, dt) {
    const left = input.isDown("ArrowLeft", "KeyA");
    const right = input.isDown("ArrowRight", "KeyD");
    const jump = input.consume("ArrowUp", "KeyW", "Space");

    if (left) {
      this.vx -= 1700 * dt;
      this.facing = -1;
    } else if (right) {
      this.vx += 1700 * dt;
      this.facing = 1;
    } else {
      this.vx *= Math.pow(0.0008, dt);
    }

    this.vx = Math.max(-320, Math.min(320, this.vx));
    if (jump && this.grounded) {
      this.vy = -680;
      this.grounded = false;
    }
  }
}