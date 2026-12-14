
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = 360;
const H = 640;

let running = false;
let shadowMode = false;
let bridgeActive = false;
let won = false;

const keys = {
  left: false,
  right: false,
  jump: false,
  up: false,
  down: false
};

const player = {
  x: 55,
  y: 480,
  w: 20,
  h: 40,
  vx: 0,
  vy: 0,
  grounded: false,
  speed: 3.2,
  jumpPower: -10
};

const shadow = {
  x: 75,
  y: 410,
  speed: 3.5
};

const platforms = [
  { x: 0, y: 540, w: 145, h: 100 },
  { x: 255, y: 540, w: 105, h: 100 },
  { x: 280, y: 455, w: 45, h: 12 }
];

const rune = {
  x: 302,
  y: 438,
  r: 15
};

const goal = {
  x: 325,
  y: 490,
  w: 20,
  h: 50
};

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  ctx.setTransform(
    canvas.width / W, 0,
    0, canvas.height / H,
    0, 0
  );
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function resetGame() {
  player.x = 55;
  player.y = 480;
  player.vx = 0;
  player.vy = 0;
  player.grounded = false;

  shadow.x = 75;
  shadow.y = 470;

  shadowMode = false;
  bridgeActive = false;
  won = false;

  updateShadowButton();

  document.getElementById("hint").textContent =
    "Find the glowing shadow rune!";

  document.getElementById("messageScreen")
    .classList.add("hidden");
}

function updateShadowButton() {
  document.getElementById("shadowBtn")
    .classList.toggle("active", shadowMode);
}

function startGame() {
  resetGame();
  running = true;

  document.getElementById("startScreen")
    .classList.add("hidden");
}

document.getElementById("startButton")
  .addEventListener("click", startGame);

document.getElementById("restartButton")
  .addEventListener("click", startGame);

document.getElementById("shadowBtn")
  .addEventListener("pointerdown", () => {
    if (!running || won) return;

    shadowMode = !shadowMode;
    updateShadowButton();

    document.getElementById("hint").textContent =
      shadowMode
        ? "CONTROL THE SHADOW!"
        : "CONTROL THE STICKMAN!";
  });

function bindButton(id, key) {
  const button = document.getElementById(id);

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    keys[key] = true;
    button.setPointerCapture(event.pointerId);
  });

  const release = event => {
    event.preventDefault();
    keys[key] = false;
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", () => {
    keys[key] = false;
  });
}

bindButton("leftBtn", "left");
bindButton("rightBtn", "right");
bindButton("jumpBtn", "jump");

function bindShadowVertical(id, key) {
  const button = document.getElementById(id);

  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    keys[key] = true;
    button.setPointerCapture(event.pointerId);
  });

  const release = event => {
    event.preventDefault();
    keys[key] = false;
  };

  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", () => {
    keys[key] = false;
  });
}

// The jump button becomes the shadow's vertical control.
bindShadowVertical("jumpBtn", "up");

window.addEventListener("keydown", event => {
  if (event.key === "ArrowLeft" || event.key === "a")
    keys.left = true;

  if (event.key === "ArrowRight" || event.key === "d")
    keys.right = true;

  if (event.key === "ArrowUp" || event.key === "w")
    keys.up = true;

  if (event.code === "Space")
    keys.jump = true;

  if (event.key === "ArrowDown" || event.key === "s")
    keys.down = true;

  if (event.key === "e" && running) {
    shadowMode = !shadowMode;
    updateShadowButton();
  }
});

window.addEventListener("keyup", event => {
  if (event.key === "ArrowLeft" || event.key === "a")
    keys.left = false;

  if (event.key === "ArrowRight" || event.key === "d")
    keys.right = false;

  if (event.key === "ArrowUp" || event.key === "w")
    keys.up = false;

  if (event.code === "Space")
    keys.jump = false;

  if (event.key === "ArrowDown" || event.key === "s")
    keys.down = false;
});

function update() {
  if (!running || won) return;

  if (shadowMode) {
    // Independent shadow movement.
    if (keys.left) shadow.x -= shadow.speed;
    if (keys.right) shadow.x += shadow.speed;
    if (keys.up || keys.jump) shadow.y -= shadow.speed;
    if (keys.down) shadow.y += shadow.speed;

    shadow.x = Math.max(10, Math.min(350, shadow.x));
    shadow.y = Math.max(70, Math.min(520, shadow.y));
  } else {
    // Stickman movement.
    player.vx = 0;

    if (keys.left) player.vx = -player.speed;
    if (keys.right) player.vx = player.speed;

    if (keys.jump && player.grounded) {
      player.vy = player.jumpPower;
      player.grounded = false;
    }

    player.x += player.vx;
    player.vy += 0.48;
    player.y += player.vy;

    player.x = Math.max(0, Math.min(W - player.w, player.x));

    player.grounded = false;

    const surfaces = bridgeActive
      ? [...platforms, { x: 145, y: 540, w: 110, h: 14 }]
      : platforms;

    for (const p of surfaces) {
      const horizontallyOverlapping =
        player.x + player.w > p.x &&
        player.x < p.x + p.w;

      const crossingPlatform =
        player.y + player.h >= p.y &&
        player.y + player.h - player.vy <= p.y + 5;

      if (
        horizontallyOverlapping &&
        crossingPlatform &&
        player.vy >= 0
      ) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.grounded = true;
      }
    }

    // Falling into the gap resets the character.
    if (player.y > H) {
      player.x = 55;
      player.y = 480;
      player.vy = 0;
    }
  }

  // The shadow must reach the glowing rune.
  const distance = Math.hypot(
    shadow.x - rune.x,
    shadow.y - rune.y
  );

  if (distance < 25 && !bridgeActive) {
    bridgeActive = true;

    document.getElementById("hint").textContent =
      "BRIDGE ACTIVATED! REACH THE PORTAL!";
  }

  // Reach the exit after activating the bridge.
  if (
    bridgeActive &&
    player.x + player.w > goal.x &&
    player.x < goal.x + goal.w &&
    player.y + player.h > goal.y &&
    player.y < goal.y + goal.h
  ) {
    winGame();
  }
}

