// =========================
// ZOMBIE PARKOUR CUBES
// TWO PLAYER VIA BLUE CUBE
// =========================

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

let players = [];
let zombies = [];
let rewardCube = null;
let twoPlayerCube = null;

let gameOver = false;
let twoPlayerMode = false;

const keys = {};
let gamepads = [];

// =========================
// INPUT
// =========================
window.addEventListener("keydown", e => keys[e.key.toLowerCase()] = true);
window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

window.addEventListener("gamepadconnected", e => {
  gamepads[e.gamepad.index] = e.gamepad;
});

window.addEventListener("gamepaddisconnected", e => {
  delete gamepads[e.gamepad.index];
});

// =========================
// PLAYER FACTORY
// =========================
function createPlayer(x, y, color, control, gamepadIndex = null) {
  return {
    x,
    y,
    size: 30,
    speed: 3.5,
    lives: 10,
    swordAngle: 0,
    coins: 0,
    color,
    control,
    gamepadIndex,
    isDead: false // nyckel: spelarstatus
  };
}

// =========================
// RESET GAME
// =========================
function resetGame() {
  gameOver = false;
  twoPlayerMode = false;
  players = [];
  rewardCube = null;

  players.push(createPlayer(200, 250, "yellow", "keyboard"));

  twoPlayerCube = {
    x: Math.random() * (canvas.width - 40),
    y: Math.random() * (canvas.height - 40),
    size: 30
  };

  spawnZombies();
  updateGoldHUD(0);
}

// =========================
// ZOMBIES
// =========================
function spawnZombies() {
  zombies = [];
  for (let i = 0; i < 25; i++) {
    zombies.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: 26,
      lives: 5,
      speed: 1,
      followRange: 180
    });
  }
}

// =========================
// MOVEMENT
// =========================
function getMovement(player) {
  let x = 0, y = 0;

  if (player.control === "keyboard") {
    if (keys["a"]) x -= 1;
    if (keys["d"]) x += 1;
    if (keys["w"]) y -= 1;
    if (keys["s"]) y += 1;
  }

  if (player.control === "gamepad") {
    const gp = navigator.getGamepads()[player.gamepadIndex];
    if (gp) {
      const dz = 0.25;
      if (Math.abs(gp.axes[0]) > dz) x = gp.axes[0];
      if (Math.abs(gp.axes[1]) > dz) y = gp.axes[1];
    }
  }

  return { x, y };
}

// =========================
// HUD
// =========================
function updateGoldHUD(amount) {
  const g1 = document.getElementById("goldAmount");
  const g2 = document.getElementById("shopGoldAmount");
  if (g1) g1.innerText = amount;
  if (g2) g2.innerText = amount;
  localStorage.setItem("gold", amount);
}

// =========================
// ACTIVATE TWO PLAYER
// =========================
function activateTwoPlayer() {
  if (twoPlayerMode) return;

  twoPlayerMode = true;

  players.push(
    createPlayer(
      players[0].x + 60,
      players[0].y,
      "cyan",
      "gamepad",
      0
    )
  );
}

// =========================
// KOLLA OM ALLA SPELARE ÄR DÖDA
// =========================
function checkGameOver() {
  if (players.every(p => p.isDead)) {
    gameOver = true;
  }
}

