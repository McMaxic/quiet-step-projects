(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("gameOverlay");
  const tabs = [...document.querySelectorAll(".game-tab")];
  const scoreValue = document.getElementById("scoreValue");
  const bestValue = document.getElementById("bestValue");
  const statusText = document.getElementById("gameStatus");
  const liveIndicator = document.getElementById("liveIndicator");
  const moveControls = document.getElementById("moveControls");
  const secondaryControls = document.getElementById("secondaryControls");
  const helpText = document.getElementById("howToText");
  const descriptions = {
    snake: {
      title: "Змейка",
      description: "Собирай яблоки и не врезайся в себя.<br />Управление — стрелки или клавиши WASD.",
      help: "Двигайся стрелками или WASD. Собирай яблоки и не касайся стен или своего хвоста.",
      overlay: ["ТИШИНА ПЕРЕД СТАРТОМ", "Готов?", "Стрелки или WASD — двигаться. Собирай яблоки.", "Начать игру"],
    },
    flappy: {
      title: "Флэппи Бёрд",
      description: "Удержи птицу в воздухе и пролетай между трубами.<br />Одно нажатие — один взмах.",
      help: "Пробел, стрелка вверх или клик — взмах. Пролети между трубами и набери очки.",
      overlay: ["ОДИН ВЗМАХ ЗА РАЗ", "Выше!", "Нажимай пробел или ↑, чтобы лететь между трубами.", "Начать полёт"],
    },
    ricochet: {
      title: "Рикошет",
      description: "Отбивай мяч платформой и разбивай блоки.<br />Не дай мячу упасть за край.",
      help: "Двигай платформу стрелками или A/D. Разбей все блоки и удержи мяч в игре.",
      overlay: ["ПОРА РАЗОГНАТЬСЯ", "Готов?", "Разбей все блоки и не дай мячу упасть.", "Начать игру"],
    },
    pong: {
      title: "Понг",
      description: "Мяч в центре, ракетки по краям.<br />Играй против бота или вдвоём.",
      help: "W/S — ракетка слева. ↑/↓ — ракетка справа. Первый до 7 очков побеждает.",
      overlay: ["КОРОТКИЙ МАТЧ", "Подача!", "Отбивай мяч и забей сопернику семь очков.", "Начать матч"],
    },
  };

  let currentGame = "snake";
  let gameState = "ready";
  let animationId = 0;
  let previousFrame = 0;
  let score = 0;
  let best = 0;
  let bird = null;
  let pipes = [];
  let paddle = null;
  let rightPaddle = null;
  let ball = null;
  let arkPaddle = null;
  let arkBall = null;
  let bricks = [];
  let playerScores = { left: 0, right: 0 };
  const launchParams = new URLSearchParams(window.location.search);
  const flappyTarget = Math.min(30, Math.max(0, Number.parseInt(launchParams.get("target"), 10) || 0));
  const pongTarget = Math.min(15, Math.max(3, Number.parseInt(launchParams.get("target"), 10) || 7));
  const ricochetRows = Math.min(8, Math.max(2, Number.parseInt(launchParams.get("rows"), 10) || 5));
  const ricochetColumns = Math.min(10, Math.max(4, Number.parseInt(launchParams.get("cols"), 10) || 8));
  const requestedPongMode = launchParams.get("mode");
  let pongMode = ["bot", "two"].includes(requestedPongMode) ? requestedPongMode : localStorage.getItem("quiet-pong-mode") === "two" ? "two" : "bot";
  if (["bot", "two"].includes(requestedPongMode)) localStorage.setItem("quiet-pong-mode", requestedPongMode);
  const heldKeys = new Set();
  let flappyFrame = 0;
  let settingsPausedGame = false;

  const number = (value) => String(value).padStart(2, "0");
  const color = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const speedFactor = () => ({ slow: .78, normal: 1, fast: 1.27 }[localStorage.getItem("quiet-snake-speed")] || 1);
  const bestKey = (game) => `quiet-${game}-best`;

  function setScore(value) {
    score = value;
    if (currentGame === "pong") return;
    scoreValue.textContent = number(score);
    if (score > best) {
      best = score;
      bestValue.textContent = number(best);
      localStorage.setItem(bestKey(currentGame), String(best));
    }
  }

  function setStatus(text, playing = false) {
    statusText.textContent = text;
    liveIndicator.classList.toggle("playing", playing);
  }

  function setOverlay(kicker, title, text, buttonText, hint = "ИЛИ НАЖМИ ENTER") {
    document.getElementById("overlayKicker").textContent = kicker;
    document.getElementById("overlayTitle").textContent = title;
    document.getElementById("overlayText").textContent = text;
    document.getElementById("startButtonText").textContent = buttonText;
    document.getElementById("overlayHint").textContent = hint;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() { overlay.classList.add("hidden"); }

  function updateInterface(game) {
    const info = descriptions[game];
    document.getElementById("heroDescription").innerHTML = info.description;
    helpText.textContent = info.help;
    document.querySelector(".game-layout").setAttribute("aria-label", `Игра: ${info.title}`);
    document.querySelector(".game-layout").classList.toggle("pong-mode", game === "pong");
    canvas.setAttribute("aria-label", `${info.title}. Используйте подсказки на экране для управления.`);
    document.getElementById("scoreLabel").textContent = "ТЕКУЩИЙ СЧЁТ";
    document.getElementById("bestLabel").textContent = "ЛУЧШИЙ РЕЗУЛЬТАТ";
    document.getElementById("bestValue").classList.remove("match-score");
    scoreValue.classList.toggle("match-score", game === "pong");
    document.getElementById("matchModes").hidden = game !== "pong";
    document.querySelectorAll(".mode-option").forEach((button) => {
      const selected = button.dataset.mode === pongMode;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    document.querySelector(".board-coords").textContent = game === "snake" ? "ПОЛЕ 24 × 24" : "АРКАДА · 01";
    tabs.forEach((tab) => {
      const selected = tab.dataset.game === game;
      tab.classList.toggle("selected", selected);
      tab.setAttribute("aria-selected", String(selected));
    });

    if (game === "snake") {
      moveControls.innerHTML = '<span class="key-set"><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd></span><span class="key-or">/</span><span class="key-set"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span class="key-label">движение</span>';
      secondaryControls.innerHTML = '<kbd>SPACE</kbd><span class="key-label">пауза</span>';
      document.querySelector(".footer-tip").textContent = "СОВЕТ: НЕ ЗАГОНЯЙ СЕБЯ В УГОЛ";
    } else if (game === "flappy") {
      moveControls.innerHTML = '<span class="key-set"><kbd>SPACE</kbd></span><span class="key-or">/</span><span class="key-set"><kbd>↑</kbd></span><span class="key-label">взмах</span>';
      secondaryControls.innerHTML = '<kbd>P</kbd><span class="key-label">пауза</span>';
      document.querySelector(".footer-tip").textContent = "ПРОЛЕТАЙ В ЗАЗОРЕ МЕЖДУ ТРУБАМИ";
    } else if (game === "ricochet") {
      moveControls.innerHTML = '<span class="key-set"><kbd>←</kbd><kbd>→</kbd></span><span class="key-or">/</span><span class="key-set"><kbd>A</kbd><kbd>D</kbd></span><span class="key-label">платформа</span>';
      secondaryControls.innerHTML = '<kbd>SPACE</kbd><span class="key-label">старт</span><kbd>P</kbd><span class="key-label">пауза</span>';
      document.querySelector(".footer-tip").textContent = "ОТБИВАЙ МЯЧ, НЕ ДАЙ ЕМУ УПАСТЬ";
    } else {
      document.getElementById("scoreLabel").textContent = "СЧЁТ · ИГРОК 1 : 2";
      document.getElementById("bestLabel").textContent = "ИГРАЕМ ДО";
      document.getElementById("bestValue").textContent = String(pongTarget).padStart(2, "0");
      if (pongMode === "bot") {
        moveControls.innerHTML = '<span class="key-set"><kbd>W</kbd><kbd>S</kbd></span><span class="key-label">ты</span>';
        secondaryControls.innerHTML = '<kbd>P</kbd><span class="key-label">пауза</span>';
        helpText.textContent = `Двигай ракетку клавишами W/S. Забей боту ${pongTarget} очков первым.`;
      } else {
        moveControls.innerHTML = '<span class="key-set"><kbd>W</kbd><kbd>S</kbd></span><span class="key-label">игрок 1</span>';
        secondaryControls.innerHTML = '<span class="key-set"><kbd>↑</kbd><kbd>↓</kbd></span><span class="key-label">игрок 2 · P пауза</span>';
        helpText.textContent = `Игрок 1: W/S. Игрок 2: стрелки ↑/↓. Первый до ${pongTarget} очков побеждает.`;
      }
      document.querySelector(".footer-tip").textContent = "ОТБИВАЙ МЯЧ И ЗАБИВАЙ ОЧКИ";
    }
  }

  function switchGame(game) {
    if (game === currentGame) return;
    heldKeys.clear();
    if (currentGame === "snake") window.snakeArcade.stop();
    else cancelAnimationFrame(animationId);
    currentGame = game;
    window.activeArcadeGame = game;
    gameState = "ready";
    updateInterface(game);
    best = Number(localStorage.getItem(bestKey(game)) || 0);
    bestValue.textContent = number(best);
    if (game === "pong") bestValue.textContent = String(pongTarget).padStart(2, "0");
    setScore(0);

    if (game === "snake") {
      window.snakeArcade.activate();
      setStatus("ГОТОВ К ИГРЕ");
      return;
    }
    prepareGame(game);
    drawCurrentGame();
    const [kicker, title, defaultText, button] = descriptions[game].overlay;
    const text = game === "pong" ? `Отбивай мяч. Первый, кто наберёт ${pongTarget} очков, победит.` : game === "flappy" && flappyTarget ? `Пролети ${flappyTarget} труб, не задев их.` : defaultText;
    setOverlay(kicker, title, text, button);
    setStatus("ГОТОВ К ИГРЕ");
  }

  function prepareGame(game) {
    setScore(0);
    if (game === "flappy") {
      bird = { x: 145, y: 300, velocity: 0 };
      pipes = [{ x: 680, gap: 265, scored: false }];
      flappyFrame = 0;
    } else if (game === "pong") {
      paddle = { x: 32, y: 300, width: 12, height: 92, speed: 5.2 };
      rightPaddle = { x: 556, y: 300, width: 12, height: 92, speed: 5.2 };
      playerScores = { left: 0, right: 0 };
      servePong(Math.random() < .5 ? -1 : 1);
      updatePongScore();
    } else if (game === "ricochet") {
      arkPaddle = { x: 300, y: 548, width: 104, height: 12, speed: 7 };
      arkBall = { x: 300, y: 532, vx: 3.2, vy: -3.4, radius: 7 };
      bricks = [];
      const columns = ricochetColumns;
      const rows = ricochetRows;
      const brickWidth = 54;
      const brickHeight = 17;
      const gap = 9;
      const left = (canvas.width - columns * brickWidth - (columns - 1) * gap) / 2;
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          bricks.push({ x: left + column * (brickWidth + gap), y: 76 + row * (brickHeight + gap), width: brickWidth, height: brickHeight, colorIndex: (row + column) % 3 });
        }
      }
    }
  }

  function startCurrentGame() {
    if (currentGame === "snake") return;
    if (gameState === "over") prepareGame(currentGame);
    gameState = "playing";
    previousFrame = 0;
    hideOverlay();
    setStatus("ИГРА ИДЁТ", true);
    cancelAnimationFrame(animationId);
    animationId = requestAnimationFrame(frame);
  }

  function pauseCurrentGame() {
    if (gameState !== "playing") return;
    heldKeys.clear();
    gameState = "paused";
    cancelAnimationFrame(animationId);
    setStatus("ИГРА НА ПАУЗЕ");
    setOverlay("НЕ СПЕШИ", "Пауза", "Игра остановлена. Когда будешь готов — продолжай.", "Продолжить", "НАЖМИ P, ЧТОБЫ ВЕРНУТЬСЯ");
  }

  function restartCurrentGame() {
    if (currentGame === "snake") return;
    heldKeys.clear();
    cancelAnimationFrame(animationId);
    gameState = "ready";
    prepareGame(currentGame);
    drawCurrentGame();
    const [kicker, title, text, button] = descriptions[currentGame].overlay;
    setOverlay(kicker, title, text, button);
    setStatus("ГОТОВ К ИГРЕ");
  }

  function endCurrentGame(message) {
    gameState = "over";
    cancelAnimationFrame(animationId);
    setStatus("ИГРА ОКОНЧЕНА");
    const result = currentGame === "pong" ? `Счёт матча — ${playerScores.left} : ${playerScores.right}. Сыграем ещё?` : `Твой результат — ${score}. Сыграем ещё?`;
    setOverlay(currentGame === "pong" ? "МАТЧ ЗАВЕРШЁН" : "ХОРОШИЙ ЗАБЕГ", message, result, currentGame === "pong" ? "Ещё матч" : "Ещё попытка");
  }

  function drawBase() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color("--board", "#171a15");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = color("--board-grid", "rgba(203,207,181,.045)");
    ctx.lineWidth = 1;
    for (let y = 50; y < canvas.height; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(canvas.width, y + .5); ctx.stroke();
    }
  }

  function roundedRect(x, y, width, height, radius, fill) {
    const r = Math.min(radius, width / 2, height / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r); ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r); ctx.closePath();
    if (fill) ctx.fill();
  }

  function drawFlappy() {
    drawBase();
    ctx.fillStyle = color("--accent", "#a5ad82");
    ctx.globalAlpha = .22;
    for (let i = 0; i < 12; i++) {
      const x = (i * 83 + 35) % 600;
      const y = (i * 137 + 42) % 520;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    const pipeColor = color("--snake", "#abb38a");
    const pipeDark = color("--accent-dark", "#727b56");
    const pipeWidth = 66;
    const gap = 164;
    pipes.forEach((pipe) => {
      const topHeight = pipe.gap - gap / 2;
      const bottomY = pipe.gap + gap / 2;
      ctx.fillStyle = pipeColor;
      roundedRect(pipe.x, -12, pipeWidth, topHeight + 12, 7, true);
      roundedRect(pipe.x - 5, topHeight - 19, pipeWidth + 10, 19, 5, true);
      ctx.fillStyle = pipeDark;
      ctx.globalAlpha = .46;
      ctx.fillRect(pipe.x + 7, 0, 4, Math.max(0, topHeight - 20));
      ctx.globalAlpha = 1;
      ctx.fillStyle = pipeColor;
      roundedRect(pipe.x, bottomY, pipeWidth, canvas.height - bottomY + 12, 7, true);
      roundedRect(pipe.x - 5, bottomY, pipeWidth + 10, 19, 5, true);
      ctx.fillStyle = pipeDark;
      ctx.globalAlpha = .46;
      ctx.fillRect(pipe.x + 7, bottomY + 22, 4, canvas.height - bottomY - 22);
      ctx.globalAlpha = 1;
    });

    const bob = gameState === "ready" ? Math.sin(Date.now() / 260) * 5 : 0;
    const birdY = bird.y + bob;
    ctx.fillStyle = "rgba(0,0,0,.2)";
    ctx.beginPath(); ctx.ellipse(bird.x, birdY + 14, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color("--food", "#b7785f");
    ctx.beginPath(); ctx.ellipse(bird.x, birdY, 15, 12, Math.min(.45, bird.velocity * .035), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color("--snake", "#abb38a");
    ctx.beginPath(); ctx.ellipse(bird.x - 4, birdY + 3, 8, 4, -.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ede9dd";
    ctx.beginPath(); ctx.arc(bird.x + 7, birdY - 4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#292b26";
    ctx.beginPath(); ctx.arc(bird.x + 8, birdY - 4, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color("--accent", "#a5ad82");
    ctx.beginPath(); ctx.moveTo(bird.x + 12, birdY + 1); ctx.lineTo(bird.x + 22, birdY + 4); ctx.lineTo(bird.x + 12, birdY + 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = color("--line", "#34372d");
    ctx.fillRect(0, canvas.height - 20, canvas.width, 1);
  }

  function updateFlappy(dt) {
    const factor = speedFactor();
    bird.velocity += .34 * dt;
    bird.y += bird.velocity * dt;
    pipes.forEach((pipe) => {
      pipe.x -= 2.65 * factor * dt;
      if (!pipe.scored && pipe.x + 66 < bird.x) {
        pipe.scored = true;
        setScore(score + 1);
        if (flappyTarget > 0 && score >= flappyTarget) {
          endCurrentGame("Испытание пройдено!");
          return;
        }
      }
    });
    pipes = pipes.filter((pipe) => pipe.x > -80);
    if (!pipes.length || pipes[pipes.length - 1].x < 355) pipes.push({ x: 660, gap: 175 + Math.random() * 250, scored: false });

    if (bird.y < 10 || bird.y > canvas.height - 25) { endCurrentGame("Полёт окончен"); return; }
    const birdRadius = 10;
    for (const pipe of pipes) {
      const gap = 164;
      const top = pipe.gap - gap / 2;
      const bottom = pipe.gap + gap / 2;
      if (bird.x + birdRadius > pipe.x && bird.x - birdRadius < pipe.x + 66 && (bird.y - birdRadius < top || bird.y + birdRadius > bottom)) {
        endCurrentGame("Полёт окончен"); return;
      }
    }
  }

  function servePong(direction) {
    ball = { x: canvas.width / 2, y: canvas.height / 2, vx: 4.2 * direction, vy: (Math.random() - .5) * 3.2, radius: 7 };
  }

  function updatePongScore() {
    scoreValue.textContent = `${playerScores.left} : ${playerScores.right}`;
  }

  function drawPong() {
    drawBase();
    ctx.strokeStyle = color("--board-grid", "rgba(203,207,181,.045)");
    ctx.setLineDash([8, 10]);
    ctx.beginPath(); ctx.moveTo(canvas.width / 2, 0); ctx.lineTo(canvas.width / 2, canvas.height); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = color("--quiet", "#5d6057");
    ctx.font = '10px "DM Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText("ИГРОК 1", 82, 35);
    ctx.fillText(pongMode === "bot" ? "БОТ" : "ИГРОК 2", canvas.width - 82, 35);

    ctx.fillStyle = color("--snake", "#abb38a");
    roundedRect(paddle.x, paddle.y, paddle.width, paddle.height, 5, true);
    roundedRect(rightPaddle.x, rightPaddle.y, rightPaddle.width, rightPaddle.height, 5, true);
    ctx.fillStyle = color("--food", "#b7785f");
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath(); ctx.arc(ball.x - 2, ball.y - 2, 2, 0, Math.PI * 2); ctx.fill();
  }

  function moveArkPaddle(direction) {
    if (currentGame !== "ricochet" || gameState !== "playing") return;
    arkPaddle.x = Math.max(arkPaddle.width / 2, Math.min(canvas.width - arkPaddle.width / 2, arkPaddle.x + direction * arkPaddle.speed * 2));
    drawRicochet();
  }

  function scorePongPoint(side) {
    playerScores[side] += 1;
    updatePongScore();
    if (playerScores[side] >= pongTarget) {
      endCurrentGame(side === "left" ? "Ты победил!" : pongMode === "bot" ? "Бот победил" : "Победил игрок 2");
      return;
    }
    servePong(side === "left" ? 1 : -1);
  }

  function updatePong(dt) {
    const factor = speedFactor();
    const playerStep = paddle.speed * factor * dt;
    if (heldKeys.has("w")) paddle.y -= playerStep;
    if (heldKeys.has("s")) paddle.y += playerStep;
    if (pongMode === "two" && heldKeys.has("arrowup")) rightPaddle.y -= playerStep;
    if (pongMode === "two" && heldKeys.has("arrowdown")) rightPaddle.y += playerStep;
    paddle.y = Math.max(0, Math.min(canvas.height - paddle.height, paddle.y));
    rightPaddle.y = Math.max(0, Math.min(canvas.height - rightPaddle.height, rightPaddle.y));

    if (pongMode === "bot") {
      const targetY = ball.vx > 0 ? ball.y - rightPaddle.height / 2 : canvas.height / 2 - rightPaddle.height / 2;
      const delta = targetY - rightPaddle.y;
      const botStep = rightPaddle.speed * .57 * factor * dt;
      rightPaddle.y += Math.max(-botStep, Math.min(botStep, delta));
    }

    ball.x += ball.vx * factor * dt;
    ball.y += ball.vy * factor * dt;
    if (ball.y - ball.radius <= 0 || ball.y + ball.radius >= canvas.height) ball.vy *= -1;

    if (ball.vx < 0 && ball.x - ball.radius <= paddle.x + paddle.width && ball.x + ball.radius >= paddle.x && ball.y >= paddle.y - ball.radius && ball.y <= paddle.y + paddle.height + ball.radius) {
      const hit = (ball.y - (paddle.y + paddle.height / 2)) / (paddle.height / 2);
      ball.x = paddle.x + paddle.width + ball.radius;
      ball.vx = Math.min(7, Math.abs(ball.vx) + .16);
      ball.vy = hit * 4.1;
    }
    if (ball.vx > 0 && ball.x + ball.radius >= rightPaddle.x && ball.x - ball.radius <= rightPaddle.x + rightPaddle.width && ball.y >= rightPaddle.y - ball.radius && ball.y <= rightPaddle.y + rightPaddle.height + ball.radius) {
      const hit = (ball.y - (rightPaddle.y + rightPaddle.height / 2)) / (rightPaddle.height / 2);
      ball.x = rightPaddle.x - ball.radius;
      ball.vx = -Math.min(7, Math.abs(ball.vx) + .16);
      ball.vy = hit * 4.1;
    }
    if (ball.x < -ball.radius) scorePongPoint("right");
    else if (ball.x > canvas.width + ball.radius) scorePongPoint("left");
  }

  function drawRicochet() {
    drawBase();
    const brickColors = [color("--snake", "#abb38a"), color("--accent", "#a5ad82"), color("--accent-dark", "#727b56")];
    bricks.forEach((brick) => {
      ctx.fillStyle = brickColors[brick.colorIndex];
      ctx.globalAlpha = .78;
      roundedRect(brick.x, brick.y, brick.width, brick.height, 4, true);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(255,255,255,.12)";
      ctx.fillRect(brick.x + 7, brick.y + 4, brick.width - 14, 1);
    });
    ctx.fillStyle = color("--snake", "#abb38a");
    roundedRect(arkPaddle.x - arkPaddle.width / 2, arkPaddle.y, arkPaddle.width, arkPaddle.height, 6, true);
    ctx.fillStyle = color("--food", "#b7785f");
    ctx.beginPath(); ctx.arc(arkBall.x, arkBall.y, arkBall.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.32)";
    ctx.beginPath(); ctx.arc(arkBall.x - 2, arkBall.y - 2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = color("--quiet", "#5d6057");
    ctx.font = '10px "DM Mono", monospace';
    ctx.textAlign = "center";
    ctx.fillText(`${bricks.length} БЛОКОВ ОСТАЛОСЬ`, canvas.width / 2, 43);
  }

  function updateRicochet(dt) {
    const factor = speedFactor();
    arkBall.x += arkBall.vx * factor * dt;
    arkBall.y += arkBall.vy * factor * dt;
    if (arkBall.x - arkBall.radius < 0 || arkBall.x + arkBall.radius > canvas.width) arkBall.vx *= -1;
    if (arkBall.y - arkBall.radius < 0) arkBall.vy = Math.abs(arkBall.vy);

    if (arkBall.vy > 0 && arkBall.y + arkBall.radius >= arkPaddle.y && arkBall.y - arkBall.radius <= arkPaddle.y + arkPaddle.height && Math.abs(arkBall.x - arkPaddle.x) <= arkPaddle.width / 2 + arkBall.radius) {
      const hit = (arkBall.x - arkPaddle.x) / (arkPaddle.width / 2);
      arkBall.vx = hit * 4.7;
      arkBall.vy = -Math.max(3, Math.sqrt(29 - arkBall.vx * arkBall.vx));
    }

    for (let i = bricks.length - 1; i >= 0; i--) {
      const brick = bricks[i];
      if (arkBall.x + arkBall.radius > brick.x && arkBall.x - arkBall.radius < brick.x + brick.width && arkBall.y + arkBall.radius > brick.y && arkBall.y - arkBall.radius < brick.y + brick.height) {
        bricks.splice(i, 1);
        arkBall.vy *= -1;
        setScore(score + 10);
        if (!bricks.length) endCurrentGame("Поле очищено!");
        break;
      }
    }
    if (arkBall.y - arkBall.radius > canvas.height) endCurrentGame("Мяч потерян");
  }

  function drawCurrentGame() {
    if (currentGame === "flappy") drawFlappy();
    else if (currentGame === "ricochet") drawRicochet();
    else if (currentGame === "pong") drawPong();
  }

  function frame(timestamp) {
    if (gameState !== "playing") return;
    const dt = previousFrame ? Math.min((timestamp - previousFrame) / 16.67, 2) : 1;
    previousFrame = timestamp;
    if (currentGame === "flappy") updateFlappy(dt);
    else if (currentGame === "ricochet") updateRicochet(dt);
    else if (currentGame === "pong") updatePong(dt);
    drawCurrentGame();
    if (gameState === "playing") animationId = requestAnimationFrame(frame);
  }

  window.pauseArcadeForSettings = () => {
    settingsPausedGame = currentGame !== "snake" && gameState === "playing";
    if (!settingsPausedGame) return;
    heldKeys.clear();
    cancelAnimationFrame(animationId);
    setStatus("НАСТРОЙКИ");
  };

  window.resumeArcadeAfterSettings = () => {
    if (!settingsPausedGame || gameState !== "playing") return;
    settingsPausedGame = false;
    previousFrame = 0;
    setStatus("ИГРА ИДЁТ", true);
    animationId = requestAnimationFrame(frame);
  };

  function flap() {
    if (gameState === "ready") startCurrentGame();
    if (gameState !== "playing" || currentGame !== "flappy") return;
    bird.velocity = -6.4;
    drawFlappy();
  }

  function onKeyDown(event) {
    if (document.getElementById("settingsDialog").open || currentGame === "snake") return;
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
    if (key === "r") { restartCurrentGame(); return; }
    if (key === "p") {
      if (gameState === "playing") pauseCurrentGame();
      else if (gameState === "paused") startCurrentGame();
      return;
    }
    if (currentGame === "flappy" && [" ", "arrowup", "w"].includes(key)) {
      if (gameState === "over") return;
      flap();
    } else if (currentGame === "flappy" && key === "enter" && gameState !== "playing") {
      startCurrentGame();
    } else if (currentGame === "pong") {
      if ((key === " " || key === "enter") && gameState !== "playing") startCurrentGame();
      if (gameState === "playing" && ["w", "s"].includes(key)) heldKeys.add(key);
      if (gameState === "playing" && pongMode === "bot" && key === "arrowup") heldKeys.add("w");
      if (gameState === "playing" && pongMode === "bot" && key === "arrowdown") heldKeys.add("s");
      if (gameState === "playing" && pongMode === "two" && ["arrowup", "arrowdown"].includes(key)) heldKeys.add(key);
    } else if (currentGame === "ricochet") {
      if ((key === " " || key === "enter") && gameState !== "playing") startCurrentGame();
      if (["arrowleft", "a"].includes(key)) moveArkPaddle(-1);
      if (["arrowright", "d"].includes(key)) moveArkPaddle(1);
    }
  }

  function onKeyUp(event) {
    const key = event.key.toLowerCase();
    heldKeys.delete(key);
    if (currentGame === "pong" && pongMode === "bot" && key === "arrowup") heldKeys.delete("w");
    if (currentGame === "pong" && pongMode === "bot" && key === "arrowdown") heldKeys.delete("s");
  }

  document.querySelectorAll(".mode-option").forEach((button) => {
    button.addEventListener("click", () => {
      pongMode = button.dataset.mode;
      localStorage.setItem("quiet-pong-mode", pongMode);
      document.querySelectorAll(".mode-option").forEach((option) => {
        const selected = option === button;
        option.classList.toggle("selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      if (currentGame === "pong") {
        updateInterface("pong");
        restartCurrentGame();
      }
    });
  });

  tabs.forEach((tab) => tab.addEventListener("click", () => switchGame(tab.dataset.game)));
  document.getElementById("startButton").addEventListener("click", startCurrentGame);
  document.getElementById("restartButton").addEventListener("click", restartCurrentGame);
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", () => heldKeys.clear());
  canvas.addEventListener("click", (event) => {
    if (event.target !== canvas) return;
    if (currentGame === "flappy") flap();
    else if (currentGame === "ricochet" && gameState !== "playing") startCurrentGame();
  });
  function movePaddleToPointer(event) {
    if (currentGame !== "ricochet" || !arkPaddle || gameState !== "playing") return;
    const bounds = canvas.getBoundingClientRect();
    arkPaddle.x = Math.max(arkPaddle.width / 2, Math.min(canvas.width - arkPaddle.width / 2, (event.clientX - bounds.left) * canvas.width / bounds.width));
  }
  canvas.addEventListener("mousemove", movePaddleToPointer);
  canvas.addEventListener("pointermove", movePaddleToPointer);
  window.addEventListener("gamepalettechange", drawCurrentGame);

  updateInterface("snake");
  const launchSpeed = launchParams.get("speed");
  if (["slow", "normal", "fast"].includes(launchSpeed)) window.snakeArcade.setSpeed(launchSpeed);
  const requestedGame = launchParams.get("game");
  if (["snake", "flappy", "ricochet", "pong"].includes(requestedGame)) {
    if (requestedGame === "snake" && ["0", "1"].includes(launchParams.get("wrap"))) window.snakeArcade.setWrap(launchParams.get("wrap") === "1");
    switchGame(requestedGame);
  }
})();
