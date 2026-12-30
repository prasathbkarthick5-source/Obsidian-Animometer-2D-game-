export class Physics {
  static resolvePlayer(player, platforms, dt) {
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    player.grounded = false;
    for (const platform of platforms) {
      if (
        player.x + player.width > platform.x &&
        player.x < platform.x + platform.width &&
        player.y + player.height > platform.y &&
        player.y < platform.y + platform.height
      ) {
        const previousBottom = player.y + player.height - player.vy * dt;
        if (player.vy >= 0 && previousBottom <= platform.y + 8) {
          player.y = platform.y - player.height;
          player.vy = 0;
          player.grounded = true;
        }
      }
    }

    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }
    if (player.x + player.width > 1280) {
      player.x = 1280 - player.width;
      player.vx = 0;
    }
  }
}