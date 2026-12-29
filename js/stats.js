/* ==========================================================================
   Al-Ándalus Bubble — Contador real de visitas y descargas offline
   API pública persistente con CORS (countapi.mileshilliard.com)
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});

  const API_BASE = "https://countapi.mileshilliard.com/api/v1";
  const VISITS_KEY = "profeperdia_andalus_bubble_visits";
  const DOWNLOADS_KEY = "profeperdia_andalus_bubble_downloads";
  const CACHE_KEY = "alandalus_bubble_stats_cache_v1";
  const SESSION_VISIT_KEY = "alandalus_bubble_visit_counted_v1";
  const OFFLINE_ZIP_URL = "https://github.com/CMRteacher/al-andalus-bubble/archive/refs/heads/main.zip";

  function loadCache() {
    try {
      const raw = global.localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : { visits: null, downloads: null };
    } catch (_) {
      return { visits: null, downloads: null };
    }
  }

  function saveCache(patch) {
    try {
      const next = Object.assign(loadCache(), patch);
      global.localStorage.setItem(CACHE_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function fmt(num) {
    if (typeof num !== "number" || !isFinite(num)) return "—";
    return num.toLocaleString("es-ES");
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = fmt(val);
  }

  async function callApi(action, key) {
    const url = `${API_BASE}/${action}/${key}?_=${Date.now()}`;
    const res = await fetch(url, { mode: "cors", cache: "no-store" });
    if (res.status === 404 && action === "get") return 0;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const val = Number(data && data.value);
    if (!isFinite(val)) throw new Error("Invalid value");
    return val;
  }

  async function syncVisits() {
    // Cuenta 1 visita real por sesión de navegador (entren desde profeperdia.es, Instagram, enlace directo, móvil o PDI)
    let alreadyCounted = false;
    try {
      alreadyCounted = global.sessionStorage.getItem(SESSION_VISIT_KEY) === "1";
    } catch (_) {}

    const action = alreadyCounted ? "get" : "hit";
    try {
      const value = await callApi(action, VISITS_KEY);
      if (!alreadyCounted) {
        try { global.sessionStorage.setItem(SESSION_VISIT_KEY, "1"); } catch (_) {}
      }
      saveCache({ visits: value });
      setText("statVisitsCount", value);
    } catch (_) {
      const cached = loadCache().visits;
      if (cached !== null) setText("statVisitsCount", cached);
    }
  }

  async function syncDownloads() {
    try {
      const value = await callApi("get", DOWNLOADS_KEY);
      saveCache({ downloads: value });
      setText("statDownloadsCount", value);
    } catch (_) {
      const cached = loadCache().downloads;
      if (cached !== null) setText("statDownloadsCount", cached);
    }
  }

  async function triggerOfflineDownload() {
    const btn = document.getElementById("downloadOfflineBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "⏳ Preparando descarga...";
    }

    try {
      const value = await callApi("hit", DOWNLOADS_KEY);
      saveCache({ downloads: value });
      setText("statDownloadsCount", value);
    } catch (_) {
      // Aunque esté temporalmente bloqueado, permitimos la descarga
    }

    // Dispara la descarga del ZIP completo para jugar 100% offline
    const a = document.createElement("a");
    a.href = OFFLINE_ZIP_URL;
    a.rel = "noopener noreferrer";
    a.target = "_blank";
    a.download = "al-andalus-bubble-offline.zip";
    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(() => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = "<span>⬇️</span><span>Descargar offline</span>";
      }
    }, 1200);
  }

  function initStats() {
    const cache = loadCache();
    if (cache.visits !== null) setText("statVisitsCount", cache.visits);
    if (cache.downloads !== null) setText("statDownloadsCount", cache.downloads);

    const btn = document.getElementById("downloadOfflineBtn");
    if (btn) {
      btn.addEventListener("click", () => {
        if (AlAndalus.Audio) AlAndalus.Audio.playClick();
        triggerOfflineDownload();
      });
    }

    // No incrementa desde nada raro: cuenta cada carga real de página
    syncVisits();
    syncDownloads();
  }

  AlAndalus.Stats = {
    init: initStats,
    triggerOfflineDownload,
    OFFLINE_ZIP_URL
  };

  document.addEventListener("DOMContentLoaded", initStats);
})(window);
