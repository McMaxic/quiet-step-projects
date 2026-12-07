/* Local progress and a bounded queue of client-reported game events. */
(function () {
  "use strict";
  var KEY = "tihiy-khod.progress";
  var EVENT_KEY = "tihiy-khod.pending-events";
  var state = {};
  var flushing = false;
  try { state = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (_) { state = {}; }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} }
  function readEvents() { try { var q = JSON.parse(localStorage.getItem(EVENT_KEY) || "[]"); return Array.isArray(q) ? q : []; } catch (_) { return []; } }
  function saveEvents(q) { try { localStorage.setItem(EVENT_KEY, JSON.stringify(q.slice(-200))); } catch (_) {} }
  function eventId() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (_) {}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); });
  }

  window.PROGRESS = {
    get: function (k, d) { return k in state ? state[k] : (d === undefined ? null : d); },
    set: function (k, v) { state[k] = v; save(); },
    add: function (k, n) { state[k] = (typeof state[k] === "number" ? state[k] : 0) + (n == null ? 1 : n); save(); },
    list: function (k, v) { var a = state[k] || (state[k] = []); if (v !== undefined && v !== null && a.indexOf(v) < 0) { a.push(v); save(); } return a; },
    all: function () { return JSON.parse(JSON.stringify(state)); },
    clear: function () { state = {}; save(); },
    event: function (type, game, score) {
      if (["game_started", "game_completed", "score_reported"].indexOf(type) < 0) return false;
      if (typeof game !== "string" || !/^[a-z0-9-]{1,48}$/.test(game)) return false;
      if (score !== undefined && (!Number.isInteger(score) || score < 0 || score > 1000000000)) return false;
      var queue = readEvents();
      queue.push({ id: eventId(), type: type, game: game, score: type === "score_reported" ? (score == null ? null : score) : null, at: Date.now() });
      saveEvents(queue);
      return true;
    },
    flushEvents: async function (client) {
      if (flushing || !client) return 0;
      flushing = true;
      var pending = readEvents();
      var keep = [];
      var sent = 0;
      try {
        for (var i = 0; i < pending.length; i++) {
          var item = pending[i];
          if (!item || Date.now() - Number(item.at) > 30 * 24 * 60 * 60 * 1000) continue;
          try {
            var result = await client.rpc("record_player_event", {
              p_client_event_id: item.id,
              p_event_type: item.type,
              p_game_slug: item.game,
              p_score: item.score
            });
            if (result.error) { keep.push.apply(keep, pending.slice(i)); break; } else sent++;
          } catch (_) { keep.push.apply(keep, pending.slice(i)); break; }
        }
        saveEvents(keep);
      } finally { flushing = false; }
      return sent;
    }
  };
})();
