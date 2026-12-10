(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const boardFrame = document.getElementById('boardFrame');
  const overlay = document.getElementById('gameOverlay');
  const overlayKicker = document.getElementById('overlayKicker');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayText = document.getElementById('overlayText');
  const overlayHint = document.getElementById('overlayHint');
  const resultGrid = document.getElementById('resultGrid');
  const resultScore = document.getElementById('resultScore');
  const resultCaught = document.getElementById('resultCaught');
  const resultCombo = document.getElementById('resultCombo');
  const startButton = document.getElementById('startButton');
  const startButtonText = document.getElementById('startButtonText');
  const statusText = document.getElementById('gameStatus');
  const liveIndicator = document.getElementById('liveIndicator');
  const timeValue = document.getElementById('timeValue');
  const timeFill = document.getElementById('timeFill');
  const scoreValue = document.getElementById('scoreValue');
  const comboValue = document.getElementById('comboValue');
  const bestValue = document.getElementById('bestValue');
  const caughtValue = document.getElementById('caughtValue');
  const jarGlass = document.querySelector('.jar-glass');
  const jarLights = document.getElementById('jarLights');
  const jarCountEl = document.getElementById('jarCount');
  const levelToast = document.getElementById('levelToast');
  const soundToggle = document.getElementById('soundToggle');

  const TAU = Math.PI * 2;
  const DURATION = 60;
  const JAR_LIMIT = 16;
  const COLORS = [
    [201, 211, 160], // светлый оливковый
    [216, 196, 143], // тёплый
    [174, 201, 179], // шалфей
  ];

  let W = 0;
  let H = 0;
  let dpr = 1;
  let stars = [];
  let dust = [];
  let blades = [];
  let fireflies = [];
  let particles = [];
  let floaters = [];
  let ripples = [];
  let toastTimer = 0;
  let lastFrame = performance.now();

  const pointer = { x: 0, y: 0, inside: false, touchedAt: 0 };
  const state = {
    phase: 'idle',
    time: DURATION,
    score: 0,
    streak: 0,
    bestCombo: 0,
    caught: 0,
    level: 1,
    spawnTimer: 0,
    lastCatch: 0,
    best: readNumber('quiet-fireflies-best'),
  };

  let soundOn = readSetting('quiet-fireflies-sound');
  if (soundOn === null) soundOn = true;
  let audio = null;
  let master = null;

  function readNumber(key) {
    try { return Number(localStorage.getItem(key)) || 0; } catch (_) { return 0; }
  }

  function readSetting(key) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? null : value === '1';
    } catch (_) { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch (_) { /* приватный режим */ }
  }

  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const rgba = (color, alpha) => `rgba(${color[0]},${color[1]},${color[2]},${alpha})`;

  // ---------- сцена ----------

  function buildScene() {
    stars = [];
    const starCount = Math.round(clamp((W * H) / 5200, 26, 90));
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: rand(0, W),
        y: rand(0, H * 0.86),
        r: rand(0.4, 1.25),
        phase: rand(0, TAU),
        speed: rand(0.4, 1.5),
      });
    }

    dust = [];
    for (let i = 0; i < 22; i++) {
      dust.push({
        x: rand(0, W),
        y: rand(0, H),
        r: rand(0.4, 1.1),
        vx: rand(-3, 3),
        vy: rand(-2, 2),
        phase: rand(0, TAU),
      });
    }

    blades = [];
    const bladeCount = Math.round(W / 12);
    for (let i = 0; i < bladeCount; i++) {
      blades.push({
        x: (i / bladeCount) * W + rand(-4, 4),
        h: rand(10, 32),
        phase: rand(0, TAU),
        tone: rand(0, 1),
      });
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    W = rect.width;
    H = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildScene();
  }

  function drawBackdrop(t) {
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
    glow.addColorStop(0, 'rgba(69,77,52,0.24)');
    glow.addColorStop(0.48, 'rgba(34,41,30,0.13)');
    glow.addColorStop(1, 'rgba(12,14,11,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    for (const s of stars) {
      const a = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(222,228,196,${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, TAU);
      ctx.fill();
    }

    for (const d of dust) {
      d.x += d.vx * 0.016;
      d.y += d.vy * 0.016;
      if (d.x < -5) d.x = W + 5;
      if (d.x > W + 5) d.x = -5;
      if (d.y < -5) d.y = H + 5;
      if (d.y > H + 5) d.y = -5;
      ctx.fillStyle = `rgba(195,205,164,${0.07 + 0.07 * (0.5 + 0.5 * Math.sin(t + d.phase))})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, TAU);
      ctx.fill();
    }
  }

  function drawGrass(t) {
    const layers = [
      { y: H - 10, amp: 8, color: 'rgba(22,27,19,0.94)' },
      { y: H - 3, amp: 5, color: 'rgba(15,19,13,0.96)' },
    ];

    layers.forEach((layer, index) => {
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, layer.y);
      for (let x = 0; x <= W + 20; x += 20) {
        const wave = Math.sin(x * 0.013 + t * 0.24 + index * 1.7) * layer.amp;
        const next = Math.sin((x + 20) * 0.013 + t * 0.24 + index * 1.7) * layer.amp;
        ctx.quadraticCurveTo(x + 10, layer.y + (wave + next) / 2, x + 20, layer.y + next);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = layer.color;
      ctx.fill();
    });

    ctx.lineWidth = 1;
    for (const b of blades) {
      const sway = Math.sin(t * 0.8 + b.phase) * 3.2;
      ctx.strokeStyle = b.tone > 0.5 ? 'rgba(89,101,66,0.5)' : 'rgba(63,75,51,0.55)';
      ctx.beginPath();
      ctx.moveTo(b.x, H);
      ctx.quadraticCurveTo(b.x + sway * 0.4, H - b.h * 0.6, b.x + sway, H - b.h);
      ctx.stroke();
    }
  }

  function drawFireflies(t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of fireflies) {
      const fadeIn = clamp(f.age / 0.28, 0, 1);
      const fadeOut = clamp((f.life - f.age) / 0.6, 0, 1);
      const alpha = Math.min(fadeIn, fadeOut) * (0.78 + 0.22 * Math.sin(t * 4 + f.phase));
      if (alpha <= 0) continue;

      const radius = f.r * (8 + Math.sin(t * 3 + f.phase) * 0.6);
      const gradient = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, radius);
      gradient.addColorStop(0, rgba(f.color, 0.52 * alpha));
      gradient.addColorStop(0.16, rgba(f.color, 0.21 * alpha));
      gradient.addColorStop(0.55, rgba(f.color, 0.045 * alpha));
      gradient.addColorStop(1, rgba(f.color, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(f.x, f.y, radius, 0, TAU);
      ctx.fill();

      ctx.fillStyle = `rgba(244,247,220,${0.94 * alpha})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.62, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    for (const f of fireflies) {
      const alpha = clamp(Math.min(f.age / 0.28, (f.life - f.age) / 0.6), 0, 1);
      if (alpha <= 0) continue;
      ctx.strokeStyle = rgba(f.color, 0.26 * alpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 2.5, 0, TAU);
      ctx.stroke();
    }
  }

  function drawEffects() {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of particles) {
      const alpha = clamp(1 - p.age / p.life, 0, 1);
      ctx.fillStyle = rgba(p.color, alpha * 0.85);
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.3, p.size * alpha), 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    for (const r of ripples) {
      const progress = clamp(r.age / r.life, 0, 1);
      const alpha = (1 - progress) * 0.42;
      ctx.strokeStyle = rgba(r.color, alpha);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r + progress * 32, 0, TAU);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.font = '600 13px Manrope, sans-serif';
    for (const f of floaters) {
      const progress = clamp(f.age / f.life, 0, 1);
      ctx.fillStyle = rgba(f.color, (1 - progress) * 0.95);
      ctx.fillText(f.text, f.x, f.y - progress * 30);
    }
  }

  function drawPointer(now) {
    const visible = pointer.inside || now - pointer.touchedAt < 700;
    if (!visible || state.phase !== 'playing') return;
    ctx.strokeStyle = 'rgba(205,214,177,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 14, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = 'rgba(205,214,177,0.4)';
    ctx.beginPath();
    ctx.arc(pointer.x, pointer.y, 1.5, 0, TAU);
    ctx.fill();
  }

  function drawVignette() {
    const vignette = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.22, W / 2, H / 2, Math.max(W, H) * 0.74);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(5,7,5,0.42)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }

  function render(t, now) {
    if (!W || !H) return;
    ctx.clearRect(0, 0, W, H);
    drawBackdrop(t);
    drawGrass(t);
    drawFireflies(t);
    drawEffects();
    drawPointer(now);
    drawVignette();
  }

  // ---------- логика игры ----------

  function spawnInterval() {
    const elapsed = 1 - state.time / DURATION;
    return Math.max(0.42, 1.05 - elapsed * 0.55 - (state.level - 1) * 0.04);
  }

  function maxAlive() {
    return Math.min(8, 4 + Math.floor((DURATION - state.time) / 18));
  }

  function spawnFirefly() {
    const side = Math.min(58, W * 0.1);
    const top = Math.max(46, H * 0.13);
    const bottom = H - 40;
    fireflies.push({
      x: rand(side, Math.max(side + 10, W - side)),
      y: rand(top, Math.max(top + 10, bottom)),
      vx: rand(-13, 13),
      vy: rand(-9, 9),
      r: rand(4, 6.4),
      age: 0,
      life: Math.max(1.6, rand(2.5, 3.6) - (state.level - 1) * 0.12),
      phase: rand(0, TAU),
      wobble: rand(5, 14),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
  }

  function addRipple(x, y, color, r) {
    ripples.push({ x, y, color, r: r || 3, age: 0, life: 0.55 });
  }

  function update(dt, t, now) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].age += dt;
      if (ripples[i].age >= ripples[i].life) ripples.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 8 * dt;
      if (p.age >= p.life) particles.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].age += dt;
      if (floaters[i].age >= floaters[i].life) floaters.splice(i, 1);
    }

    if (state.phase !== 'playing') return;

    state.time -= dt;
    if (state.time <= 0) {
      state.time = 0;
      updateHud();
      endGame();
      return;
    }

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      if (fireflies.length < maxAlive()) spawnFirefly();
      state.spawnTimer = spawnInterval();
    }

    for (let i = fireflies.length - 1; i >= 0; i--) {
      const f = fireflies[i];
      f.age += dt;
      f.x += (f.vx + Math.sin(t * 1.4 + f.phase) * f.wobble) * dt;
      f.y += (f.vy + Math.cos(t * 1.1 + f.phase) * f.wobble * 0.45) * dt;

      if (f.x < 18) { f.x = 18; f.vx = Math.abs(f.vx); }
      if (f.x > W - 18) { f.x = W - 18; f.vx = -Math.abs(f.vx); }
      if (f.y < 34) { f.y = 34; f.vy = Math.abs(f.vy); }
      if (f.y > H - 30) { f.y = H - 30; f.vy = -Math.abs(f.vy); }

      if (f.age >= f.life) {
        addRipple(f.x, f.y, f.color, f.r);
        if (state.streak > 0) {
          state.streak = 0;
          updateHud();
        }
        fireflies.splice(i, 1);
      }
    }

    if (state.streak > 0 && now - state.lastCatch > 3200) {
      state.streak = 0;
      updateHud();
    }

    const level = Math.floor(state.score / 250) + 1;
    if (level > state.level) {
      state.level = level;
      showToast(`УРОВЕНЬ ${String(level).padStart(2, '0')} · СВЕТ СТАЛ ЧАЩЕ`);
      playLevel();
    }

    updateHud();
  }

  function catchFirefly(index) {
    const f = fireflies[index];
    const gain = 10 + Math.min(state.streak, 9) * 5;
    state.streak += 1;
    state.score += gain;
    state.caught += 1;
    state.bestCombo = Math.max(state.bestCombo, state.streak);
    state.lastCatch = performance.now();

    floaters.push({ x: f.x, y: f.y - 8, text: `+${gain}`, age: 0, life: 0.9, color: f.color });
    addRipple(f.x, f.y, f.color, f.r);
    for (let i = 0; i < 12; i++) {
      const angle = rand(0, TAU);
      const speed = rand(18, 62);
      particles.push({
        x: f.x,
        y: f.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: rand(0.8, 2.1),
        age: 0,
        life: rand(0.35, 0.8),
        color: f.color,
      });
    }

    fireflies.splice(index, 1);
    addJarLight();
    updateHud();
    playCatch(state.streak);
  }

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = pointFromEvent(event);
    pointer.x = p.x;
    pointer.y = p.y;
    if (event.pointerType !== 'touch') pointer.inside = true;
  });

  canvas.addEventListener('pointerenter', () => { pointer.inside = true; });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });

  canvas.addEventListener('pointerdown', (event) => {
    const p = pointFromEvent(event);
    pointer.x = p.x;
    pointer.y = p.y;
    if (event.pointerType === 'touch') pointer.touchedAt = performance.now();
    if (state.phase !== 'playing') return;

    let best = -1;
    let bestDistance = Infinity;
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      const distance = Math.hypot(f.x - p.x, f.y - p.y);
      if (distance < f.r + 17 && distance < bestDistance) {
        best = i;
        bestDistance = distance;
      }
    }

    if (best >= 0) catchFirefly(best);
    else addRipple(p.x, p.y, [150, 160, 125], 2);
  });

  // ---------- интерфейс ----------

  function formatTime(seconds) {
    const total = Math.max(0, Math.ceil(seconds));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
  }

  function updateHud() {
    timeValue.textContent = formatTime(state.time);
    timeFill.style.width = `${clamp((state.time / DURATION) * 100, 0, 100)}%`;
    scoreValue.textContent = state.score;
    comboValue.textContent = `×${Math.max(1, state.streak)}`;
    caughtValue.textContent = state.caught;
    bestValue.textContent = Math.max(state.best, state.score);
  }

  function setStatus(text, playing) {
    statusText.textContent = text;
    liveIndicator.classList.toggle('playing', !!playing);
  }

  function showToast(text) {
    levelToast.textContent = text;
    levelToast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => levelToast.classList.remove('show'), 1700);
  }

  function clearJar() {
    jarLights.replaceChildren();
    jarCountEl.textContent = `0 / ${JAR_LIMIT}`;
    jarGlass.style.setProperty('--jar-glow', '0');
  }

  function addJarLight() {
    const count = jarLights.childElementCount;
    if (count >= JAR_LIMIT) return;
    const light = document.createElement('span');
    light.className = 'jar-light';
    light.style.left = `${rand(6, 36)}px`;
    light.style.bottom = `${rand(6, 40)}px`;
    light.style.animationDelay = `${rand(0, 3.4).toFixed(2)}s`;
    jarLights.appendChild(light);
    const total = count + 1;
    jarCountEl.textContent = `${total} / ${JAR_LIMIT}`;
    jarGlass.style.setProperty('--jar-glow', String(Math.round(total * 1.4)));
  }

  function showOverlay(kind) {
    overlay.classList.remove('hidden');
    resultGrid.hidden = true;

    if (kind === 'idle') {
      overlayKicker.textContent = 'ТИШИНА ПЕРЕД СТАРТОМ';
      overlayTitle.textContent = 'Светляки ждут.';
      overlayText.textContent = 'Нажимай на вспышки. Чем дольше серия — тем ярче свет.';
      startButtonText.textContent = 'Зажечь вечер';
      overlayHint.textContent = 'ENTER — НАЧАТЬ · SPACE — ПАУЗА';
    } else if (kind === 'paused') {
      overlayKicker.textContent = 'НЕБОЛЬШАЯ ПАУЗА';
      overlayTitle.textContent = 'Сад подождёт.';
      overlayText.textContent = 'Время стоит. Возвращайся, когда будешь готов.';
      startButtonText.textContent = 'Продолжить';
      overlayHint.textContent = 'SPACE ИЛИ ENTER — ПРОДОЛЖИТЬ';
    } else {
      const rank = state.score < 250 ? 'Тихий наблюдатель'
        : state.score < 600 ? 'Уверенный свет'
        : state.score < 1000 ? 'Хозяин сада'
        : 'Мастер тишины';
      overlayKicker.textContent = 'ИТОГ ВЕЧЕРА';
      overlayTitle.textContent = rank;
      overlayText.textContent = `Поймано ${state.caught} светляков. Лучшая серия ×${Math.max(1, state.bestCombo)}.`;
      resultScore.textContent = state.score;
      resultCaught.textContent = state.caught;
      resultCombo.textContent = `×${Math.max(1, state.bestCombo)}`;
      resultGrid.hidden = false;
      startButtonText.textContent = 'Ещё один вечер';
      overlayHint.textContent = 'ENTER — ЗАНОВО';
    }
  }

  function hideOverlay() {
    overlay.classList.add('hidden');
  }

  function startGame() {
    state.phase = 'playing';
    state.time = DURATION;
    state.score = 0;
    state.streak = 0;
    state.bestCombo = 0;
    state.caught = 0;
    state.level = 1;
    state.spawnTimer = 0.2;
    state.lastCatch = performance.now();

    fireflies = [];
    particles = [];
    floaters = [];
    ripples = [];
    clearJar();
    hideOverlay();
    setStatus('СВЕТ В САДУ', true);
    updateHud();
    armAudio();
  }

  function pauseGame() {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    setStatus('ПАУЗА', false);
    showOverlay('paused');
  }

  function resumeGame() {
    if (state.phase !== 'paused') return;
    state.phase = 'playing';
    state.lastCatch = performance.now();
    setStatus('СВЕТ В САДУ', true);
    hideOverlay();
    armAudio();
  }

  function endGame() {
    state.phase = 'over';
    for (const f of fireflies) addRipple(f.x, f.y, f.color, f.r);
    fireflies = [];
    if (state.score > state.best) {
      state.best = state.score;
      save('quiet-fireflies-best', String(state.best));
    }
    setStatus('ВЕЧЕР ЗАКОНЧЕН', false);
    updateHud();
    showOverlay('over');
    playEnd();
  }

  startButton.addEventListener('click', () => {
    if (state.phase === 'paused') resumeGame();
    else startGame();
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && state.phase === 'playing') {
      pauseGame();
      return;
    }
    if (event.code !== 'Space' && event.code !== 'Enter') return;
    if (event.target && event.target.closest && event.target.closest('button, a, input')) return;
    event.preventDefault();
    if (state.phase === 'playing') pauseGame();
    else if (state.phase === 'paused') resumeGame();
    else startGame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase === 'playing') pauseGame();
  });

  // ---------- звук ----------

  function syncSoundUi() {
    soundToggle.classList.toggle('enabled', soundOn);
    soundToggle.setAttribute('aria-label', soundOn ? 'Выключить звук' : 'Включить звук');
    soundToggle.title = soundOn ? 'Звук: включён' : 'Звук: выключен';
  }

  function armAudio() {
    if (!soundOn) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audio) {
      audio = new AudioContext();
      master = audio.createGain();
      master.gain.value = 0;
      master.connect(audio.destination);

      const ambience = audio.createGain();
      ambience.gain.value = 0.022;
      ambience.connect(master);
      [110, 164.81, 220].forEach((frequency, index) => {
        const oscillator = audio.createOscillator();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        const gain = audio.createGain();
        gain.gain.value = index === 0 ? 0.5 : 0.16;
        oscillator.connect(gain).connect(ambience);
        oscillator.start();
      });
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    master.gain.setTargetAtTime(0.55, audio.currentTime, 0.25);
  }

  function playTone(frequency, volume, duration, type) {
    if (!soundOn || !audio || !master) return;
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }

  function playCatch(streak) {
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19];
    const semitone = scale[(streak - 1) % scale.length];
    const frequency = 523.25 * Math.pow(2, semitone / 12);
    playTone(frequency, 0.16, 0.46, 'sine');
    playTone(frequency * 2, 0.035, 0.24, 'triangle');
  }

  function playLevel() {
    playTone(392, 0.1, 0.8, 'sine');
    playTone(587.33, 0.08, 0.9, 'sine');
  }

  function playEnd() {
    playTone(329.63, 0.08, 1.1, 'sine');
    playTone(493.88, 0.06, 1.3, 'sine');
  }

  soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    save('quiet-fireflies-sound', soundOn ? '1' : '0');
    syncSoundUi();
    if (soundOn) armAudio();
    else if (audio && master) master.gain.setTargetAtTime(0, audio.currentTime, 0.15);
  });

  // ---------- запуск ----------

  function frame(now) {
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const t = now / 1000;
    update(dt, t, now);
    render(t, now);
    requestAnimationFrame(frame);
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(boardFrame);
  } else {
    window.addEventListener('resize', resize);
  }

  syncSoundUi();
  clearJar();
  updateHud();
  showOverlay('idle');
  resize();
  requestAnimationFrame(frame);
})();
