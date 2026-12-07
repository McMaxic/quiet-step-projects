(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("gameOverlay");
  const startButton = document.getElementById("startButton");
  const pauseButton = document.getElementById("pauseButton");
  const distanceValue = document.getElementById("distanceValue");
  const bestValue = document.getElementById("bestValue");
  const featherValue = document.getElementById("featherValue");
  const landmarkValue = document.getElementById("landmarkValue");
  const statusValue = document.getElementById("gameStatus");
  const liveIndicator = document.getElementById("liveIndicator");
  const W = canvas.width;
  const H = canvas.height;
  const world = { width: 5200, height: 2500 };
  const home = { x: 430, y: 1430 };
  const bestKey = "meowl-flight-best";
  const launchParams = new URLSearchParams(window.location.search);
  const goalFeathers = Math.min(12, Math.max(3, Number.parseInt(launchParams.get("goal"), 10) || 5));
  const pace = { slow: .8, normal: 1, fast: 1.3 }[launchParams.get("speed")] || 1;

  const landmarks = [
    { name: "СТАРЫЙ ДУБ", x: 1120, y: 1630, type: "tree", found: false },
    { name: "ОБЛАЧНЫЕ ОСТРОВА", x: 1740, y: 720, type: "cloud", found: false },
    { name: "СТАРАЯ МЕЛЬНИЦА", x: 2710, y: 1390, type: "mill", found: false },
    { name: "ТИХОЕ ОЗЕРО", x: 3560, y: 1790, type: "lake", found: false },
    { name: "ГНЕЗДО", x: 4740, y: 470, type: "nest", found: false },
  ];
  const featherHomes = [
    [760, 1200], [900, 850], [1370, 1180], [1580, 1650], [2060, 650], [2300, 1050],
    [3100, 890], [3260, 1530], [3920, 1260], [4250, 710], [4510, 1080], [4880, 800],
  ];

  let state = "ready";
  let animationId = 0;
  let previousTime = 0;
  let elapsed = 0;
  let player = { x: home.x, y: home.y, vx: 0, vy: 0 };
  let camera = { x: 0, y: 0 };
  let feathers = [];
  let distance = 0;
  let collected = 0;
  let best = Number(localStorage.getItem(bestKey) || 0);
  let keys = new Set();
  let touchDirection = { x: 0, y: 0 };
  let pointerDown = false;
  let goalFound = false;

  bestValue.textContent = `${best} м`;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function setStatus(text, playing = false) {
    statusValue.textContent = text;
    liveIndicator.classList.toggle("playing", playing);
  }
  function setOverlay(kicker, title, text, buttonText) {
    document.getElementById("overlayKicker").textContent = kicker;
    document.getElementById("overlayTitle").textContent = title;
    document.getElementById("overlayText").textContent = text;
    document.getElementById("startButtonText").textContent = buttonText;
    overlay.classList.remove("hidden");
  }
  function hideOverlay() { overlay.classList.add("hidden"); }

  function resetWorld() {
    cancelAnimationFrame(animationId);
    state = "ready";
    previousTime = 0;
    elapsed = 0;
    player = { x: home.x, y: home.y, vx: 0, vy: 0 };
    camera = { x: clamp(home.x - W / 2, 0, world.width - W), y: clamp(home.y - H / 2, 0, world.height - H) };
    feathers = featherHomes.map(([x, y], index) => ({ x, y, phase: index * 1.7, found: false }));
    landmarks.forEach((place) => { place.found = false; });
    distance = 0;
    collected = 0;
    goalFound = false;
    keys.clear();
    touchDirection = { x: 0, y: 0 };
    document.querySelectorAll(".touch-key, .touch-boost").forEach((button) => button.classList.remove("pressed"));
    distanceValue.textContent = "0";
    featherValue.textContent = `0 / ${goalFeathers}`;
    landmarkValue.textContent = "—";
    pauseButton.disabled = true;
    pauseButton.innerHTML = 'ПАУЗА <kbd>P</kbd>';
    setStatus("ЖДЁТ СТАРТА");
    setOverlay("МИР ЖДЁТ СНАРУЖИ", "Открой клетку", `Лети в любом направлении: WASD или стрелки. Исследуй мир и собери ${goalFeathers} перьев.`, "Вылететь");
    draw();
  }

  function startGame() {
  if (window.SFX) SFX.play("start");
    if (window.PROGRESS && state !== "paused") PROGRESS.add("meowl.starts");
    if (window.PROGRESS && state !== "paused") PROGRESS.event("game_started", "meowl-flight");
    if (state === "playing") return;
    if (state === "paused") {
      state = "playing";
      previousTime = 0;
      pauseButton.innerHTML = 'ПАУЗА <kbd>P</kbd>';
      hideOverlay();
      setStatus("ИССЛЕДУЙ МИР", true);
      animationId = requestAnimationFrame(frame);
      return;
    }
    if (state === "complete") resetWorld();
    state = "playing";
    previousTime = 0;
    pauseButton.disabled = false;
    hideOverlay();
    setStatus("ИССЛЕДУЙ МИР", true);
    animationId = requestAnimationFrame(frame);
  }

  function pauseGame() {
    if (state === "playing") {
      state = "paused";
      cancelAnimationFrame(animationId);
      keys.clear();
      document.querySelectorAll(".touch-key, .touch-boost").forEach((button) => button.classList.remove("pressed"));
      pauseButton.innerHTML = 'ПРОДОЛЖИТЬ <kbd>P</kbd>';
      setStatus("ПОЛЁТ НА ПАУЗЕ");
      setOverlay("ПЕРЕДЫШКА", "Пауза", "Мир подождёт. Продолжай, когда будешь готов.", "Продолжить");
    } else if (state === "paused") startGame();
  }

  function getInput() {
    const left = keys.has("a") || keys.has("arrowleft") || touchDirection.x < -.25;
    const right = keys.has("d") || keys.has("arrowright") || touchDirection.x > .25;
    const up = keys.has("w") || keys.has("arrowup") || touchDirection.y < -.25;
    const down = keys.has("s") || keys.has("arrowdown") || touchDirection.y > .25;
    let x = Number(right) - Number(left);
    let y = Number(down) - Number(up);
    const magnitude = Math.hypot(x, y) || 1;
    x /= magnitude;
    y /= magnitude;
    return { x, y, boost: keys.has("shift") };
  }

  function update(dt) {
    elapsed += dt;
    const input = getInput();
    const maxSpeed = (input.boost ? 560 : 325) * pace;
    const targetX = input.x * maxSpeed;
    const targetY = input.y * maxSpeed;
    const response = 1 - Math.exp(-5.2 * dt);
    player.vx += (targetX - player.vx) * response;
    player.vy += (targetY - player.vy) * response;
    player.x = clamp(player.x + player.vx * dt, 70, world.width - 70);
    player.y = clamp(player.y + player.vy * dt, 70, world.height - 70);

    const targetCameraX = clamp(player.x - W / 2, 0, world.width - W);
    const targetCameraY = clamp(player.y - H / 2, 0, world.height - H);
    const cameraResponse = 1 - Math.exp(-3.6 * dt);
    camera.x += (targetCameraX - camera.x) * cameraResponse;
    camera.y += (targetCameraY - camera.y) * cameraResponse;

    distance = Math.floor(Math.hypot(player.x - home.x, player.y - home.y) / 10);
    distanceValue.textContent = String(distance);
    if (distance > best) {
      best = distance;
      bestValue.textContent = `${best} м`;
      localStorage.setItem(bestKey, String(best));
      if (window.PROGRESS) PROGRESS.set("meowl.best", best);
    }

    for (const feather of feathers) {
      if (!feather.found && Math.hypot(feather.x - player.x, feather.y - player.y) < 38) {
        feather.found = true;
        collected += 1;
        featherValue.textContent = `${collected} / ${goalFeathers}`;
        if (window.PROGRESS) PROGRESS.add("meowl.feathers");
      }
    }

    let nearest = null;
    let nearestDistance = Infinity;
    for (const place of landmarks) {
      const distanceToPlace = Math.hypot(place.x - player.x, place.y - player.y);
      if (distanceToPlace < nearestDistance) { nearestDistance = distanceToPlace; nearest = place; }
      if (!place.found && distanceToPlace < 150) { place.found = true; if (window.PROGRESS) PROGRESS.list("meowl.landmarks", place.name); }
    }
    landmarkValue.textContent = nearest ? `${nearest.name} · ${Math.round(nearestDistance / 10)} м` : "—";

    const nest = landmarks[landmarks.length - 1];
    if (!goalFound && collected >= goalFeathers && Math.hypot(nest.x - player.x, nest.y - player.y) < 155) {
      goalFound = true;
      if (window.PROGRESS) { PROGRESS.list("meowl.checkpoints", "nest"); PROGRESS.set("meowl.completed", true); }
      if (window.PROGRESS) { PROGRESS.event("game_completed", "meowl-flight"); PROGRESS.event("score_reported", "meowl-flight", distance); }
      setStatus("ГНЕЗДО НАЙДЕНО · ЛЕТИ ДАЛЬШЕ", true);
    }
  }

  function roundRect(x, y, width, height, radius, fill = true) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r); ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r); ctx.closePath();
    if (fill) ctx.fill(); else ctx.stroke();
  }

  function drawCloud(x, y, scale, alpha = .3) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = "#e0ddd0";
    ctx.beginPath();
    ctx.ellipse(x, y, 34 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 16 * scale, y - 5 * scale, 16 * scale, 11 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 5 * scale, y - 10 * scale, 21 * scale, 15 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 24 * scale, y - 3 * scale, 15 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.restore();
  }

  function drawHillLayer(parallax, worldBaseY, amplitude, fill) {
    const shift = (camera.x * parallax) % 360;
    const screenBaseY = worldBaseY - camera.y * .15;
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(-380, H + 20);
    for (let x = -380; x <= W + 380; x += 18) {
      const worldX = x + shift;
      const y = screenBaseY + Math.sin(worldX * .008) * amplitude + Math.sin(worldX * .019) * amplitude * .3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 380, H + 20); ctx.closePath(); ctx.fill();
  }

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#879486"); sky.addColorStop(.56, "#aaa58f"); sky.addColorStop(1, "#727d70");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    const sunX = 735 - ((camera.x * .06) % 900);
    ctx.fillStyle = "rgba(228,215,179,.43)";
    ctx.beginPath(); ctx.arc(((sunX + 900) % 980) - 40, 105 - camera.y * .015, 37, 0, Math.PI * 2); ctx.fill();

    for (let i = 0; i < 7; i++) {
      const cloudX = ((i * 257 - camera.x * (.11 + i * .008)) % (W + 180) + W + 180) % (W + 180) - 90;
      const cloudY = 72 + (i * 71) % 210 - camera.y * .018;
      drawCloud(cloudX, cloudY, .56 + (i % 3) * .16, .27);
    }
    drawHillLayer(.16, 560, 42, "#899080");
    drawHillLayer(.31, 620, 52, "#697664");
    drawHillLayer(.48, 710, 35, "#52614e");
    ctx.fillStyle = "rgba(218,212,184,.13)";
    for (let i = 0; i < 18; i++) {
      const x = ((i * 157 - camera.x * .8) % (W + 80) + W + 80) % (W + 80) - 40;
      const y = 455 + (i * 83) % 150 - camera.y * .08;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  function drawCage() {
    const x = home.x - 75 - camera.x;
    const y = home.y - 84 - camera.y;
    const width = 150;
    const height = 168;
    if (x < -width - 20 || x > W + 20 || y < -height - 20 || y > H + 20) return;
    ctx.save();
    ctx.fillStyle = "rgba(31,36,32,.15)";
    ctx.beginPath(); ctx.ellipse(x + width / 2, y + height + 12, 92, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#50594f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x + width / 2, y + 13, width / 2, 14, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + 13); ctx.lineTo(x, y + height - 13); ctx.quadraticCurveTo(x + width / 2, y + height + 8, x + width, y + height - 13); ctx.lineTo(x + width, y + 13); ctx.stroke();
    for (let i = 1; i <= 5; i++) {
      const barX = x + i * width / 6;
      ctx.beginPath(); ctx.moveTo(barX, y + 10); ctx.lineTo(barX, y + height - 12); ctx.stroke();
    }
    const opening = state === "playing" ? Math.min(1, elapsed / .8) : 0;
    ctx.save(); ctx.translate(x + width, y + height / 2); ctx.rotate(-opening * 1.35);
    ctx.strokeStyle = "#687165"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -height / 2 + 5); ctx.lineTo(0, height / 2 - 5); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-15, i * 27); ctx.lineTo(0, i * 27); ctx.stroke(); }
    ctx.restore(); ctx.restore();
  }

  function drawLandmark(place) {
    const x = place.x - camera.x;
    const y = place.y - camera.y;
    if (x < -170 || x > W + 170 || y < -200 || y > H + 180) return;
    ctx.save();
    if (place.type === "tree" || place.type === "nest") {
      const trunkHeight = place.type === "nest" ? 95 : 155;
      ctx.fillStyle = "#514f3e"; roundRect(x - 8, y - trunkHeight, 16, trunkHeight + 16, 6, true);
      ctx.fillStyle = "#596a52";
      [[-34, -trunkHeight - 15, 41], [3, -trunkHeight - 31, 43], [34, -trunkHeight - 8, 35], [-2, -trunkHeight - 52, 31]].forEach(([dx, dy, r]) => {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = "#65765b";
      ctx.beginPath(); ctx.arc(x - 20, y - trunkHeight - 36, 18, 0, Math.PI * 2); ctx.fill();
      if (place.type === "nest") {
        ctx.strokeStyle = "#997e58"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(x + 5, y - trunkHeight + 9, 24, 8, 0, 0, Math.PI); ctx.stroke();
        ctx.fillStyle = "#d5c69d"; ctx.beginPath(); ctx.ellipse(x + 5, y - trunkHeight + 5, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
      }
    } else if (place.type === "cloud") {
      drawCloud(x, y, 1.35, .72); drawCloud(x - 37, y + 15, .72, .45);
      ctx.strokeStyle = "#7a806e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 24, y + 18); ctx.lineTo(x - 16, y + 54); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 24, y + 12); ctx.lineTo(x + 30, y + 42); ctx.stroke();
    } else if (place.type === "mill") {
      ctx.fillStyle = "#827c68"; ctx.beginPath(); ctx.moveTo(x - 37, y); ctx.lineTo(x - 26, y - 95); ctx.lineTo(x + 26, y - 95); ctx.lineTo(x + 37, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d1c6a8"; ctx.beginPath(); ctx.moveTo(x - 31, y - 95); ctx.lineTo(x, y - 126); ctx.lineTo(x + 31, y - 95); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#55594c"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y - 79); ctx.lineTo(x, y - 178); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 56, y - 127); ctx.lineTo(x + 56, y - 127); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 40, y - 167); ctx.lineTo(x + 40, y - 87); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 40, y - 87); ctx.lineTo(x + 40, y - 167); ctx.stroke();
      ctx.fillStyle = "#41453b"; ctx.beginPath(); ctx.arc(x, y - 127, 9, 0, Math.PI * 2); ctx.fill();
    } else if (place.type === "lake") {
      ctx.fillStyle = "rgba(102,126,119,.68)"; ctx.beginPath(); ctx.ellipse(x, y, 138, 42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(208,205,177,.42)"; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(x + i * 22, y + i * 2, 48, 13, 0, 0, Math.PI); ctx.stroke(); }
      ctx.fillStyle = "#55654f";
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(x + i * 50, y - 25 - Math.abs(i) * 3, 23, 8, -.2, 0, Math.PI * 2); ctx.fill(); }
    }

    ctx.font = '9px "DM Mono", monospace'; ctx.textAlign = "center";
    const labelWidth = ctx.measureText(place.name).width + 22;
    const labelY = place.type === "lake" ? y - 58 : y - (place.type === "cloud" ? 44 : place.type === "mill" ? 196 : place.type === "nest" ? 143 : 225);
    ctx.fillStyle = place.found ? "rgba(48,59,47,.84)" : "rgba(26,30,26,.72)";
    roundRect(x - labelWidth / 2, labelY - 12, labelWidth, 22, 7, true);
    ctx.fillStyle = place.found ? "#d6d8c6" : "#c0c2b4";
    ctx.fillText(place.name, x, labelY + 3);
    ctx.restore();
  }

  function drawFeather(feather) {
    const x = feather.x - camera.x;
    const y = feather.y - camera.y + Math.sin(elapsed * 2 + feather.phase) * 5;
    if (x < -20 || x > W + 20 || y < -25 || y > H + 25) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.45);
    ctx.fillStyle = "#d4c7a1";
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#7f816e"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(-1, 12); ctx.lineTo(2, -12); ctx.stroke();
    ctx.restore();
  }

  function drawMeowl(x, y) {
    const wing = Math.sin(elapsed * 8) * .12;
    ctx.save(); ctx.translate(x, y);
    ctx.rotate(clamp(player.vx / 1800, -.25, .25));
    ctx.fillStyle = "rgba(37,42,36,.2)"; ctx.beginPath(); ctx.ellipse(0, 28, 22, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(-10, 4); ctx.rotate(-.45 - wing);
    ctx.fillStyle = "#7b8373"; ctx.beginPath(); ctx.ellipse(-12, 3, 16, 8, -.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#727a6b"; ctx.beginPath(); ctx.ellipse(0, 0, 21, 23, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c4bda4"; ctx.beginPath(); ctx.ellipse(2, 10, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#727a6b";
    ctx.beginPath(); ctx.moveTo(-17, -12); ctx.lineTo(-20, -30); ctx.lineTo(-5, -20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -20); ctx.lineTo(22, -31); ctx.lineTo(19, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#b5a991";
    ctx.beginPath(); ctx.moveTo(-16, -16); ctx.lineTo(-17, -25); ctx.lineTo(-9, -20); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, -19); ctx.lineTo(19, -26); ctx.lineTo(17, -15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e3dcc8";
    ctx.beginPath(); ctx.ellipse(-8, -5, 7.5, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, -5, 7.5, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#33362e";
    ctx.beginPath(); ctx.arc(-6, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#20231e"; ctx.beginPath(); ctx.moveTo(-2, 2); ctx.lineTo(3, 2); ctx.lineTo(.5, 6); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(11, 5); ctx.rotate(.45 + wing);
    ctx.fillStyle = "#858b79"; ctx.beginPath(); ctx.ellipse(12, 2, 15, 8, .35, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#b7a47d"; ctx.beginPath(); ctx.moveTo(21, 1); ctx.lineTo(31, 5); ctx.lineTo(21, 9); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawCompass() {
    const nest = landmarks[landmarks.length - 1];
    const dx = nest.x - player.x;
    const dy = nest.y - player.y;
    const angle = Math.atan2(dy, dx);
    ctx.save(); ctx.translate(W - 52, 54);
    ctx.fillStyle = "rgba(24,28,24,.5)"; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(228,225,207,.25)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillStyle = collected >= goalFeathers ? "#d4c69d" : "#b0b4a1";
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(6, 8); ctx.lineTo(0, 4); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "rgba(25,29,25,.6)"; ctx.font = '8px "DM Mono", monospace'; ctx.textAlign = "right";
    ctx.fillText(collected >= goalFeathers ? "К ГНЕЗДУ" : `ПЕРЬЯ ${collected}/${goalFeathers}`, W - 18, 93);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    drawCage();
    landmarks.forEach(drawLandmark);
    feathers.forEach((feather) => { if (!feather.found) drawFeather(feather); });
    drawMeowl(player.x - camera.x, player.y - camera.y);
    drawCompass();
  }

  function frame(timestamp) {
    if (state !== "playing") return;
    const dt = previousTime ? Math.min((timestamp - previousTime) / 1000, .04) : 1 / 60;
    previousTime = timestamp;
    update(dt);
    draw();
    if (state === "playing") animationId = requestAnimationFrame(frame);
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    if (key === "p") { pauseGame(); return; }
    if (key === "r") { resetWorld(); return; }
    if (key === "enter" && (state === "ready" || state === "paused")) { startGame(); return; }
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"].includes(key)) keys.add(key);
  }
  function onKeyUp(event) { keys.delete(event.key.toLowerCase()); }

  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", pauseGame);
  document.getElementById("restartButton").addEventListener("click", resetWorld);
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", () => {
    keys.clear();
    if (state === "playing") pauseGame();
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.target.closest(".touch-controls")) return;
    if (state === "ready") { startGame(); return; }
    if (state !== "playing") return;
    pointerDown = true;
    canvas.setPointerCapture(event.pointerId);
    const bounds = canvas.getBoundingClientRect();
    const px = (event.clientX - bounds.left) * W / bounds.width;
    const py = (event.clientY - bounds.top) * H / bounds.height;
    const playerX = player.x - camera.x;
    const playerY = player.y - camera.y;
    const dx = px - playerX;
    const dy = py - playerY;
    const magnitude = Math.hypot(dx, dy) || 1;
    touchDirection = { x: dx / magnitude, y: dy / magnitude };
  });
  canvas.addEventListener("pointermove", (event) => {
    if (event.target.closest(".touch-controls")) return;
    if (!pointerDown || state !== "playing") return;
    const bounds = canvas.getBoundingClientRect();
    const px = (event.clientX - bounds.left) * W / bounds.width;
    const py = (event.clientY - bounds.top) * H / bounds.height;
    const dx = px - (player.x - camera.x);
    const dy = py - (player.y - camera.y);
    const magnitude = Math.hypot(dx, dy) || 1;
    touchDirection = { x: dx / magnitude, y: dy / magnitude };
  });
  function clearTouch() { pointerDown = false; touchDirection = { x: 0, y: 0 }; }
  canvas.addEventListener("pointerup", (event) => { if (!event.target.closest(".touch-controls")) clearTouch(); });
  canvas.addEventListener("pointercancel", clearTouch);

  document.querySelectorAll(".touch-key, .touch-boost").forEach((button) => {
    const key = button.dataset.key;
    const release = (event) => {
      event.preventDefault();
      keys.delete(key);
      button.classList.remove("pressed");
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (state === "ready") startGame();
      if (state !== "playing") return;
      button.setPointerCapture(event.pointerId);
      keys.add(key);
      button.classList.add("pressed");
    });
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  document.querySelector(".howto-item:last-child p").textContent = `Исследуй ориентиры, собери ${goalFeathers} перьев и найди гнездо.`;
  resetWorld();
})();
