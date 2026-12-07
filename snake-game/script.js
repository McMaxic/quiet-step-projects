(() => {
  "use strict";
  window.activeArcadeGame = "snake";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("gameOverlay");
  const startButton = document.getElementById("startButton");
  const scoreValue = document.getElementById("scoreValue");
  const bestValue = document.getElementById("bestValue");
  const gameStatus = document.getElementById("gameStatus");
  const liveIndicator = document.getElementById("liveIndicator");
  const speeds = { slow: 175, normal: 125, fast: 83 };
  const cells = 24;
  const cellSize = canvas.width / cells;
  const launchParams = new URLSearchParams(window.location.search);
  const runGoal = Math.min(99, Math.max(0, Number.parseInt(launchParams.get("goal"), 10) || 0));
  const palettes = {
    moss:   { bg: "#111310", glow: "#252820", accent: "#a5ad82", accentDark: "#727b56", board: "#171a15", grid: "rgba(203,207,181,.045)", snake: "#abb38a", food: "#b7785f", leaf: "#89906d", eye: "#25281e" },
    ocean:  { bg: "#101416", glow: "#20292c", accent: "#8da9a6", accentDark: "#607b79", board: "#151a1d", grid: "rgba(178,204,201,.05)", snake: "#8da9a6", food: "#c18a6c", leaf: "#92a28a", eye: "#20292a" },
    clay:   { bg: "#151210", glow: "#2b211c", accent: "#c19b7f", accentDark: "#84664f", board: "#1d1916", grid: "rgba(222,192,168,.045)", snake: "#c19b7f", food: "#a96753", leaf: "#89906d", eye: "#30251f" },
    plum:   { bg: "#141116", glow: "#29232d", accent: "#ae9bb3", accentDark: "#75647d", board: "#1b171d", grid: "rgba(207,190,211,.045)", snake: "#ae9bb3", food: "#c28b75", leaf: "#97a080", eye: "#29232d" },
    sand:   { bg: "#151410", glow: "#2a281f", accent: "#c3b58d", accentDark: "#85764e", board: "#1c1a16", grid: "rgba(223,212,177,.05)", snake: "#c3b58d", food: "#ad795e", leaf: "#8c916b", eye: "#302c20" },
    stone:  { bg: "#121314", glow: "#252729", accent: "#a9afb0", accentDark: "#707779", board: "#191a1b", grid: "rgba(197,204,206,.045)", snake: "#a9afb0", food: "#b88370", leaf: "#929887", eye: "#26292a" },
    mono:   { bg: "#111214", glow: "#292b2e", accent: "#c9cdd0", accentDark: "#74797e", board: "#191a1c", grid: "rgba(220,224,228,.055)", snake: "#c9cdd0", food: "#92979b", leaf: "#d3d5d7", eye: "#292c2f" },
  };
  let preferences = loadPreferences();
  let activePalette = palettes[preferences.theme];

  let snake = [];
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let apple = { x: 0, y: 0 };
  let score = 0;
  let best = Number(localStorage.getItem("quiet-snake-best") || 0);
  let speed = localStorage.getItem("quiet-snake-speed") || "normal";
  let state = "ready";
  let timer = null;
  let soundEnabled = true;
  let audioContext = null;
  let gridVisible = preferences.grid;
  let wrapWalls = preferences.wrap;
  let wasPlayingBeforeSettings = false;

  bestValue.textContent = formatScore(best);
  applyPalette();
  document.getElementById("gridToggle").checked = gridVisible;
  document.getElementById("wrapToggle").checked = wrapWalls;
  updateThemeButtons();
  document.querySelectorAll(".speed-option").forEach((button) => {
    const selected = button.dataset.speed === speed;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });

  function formatScore(value) { return String(value).padStart(2, "0"); }

  function loadPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem("quiet-snake-settings") || "{}");
      return {
        theme: palettes[saved.theme] ? saved.theme : "moss",
        snakeColor: isHexColor(saved.snakeColor) ? saved.snakeColor : null,
        foodColor: isHexColor(saved.foodColor) ? saved.foodColor : null,
        boardColor: isHexColor(saved.boardColor) ? saved.boardColor : null,
        snakeTexture: ["smooth", "stripes", "dots", "scales"].includes(saved.snakeTexture) ? saved.snakeTexture : "smooth",
        foodTexture: ["classic", "dots", "stripes"].includes(saved.foodTexture) ? saved.foodTexture : "classic",
        snakeShape: ["round", "square", "circle", "diamond"].includes(saved.snakeShape) ? saved.snakeShape : "round",
        foodShape: ["apple", "circle", "star", "diamond"].includes(saved.foodShape) ? saved.foodShape : "apple",
        uiScale: Number.isFinite(Number(saved.uiScale)) ? Math.min(125, Math.max(80, Number(saved.uiScale))) : 100,
        grid: saved.grid !== false,
        wrap: saved.wrap === true,
      };
    } catch (_) {
      return { theme: "moss", snakeColor: null, foodColor: null, boardColor: null, snakeTexture: "smooth", foodTexture: "classic", snakeShape: "round", foodShape: "apple", uiScale: 100, grid: true, wrap: false };
    }
  }

  function isHexColor(value) { return typeof value === "string" && /^#[\da-f]{6}$/i.test(value); }

  function savePreferences() {
    try { localStorage.setItem("quiet-snake-settings", JSON.stringify(preferences)); } catch (_) { /* Settings still work for this session. */ }
  }

  function applyPalette() {
    activePalette = palettes[preferences.theme] || palettes.moss;
    const root = document.documentElement;
    root.style.setProperty("--bg", activePalette.bg);
    root.style.setProperty("--bg-glow", activePalette.glow);
    root.style.setProperty("--accent", activePalette.accent);
    root.style.setProperty("--accent-dark", activePalette.accentDark);
    root.style.setProperty("--board", preferences.boardColor || activePalette.board);
    root.style.setProperty("--board-grid", activePalette.grid);
    root.style.setProperty("--snake", preferences.snakeColor || activePalette.snake);
    root.style.setProperty("--snake-head", mixHex(preferences.snakeColor || activePalette.snake, "#ffffff", .13));
    root.style.setProperty("--food", preferences.foodColor || activePalette.food);
    root.style.setProperty("--food-leaf", activePalette.leaf);
    root.style.setProperty("--snake-eye", activePalette.eye);
    root.style.zoom = String(preferences.uiScale / 100);
    document.getElementById("snakeColor").value = preferences.snakeColor || activePalette.snake;
    document.getElementById("foodColor").value = preferences.foodColor || activePalette.food;
    document.getElementById("boardColor").value = preferences.boardColor || activePalette.board;
    document.getElementById("snakeTexture").value = preferences.snakeTexture;
    document.getElementById("foodTexture").value = preferences.foodTexture;
    document.getElementById("snakeShape").value = preferences.snakeShape;
    document.getElementById("foodShape").value = preferences.foodShape;
    document.getElementById("uiScale").value = preferences.uiScale;
    document.getElementById("scaleValue").textContent = `${preferences.uiScale}%`;
    draw();
    window.dispatchEvent(new Event("gamepalettechange"));
  }

  function mixHex(colorA, colorB, amount) {
    const a = colorA.match(/[\da-f]{2}/gi).map((part) => parseInt(part, 16));
    const b = colorB.match(/[\da-f]{2}/gi).map((part) => parseInt(part, 16));
    return `#${a.map((value, index) => Math.round(value + (b[index] - value) * amount).toString(16).padStart(2, "0")).join("")}`;
  }

  function updateThemeButtons() {
    document.querySelectorAll(".theme-option").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.theme === preferences.theme));
    });
  }

  function resetBoard() {
    snake = [{ x: 8, y: 12 }, { x: 7, y: 12 }, { x: 6, y: 12 }, { x: 5, y: 12 }];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    scoreValue.textContent = formatScore(score);
    placeApple();
    draw();
  }

  function placeApple() {
    do {
      apple = { x: Math.floor(Math.random() * cells), y: Math.floor(Math.random() * cells) };
    } while (snake.some((segment) => segment.x === apple.x && segment.y === apple.y));
  }

  function roundRect(x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  function traceSnakeShape(x, y, size, radius = 5) {
    if (preferences.snakeShape === "circle") {
      ctx.beginPath(); ctx.ellipse(x + size / 2, y + size / 2, size / 2, size / 2, 0, 0, Math.PI * 2);
    } else if (preferences.snakeShape === "diamond") {
      ctx.beginPath(); ctx.moveTo(x + size / 2, y); ctx.lineTo(x + size, y + size / 2); ctx.lineTo(x + size / 2, y + size); ctx.lineTo(x, y + size / 2); ctx.closePath();
    } else {
      roundRect(x, y, size, size, preferences.snakeShape === "square" ? 0 : radius);
    }
  }

  function traceFoodShape(centerX, centerY) {
    ctx.beginPath();
    if (preferences.foodShape === "circle") {
      ctx.arc(centerX, centerY, 7.4, 0, Math.PI * 2);
    } else if (preferences.foodShape === "star") {
      for (let point = 0; point < 10; point++) {
        const radius = point % 2 === 0 ? 8 : 3.7;
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;
        if (point === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
    } else if (preferences.foodShape === "diamond") {
      ctx.moveTo(centerX, centerY - 8); ctx.lineTo(centerX + 7, centerY); ctx.lineTo(centerX, centerY + 8); ctx.lineTo(centerX - 7, centerY); ctx.closePath();
    } else {
      ctx.arc(centerX, centerY, 7, 0, Math.PI * 2);
      ctx.arc(centerX - 4, centerY - 1, 4.2, 0, Math.PI * 2);
    }
  }

  function draw() {
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = preferences.boardColor || activePalette.board;
    ctx.fillRect(0, 0, size, size);

    if (gridVisible) {
      ctx.strokeStyle = activePalette.grid;
      ctx.lineWidth = 1;
      for (let i = 1; i < cells; i++) {
        const position = i * cellSize + 0.5;
        ctx.beginPath(); ctx.moveTo(position, 0); ctx.lineTo(position, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, position); ctx.lineTo(size, position); ctx.stroke();
      }
    }

    drawApple();
    snake.forEach((segment, index) => {
      const inset = index === 0 ? 2.3 : 3.5;
      const x = segment.x * cellSize + inset;
      const y = segment.y * cellSize + inset;
      const segmentSize = cellSize - inset * 2;
      const amount = Math.max(0, 1 - index / Math.max(snake.length, 1));
      const bodyColor = preferences.snakeColor || activePalette.snake;
      ctx.fillStyle = index === 0 ? getComputedStyle(document.documentElement).getPropertyValue("--snake-head").trim() : mixColor(activePalette.snake, bodyColor, amount * .74);
      traceSnakeShape(x, y, segmentSize, index === 0 ? 6 : 5);
      ctx.fill();
      if (index === 0) drawEyes(x, y, segmentSize);
      else drawSnakeTexture(x, y, segmentSize, bodyColor);
    });
  }

  function drawSnakeTexture(x, y, size, baseColor) {
    if (preferences.snakeTexture === "smooth") return;
    const shade = mixHex(baseColor, "#20231d", .34);
    const highlight = mixHex(baseColor, "#ffffff", .36);
    ctx.save();
    traceSnakeShape(x, y, size, 5);
    ctx.clip();
    if (preferences.snakeTexture === "stripes") {
      ctx.strokeStyle = shade;
      ctx.globalAlpha = .62;
      ctx.lineWidth = 1.7;
      for (let offset = -size; offset < size * 2; offset += 7) {
        ctx.beginPath(); ctx.moveTo(x + offset, y + size); ctx.lineTo(x + offset + size, y); ctx.stroke();
      }
    } else if (preferences.snakeTexture === "dots") {
      ctx.fillStyle = highlight;
      ctx.globalAlpha = .72;
      [[.3, .3], [.7, .3], [.5, .7]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(x + size * dx, y + size * dy, 1.45, 0, Math.PI * 2); ctx.fill();
      });
    } else if (preferences.snakeTexture === "scales") {
      ctx.strokeStyle = shade;
      ctx.globalAlpha = .62;
      ctx.lineWidth = 1.25;
      for (let row = 0; row < 3; row++) {
        const cy = y + 4 + row * 6;
        const shift = row % 2 ? 4 : 0;
        for (let col = 0; col < 3; col++) {
          const cx = x + 2 + shift + col * 6;
          ctx.beginPath(); ctx.arc(cx, cy, 3, Math.PI, Math.PI * 2); ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  function mixColor(start, end, amount) {
    const a = start.match(/[a-f\d]{2}/gi).map((part) => parseInt(part, 16));
    const b = end.match(/[a-f\d]{2}/gi).map((part) => parseInt(part, 16));
    const rgb = a.map((value, index) => Math.round(value + (b[index] - value) * amount));
    return `rgb(${rgb.join(",")})`;
  }

  function drawEyes(x, y, size) {
    ctx.fillStyle = activePalette.eye;
    const eyeSize = 2.5;
    let eyes;
    if (direction.x === 1) eyes = [[x + size - 5, y + 5], [x + size - 5, y + size - 7.5]];
    else if (direction.x === -1) eyes = [[x + 2.5, y + 5], [x + 2.5, y + size - 7.5]];
    else if (direction.y === -1) eyes = [[x + 5, y + 2.5], [x + size - 7.5, y + 2.5]];
    else eyes = [[x + 5, y + size - 5], [x + size - 7.5, y + size - 5]];
    eyes.forEach(([eyeX, eyeY]) => { ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeSize / 2, 0, Math.PI * 2); ctx.fill(); });
  }

  function drawApple() {
    const centerX = (apple.x + .5) * cellSize;
    const centerY = (apple.y + .53) * cellSize;
    ctx.fillStyle = "rgba(0,0,0,.2)";
    ctx.beginPath(); ctx.ellipse(centerX, centerY + 4, 7.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = preferences.foodColor || activePalette.food;
    traceFoodShape(centerX, centerY); ctx.fill();
    if (preferences.foodTexture !== "classic") drawFoodTexture(centerX, centerY);
    if (preferences.foodShape === "apple") {
      ctx.strokeStyle = activePalette.leaf; ctx.lineWidth = 1.8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(centerX + 1, centerY - 6); ctx.quadraticCurveTo(centerX + 2, centerY - 10, centerX + 5, centerY - 9); ctx.stroke();
      ctx.fillStyle = activePalette.leaf;
      ctx.beginPath(); ctx.ellipse(centerX + 5, centerY - 8, 3.2, 1.6, -.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawFoodTexture(centerX, centerY) {
    const foodColor = preferences.foodColor || activePalette.food;
    ctx.save();
    traceFoodShape(centerX, centerY);
    ctx.clip();
    if (preferences.foodTexture === "dots") {
      ctx.fillStyle = mixHex(foodColor, "#f3dfc6", .48);
      ctx.globalAlpha = .82;
      [[-4, -1], [1, -3], [3, 1], [-2, 3], [5, -2]].forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(centerX + dx, centerY + dy, 1.05, 0, Math.PI * 2); ctx.fill();
      });
    } else if (preferences.foodTexture === "stripes") {
      ctx.strokeStyle = mixHex(foodColor, "#f3dfc6", .38);
      ctx.globalAlpha = .78;
      ctx.lineWidth = 1.25;
      for (let offset = -8; offset <= 8; offset += 4) {
        ctx.beginPath(); ctx.moveTo(centerX + offset, centerY + 8); ctx.lineTo(centerX + offset + 7, centerY - 8); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function startGame() {
    if (window.PROGRESS) PROGRESS.add("snake.starts");
    if (window.PROGRESS && state !== "paused") PROGRESS.event("game_started", "snake-game");
    if (window.activeArcadeGame !== "snake") return;
    if (state === "playing") return;
    if (state === "over") resetBoard();
    state = "playing";
    overlay.classList.add("hidden");
    gameStatus.textContent = "ИГРА ИДЁТ";
    liveIndicator.classList.add("playing");
    clearInterval(timer);
    timer = setInterval(tick, speeds[speed]);
  }

  function pauseGame() {
    if (window.activeArcadeGame !== "snake") return;
    if (state !== "playing") return;
    state = "paused";
    clearInterval(timer);
    showOverlay("НЕ СПЕШИ", "Пауза", "Переведи дух. Игра подождёт.", "Продолжить", "НАЖМИ SPACE, ЧТОБЫ ВЕРНУТЬСЯ", "ИГРА НА ПАУЗЕ");
  }

  function showOverlay(kicker, title, text, buttonText, hint, status) {
    document.getElementById("overlayKicker").textContent = kicker;
    document.getElementById("overlayTitle").textContent = title;
    document.getElementById("overlayText").textContent = text;
    document.getElementById("startButtonText").textContent = buttonText;
    document.getElementById("overlayHint").textContent = hint;
    gameStatus.textContent = status;
    liveIndicator.classList.remove("playing");
    overlay.classList.remove("hidden");
  }

  function tick() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (wrapWalls) {
      head.x = (head.x + cells) % cells;
      head.y = (head.y + cells) % cells;
    }
    const eating = head.x === apple.x && head.y === apple.y;
    const bodyToCheck = eating ? snake : snake.slice(0, -1);
    if ((!wrapWalls && (head.x < 0 || head.x >= cells || head.y < 0 || head.y >= cells)) || bodyToCheck.some((part) => part.x === head.x && part.y === head.y)) {
      endGame();
      return;
    }
    snake.unshift(head);
    if (eating) {
      score += 1;
      scoreValue.textContent = formatScore(score);
      if (score > best) {
        best = score;
        bestValue.textContent = formatScore(best);
        localStorage.setItem("quiet-snake-best", String(best));
      }
      placeApple();
      playTone(520, .07);
      if (runGoal > 0 && score >= runGoal) {
        draw();
        completeChallenge();
        return;
      }
    } else snake.pop();
    draw();
  }

  function endGame() {
    if (window.PROGRESS) { PROGRESS.add("snake.losses"); PROGRESS.set("snake.best", best); }
    clearInterval(timer);
    state = "over";
    showOverlay("ЭТО БЫЛ ХОРОШИЙ ЗАБЕГ", "Ход окончен", `Твой результат — ${score}. Попробуешь ещё раз?`, "Ещё попытка", "ИЛИ НАЖМИ ENTER", "ИГРА ОКОНЧЕНА");
    playTone(185, .15);
  }

  function completeChallenge() {
    if (window.PROGRESS) { PROGRESS.add("snake.wins"); PROGRESS.set("snake.best", best); }
    if (window.PROGRESS) { PROGRESS.event("game_completed", "snake-game"); PROGRESS.event("score_reported", "snake-game", Number(best) || 0); }
    clearInterval(timer);
    state = "over";
    showOverlay("ИСПЫТАНИЕ ПРОЙДЕНО", "Отличный сбор!", `Ты собрал ${score} яблок. Попробуешь ещё раз?`, "Ещё попытка", "НАЖМИ ENTER, ЧТОБЫ ПОВТОРИТЬ", "ЦЕЛЬ ВЫПОЛНЕНА");
    playTone(640, .12);
  }

  function setDirection(x, y) {
    if (window.activeArcadeGame !== "snake") return;
    if (state === "ready" || state === "over") startGame();
    if (state !== "playing") return;
    if (direction.x + x === 0 && direction.y + y === 0) return;
    nextDirection = { x, y };
  }

  function playTone(frequency, duration) {
    if (!soundEnabled) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    } catch (_) { /* Audio is an optional enhancement. */ }
  }

  function restart() {
    if (window.activeArcadeGame !== "snake") return;
    clearInterval(timer);
    state = "ready";
    resetBoard();
    showOverlay("ТИШИНА ПЕРЕД СТАРТОМ", "Готов?", runGoal ? `Собери ${runGoal} яблок и не врежься в себя.` : "Стрелки или WASD — двигаться. Собирай яблоки.", "Начать игру", "ИЛИ НАЖМИ ENTER", "ГОТОВ К ИГРЕ");
  }

  startButton.addEventListener("click", startGame);
  document.querySelectorAll(".snake-touch-key").forEach((button) => {
    let repeatTimer = null;
    const stopRepeat = () => {
      if (repeatTimer !== null) { clearInterval(repeatTimer); repeatTimer = null; }
    };
    const release = () => {
      stopRepeat();
      if (button.dataset.pressed !== "true") return;
      button.dataset.pressed = "false";
      button.classList.remove("pressed");
      document.dispatchEvent(new KeyboardEvent("keyup", { key: button.dataset.touchKey, bubbles: true }));
    };
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      if (button.dataset.pressed === "true") return;
      button.dataset.pressed = "true";
      button.classList.add("pressed");
      if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
      const key = button.dataset.touchKey;
      document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      if (window.activeArcadeGame === "ricochet" && (key === "ArrowLeft" || key === "ArrowRight")) {
        stopRepeat();
        repeatTimer = setInterval(() => {
          document.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
        }, 80);
      }
    });
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });
  document.getElementById("restartButton").addEventListener("click", restart);
  const settingsDialog = document.getElementById("settingsDialog");
  function openSettings() {
    wasPlayingBeforeSettings = state === "playing";
    if (wasPlayingBeforeSettings) {
      clearInterval(timer);
      gameStatus.textContent = "НАСТРОЙКИ";
      liveIndicator.classList.remove("playing");
    }
    settingsDialog.showModal();
    window.pauseArcadeForSettings?.();
  }
  function resumeAfterSettings() {
    window.resumeArcadeAfterSettings?.();
    if (!wasPlayingBeforeSettings) return;
    wasPlayingBeforeSettings = false;
    if (state === "playing") {
      gameStatus.textContent = "ИГРА ИДЁТ";
      liveIndicator.classList.add("playing");
      timer = setInterval(tick, speeds[speed]);
    }
  }
  document.getElementById("settingsToggle").addEventListener("click", openSettings);
  document.getElementById("closeSettings").addEventListener("click", () => settingsDialog.close());
  settingsDialog.addEventListener("close", resumeAfterSettings);
  settingsDialog.addEventListener("click", (event) => {
    if (event.target === settingsDialog) settingsDialog.close();
  });
  document.querySelectorAll(".theme-option").forEach((button) => {
    button.addEventListener("click", () => {
      preferences.theme = button.dataset.theme;
      preferences.snakeColor = null;
      preferences.foodColor = null;
      preferences.boardColor = null;
      updateThemeButtons();
      applyPalette();
      savePreferences();
    });
  });
  ["snakeColor", "foodColor", "boardColor"].forEach((id) => {
    document.getElementById(id).addEventListener("input", (event) => {
      const preferenceKey = id;
      preferences[preferenceKey] = event.currentTarget.value;
      applyPalette();
      savePreferences();
    });
  });
  ["snakeTexture", "foodTexture", "snakeShape", "foodShape"].forEach((id) => {
    document.getElementById(id).addEventListener("change", (event) => {
      preferences[id] = event.currentTarget.value;
      draw();
      savePreferences();
    });
  });
  document.getElementById("gridToggle").addEventListener("change", (event) => {
    gridVisible = event.currentTarget.checked;
    preferences.grid = gridVisible;
    draw();
    savePreferences();
  });
  document.getElementById("wrapToggle").addEventListener("change", (event) => {
    wrapWalls = event.currentTarget.checked;
    preferences.wrap = wrapWalls;
    savePreferences();
  });
  document.getElementById("resetSettings").addEventListener("click", () => {
    preferences.snakeColor = null;
    preferences.foodColor = null;
    preferences.boardColor = null;
    applyPalette();
    savePreferences();
  });
  document.getElementById("uiScale").addEventListener("input", (event) => {
    document.getElementById("scaleValue").textContent = `${event.currentTarget.value}%`;
  });
  document.getElementById("uiScale").addEventListener("change", (event) => {
    preferences.uiScale = Number(event.currentTarget.value);
    document.documentElement.style.zoom = String(preferences.uiScale / 100);
    savePreferences();
  });
  {
    const soundButton = document.getElementById("soundToggle");
    soundButton.classList.toggle("enabled", soundEnabled);
    soundButton.setAttribute("aria-label", soundEnabled ? "Выключить звук" : "Включить звук");
    soundButton.title = `Звук: ${soundEnabled ? "включен" : "выключен"}`;
  }
  document.getElementById("soundToggle").addEventListener("click", (event) => {
    soundEnabled = !soundEnabled;
    const button = event.currentTarget;
    button.classList.toggle("enabled", soundEnabled);
    button.setAttribute("aria-label", soundEnabled ? "Выключить звук" : "Включить звук");
    button.title = `Звук: ${soundEnabled ? "включен" : "выключен"}`;
    if (soundEnabled) playTone(440, .08);
  });

  document.querySelectorAll(".speed-option").forEach((button) => {
    button.addEventListener("click", () => {
      speed = button.dataset.speed;
      localStorage.setItem("quiet-snake-speed", speed);
      document.querySelectorAll(".speed-option").forEach((option) => {
        const selected = option === button;
        option.classList.toggle("selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      if (state === "playing") {
        clearInterval(timer);
        timer = setInterval(tick, speeds[speed]);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (settingsDialog.open || window.activeArcadeGame !== "snake") return;
    const key = event.key.toLowerCase();
    const keyDirections = {
      arrowup: [0, -1], w: [0, -1],
      arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0],
      arrowright: [1, 0], d: [1, 0],
    };
    if (keyDirections[key]) {
      event.preventDefault();
      setDirection(...keyDirections[key]);
    } else if (key === " " || key === "spacebar") {
      event.preventDefault();
      if (state === "playing") pauseGame();
      else if (state === "paused") startGame();
    } else if (key === "enter" && (state === "ready" || state === "paused" || state === "over")) startGame();
    else if (key === "r") restart();
  });

  resetBoard();
  if (runGoal > 0) document.getElementById("overlayText").textContent = `Собери ${runGoal} яблок и не врежься в себя.`;
  window.snakeArcade = {
    stop() {
      clearInterval(timer);
      timer = null;
      state = "ready";
      resetBoard();
    },
    activate() {
      window.activeArcadeGame = "snake";
      restart();
    },
    setSpeed(value) {
      if (!speeds[value]) return;
      speed = value;
      localStorage.setItem("quiet-snake-speed", speed);
      document.querySelectorAll(".speed-option").forEach((button) => {
        const selected = button.dataset.speed === speed;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      if (state === "playing") {
        clearInterval(timer);
        timer = setInterval(tick, speeds[speed]);
      }
    },
    setWrap(enabled) {
      wrapWalls = Boolean(enabled);
      preferences.wrap = wrapWalls;
      document.getElementById("wrapToggle").checked = wrapWalls;
      savePreferences();
    },
  };
})();
