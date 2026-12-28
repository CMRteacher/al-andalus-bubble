/* ==========================================================================
   Al-Ándalus Bubble — Ranking por Sala (Online Reto) + Enlaces Compartibles
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});
  const STORAGE_KEY = "alandalus_bubble_rankings_v1";

  function loadAll() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveAll(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      // Sin almacenamiento disponible
    }
  }

  function normalizeRoom(code) {
    const clean = String(code || "AND3A").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    return clean || "AND3A";
  }

  const Ranking = {
    normalizeRoom,

    addScore(roomCode, entry) {
      const room = normalizeRoom(roomCode);
      const all = loadAll();
      const list = Array.isArray(all[room]) ? all[room] : [];
      list.push({
        name: String(entry.name || "Explorador/a").slice(0, 16),
        score: Number(entry.score) || 0,
        accuracy: Number(entry.accuracy) || 0,
        streak: Number(entry.streak) || 0,
        grade: entry.grade || 3,
        subject: entry.subject || "matematicas",
        date: new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" })
      });
      list.sort((a, b) => b.score - a.score || b.accuracy - a.accuracy);
      all[room] = list.slice(0, 20);
      saveAll(all);
      return all[room];
    },

    getRoomScores(roomCode) {
      const room = normalizeRoom(roomCode);
      const all = loadAll();
      return Array.isArray(all[room]) ? all[room] : [];
    },

    clearRoom(roomCode) {
      const room = normalizeRoom(roomCode);
      const all = loadAll();
      delete all[room];
      saveAll(all);
    },

    buildShareUrl(params) {
      const url = new URL(global.location.href);
      url.searchParams.set("mode", "online");
      url.searchParams.set("room", normalizeRoom(params.room));
      url.searchParams.set("grade", String(params.grade));
      url.searchParams.set("subject", String(params.subject));
      url.searchParams.set("time", String(params.time));
      return url.toString();
    },

    parseUrlParams() {
      try {
        const sp = new URLSearchParams(global.location.search);
        return {
          mode: sp.get("mode"),
          room: sp.get("room"),
          grade: sp.get("grade") ? Number(sp.get("grade")) : null,
          subject: sp.get("subject"),
          time: sp.get("time") ? Number(sp.get("time")) : null
        };
      } catch (_) {
        return {};
      }
    }
  };

  AlAndalus.Ranking = Ranking;
})(window);
