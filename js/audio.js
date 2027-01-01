/* ==========================================================================
   Al-Ándalus Bubble — Audio arcade instantáneo (sin tirones)
   - En juego: solo efectos arcade inmediatos (clic, ¡bam!, ¡pum!, ¡pop!, bomba, rayo)
   - Música MP3 opcional solo en menú (evita cortes y desfase con voz/disparos)
   Música: "Sardana" — Kevin MacLeod (incompetech.com), CC BY 4.0
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});

  let ctx = null;
  let sfxEnabled = true;
  let musicEnabled = false; // Apagada por defecto en juego para cero retrasos
  let inGame = false;
  let dictationEnabled = true;
  let bgmAudio = null;
  let speakTimer = null;
  const NORMAL_BGM_VOL = 0.22;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx({ latencyHint: "interactive" });
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function ensureBgm() {
    if (!bgmAudio) {
      bgmAudio = new global.Audio("assets/music/andalus_theme.mp3");
      bgmAudio.loop = true;
      bgmAudio.volume = NORMAL_BGM_VOL;
      bgmAudio.preload = "none";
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
    osc.frequency.setValueAtTime(Math.max(30, freq), t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume || 0.16, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  // Golpe breve de ruido filtrado para efectos "¡pum!" / "¡bam!" / burbuja real
  function noiseBurst(duration, cutoffFreq, volume, delay) {
    if (!sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoffFreq || 1200, t0);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume || 0.16, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(t0);
    src.stop(t0 + duration + 0.01);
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
      // Nunca arranca el MP3 automáticamente dentro de la partida (evita lag)
      if (musicEnabled && !inGame) {
        const bgm = ensureBgm();
        if (bgm.paused) bgm.play().catch(() => {});
      }
    },

    setInGame(active) {
      inGame = !!active;
      if (inGame && bgmAudio && !bgmAudio.paused) {
        bgmAudio.pause();
      } else if (!inGame && musicEnabled) {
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
      if (!musicEnabled || inGame) return;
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

    /* Dictado por voz (no toca la música MP3 para evitar bloqueos de audio) */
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
        utter.rate = 0.96;
        utter.pitch = 1.06;

        const voices = global.speechSynthesis.getVoices() || [];
        const esVoice = voices.find(v => /^es(-|_)?ES/i.test(v.lang)) || voices.find(v => /^es/i.test(v.lang));
        if (esVoice) utter.voice = esVoice;

        utter.onstart = () => { if (cb.onStart) cb.onStart(); };
        utter.onend = () => { if (cb.onEnd) cb.onEnd(); };
        utter.onerror = () => { if (cb.onEnd) cb.onEnd(); };

        speakTimer = setTimeout(() => {
          try { global.speechSynthesis.speak(utter); } catch (_) {}
        }, 70);
        return true;
      } catch (_) {
        return false;
      }
    },

    stopSpeaking() {
      try {
        clearTimeout(speakTimer);
        if (global.speechSynthesis) global.speechSynthesis.cancel();
      } catch (_) {}
    },

    /* ---------- Efectos arcade instantáneos (¡clic!, ¡bam!, ¡pum!, ¡pop!) ---------- */
    playClick() {
      tone(680, 0.045, "triangle", 0.14, 0, 920);
    },

    playShoot() {
      // ¡BAM! de lanzamiento arcade inmediato
      tone(280, 0.09, "triangle", 0.2, 0, 620);
      noiseBurst(0.06, 1800, 0.12, 0);
    },

    playThrow() {
      tone(240, 0.24, "sawtooth", 0.08, 0, 760);
    },

    playBounce() {
      tone(520, 0.05, "triangle", 0.14, 0, 360);
    },

    playPop(combo) {
      // ¡POP / PUM! nítido y alegre al explotar burbujas
      const step = Math.min(combo || 1, 8);
      const base = 420 * Math.pow(1.08, step - 1);
      noiseBurst(0.075, 2200, 0.18, 0);
      tone(base, 0.11, "sine", 0.22, 0, base * 1.55);
      tone(base * 1.5, 0.09, "triangle", 0.12, 0.035, base * 1.9);
    },

    playAvalanche(count) {
      const n = Math.min(count || 3, 6);
      for (let i = 0; i < n; i++) {
        tone(480 + i * 95, 0.09, "sine", 0.15, i * 0.04, 700 + i * 110);
      }
    },

    playMiss() {
      // ¡PLOP! suave de fallo
      tone(210, 0.15, "triangle", 0.16, 0, 125);
    },

    playPowerup(kind) {
      if (kind === "dart") {
        tone(820, 0.09, "sawtooth", 0.11, 0, 1260);
      } else if (kind === "bomb") {
        // ¡BOOOM! potente
        noiseBurst(0.28, 750, 0.28, 0);
        tone(140, 0.26, "sawtooth", 0.2, 0, 42);
      } else {
        tone(880, 0.14, "square", 0.09, 0, 1520);
        tone(1180, 0.14, "sine", 0.11, 0.06, 1780);
      }
    },

    playBonusTime() {
      tone(660, 0.09, "triangle", 0.15, 0);
      tone(880, 0.12, "triangle", 0.15, 0.07);
    },

    playWin() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, "triangle", 0.17, i * 0.085));
    },

    playGameOver() {
      [392.0, 349.23, 329.63, 261.63].forEach((f, i) => tone(f, 0.2, "triangle", 0.15, i * 0.1));
    }
  };

  AlAndalus.Audio = AudioEngine;
})(window);
