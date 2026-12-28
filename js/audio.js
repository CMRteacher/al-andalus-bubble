/* ==========================================================================
   Al-Ándalus Bubble — Audio: música MP3 + efectos + dictado con callbacks
   Música: "Sardana" — Kevin MacLeod (incompetech.com), CC BY 4.0
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});

  let ctx = null;
  let sfxEnabled = true;
  let musicEnabled = true;
  let dictationEnabled = true;
  let bgmAudio = null;
  let speakTimer = null;
  const NORMAL_BGM_VOL = 0.26;
  const DUCKED_BGM_VOL = 0.07;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function ensureBgm() {
    if (!bgmAudio) {
      bgmAudio = new global.Audio("assets/music/andalus_theme.mp3");
      bgmAudio.loop = true;
      bgmAudio.volume = NORMAL_BGM_VOL;
      bgmAudio.preload = "auto";
    }
    return bgmAudio;
  }

  function tone(freq, duration, type, volume, delay, slideTo) {
    if (!sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume || 0.14, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function normalizeForSpeech(text) {
    return String(text || "")
      .replace(/=\s*\?/g, "")
      .replace(/×/g, " por ")
      .replace(/÷/g, " entre ")
      .replace(/−/g, " menos ")
      .replace(/\+/g, " más ")
      .replace(/²/g, " al cuadrado")
      .replace(/√(\d+)/g, "raíz cuadrada de $1")
      .replace(/___/g, " espacio ")
      .replace(/%/g, " por ciento")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const AudioEngine = {
    unlock() {
      ensureCtx();
      if (musicEnabled) {
        const bgm = ensureBgm();
        if (bgm.paused) bgm.play().catch(() => {});
      }
    },

    isSfxOn() { return sfxEnabled; },
    isMusicOn() { return musicEnabled; },
    isDictationOn() { return dictationEnabled; },

    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      if (sfxEnabled) this.playClick();
      return sfxEnabled;
    },

    toggleMusic() {
      musicEnabled = !musicEnabled;
      const bgm = ensureBgm();
      if (musicEnabled) {
        bgm.volume = NORMAL_BGM_VOL;
        bgm.play().catch(() => {});
      } else {
        bgm.pause();
      }
      return musicEnabled;
    },

    startMusicIfEnabled() {
      if (!musicEnabled) return;
      const bgm = ensureBgm();
      bgm.volume = NORMAL_BGM_VOL;
      if (bgm.paused) bgm.play().catch(() => {});
    },

    stopMusic() {
      musicEnabled = false;
      if (bgmAudio) bgmAudio.pause();
    },

    toggleDictation() {
      dictationEnabled = !dictationEnabled;
      if (!dictationEnabled) this.stopSpeaking();
      return dictationEnabled;
    },

    /* Dictado por voz. cb = { onStart, onEnd, force }.
       force:true lo reproduce aunque el dictado de preguntas esté desactivado (p. ej. la Profe de la portada). */
    speak(text, subject, cb) {
      cb = cb || {};
      if ((!dictationEnabled && !cb.force) || !global.speechSynthesis) return false;
      try {
        global.speechSynthesis.cancel();
        clearTimeout(speakTimer);
        const spoken = normalizeForSpeech(text);
        if (!spoken) return false;

        const utter = new global.SpeechSynthesisUtterance(spoken);
        utter.lang = "es-ES";
        utter.rate = 0.95;
        utter.pitch = 1.08;

        const voices = global.speechSynthesis.getVoices() || [];
        const esVoice = voices.find(v => /^es(-|_)?ES/i.test(v.lang)) || voices.find(v => /^es/i.test(v.lang));
        if (esVoice) utter.voice = esVoice;

        const restore = () => {
          if (bgmAudio && !bgmAudio.paused) bgmAudio.volume = NORMAL_BGM_VOL;
        };
        utter.onstart = () => {
          if (bgmAudio && !bgmAudio.paused) bgmAudio.volume = DUCKED_BGM_VOL;
          if (cb.onStart) cb.onStart();
        };
        utter.onend = () => { restore(); if (cb.onEnd) cb.onEnd(); };
        utter.onerror = () => { restore(); if (cb.onEnd) cb.onEnd(); };

        // Pequeño retardo tras cancel() para que el navegador no se "coma" el dictado
        speakTimer = setTimeout(() => {
          try { global.speechSynthesis.speak(utter); } catch (_) {}
        }, 90);
        return true;
      } catch (_) {
        return false;
      }
    },

    stopSpeaking() {
      try {
        clearTimeout(speakTimer);
        if (global.speechSynthesis) global.speechSynthesis.cancel();
        if (bgmAudio && !bgmAudio.paused) bgmAudio.volume = NORMAL_BGM_VOL;
      } catch (_) {}
    },

    /* ---------- Efectos ---------- */
    playClick() { tone(520, 0.06, "triangle", 0.08, 0, 640); },

    playShoot() {
      tone(220, 0.09, "triangle", 0.14, 0, 560);
      tone(440, 0.07, "sine", 0.09, 0.02, 720);
    },

    playThrow() { tone(260, 0.3, "sawtooth", 0.06, 0, 880); },

    playBounce() { tone(460, 0.055, "triangle", 0.1, 0, 340); },

    playPop(combo) {
      const step = Math.min(combo || 1, 8);
      const base = 440 * Math.pow(1.09, step - 1);
      tone(base, 0.14, "sine", 0.17, 0, base * 1.4);
      tone(base * 1.5, 0.12, "triangle", 0.1, 0.045, base * 1.85);
    },

    playAvalanche(count) {
      const n = Math.min(count || 3, 6);
      for (let i = 0; i < n; i++) tone(520 + i * 95, 0.11, "sine", 0.12, i * 0.045, 720 + i * 110);
    },

    playMiss() { tone(240, 0.16, "triangle", 0.12, 0, 175); },

    playPowerup(kind) {
      if (kind === "dart") {
        tone(760, 0.1, "sawtooth", 0.08, 0, 1180);
      } else if (kind === "bomb") {
        tone(170, 0.28, "sawtooth", 0.16, 0, 55);
        tone(280, 0.18, "triangle", 0.12, 0.04, 90);
      } else {
        tone(880, 0.16, "square", 0.07, 0, 1480);
        tone(1180, 0.16, "sine", 0.09, 0.07, 1760);
      }
    },

    playBonusTime() {
      tone(660, 0.1, "triangle", 0.13, 0);
      tone(880, 0.14, "triangle", 0.13, 0.08);
    },

    playWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.24, "triangle", 0.16, i * 0.09));
    },

    playGameOver() {
      [392.0, 349.23, 329.63, 261.63].forEach((f, i) => tone(f, 0.22, "triangle", 0.13, i * 0.11));
    }
  };

  AlAndalus.Audio = AudioEngine;
})(window);