function winGame() {
  won = true;
  running = false;

  document.getElementById("messageTitle").textContent =
    "LEVEL COMPLETE!";

  document.getElementById("messageText").textContent =
    "You and your shadow escaped!";

  document.getElementById("messageScreen")
    .classList.remove("hidden");
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);

  gradient.addColorStop(0, "#101027");
  gradient.addColorStop(1, "#080811");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Stars.
  for (let i = 0; i < 45; i++) {
    const x = (i * 83 + 17) % W;
    const y = (i * 137 + 31) % 400;

    ctx.fillStyle = "#ffffff66";
    ctx.fillRect(x, y, 2, 2);
  }

  // Decorative moon.
  ctx.beginPath();
  ctx.arc(300, 115, 37, 0, Math.PI * 2);
  ctx.fillStyle = "#bda6ff";
  ctx.shadowColor = "#9666ff";
  ctx.shadowBlur = 30;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawPlatforms() {
  for (const p of platforms) {
    ctx.fillStyle = "#24213b";
    ctx.fillRect(p.x, p.y, p.w, p.h);

    ctx.fillStyle = "#8060bc";
    ctx.fillRect(p.x, p.y, p.w, 3);
  }

  if (bridgeActive) {
    ctx.shadowColor = "#a678ff";
    ctx.shadowBlur = 20;
    ctx.fillStyle = "#a678ff";
    ctx.fillRect(145, 540, 110, 14);
    ctx.shadowBlur = 0;
  }
}

function drawRune() {
  ctx.beginPath();
  ctx.arc(rune.x, rune.y, rune.r, 0, Math.PI * 2);

  ctx.fillStyle = bridgeActive ? "#a678ff" : "#37265d";
  ctx.shadowColor = "#a678ff";
  ctx.shadowBlur = bridgeActive ? 25 : 10;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.beginPath();
  ctx.arc(rune.x, rune.y, 6, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
}

function drawGoal() {
  ctx.save();

  ctx.strokeStyle = bridgeActive ? "#a678ff" : "#49365d";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#a678ff";
  ctx.shadowBlur = 20;

  ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);

  ctx.fillStyle = bridgeActive ? "#a678ff55" : "#49365d55";
  ctx.fillRect(goal.x, goal.y, goal.w, goal.h);

  ctx.restore();
}

function drawPlayer() {
  const cx = player.x + player.w / 2;

  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.shadowColor = "#ffffff";
  ctx.shadowBlur = 8;

  // Head.
  ctx.beginPath();
  ctx.arc(cx, player.y + 7, 6, 0, Math.PI * 2);
  ctx.stroke();

  // Body.
  ctx.beginPath();
  ctx.moveTo(cx, player.y + 13);
  ctx.lineTo(cx, player.y + 28);

  // Arms.
  ctx.moveTo(cx, player.y + 18);
  ctx.lineTo(cx - 10, player.y + 25);
  ctx.moveTo(cx, player.y + 18);
  ctx.lineTo(cx + 10, player.y + 25);

  // Legs.
  ctx.moveTo(cx, player.y + 28);
  ctx.lineTo(cx - 9, player.y + 39);
  ctx.moveTo(cx, player.y + 28);
  ctx.lineTo(cx + 9, player.y + 39);

  ctx.stroke();
  ctx.restore();
}

function drawShadow() {
  const cx = shadow.x;
  const cy = shadow.y;

  ctx.save();
  ctx.strokeStyle = shadowMode ? "#c6a0ff" : "#8a60ca";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.shadowColor = "#a678ff";
  ctx.shadowBlur = 15;

  // Shadow head.
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.stroke();

  // Shadow body.
  ctx.beginPath();
  ctx.moveTo(cx, cy + 7);
  ctx.lineTo(cx, cy + 23);

  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx - 10, cy + 20);

  ctx.moveTo(cx, cy + 12);
  ctx.lineTo(cx + 10, cy + 20);

  ctx.moveTo(cx, cy + 23);
  ctx.lineTo(cx - 8, cy + 34);

  ctx.moveTo(cx, cy + 23);
  ctx.lineTo(cx + 8, cy + 34);

  ctx.stroke();
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  drawBackground();
  drawPlatforms();
  drawRune();
  drawGoal();
  drawShadow();
  drawPlayer();

  // Shadow mode indicator.
  if (shadowMode) {
    ctx.fillStyle = "#c6a0ff";
    ctx.font = "bold 12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("SHADOW MODE", 180, 50);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

draw();
loop();
