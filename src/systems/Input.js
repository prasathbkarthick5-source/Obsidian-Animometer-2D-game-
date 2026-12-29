export class Input {
  constructor() {
    this.keys = new Set();
    this.justPressed = new Set();
    this.bindKeyboard();
  }

  bindKeyboard() {
    window.addEventListener("keydown", (event) => {
      const code = event.code;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "KeyA", "KeyD", "KeyW"].includes(code)) {
        event.preventDefault();
      }
      if (!this.keys.has(code)) this.justPressed.add(code);
      this.keys.add(code);
    });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
  }

  isDown(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  consume(...codes) {
    for (const code of codes) {
      if (this.justPressed.has(code)) {
        this.justPressed.delete(code);
        return true;
      }
    }
    return false;
  }

  endFrame() {
    this.justPressed.clear();
  }

  setTouch(code, down) {
    if (down) {
      if (!this.keys.has(code)) this.justPressed.add(code);
      this.keys.add(code);
    } else {
      this.keys.delete(code);
    }
  }
}