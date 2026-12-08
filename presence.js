/* Presence heartbeat only runs when a Supabase session exists in this browser. */
(function () {
  "use strict";
  var scriptUrl = document.currentScript && document.currentScript.src;
  var rootUrl = scriptUrl ? new URL("./", scriptUrl).href : new URL("./", location.href).href;
  var started = false;
  var client = null;
  var timer = 0;
  function stopHeartbeat() { window.clearInterval(timer); timer = 0; }
  function startHeartbeat() { if (!timer) timer = window.setInterval(beat, 30000); void beat(); }

  function authStorageKey() {
    var config = window.TIHIY_SUPABASE_CONFIG;
    if (!config || !config.url) return null;
    try { return "sb-" + new URL(config.url).hostname.split(".")[0] + "-auth-token"; } catch (_) { return null; }
  }

  function hasSavedSession() {
    try { var key = authStorageKey(); return !!(key && localStorage.getItem(key)); } catch (_) { return false; }
  }

  async function beat() {
    if (!client || document.visibilityState === "hidden") return;
    try {
      var result = await client.auth.getSession();
      if (result.data && result.data.session) await client.rpc("heartbeat_presence");
    } catch (_) { /* Presence is best-effort; gameplay must not depend on it. */ }
  }

  function start() {
    if (started || !hasSavedSession() || !window.TIHIY_SUPABASE_CONFIG) return;
    started = true;
    function initialize() {
      if (!window.supabase || !window.supabase.createClient) return;
      try {
        client = window.supabase.createClient(window.TIHIY_SUPABASE_CONFIG.url, window.TIHIY_SUPABASE_CONFIG.publishableKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" }
        });
        client.auth.onAuthStateChange(function (_event, session) {
          window.setTimeout(function () { if (session) startHeartbeat(); else stopHeartbeat(); }, 0);
        });
        client.auth.getSession().then(function (result) { if (result.data && result.data.session) startHeartbeat(); });
      } catch (_) { started = false; }
    }
    if (window.supabase && window.supabase.createClient) { initialize(); return; }
    var vendor = document.createElement("script");
    vendor.src = new URL("vendor/supabase-js-2.120.0.js", rootUrl).href;
    vendor.onload = initialize;
    vendor.onerror = function () { started = false; };
    document.head.appendChild(vendor);
  }

  start();
  var storageKey = authStorageKey();
  if (storageKey) window.addEventListener("storage", function (event) { if (event.key === storageKey && event.newValue) start(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") void beat(); });
})();
