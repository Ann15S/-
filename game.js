const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const livesEl = document.querySelector("#lives");
const timeEl = document.querySelector("#time");
const overlay = document.querySelector("#overlay");
const overlayTitle = document.querySelector("#overlayTitle");
const overlayText = document.querySelector("#overlayText");
const startButton = document.querySelector("#startButton");

const GAME_TIME = 60;
const BASE_WIDTH = 900;
const BASE_HEIGHT = 560;
const ITEM_TYPES = [
  { kind: "drop", label: "капля", score: 10, harmful: false, color: "#4db3de", weight: 4 },
  { kind: "seed", label: "семя", score: 15, harmful: false, color: "#e7a93b", weight: 3 },
  { kind: "leaf", label: "лист", score: 0, harmful: true, color: "#b87942", weight: 2 },
  { kind: "trash", label: "мусор", score: 0, harmful: true, color: "#73817d", weight: 1 },
];

const player = {
  x: BASE_WIDTH / 2,
  y: BASE_HEIGHT - 62,
  width: 126,
  height: 30,
  speed: 520,
  direction: 0,
};

const gameState = {
  status: "idle",
  score: 0,
  lives: 3,
  timeLeft: GAME_TIME,
  elapsed: 0,
  spawnTimer: 0,
  spawnDelay: 0.78,
  items: [],
  lastTime: 0,
  pointerActive: false,
};

function resetGame() {
  gameState.status = "running";
  gameState.score = 0;
  gameState.lives = 3;
  gameState.timeLeft = GAME_TIME;
  gameState.elapsed = 0;
  gameState.spawnTimer = 0;
  gameState.spawnDelay = 0.78;
  gameState.items = [];
  gameState.lastTime = performance.now();
  player.x = BASE_WIDTH / 2;
  updateHud();
  overlay.classList.add("hidden");
  requestAnimationFrame(gameLoop);
}

function updateHud() {
  scoreEl.textContent = gameState.score;
  livesEl.textContent = gameState.lives;
  timeEl.textContent = Math.max(0, Math.ceil(gameState.timeLeft));
}

function pickItemType() {
  const totalWeight = ITEM_TYPES.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;

  for (const item of ITEM_TYPES) {
    roll -= item.weight;
    if (roll <= 0) {
      return item;
    }
  }

  return ITEM_TYPES[0];
}

function spawnItem() {
  const type = pickItemType();
  const difficulty = Math.min(1.9, 1 + gameState.elapsed / 40);
  const size = type.harmful ? randomBetween(26, 38) : randomBetween(22, 34);

  gameState.items.push({
    ...type,
    x: randomBetween(size, BASE_WIDTH - size),
    y: -size,
    radius: size,
    speed: randomBetween(105, 178) * difficulty,
    rotation: randomBetween(0, Math.PI * 2),
    spin: randomBetween(-1.7, 1.7),
  });
}

function gameLoop(currentTime) {
  if (gameState.status !== "running") {
    return;
  }

  const delta = Math.min(0.033, (currentTime - gameState.lastTime) / 1000);
  gameState.lastTime = currentTime;

  update(delta);
  draw();

  if (gameState.status === "running") {
    requestAnimationFrame(gameLoop);
  }
}

function update(delta) {
  gameState.elapsed += delta;
  gameState.timeLeft -= delta;
  gameState.spawnTimer -= delta;
  gameState.spawnDelay = Math.max(0.34, 0.78 - gameState.elapsed * 0.008);

  if (!gameState.pointerActive && player.direction !== 0) {
    player.x += player.direction * player.speed * delta;
  }

  player.x = clamp(player.x, player.width / 2 + 12, BASE_WIDTH - player.width / 2 - 12);

  if (gameState.spawnTimer <= 0) {
    spawnItem();
    gameState.spawnTimer = gameState.spawnDelay;
  }

  for (const item of gameState.items) {
    item.y += item.speed * delta;
    item.rotation += item.spin * delta;
  }

  handleCollisions();
  gameState.items = gameState.items.filter((item) => !item.caught && item.y - item.radius < BASE_HEIGHT + 20);

  if (gameState.lives <= 0) {
    endGame("Сад устал", "Попробуй еще раз: избегай листьев и мусора, а капли с семенами отправляй в сачок.");
  } else if (gameState.timeLeft <= 0) {
    endGame("Дождь закончился", `Ты набрал ${gameState.score} очков. Отличная прогулка по саду.`);
  }

  updateHud();
}

function handleCollisions() {
  const net = {
    left: player.x - player.width / 2,
    right: player.x + player.width / 2,
    top: player.y - player.height / 2,
    bottom: player.y + player.height / 2,
  };

  for (const item of gameState.items) {
    if (item.caught) {
      continue;
    }

    const overlapsX = item.x + item.radius * 0.55 > net.left && item.x - item.radius * 0.55 < net.right;
    const overlapsY = item.y + item.radius * 0.55 > net.top && item.y - item.radius * 0.55 < net.bottom;

    if (overlapsX && overlapsY) {
      item.caught = true;
      if (item.harmful) {
        gameState.lives -= 1;
      } else {
        gameState.score += item.score;
      }
    }
  }
}

