(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const frame = document.getElementById('gameFrame');
  const overlay = document.getElementById('overlay');
  const title = document.getElementById('overlayTitle');
  const copy = document.getElementById('overlayCopy');
  const kicker = document.getElementById('overlayKicker');
  const hint = document.getElementById('overlayHint');
  const resultStats = document.getElementById('resultStats');
  const startButton = document.getElementById('startButton');
  const startText = document.getElementById('startText');
  const statusText = document.getElementById('statusText');
  const liveDot = document.getElementById('liveDot');
  const timeValue = document.getElementById('timeValue');
  const timeFill = document.getElementById('timeFill');
  const scoreValue = document.getElementById('scoreValue');
  const bestValue = document.getElementById('bestValue');
  const comboValue = document.getElementById('comboValue');
  const livesValue = document.getElementById('livesValue');
  const giftValue = document.getElementById('resultGifts');
  const resultScore = document.getElementById('resultScore');
  const resultCombo = document.getElementById('resultCombo');
  const toast = document.getElementById('toast');

  const DURATION = 45;
  const TAU = Math.PI * 2;
  const gifts = [];
  const particles = [];
  const snow = [];
  const floaters = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let lastFrame = performance.now();
  let spawnClock = 0;
  let elapsed = 0;
  let score = 0;
  let combo = 0;
  let bestCombo = 0;
  let giftsCaught = 0;
  let lives = 3;
  let bestScore = getNumber('quiet-newyear-catch-best');
  let phase = 'ready';
  let playerX = 0.5;
  let steer = 0;
  let pointerDown = false;
  let invulnerable = 0;
  let toastTimer = 0;
  const keys = new Set();

  function getNumber(key) {
    try { return Number(localStorage.getItem(key)) || 0; } catch (_) { return 0; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, String(value)); } catch (_) { /* storage disabled */ }
  }
  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    snow.length = 0;
    for (let i = 0; i < Math.round(width * height / 4200); i++) {
      snow.push({ x: rand(0, width), y: rand(0, height), r: rand(0.7, 2.2), speed: rand(12, 38), drift: rand(-10, 10), phase: rand(0, TAU) });
    }
  }

  function drawBackground(dt, now) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#111827');
    sky.addColorStop(0.56, '#263746');
    sky.addColorStop(1, '#48565a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    const moonGlow = ctx.createRadialGradient(width * 0.79, height * 0.18, 1, width * 0.79, height * 0.18, height * 0.25);
    moonGlow.addColorStop(0, 'rgba(255,232,185,.24)');
    moonGlow.addColorStop(1, 'rgba(255,232,185,0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, width, height * 0.5);
    ctx.fillStyle = '#f1e5c4';
    ctx.beginPath();
    ctx.arc(width * 0.79, height * 0.18, Math.max(9, height * 0.022), 0, TAU);
    ctx.fill();

    for (const star of stars) {
      const alpha = 0.28 + 0.45 * (0.5 + 0.5 * Math.sin(now * 0.0015 + star.phase));
      ctx.fillStyle = `rgba(255,239,205,${alpha})`;
      ctx.fillRect(star.x * width, star.y * height, star.r, star.r);
    }

    drawPineLine(height * 0.64, '#18272b', 0.9, now);
    drawPineLine(height * 0.72, '#24383b', 1.25, now + 350);

    ctx.fillStyle = '#e6e9e3';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.82);
    ctx.quadraticCurveTo(width * 0.26, height * 0.72, width * 0.53, height * 0.83);
    ctx.quadraticCurveTo(width * 0.78, height * 0.94, width, height * 0.78);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f1f0e9';
    ctx.beginPath();
    ctx.moveTo(0, height * 0.9);
    ctx.quadraticCurveTo(width * 0.25, height * 0.84, width * 0.55, height * 0.91);
    ctx.quadraticCurveTo(width * 0.8, height * 0.98, width, height * 0.88);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    for (const flake of snow) {
      flake.y += flake.speed * dt;
      flake.x += (flake.drift + Math.sin(now * 0.0007 + flake.phase) * 8) * dt;
      if (flake.y > height + 4) { flake.y = -4; flake.x = rand(0, width); }
      if (flake.x < -5) flake.x = width + 5;
      if (flake.x > width + 5) flake.x = -5;
      ctx.fillStyle = `rgba(255,255,250,${0.35 + flake.r * 0.18})`;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, TAU);
      ctx.fill();
    }
  }

  const stars = Array.from({ length: 44 }, () => ({ x: Math.random(), y: rand(0.02, 0.52), r: rand(0.7, 1.7), phase: rand(0, TAU) }));
  function drawPineLine(y, color, scale, now) {
    const step = 42 * scale;
    for (let x = -step; x < width + step; x += step) {
      const wobble = Math.sin(x * 0.018 + now * 0.0004) * 5;
      const h = 25 * scale + (Math.sin(x * 0.07) + 1) * 12 * scale;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y + wobble);
      ctx.lineTo(x + step * 0.5, y - h + wobble);
      ctx.lineTo(x + step, y + wobble);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawGift(x, y, radius, color, star = false) {
    ctx.save();
    ctx.translate(x, y);
    if (star) {
      ctx.shadowColor = '#ffe39b';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#f6d47f';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? radius : radius * 0.45;
        const angle = -Math.PI / 2 + i * Math.PI / 5;
        ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    ctx.fillRect(-radius * 0.72, -radius * 0.42, radius * 1.44, radius * 1.1);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ead6a1';
    ctx.fillRect(-radius * 0.13, -radius * 0.42, radius * 0.26, radius * 1.1);
    ctx.fillRect(-radius * 0.72, -radius * 0.08, radius * 1.44, radius * 0.2);
    ctx.fillStyle = color;
    ctx.fillRect(-radius * 0.83, -radius * 0.57, radius * 1.66, radius * 0.22);
    ctx.strokeStyle = '#f2d998';
    ctx.lineWidth = Math.max(1.5, radius * 0.12);
    ctx.beginPath();
    ctx.ellipse(-radius * 0.17, -radius * 0.63, radius * 0.2, radius * 0.1, -0.5, 0, TAU);
    ctx.ellipse(radius * 0.17, -radius * 0.63, radius * 0.2, radius * 0.1, 0.5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawCoal(x, y, radius) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = '#ff714d';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#222323';
    ctx.beginPath();
    ctx.moveTo(-radius, radius * 0.1);
    ctx.lineTo(-radius * 0.58, -radius * 0.67);
    ctx.lineTo(radius * 0.37, -radius * 0.88);
    ctx.lineTo(radius, -radius * 0.02);
    ctx.lineTo(radius * 0.55, radius * 0.75);
    ctx.lineTo(-radius * 0.48, radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#dd7553';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.3, radius * 0.1);
    ctx.lineTo(radius * 0.34, -radius * 0.15);
    ctx.stroke();
    ctx.restore();
  }

  function drawSleigh(x, y, now) {
    const flicker = 0.75 + 0.25 * Math.sin(now * 0.012);
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = '#ffd58b';
    ctx.shadowBlur = 12 * flicker;
    ctx.fillStyle = '#b64e3f';
    ctx.beginPath();
    ctx.moveTo(-31, -8);
    ctx.lineTo(28, -8);
    ctx.lineTo(24, 10);
    ctx.quadraticCurveTo(0, 20, -25, 10);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#e7ca83';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-35, 18);
    ctx.quadraticCurveTo(-3, 29, 32, 17);
    ctx.quadraticCurveTo(39, 15, 41, 22);
    ctx.stroke();
    ctx.fillStyle = '#d1ae6e';
    ctx.fillRect(-24, -14, 6, 8);
    ctx.fillRect(-8, -14, 6, 8);
    ctx.fillRect(9, -14, 6, 8);
    ctx.restore();
  }

  function drawScene(dt, now) {
    drawBackground(dt, now);
    for (const item of gifts) {
      if (item.type === 'coal') drawCoal(item.x, item.y, item.r);
      else drawGift(item.x, item.y, item.r, item.color, item.type === 'star');
    }
    for (const p of particles) {
      const alpha = clamp(1 - p.age / p.life, 0, 1);
      ctx.fillStyle = `rgba(${p.color},${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * alpha, 0, TAU);
      ctx.fill();
    }
    for (const f of floaters) {
      ctx.globalAlpha = clamp(1 - f.age / 0.75, 0, 1);
      ctx.fillStyle = f.color;
      ctx.font = '700 15px Manrope, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - f.age * 28);
    }
    ctx.globalAlpha = 1;
    if (phase === 'playing') {
      const px = playerX * width;
      const py = height * 0.85;
      if (invulnerable <= 0 || Math.floor(now / 90) % 2 === 0) drawSleigh(px, py, now);
    } else {
      drawSleigh(playerX * width, height * 0.85, now);
    }
  }

  function spawnItem() {
    const progress = elapsed / DURATION;
    const kind = Math.random() < 0.14 ? 'coal' : (Math.random() < 0.09 ? 'star' : 'gift');
    gifts.push({
      x: rand(24, width - 24),
      y: -26,
      r: kind === 'star' ? 13 : rand(13, 17),
      speed: rand(110, 165) + progress * 115,
      drift: rand(-22, 22),
      phase: rand(0, TAU),
      type: kind,
      color: ['#c64f43', '#39745c', '#9c6c9a', '#c49243'][Math.floor(Math.random() * 4)],
    });
  }

  function updateGame(dt, now) {
    for (let i = gifts.length - 1; i >= 0; i--) {
      const item = gifts[i];
      item.y += item.speed * dt;
      item.x += Math.sin(now * 0.002 + item.phase) * item.drift * dt;
      if (item.y > height + 30) gifts.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 35 * dt;
      if (p.age >= p.life) particles.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].age += dt;
      if (floaters[i].age >= 0.75) floaters.splice(i, 1);
    }
    if (phase !== 'playing') return;

    elapsed += dt;
    invulnerable = Math.max(0, invulnerable - dt);
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    playerX += ((right ? 1 : 0) - (left ? 1 : 0) + steer) * dt * 0.72;
    playerX = clamp(playerX, 0.08, 0.92);

    spawnClock -= dt;
    if (spawnClock <= 0) {
      spawnItem();
      spawnClock = Math.max(0.27, 0.72 - (elapsed / DURATION) * 0.3);
    }

    const px = playerX * width;
    const py = height * 0.85;
    const hitRadiusX = width < 500 ? 31 : 38;
    for (let i = gifts.length - 1; i >= 0; i--) {
      const item = gifts[i];
      if (Math.abs(item.y - (py - 3)) < item.r + 15 && Math.abs(item.x - px) < item.r + hitRadiusX) {
        gifts.splice(i, 1);
        if (item.type === 'coal') {
          if (invulnerable <= 0) {
            lives -= 1;
            combo = 0;
            invulnerable = 1.25;
            burst(item.x, item.y, '220,105,73', 8);
            showToast('УГОЛЁК! — ЖИЗНЬ ПОТЕРЯНА');
            if (lives <= 0) { endGame(); return; }
          }
        } else {
          combo += 1;
          giftsCaught += 1;
          bestCombo = Math.max(bestCombo, combo);
          const points = item.type === 'star' ? 25 + Math.min(combo, 10) : 10 + Math.min(combo, 10) * 2;
          score += points;
          floaters.push({ x: item.x, y: item.y, text: item.type === 'star' ? `★ +${points}` : `+${points}`, age: 0, color: item.type === 'star' ? '#f3d37e' : '#f3eee0' });
          burst(item.x, item.y, item.type === 'star' ? '243,211,126' : '226,204,154', 10);
          if (combo > 0 && combo % 5 === 0) showToast(`ПРАЗДНИЧНАЯ СЕРИЯ ×${combo}!`);
        }
      }
    }
    if (elapsed >= DURATION) endGame();
    updateHud();
  }

  function burst(x, y, color, amount) {
    for (let i = 0; i < amount; i++) {
      const angle = rand(0, TAU);
      const speed = rand(28, 95);
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: rand(1.5, 3.5), age: 0, life: rand(0.35, 0.8), color });
    }
  }

  function formatTime(value) {
    const seconds = Math.max(0, Math.ceil(value));
    return `0:${String(seconds).padStart(2, '0')}`;
  }

  function updateHud() {
    timeValue.textContent = formatTime(DURATION - elapsed);
    timeFill.style.width = `${clamp((1 - elapsed / DURATION) * 100, 0, 100)}%`;
    scoreValue.textContent = score;
    bestValue.textContent = Math.max(bestScore, score);
    comboValue.textContent = `×${combo}`;
    livesValue.textContent = `${'♥ '.repeat(Math.max(0, lives)).trim()}${lives < 3 ? ` ${'· '.repeat(3 - lives)}` : ''}`;
  }

  function startGame() {
    phase = 'playing';
    elapsed = 0;
    score = 0;
    combo = 0;
    bestCombo = 0;
    giftsCaught = 0;
    lives = 3;
    invulnerable = 0;
    spawnClock = 0.4;
    gifts.length = 0;
    particles.length = 0;
    floaters.length = 0;
    playerX = 0.5;
    resultStats.hidden = true;
    overlay.classList.add('hidden');
    statusText.textContent = 'ПРАЗДНИК НАЧАЛСЯ';
    liveDot.classList.add('live');
    updateHud();
  }

  function pauseGame() {
    if (phase !== 'playing') return;
    phase = 'paused';
    showOverlay('paused');
  }

  function resumeGame() {
    if (phase !== 'paused') return;
    phase = 'playing';
    overlay.classList.add('hidden');
  }

  function endGame() {
    phase = 'over';
    liveDot.classList.remove('live');
    statusText.textContent = 'ПРАЗДНИК УДАЛСЯ';
    if (score > bestScore) {
      bestScore = score;
      save('quiet-newyear-catch-best', bestScore);
    }
    resultScore.textContent = score;
    giftValue.textContent = giftsCaught;
    resultCombo.textContent = `×${bestCombo}`;
    resultStats.hidden = false;
    kicker.textContent = 'ИТОГ НОВОГОДНЕЙ СМЕНЫ';
    title.textContent = score >= 300 ? 'Вот это праздник!' : (score >= 120 ? 'Подарки доставлены.' : 'Сани разгонятся в следующий раз.');
    copy.textContent = `Поймано подарков: ${giftsCaught}. Осталось жизней: ${lives}.`;
    startText.textContent = 'Ещё один заезд';
    hint.textContent = 'ENTER — ИГРАТЬ СНОВА';
    overlay.classList.remove('hidden');
    updateHud();
  }

  function showOverlay(kind) {
    overlay.classList.remove('hidden');
    resultStats.hidden = true;
    if (kind === 'paused') {
      kicker.textContent = 'ТИШИНА НА СНЕЖНОЙ ДОРОГЕ';
      title.textContent = 'Небольшая пауза.';
      copy.textContent = 'Подарки подождут. Продолжай, когда будешь готов.';
      startText.textContent = 'Продолжить';
      hint.textContent = 'SPACE ИЛИ ENTER — ПРОДОЛЖИТЬ';
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 1200);
  }

  function frameLoop(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.04);
    lastFrame = now;
    updateGame(dt, now);
    drawScene(dt, now);
    requestAnimationFrame(frameLoop);
  }

  startButton.addEventListener('click', () => {
    if (phase === 'paused') resumeGame();
    else startGame();
  });

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    keys.add(event.code);
    if ((event.code === 'Enter' || event.code === 'Space') && phase !== 'playing') {
      if (phase === 'paused') resumeGame();
      else startGame();
    } else if (event.code === 'Space' && phase === 'playing') pauseGame();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

  canvas.addEventListener('pointerdown', (event) => { pointerDown = true; canvas.setPointerCapture(event.pointerId); movePlayerToPointer(event); });
  canvas.addEventListener('pointermove', (event) => { if (pointerDown || event.pointerType === 'touch') movePlayerToPointer(event); });
  canvas.addEventListener('pointerup', () => { pointerDown = false; });
  canvas.addEventListener('pointercancel', () => { pointerDown = false; });
  function movePlayerToPointer(event) {
    const rect = canvas.getBoundingClientRect();
    playerX = clamp((event.clientX - rect.left) / rect.width, 0.08, 0.92);
  }

  document.querySelectorAll('[data-steer]').forEach((button) => {
    const direction = Number(button.dataset.steer);
    const stop = () => { if (steer === direction) steer = 0; button.classList.remove('pressed'); };
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); steer = direction; button.classList.add('pressed'); button.setPointerCapture(event.pointerId); });
    button.addEventListener('pointerup', stop);
    button.addEventListener('pointercancel', stop);
    button.addEventListener('lostpointercapture', stop);
  });

  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(frame);
  else window.addEventListener('resize', resize);
  resize();
  updateHud();
  requestAnimationFrame(frameLoop);
})();