// =========================
// GAME LOOP
// =========================
function update() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (gameOver) {
    ctx.fillStyle = "red";
    ctx.font = "32px Arial";
    ctx.fillText("GAME OVER", 360, 240);
    ctx.fillText("Tryck R", 385, 280);
    if (keys["r"]) resetGame();
    requestAnimationFrame(update);
    return;
  }

  // =========================
  // PLAYERS
  // =========================
  players.forEach(player => {
    if (player.isDead) return; // hoppa över döda spelare

    const move = getMovement(player);
    player.x += move.x * player.speed;
    player.y += move.y * player.speed;

    // Sword
    player.swordAngle += 0.12;
    const swordX = player.x + 15 + Math.cos(player.swordAngle) * 45;
    const swordY = player.y + 15 + Math.sin(player.swordAngle) * 45;

    ctx.fillStyle = "silver";
    ctx.fillRect(swordX - 5, swordY - 5, 10, 10);

    // Player body
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.size, player.size);

    // Hearts
    for (let i = 0; i < player.lives; i++) {
      ctx.fillStyle = "red";
      ctx.fillRect(player.x + i * 8, player.y - 12, 6, 6);
    }

    // Zombie interaction
    zombies.forEach(z => {
      if (Math.hypot(swordX - z.x, swordY - z.y) < z.size) {
        z.lives--;
      }

      if (Math.hypot(player.x - z.x, player.y - z.y) < player.size) {
        player.lives--;
        if (player.lives <= 0) {
          player.isDead = true; // markera som död istället för game over direkt
          checkGameOver(); // kontrollera om alla spelare är döda
        }
      }
    });
  });

  // =========================
  // ZOMBIES
  // =========================
  zombies = zombies.filter(z => z.lives > 0);

  zombies.forEach(z => {
    // Följ alltid sista spelaren som lever
    const livingPlayers = players.filter(p => !p.isDead);
    if (livingPlayers.length === 0) return;

    const target = livingPlayers[livingPlayers.length - 1];
    const dx = target.x - z.x;
    const dy = target.y - z.y;
    const dist = Math.hypot(dx, dy);

    if (dist < z.followRange) {
      z.x += (dx / dist) * z.speed;
      z.y += (dy / dist) * z.speed;
    }

    ctx.fillStyle = "green";
    ctx.fillRect(z.x, z.y, z.size, z.size);
  });

  // =========================
  // BLUE 2 PLAYER CUBE
  // =========================
  if (twoPlayerCube) {
    ctx.fillStyle = "blue";
    ctx.fillRect(twoPlayerCube.x, twoPlayerCube.y, twoPlayerCube.size, twoPlayerCube.size);

    ctx.fillStyle = "white";
    ctx.font = "12px Arial";
    ctx.fillText("2 PLAYER", twoPlayerCube.x - 5, twoPlayerCube.y - 5);

    const p1 = players[0];
    if (Math.abs(p1.x - twoPlayerCube.x) < 30 && Math.abs(p1.y - twoPlayerCube.y) < 30) {
      activateTwoPlayer();
      twoPlayerCube = null;
    }
  }

  // =========================
  // REWARD CUBE
  // =========================
  if (zombies.length === 0 && !rewardCube) {
    rewardCube = { x: canvas.width / 2, y: canvas.height / 2, size: 20 };
  }

  if (rewardCube) {
    ctx.fillStyle = "gold";
    ctx.fillRect(rewardCube.x, rewardCube.y, rewardCube.size, rewardCube.size);

    players.forEach(p => {
      if (Math.abs(p.x - rewardCube.x) < 20 && Math.abs(p.y - rewardCube.y) < 20) {
        p.coins++;
        updateGoldHUD(p.coins);
        rewardCube = null;
        spawnZombies();
      }
    });
  }

  requestAnimationFrame(update);
}

// =========================
// START
// =========================
resetGame();
update();




// Funktion som hanterar köp
function buyItem(cost, itemName) {
  if (player.coins >= cost) {
    player.coins -= cost;
    updateGoldHUD(player.coins);

    // Gör något beroende på item
    switch(itemName) {
      case "blueSword":
        player.swordDamage = (player.swordDamage || 1) + 1;
        alert("Du köpte Blått svärd!");
        break;
      case "redCube":
        // exempel: flyg + osynlighet i 5 sek
        player.canFly = true;
        player.isInvisible = true;
        setTimeout(() => {
          player.canFly = false;
          player.isInvisible = false;
        }, 5000);
        alert("Du köpte Röd cube!");
        break;
      case "whiteCube":
        // exempel: dödar 10 zombizar direkt
        zombies.slice(0,10).forEach(z => z.lives = 0);
        alert("Du köpte Vit cube!");
        break;
    }
  } else {
    alert("Du har inte tillräckligt med gula cuber!");
  }
}

// Koppla knapparna
document.getElementById("buyBlueSwordBtn").addEventListener("click", () => buyItem(100, "blueSword"));
document.getElementById("buyRedCubeBtn").addEventListener("click", () => buyItem(1000, "redCube"));
document.getElementById("buyWhiteCubeBtn").addEventListener("click", () => buyItem(30, "whiteCube"));