function endGame(title, text) {
  gameState.status = "gameOver";
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  startButton.textContent = "Сыграть снова";
  overlay.classList.remove("hidden");
}

function draw() {
  drawBackground();
  drawItems();
  drawPlayer();
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, BASE_HEIGHT);
  sky.addColorStop(0, "#d9f0ec");
  sky.addColorStop(0.58, "#eef6df");
  sky.addColorStop(1, "#9ccf95");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

  ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
  for (let i = 0; i < 13; i += 1) {
    const x = (i * 83 + 44) % BASE_WIDTH;
    const y = 28 + (i % 3) * 38;
    ctx.beginPath();
    ctx.ellipse(x, y, 46, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#7fbd78";
  ctx.beginPath();
  ctx.moveTo(0, BASE_HEIGHT);
  ctx.bezierCurveTo(190, 486, 330, 552, 505, 496);
  ctx.bezierCurveTo(665, 445, 778, 512, BASE_WIDTH, 470);
  ctx.lineTo(BASE_WIDTH, BASE_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(35, 107, 80, 0.18)";
  for (let x = 24; x < BASE_WIDTH; x += 42) {
    ctx.beginPath();
    ctx.ellipse(x, BASE_HEIGHT - 18 - (x % 4) * 4, 19, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawItems() {
  for (const item of gameState.items) {
    if (item.caught) {
      continue;
    }

    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.rotation);

    if (item.kind === "drop") {
      drawDrop(item.radius, item.color);
    } else if (item.kind === "seed") {
      drawSeed(item.radius, item.color);
    } else if (item.kind === "leaf") {
      drawLeaf(item.radius, item.color);
    } else {
      drawTrash(item.radius, item.color);
    }

    ctx.restore();
  }
}

function drawDrop(radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.92);
  ctx.bezierCurveTo(radius * 0.72, -radius * 0.16, radius * 0.62, radius * 0.76, 0, radius);
  ctx.bezierCurveTo(-radius * 0.62, radius * 0.76, -radius * 0.72, -radius * 0.16, 0, -radius * 0.92);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.58)";
  ctx.beginPath();
  ctx.ellipse(-radius * 0.18, -radius * 0.05, radius * 0.16, radius * 0.3, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeed(radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.62, radius * 0.9, 0.72, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(99, 74, 28, 0.38)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.28, -radius * 0.28);
  ctx.quadraticCurveTo(radius * 0.08, 0, radius * 0.22, radius * 0.44);
  ctx.stroke();
}

function drawLeaf(radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.76, radius * 0.38, -0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(83, 48, 24, 0.44)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.62, radius * 0.18);
  ctx.lineTo(radius * 0.62, -radius * 0.18);
  ctx.stroke();
}

function drawTrash(radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(-radius * 0.58, -radius * 0.5, radius * 1.16, radius, 5);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
  ctx.fillRect(-radius * 0.28, -radius * 0.34, radius * 0.24, radius * 0.68);
  ctx.fillRect(radius * 0.1, -radius * 0.34, radius * 0.24, radius * 0.68);
}

function drawPlayer() {
  const left = player.x - player.width / 2;
  const top = player.y - player.height / 2;

  ctx.save();
  ctx.strokeStyle = "#15594e";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(player.x + player.width * 0.22, player.y + 12);
  ctx.lineTo(player.x + player.width * 0.48, player.y + 72);
  ctx.stroke();

  ctx.fillStyle = "rgba(226, 248, 244, 0.72)";
  ctx.strokeStyle = "#247f6f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y, player.width / 2, player.height / 2, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(left, top + player.height / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(36, 127, 111, 0.34)";
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 5; i += 1) {
    const x = left + (player.width / 5) * i;
    ctx.beginPath();
    ctx.moveTo(x, top + 5);
    ctx.lineTo(player.x, player.y + player.height / 2 - 2);
    ctx.stroke();
  }
  ctx.restore();
}

function setPointerPosition(clientX) {
  const rect = canvas.getBoundingClientRect();
  const ratio = BASE_WIDTH / rect.width;
  player.x = clamp((clientX - rect.left) * ratio, player.width / 2 + 12, BASE_WIDTH - player.width / 2 - 12);
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

startButton.addEventListener("click", resetGame);

canvas.addEventListener("pointerdown", (event) => {
  gameState.pointerActive = true;
  canvas.setPointerCapture(event.pointerId);
  setPointerPosition(event.clientX);
});

canvas.addEventListener("pointermove", (event) => {
  if (gameState.pointerActive) {
    setPointerPosition(event.clientX);
  }
});

canvas.addEventListener("pointerup", () => {
  gameState.pointerActive = false;
});

canvas.addEventListener("pointercancel", () => {
  gameState.pointerActive = false;
});

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    player.direction = -1;
  } else if (event.key === "ArrowRight") {
    player.direction = 1;
  } else if ((event.key === "Enter" || event.key === " ") && gameState.status !== "running") {
    resetGame();
  }
});

window.addEventListener("keyup", (event) => {
  if ((event.key === "ArrowLeft" && player.direction === -1) || (event.key === "ArrowRight" && player.direction === 1)) {
    player.direction = 0;
  }
});

draw();
