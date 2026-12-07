/*
 * Tihiy Khod — shared sound effects.
 * Procedural WebAudio, no assets. Nothing is downloaded; no visual changes.
 * Browsers require a user gesture before audio can start: we lazily create
 * the AudioContext and resume it on the first pointer/keyboard interaction.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "tihiy-khod-sound-muted";
  var ctx = null;
  var master = null;
  var muted = false;
  try { muted = localStorage.getItem(STORAGE_KEY) === "1"; } catch (e) {}

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }

  function resume() {
    var c = ensure();
    if (c && c.state === "suspended") { try { c.resume(); } catch (e) {} }
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted) return;
    var c = ensure();
    if (!c || !master) return;
    try {
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var g = c.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) { try { osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur); } catch (e) {} }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, gain || 0.5), t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(master);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  function noise(dur, gain, freq) {
    if (muted) return;
    var c = ensure();
    if (!c || !master) return;
    try {
      var t0 = c.currentTime;
      var frames = Math.max(1, Math.floor(c.sampleRate * dur));
      var buf = c.createBuffer(1, frames, c.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
      var src = c.createBufferSource();
      src.buffer = buf;
      var filt = c.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = freq || 1200;
      var g = c.createGain();
      g.gain.setValueAtTime(Math.max(0.0001, gain || 0.3), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt); filt.connect(g); g.connect(master);
      src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  var sounds = {
    click:   function () { tone(880, 0.05, "square", 0.28); },
    tap:     function () { tone(660, 0.06, "sine", 0.3); },
    hover:   function () { tone(1200, 0.03, "sine", 0.10); },
    start:   function () { tone(440, 0.07, "square", 0.25); tone(660, 0.09, "square", 0.25, null, 0.07); },
    restart: function () { tone(520, 0.09, "sine", 0.28, 300); },
    hit:     function () { noise(0.07, 0.28, 1600); tone(200, 0.06, "square", 0.20); },
    score:   function () { tone(880, 0.07, "square", 0.30); tone(1320, 0.09, "square", 0.22, null, 0.06); },
    collect: function () { tone(784, 0.07, "sine", 0.28); tone(1047, 0.07, "sine", 0.24, null, 0.06); tone(1319, 0.10, "sine", 0.20, null, 0.12); },
    win:     function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.13, "square", 0.26, null, i * 0.09); }); },
    lose:    function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.15, "sawtooth", 0.22, null, i * 0.10); }); noise(0.25, 0.12, 400); },
    complete:function () { tone(659, 0.12, "sine", 0.28); tone(880, 0.18, "sine", 0.24, null, 0.11); },
    toggle:  function () { tone(1000, 0.04, "square", 0.20); },
    flap:    function () { noise(0.09, 0.22, 900); },
    move:    function () { tone(300, 0.05, "square", 0.18); }
  };

  var api = {
    play: function (name) { resume(); if (muted) return; (sounds[name] || sounds.click)(); },
    mute: function (v) { muted = !!v; try { localStorage.setItem(STORAGE_KEY, muted ? "1" : "0"); } catch (e) {} },
    toggleMuted: function () { api.mute(!muted); return muted; },
    isMuted: function () { return muted; }
  };
  window.SFX = api;

  var BUTTON_SELECTOR = [
    "button", "[role='button']", "a[href]", "input[type='checkbox']", "input[type='radio']",
    "select", "label", ".game-card", ".project-card", ".open-link", ".hub-link", ".back-link",
    ".theme-option", ".project-link", ".micro-option", ".calories-link", ".top-link", ".random-button"
  ].join(",");
  var CANVAS_SELECTOR = "canvas, .pet, .toy, [data-canvas]";

  function targetOf(el) { return el && el.nodeType === 1 ? el : (el && el.parentElement); }

  document.addEventListener("pointerdown", function (event) {
    resume();
    var t = targetOf(event.target);
    if (!t) return;
    if (t.closest(CANVAS_SELECTOR)) { api.play("tap"); return; }
    var btn = t.closest(BUTTON_SELECTOR);
    if (btn) api.play("click");
  }, true);

  document.addEventListener("keydown", function (event) {
    resume();
    if (event.repeat) return;
    if (event.key === " " || event.key === "Enter") {
      var t = targetOf(document.activeElement);
      if (t && t.closest(BUTTON_SELECTOR)) api.play("click");
    }
  }, true);

  function showMuteToast(isMuted) {
    try {
      if (!document.body) return;
      var el = document.getElementById("fx-mute-toast");
      if (!el) {
        el = document.createElement("div");
        el.id = "fx-mute-toast";
        el.setAttribute("role", "status");
        el.setAttribute("aria-live", "polite");
        el.style.cssText = "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;font:600 12px/1.2 system-ui,-apple-system,Segoe UI,sans-serif;color:#111310;background:#e9e8df;padding:8px 14px;border-radius:999px;box-shadow:0 4px 18px rgba(0,0,0,.35);opacity:0;transition:opacity .18s ease;pointer-events:none";
        document.body.appendChild(el);
      }
      el.textContent = isMuted ? "Звук выключен · M" : "Звук включён · M";
      el.style.opacity = "1";
      clearTimeout(showMuteToast.timer);
      showMuteToast.timer = setTimeout(function () { el.style.opacity = "0"; }, 1400);
    } catch (e) {}
  }

  // global mute toggle on "M", persisted; brief on-screen confirmation only
  document.addEventListener("keydown", function (event) {
    var k = (event.key || "").toLowerCase();
    if (k !== "m" || event.repeat) return;
    var tag = (document.activeElement && document.activeElement.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || (document.activeElement && document.activeElement.isContentEditable)) return;
    api.toggleMuted();
    showMuteToast(muted);
  }, true);

  // keep working on keyboard-only sessions
  document.addEventListener("keydown", resume, true);
})();
