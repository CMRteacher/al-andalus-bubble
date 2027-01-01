/* ==========================================================================
   Al-Ándalus Bubble — Controlador principal
   Individual · Dúo PDI · Online Reto · Profe con vida · Mandos y teclado
   ========================================================================== */
(function (global) {
  "use strict";

  const { Curriculum, Audio, Ranking, Passport, Classroom, BubbleEngine } = global.AlAndalus;
  const $ = (id) => document.getElementById(id);

  /* ---------- Estado ---------- */
  let selectedGrade = 3;
  let selectedSubject = "matematicas";
  let selectedMode = "solo";
  let onlineDuration = 0; // 0 = ∞ Ilimitado, 60 = 1 min, 120 = 2 min, 180 = 3 min
  let currentLevel = 1;
  let customBank = [];
  let useCustomBank = false;
  let lastSoloPromptText = "";
  let lastEndStats = null;
  let duoPlayerNames = ["Jugador 1", "Jugador 2"];
  let rouletteWheel = null;
  let roulettePickedMode = null;
  let showAimGuide = true;
  let selectedMathTopics = ["suma", "resta", "mult", "div", "frac", "avanzado"];
  const MATH_TOPIC_LABELS = {
    suma: "Sumas", resta: "Restas", mult: "Tablas", div: "Divisiones", frac: "Fracciones", avanzado: "%, x², √"
  };

  let soloEngine = null;
  let duoEngines = [null, null];
  let timerInterval = null;
  let remainingSeconds = 0;
  let startToken = 0;
  const feedbackTimers = {};
  const mascotTimers = {};
  let curiosityIdx = 0;
  let roamRaf = null;

  // Mandos táctiles / teclado
  const isTouchDevice = (global.matchMedia && global.matchMedia("(pointer: coarse)").matches) || ("ontouchstart" in global);
  let padVisible = isTouchDevice;
  let kbdHintShown = false;
  const keys = {};

  // La Profe: imágenes con fondo transparente por pose
  const profeSprites = { idle: null, talk: null, wave: null, throw: null, blend: false };
  const profeUrls = {};

  const startScreen = $("startScreen");
  const gameScreen = $("gameScreen");
  const duoScreen = $("duoScreen");
  const getOnlineRoomKey = () => `NIVEL${selectedGrade}`;
  const getOnlineRoomLabel = () => `${selectedGrade}º Primaria`;
  const playerNameInput = $("playerNameInput");

  /* ==================== INICIO ==================== */
  function initMenu() {
    customBank = Curriculum.loadCustomBank();
    useCustomBank = customBank.length >= 3;
    syncCustomBankIndicator();

    const params = Ranking.parseUrlParams();
    if (params.grade && params.grade >= 1 && params.grade <= 6) selectedGrade = params.grade;
    if (params.subject && Curriculum.SUBJECTS.some(s => s.id === params.subject)) selectedSubject = params.subject;
    if (params.mode && ["solo", "duo", "online"].includes(params.mode)) selectedMode = params.mode;
    if (params.time !== null && params.time !== undefined && [0, 60, 120, 180].includes(params.time)) onlineDuration = params.time;
    renderGradeButtons();
    renderSubjectButtons();
    updateModeUI();
    updateTimeUI();
    updateOnlineLevelUI();
    bindMenuEvents();
    bindGameEvents();
    bindEditorEvents();
    bindPassportEvents();
    bindClassEvents();
    bindKeyboard();
    buildControlPads();
    applyPadVisibility();
    syncPassportBadge();
    syncGuideButtons();
    syncMathTopicsUI();
    initProfe();
  }

  function syncCustomBankIndicator() {
    const ind = $("customBankIndicator");
    if (useCustomBank && customBank.length >= 3) {
      $("customBankCount").textContent = customBank.length;
      ind.classList.remove("hidden");
    } else {
      ind.classList.add("hidden");
    }
  }

  function updateOnlineLevelUI() {
    document.querySelectorAll(".online-lvl-btn").forEach(b => {
      b.classList.toggle("active", Number(b.dataset.onlineLevel) === selectedGrade);
    });
  }

  function renderGradeButtons() {
    const wrap = $("gradeButtons");
    wrap.innerHTML = "";
    Curriculum.GRADES.forEach(g => {
      const btn = document.createElement("button");
      btn.className = `grade-btn btn-3d ${g.id === selectedGrade ? "active" : ""}`;
      btn.innerHTML = `<span class="g-num">${g.num}</span><span class="g-lbl">${g.label}</span>`;
      btn.onclick = () => { Audio.unlock(); Audio.playClick(); selectedGrade = g.id; renderGradeButtons(); updateOnlineLevelUI(); };
      wrap.appendChild(btn);
    });
  }

  function renderSubjectButtons() {
    const wrap = $("subjectButtons");
    wrap.innerHTML = "";
    const paletteMap = { matematicas: "gold", lengua: "coral", conocimiento: "green", ingles: "sky" };
    Curriculum.SUBJECTS.forEach(s => {
      const btn = document.createElement("button");
      btn.className = `subject-btn btn-3d ${s.id === selectedSubject ? "active" : ""}`;
      btn.innerHTML = `<span class="arcade-ico ${paletteMap[s.id] || "green"}">${s.icon}</span><span class="s-name">${s.name}</span><span class="s-sub">${s.desc}</span>`;
      btn.onclick = () => { Audio.unlock(); Audio.playClick(); selectedSubject = s.id; renderSubjectButtons(); };
      wrap.appendChild(btn);
    });
  }

  function updateModeUI() {
    document.querySelectorAll(".mode-btn").forEach(b => b.classList.toggle("active-mode", b.dataset.mode === selectedMode));
    $("onlineLobbyPanel").classList.toggle("hidden", selectedMode !== "online");
  }

  function formatTime(sec) {
    if (!sec || sec <= 0) return "0:00";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}:${String(s).padStart(2, "0")}` : `${s}s`;
  }

  function updateTimeUI() {
    document.querySelectorAll(".time-opt").forEach(b => b.classList.toggle("active", Number(b.dataset.time) === onlineDuration));
  }

  function bindMenuEvents() {
    document.querySelectorAll(".mode-btn").forEach(btn => {
      btn.onclick = () => { Audio.unlock(); Audio.playClick(); selectedMode = btn.dataset.mode; updateModeUI(); };
    });
    document.querySelectorAll(".time-opt").forEach(btn => {
      btn.onclick = () => { Audio.unlock(); Audio.playClick(); onlineDuration = Number(btn.dataset.time); updateTimeUI(); };
    });

    document.querySelectorAll(".online-lvl-btn").forEach(btn => {
      btn.onclick = () => {
        Audio.unlock();
        Audio.playClick();
        selectedGrade = Number(btn.dataset.onlineLevel);
        renderGradeButtons();
        updateOnlineLevelUI();
      };
    });

    $("openRankingBtn").onclick = () => { Audio.playClick(); openRankingModal(); };
    $("closeRankingBtn").onclick = () => { Audio.playClick(); $("rankingModal").classList.add("hidden"); };
    $("clearRankingBtn").onclick = () => { Audio.playClick(); Ranking.clearRoom(getOnlineRoomKey()); openRankingModal(); };
    $("helpBtn").onclick = () => { Audio.playClick(); $("helpModal").classList.remove("hidden"); };
    $("closeHelpBtn").onclick = () => { Audio.playClick(); $("helpModal").classList.add("hidden"); };

    $("dyslexiaBtn").onclick = () => {
      Audio.playClick();
      const on = document.body.classList.toggle("dyslexia-mode");
      $("dyslexiaBtn").style.background = on ? "#E2EFE2" : "";
      $("dyslexiaBtn").style.borderColor = on ? "#1E6B38" : "";
    };

    $("startAudioBtn").onclick = () => {
      const on = Audio.toggleSfx();
      if (!on) Audio.stopMusic(); else Audio.startMusicIfEnabled();
      syncAudioButtons();
    };

    $("playBtn").onclick = () => {
      Audio.unlock();
      Audio.startMusicIfEnabled();
      Audio.playClick();
      currentLevel = 1;
      if (selectedMode === "duo") startDuoGame(); else startSoloOrOnlineGame();
    };
  }

  /* ==================== LA PROFE: poses con fondo transparente ==================== */
  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function cutoutWhite(img) {
    const maxDim = 700;
    const sc = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * sc));
    const h = Math.max(1, Math.round(img.naturalHeight * sc));
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.drawImage(img, 0, 0, w, h);
    const id = c.getImageData(0, 0, w, h);   // lanza SecurityError con file:// → se usa el modo "blend"
    const d = id.data;

    const isBg = (i) => {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      return r > 216 && g > 216 && b > 216 && (Math.max(r, g, b) - Math.min(r, g, b)) < 32;
    };
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0, tail = 0;
    const push = (x, y) => {
      const p = y * w + x;
      if (!visited[p] && isBg(p * 4)) { visited[p] = 1; queue[tail++] = p; }
    };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
    for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    while (head < tail) {
      const p = queue[head++];
      d[p * 4 + 3] = 0;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) push(x - 1, y);
      if (x + 1 < w) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y + 1 < h) push(x, y + 1);
    }

    // Suavizado del borde para quitar el halo blanco
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] > 0 && d[i] > 190 && d[i + 1] > 190 && d[i + 2] > 190) {
          let tn = 0;
          if (d[((y - 1) * w + x) * 4 + 3] === 0) tn++;
          if (d[((y + 1) * w + x) * 4 + 3] === 0) tn++;
          if (d[(y * w + x - 1) * 4 + 3] === 0) tn++;
          if (d[(y * w + x + 1) * 4 + 3] === 0) tn++;
          if (tn >= 2) d[i + 3] = 0; else if (tn === 1) d[i + 3] = 100;
        }
      }
    }
    c.putImageData(id, 0, 0);

    let minX = w, minY = h, maxX = 0, maxY = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return { cv, w, h, minX, minY, maxX, maxY };
  }

  async function initProfe() {
    const sprite = $("roamingSprite");
    const poseFiles = {
      idle: "assets/img/profe_avatar.jpg",
      talk: "assets/img/profe_talk.jpg",
      wave: "assets/img/profe_wave.jpg",
      throw: "assets/img/profe_throw.jpg"
    };
    const names = Object.keys(poseFiles);
    const imgs = await Promise.all(names.map(n => loadImage(poseFiles[n])));

    try {
      const cut = {};
      let ux0 = 1, uy0 = 1, ux1 = 0, uy1 = 0;
      names.forEach((n, i) => {
        if (!imgs[i]) return;
        const r = cutoutWhite(imgs[i]);
        cut[n] = r;
        ux0 = Math.min(ux0, r.minX / r.w);
        uy0 = Math.min(uy0, r.minY / r.h);
        ux1 = Math.max(ux1, (r.maxX + 1) / r.w);
        uy1 = Math.max(uy1, (r.maxY + 1) / r.h);
      });
      if (!cut.idle) throw new Error("sin avatar");
      ux0 = Math.max(0, ux0 - 0.01); uy0 = Math.max(0, uy0 - 0.01);
      ux1 = Math.min(1, ux1 + 0.01); uy1 = Math.min(1, uy1 + 0.01);

      const loaded = await Promise.all(Object.keys(cut).map(n => {
        const r = cut[n];
        const sx = ux0 * r.w, sy = uy0 * r.h, sw = (ux1 - ux0) * r.w, sh = (uy1 - uy0) * r.h;
        const out = document.createElement("canvas");
        out.width = Math.round(sw); out.height = Math.round(sh);
        out.getContext("2d").drawImage(r.cv, sx, sy, sw, sh, 0, 0, out.width, out.height);
        const url = out.toDataURL("image/png");
        profeUrls[n] = url;
        return loadImage(url).then(im => { profeSprites[n] = im; });
      }));
      void loaded;
      profeSprites.blend = false;
      sprite.classList.remove("fallback-blend");
    } catch (_) {
      // Sin acceso a píxeles (file://): se usan las imágenes originales con mezcla "multiply"
      names.forEach((n, i) => { if (imgs[i]) { profeSprites[n] = imgs[i]; profeUrls[n] = poseFiles[n]; } });
      profeSprites.blend = true;
      sprite.classList.add("fallback-blend");
    }

    if (profeUrls.idle) sprite.src = profeUrls.idle;
    sprite.style.opacity = "1";
    startRoamingProfe();
  }

  /* ==================== LA PROFE PASEANDO: gestos y voz ==================== */
  function startRoamingProfe() {
    const wrap = $("roamingProfe");
    const sprite = $("roamingSprite");
    const spriteWrap = $("roamingSpriteWrap");
    const bubble = $("roamingBubble");
    const textEl = $("roamingText");
    if (!wrap || !sprite || !textEl) return;

    let state = "walk";
    let stateUntil = 0;
    let nextGestureAt = performance.now() + 6500;
    let roamX = 30;
    let roamDir = 1;
    let talkToken = 0;
    let hideTimer = null;
    let failSafe = null;
    let curPose = "";

    const setState = (s) => {
      state = s;
      spriteWrap.classList.remove("state-walk", "state-talk", "state-wave");
      spriteWrap.classList.add("state-" + s);
    };
    const setPose = (pose) => {
      if (curPose === pose) return;
      const url = profeUrls[pose] || profeUrls.idle;
      if (url) { sprite.src = url; curPose = pose; }
    };
    setState("walk");

    function openCuriosity() {
      Audio.unlock();
      Audio.playClick();
      const list = Passport.CURIOSITIES;
      const msg = list[curiosityIdx % list.length];
      curiosityIdx++;
      textEl.textContent = msg;

      // Se acerca a la zona visible del bocadillo
      roamX = Math.min(roamX, Math.max(12, global.innerWidth - 420));
      wrap.style.transform = `translate3d(${Math.round(roamX)}px, 0, 0)`;

      bubble.classList.add("open");
      setState("talk");
      const token = ++talkToken;
      const startedAt = performance.now();
      clearTimeout(hideTimer);
      clearTimeout(failSafe);

      const finish = () => {
        if (token !== talkToken) return;
        const elapsed = performance.now() - startedAt;
        if (elapsed < 3200) {
          clearTimeout(failSafe);
          failSafe = setTimeout(finish, 3200 - elapsed);
          return;
        }
        clearTimeout(failSafe);
        setState("walk");
        nextGestureAt = performance.now() + 7000;
        hideTimer = setTimeout(() => bubble.classList.remove("open"), 1800);
      };
      const ok = Audio.speak(msg, "conocimiento", { force: true, onEnd: finish });
      failSafe = setTimeout(finish, ok ? 18000 : 6500);
    }

    bubble.onclick = openCuriosity;
    spriteWrap.onclick = openCuriosity;

    let lastT = performance.now();
    function step(now) {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const visible = !startScreen.classList.contains("hidden");
      wrap.classList.toggle("hidden", !visible);

      if (visible) {
        if (state === "walk") {
          const maxX = Math.max(80, global.innerWidth - 110);
          roamX += roamDir * 64 * dt;
          if (roamX >= maxX) { roamX = maxX; roamDir = -1; }
          else if (roamX <= 12) { roamX = 12; roamDir = 1; }
          wrap.style.transform = `translate3d(${Math.round(roamX)}px, 0, 0)`;
          if (now > nextGestureAt && !bubble.classList.contains("open")) {
            setState("wave");
            stateUntil = now + 2300;
          }
        } else if (state === "wave" && now > stateUntil) {
          setState("walk");
          nextGestureAt = now + 9000 + Math.random() * 6000;
        }

        let pose = "idle";
        if (state === "talk") pose = (Math.floor(now / 170) % 2 === 0) ? "talk" : "idle";
        else if (state === "wave") pose = "wave";
        setPose(pose);
        sprite.classList.toggle("flip", state === "walk" && roamDir < 0);
      }
      roamRaf = requestAnimationFrame(step);
    }
    if (roamRaf) cancelAnimationFrame(roamRaf);
    roamRaf = requestAnimationFrame(step);
  }

  /* ==================== GUÍA, CÁLCULO, MODO PROFESOR ==================== */
  function syncGuideButtons() {
    const startBtn = $("startGuideBtn");
    if (startBtn) {
      startBtn.textContent = showAimGuide ? "🎯 Guía: SÍ" : "🎯 Guía: NO";
      startBtn.style.background = showAimGuide ? "#E2EFE2" : "#F7DFD5";
      startBtn.style.borderColor = showAimGuide ? "#1E6B38" : "#C4492A";
      startBtn.style.color = showAimGuide ? "#1E6B38" : "#7E2610";
    }
    ["guideToggleBtn", "duoGuideBtn"].forEach(id => { const b = $(id); if (b) b.style.opacity = showAimGuide ? "1" : "0.42"; });
  }

  function toggleAimGuide() {
    Audio.playClick();
    showAimGuide = !showAimGuide;
    syncGuideButtons();
    if (soloEngine) soloEngine.setShowGuide(showAimGuide);
    duoEngines.forEach(e => { if (e) e.setShowGuide(showAimGuide); });
  }

  function syncMathTopicsUI() {
    document.querySelectorAll(".math-topic-btn").forEach(btn => {
      btn.classList.toggle("active", selectedMathTopics.includes(btn.dataset.mathTopic));
    });
    const ind = $("mathFilterIndicator");
    if (ind) {
      ind.classList.toggle("hidden", selectedMathTopics.length >= 6);
      $("mathFilterText").textContent = selectedMathTopics.map(k => MATH_TOPIC_LABELS[k] || k).join(", ");
    }
  }

  function bindEditorEvents() {
    document.querySelectorAll(".math-topic-btn").forEach(btn => {
      btn.onclick = () => {
        Audio.playClick();
        const t = btn.dataset.mathTopic;
        if (selectedMathTopics.includes(t)) {
          if (selectedMathTopics.length > 1) selectedMathTopics = selectedMathTopics.filter(x => x !== t);
        } else {
          selectedMathTopics.push(t);
        }
        syncMathTopicsUI();
      };
    });
    $("mathTopicsAllBtn").onclick = () => {
      Audio.playClick();
      selectedMathTopics = ["suma", "resta", "mult", "div", "frac", "avanzado"];
      syncMathTopicsUI();
    };

    $("teacherEditorBtn").onclick = () => {
      Audio.playClick();
      if (customBank.length > 0) {
        $("editorTextarea").value = customBank
          .map(q => [q.prompt, q.answer, ...(q.distractors || []).slice(0, 3), q.tip || ""].join(";"))
          .join("\n");
      }
      $("editorStatus").textContent = customBank.length >= 3
        ? `Activo: ${customBank.length} preguntas propias.`
        : "Actualmente usas el currículo oficial de Primaria.";
      $("editorModal").classList.remove("hidden");
    };
    $("closeEditorBtn").onclick = () => { Audio.playClick(); $("editorModal").classList.add("hidden"); };

    $("saveCustomBankBtn").onclick = () => {
      Audio.playClick();
      const raw = $("editorTextarea").value.trim();
      let parsed = [];
      if (raw.startsWith("[")) {
        try {
          const json = JSON.parse(raw);
          if (Array.isArray(json)) {
            parsed = json.filter(q => q && q.prompt && q.answer).map(q => ({
              prompt: String(q.prompt),
              answer: String(q.answer),
              distractors: Array.isArray(q.distractors) && q.distractors.length ? q.distractors.map(String) : ["No", "Otro", "?"],
              tag: q.tag || "Profe",
              tip: q.tip || `${q.prompt} → ${q.answer}`
            }));
          }
        } catch (_) {
          $("editorStatus").textContent = "❌ JSON no válido. Revisa la sintaxis.";
          return;
        }
      } else {
        parsed = Curriculum.parseCsvQuestions(raw);
      }
      if (parsed.length < 3) {
        $("editorStatus").textContent = "⚠️ Escribe al menos 3 preguntas válidas (Pregunta;Correcta;Error1;Error2).";
        return;
      }
      customBank = parsed;
      useCustomBank = true;
      Curriculum.saveCustomBank(customBank);
      syncCustomBankIndicator();
      $("editorStatus").textContent = `✅ ¡Guardadas ${customBank.length} preguntas propias!`;
      setTimeout(() => $("editorModal").classList.add("hidden"), 750);
    };

    $("exportCustomBankBtn").onclick = () => {
      Audio.playClick();
      const json = JSON.stringify(customBank, null, 2);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(json)
          .then(() => { $("editorStatus").textContent = "📤 JSON copiado al portapapeles."; })
          .catch(() => { $("editorStatus").textContent = "Copia el texto manualmente."; });
      }
    };

    $("clearCustomBankBtn").onclick = () => {
      Audio.playClick();
      customBank = [];
      useCustomBank = false;
      Curriculum.saveCustomBank([]);
      $("editorTextarea").value = "";
      syncCustomBankIndicator();
      $("editorStatus").textContent = "✅ Restaurado el currículo oficial de Primaria.";
    };
  }

  function syncAudioButtons() {
    const sfxIcon = Audio.isSfxOn() ? "🔊" : "🔇";
    $("startAudioBtn").textContent = sfxIcon;
    $("sfxToggleBtn").textContent = sfxIcon;
    $("duoSfxBtn").textContent = sfxIcon;
    const musBtn = $("musicToggleBtn");
    musBtn.textContent = Audio.isMusicOn() ? "🎵" : "🔇";
    musBtn.style.opacity = Audio.isMusicOn() ? "1" : "0.55";
    $("dictationToggleBtn").style.opacity = Audio.isDictationOn() ? "1" : "0.45";
  }

  /* ==================== PASAPORTE ==================== */
  function syncPassportBadge() {
    const el = $("passportBadgeCount");
    if (el) el.textContent = `${Passport.loadUnlocked().length}/8`;
  }

  function openPassportModal() {
    const unlocked = Passport.loadUnlocked();
    $("passportSubtitle").textContent = `Sellos conseguidos: ${unlocked.length} de 8 provincias de Andalucía`;
    $("passportGrid").innerHTML = Passport.PROVINCES.map(p => {
      const has = unlocked.includes(p.id);
      return `
        <div class="passport-card ${has ? "unlocked" : ""}">
          <div class="passport-head"><span>${p.icon} ${p.name}</span><span>${has ? "✅" : "🔒"}</span></div>
          <div class="passport-monument">${p.monument}</div>
          <div class="passport-fact">${has ? p.fact : "Supera un nivel para desbloquear este sello."}</div>
        </div>`;
    }).join("");
    $("passportModal").classList.remove("hidden");
  }

  function diplomaInfo() {
    return {
      playerName: playerNameInput.value.trim() || "Explorador/a",
      grade: selectedGrade,
      subjectName: useCustomBank ? "Banco del Docente" : Curriculum.getSubjectMeta(selectedSubject).name,
      score: lastEndStats ? lastEndStats.score : 0,
      accuracy: lastEndStats ? lastEndStats.accuracy : 100,
      bestStreak: lastEndStats ? lastEndStats.bestStreak : 0,
      province: Passport.getProvinceForLevel(currentLevel)
    };
  }

  function bindPassportEvents() {
    $("passportBtn").onclick = () => { Audio.unlock(); Audio.playClick(); openPassportModal(); };
    $("closePassportBtn").onclick = () => { Audio.playClick(); $("passportModal").classList.add("hidden"); };
    $("passportDiplomaBtn").onclick = () => { Audio.playClick(); Passport.openDiplomaPdf(diplomaInfo()); };
    $("endDiplomaBtn").onclick = () => { Audio.playClick(); Passport.openDiplomaPdf(diplomaInfo()); };
  }

  /* ==================== CLASE, RULETA Y LOMLOE ==================== */
  function openClassModal(defaultTab) {
    const cls = Classroom.loadClass();
    $("classNameInput").value = cls.name || "3ºA Primaria";
    $("classStudentsTextarea").value = (cls.students || []).join("\n");
    if (!rouletteWheel) rouletteWheel = new Classroom.RouletteWheel($("rouletteCanvas"));
    rouletteWheel.setStudents(cls.students);
    renderEvalTable();
    switchClassTab(defaultTab || "roulette");
    $("classModal").classList.remove("hidden");
  }

  function switchClassTab(tab) {
    document.querySelectorAll(".class-tab-btn").forEach(b => b.classList.toggle("active", b.dataset.classTab === tab));
    $("tabRoulette").classList.toggle("hidden", tab !== "roulette");
    $("tabRoster").classList.toggle("hidden", tab !== "roster");
    $("tabEval").classList.toggle("hidden", tab !== "eval");
    if (tab === "eval") renderEvalTable();
  }

  function renderEvalTable() {
    const crit = Classroom.getCriterion(selectedSubject, selectedGrade);
    const subj = Curriculum.getSubjectMeta(selectedSubject).name;
    $("evalCriterionPreview").innerHTML = `<strong>Criterio activo (${selectedGrade}º · ${escapeHtml(subj)}):</strong> <code>${crit.code}</code> — ${escapeHtml(crit.desc)}`;
    const log = Classroom.loadEvalLog();
    const tbody = $("evalTableBody");
    if (!log.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;padding:1rem;color:#574E42;font-weight:700;">Todavía no hay partidas registradas. ¡Juega una partida y se evaluará automáticamente!</td></tr>`;
      return;
    }
    tbody.innerHTML = log.slice(0, 40).map(r => `
      <tr>
        <td><strong>${escapeHtml(r.student)}</strong><br/><span style="color:#574E42;font-size:0.66rem;">${r.date}</span></td>
        <td>${r.grade}º · ${escapeHtml(r.subjectName)}</td>
        <td><strong>${r.accuracy}%</strong> (${r.masteryCode})</td>
        <td><strong>${escapeHtml(r.criterionCode)}</strong></td>
      </tr>`).join("");
  }

  function bindClassEvents() {
    $("classModalBtn").onclick = () => { Audio.unlock(); Audio.playClick(); openClassModal("roulette"); };
    $("closeClassBtn").onclick = () => { Audio.playClick(); $("classModal").classList.add("hidden"); };
    $("endEvalBtn").onclick = () => { Audio.playClick(); $("endModal").classList.add("hidden"); openClassModal("eval"); };

    document.querySelectorAll(".class-tab-btn").forEach(btn => {
      btn.onclick = () => { Audio.playClick(); switchClassTab(btn.dataset.classTab); };
    });

    $("saveClassBtn").onclick = () => {
      Audio.playClick();
      const name = $("classNameInput").value.trim() || "Mi Clase";
      const students = $("classStudentsTextarea").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
      if (students.length < 2) {
        $("classSaveStatus").textContent = "⚠️ Añade al menos 2 alumnos para poder usar la ruleta.";
        return;
      }
      Classroom.saveClass({ name, students });
      if (rouletteWheel) rouletteWheel.setStudents(students);
      $("classSaveStatus").textContent = `✅ Clase "${name}" guardada (${students.length} alumnos).`;
    };

    $("spinSoloBtn").onclick = () => {
      Audio.unlock();
      const cls = Classroom.loadClass();
      rouletteWheel.setStudents(cls.students);
      $("launchFromRouletteBtn").classList.add("hidden");
      $("rouletteResult").textContent = "🎡 Girando la ruleta...";
      rouletteWheel.spin((winner) => {
        playerNameInput.value = winner;
        selectedMode = "solo";
        updateModeUI();
        roulettePickedMode = "solo";
        $("rouletteResult").textContent = `🎯 ¡Le toca a ${winner}!`;
        $("launchFromRouletteBtn").textContent = `▶ ¡Que salga ${winner} a jugar!`;
        $("launchFromRouletteBtn").classList.remove("hidden");
      });
    };

    $("spinDuoBtn").onclick = () => {
      Audio.unlock();
      const cls = Classroom.loadClass();
      if (cls.students.length < 2) {
        $("rouletteResult").textContent = "⚠️ Añade al menos 2 alumnos en 'Mi Clase'.";
        return;
      }
      rouletteWheel.setStudents(cls.students);
      $("launchFromRouletteBtn").classList.add("hidden");
      $("rouletteResult").textContent = "🎡 Eligiendo pareja para Dúo PDI...";
      rouletteWheel.spin((p1) => {
        const others = cls.students.filter(s => s !== p1);
        const p2 = others[Math.floor(Math.random() * others.length)] || "Jugador 2";
        duoPlayerNames = [p1, p2];
        selectedMode = "duo";
        updateModeUI();
        roulettePickedMode = "duo";
        $("rouletteResult").textContent = `👥 ¡Duelo PDI: 🟢 ${p1} vs 🟠 ${p2}!`;
        $("launchFromRouletteBtn").textContent = `▶ ¡Empezar duelo ${p1} vs ${p2}!`;
        $("launchFromRouletteBtn").classList.remove("hidden");
      });
    };

    $("launchFromRouletteBtn").onclick = () => {
      Audio.unlock();
      Audio.startMusicIfEnabled();
      Audio.playClick();
      $("classModal").classList.add("hidden");
      currentLevel = 1;
      if (roulettePickedMode === "duo") startDuoGame(); else startSoloOrOnlineGame();
    };

    $("printEvalPdfBtn").onclick = () => { Audio.playClick(); Classroom.printEvalPdf(); };
    $("exportEvalCsvBtn").onclick = () => { Audio.playClick(); Classroom.exportEvalCsv(); };
    $("sendEvalEmailBtn").onclick = () => { Audio.playClick(); Classroom.sendEvalEmail($("evalEmailInput").value); };
    $("clearEvalBtn").onclick = () => { Audio.playClick(); Classroom.clearEvalLog(); renderEvalTable(); };
  }

  /* ==================== MANDOS TÁCTILES Y TECLADO ==================== */
  function makePad(getEngine) {
    const pad = document.createElement("div");
    pad.className = "control-pad";
    pad.innerHTML = `
      <button class="pad-btn pad-side" data-ctl="left" aria-label="Mover a la izquierda">◀</button>
      <button class="pad-btn pad-fire" data-ctl="fire" aria-label="Lanzar">🚀 LANZAR</button>
      <button class="pad-btn pad-side" data-ctl="right" aria-label="Mover a la derecha">▶</button>`;
    pad.querySelectorAll(".pad-btn").forEach(btn => {
      const ctl = btn.dataset.ctl;
      btn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        Audio.unlock();
        btn.classList.add("pressed");
        const eng = getEngine();
        if (!eng || eng.finished) return;
        if (ctl === "fire") eng.fire(); else eng.setMove(ctl === "left" ? -1 : 1);
      });
      const release = () => {
        btn.classList.remove("pressed");
        const eng = getEngine();
        if (eng && ctl !== "fire") eng.setMove(0);
      };
      ["pointerup", "pointerleave", "pointercancel"].forEach(ev => btn.addEventListener(ev, release));
      btn.addEventListener("contextmenu", (e) => e.preventDefault());
    });
    return pad;
  }

  function buildControlPads() {
    const bar = $("powerupsBar");
    if (bar && bar.parentNode) bar.parentNode.insertBefore(makePad(() => soloEngine), bar);
    document.querySelectorAll(".duo-panel").forEach((panel, idx) => {
      const pad = makePad(() => duoEngines[idx]);
      pad.classList.add("duo-pad");
      panel.appendChild(pad);
    });
  }

  function applyPadVisibility() {
    document.body.classList.toggle("show-pad", padVisible);
    const b = $("padToggleBtn");
    if (b) {
      b.style.opacity = padVisible ? "1" : "0.5";
      b.title = padVisible ? "Ocultar mandos en pantalla" : "Mostrar mandos en pantalla (◀ 🚀 ▶)";
    }
  }

  function showKbdHint() {
    if (kbdHintShown) return;
    kbdHintShown = true;
    const el = document.createElement("div");
    el.className = "kbd-hint";
    el.innerHTML = duoScreen.classList.contains("hidden")
      ? "⌨️ Teclado detectado: <b>← →</b> mueven el cañón · <b>Espacio</b> lanza"
      : "⌨️ J1: <b>A / D</b> + <b>W</b> · J2: <b>← →</b> + <b>↑</b>";
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("show"), 30);
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 400); }, 5200);
  }

  function updateKeyMove() {
    const dir = (a, b) => (keys[b] ? 1 : 0) - (keys[a] ? 1 : 0);
    if (!gameScreen.classList.contains("hidden") && soloEngine) {
      const d = dir("ArrowLeft", "ArrowRight") || dir("KeyA", "KeyD");
      soloEngine.setMove(d);
    }
    if (!duoScreen.classList.contains("hidden")) {
      if (duoEngines[0]) duoEngines[0].setMove(dir("KeyA", "KeyD"));
      if (duoEngines[1]) duoEngines[1].setMove(dir("ArrowLeft", "ArrowRight"));
    }
  }

  function bindKeyboard() {
    const GAME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "Space", "Enter", "KeyA", "KeyD", "KeyW", "Digit1", "Digit2", "Digit3", "KeyC"];

    global.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const inSolo = !gameScreen.classList.contains("hidden") && soloEngine && !soloEngine.finished;
      const inDuo = !duoScreen.classList.contains("hidden");
      if (!inSolo && !inDuo) return;
      if (!GAME_KEYS.includes(e.code)) return;
      if (document.querySelector(".modal-backdrop:not(.hidden)")) return;

      e.preventDefault();
      if (document.activeElement && document.activeElement.tagName === "BUTTON") document.activeElement.blur();
      showKbdHint();

      if (e.repeat) return;
      keys[e.code] = true;

      if (inSolo) {
        if (e.code === "Space" || e.code === "Enter" || e.code === "ArrowUp" || e.code === "KeyW") soloEngine.fire();
        else if (e.code === "Digit1") soloEngine.togglePower("dart");
        else if (e.code === "Digit2") soloEngine.togglePower("bomb");
        else if (e.code === "Digit3") soloEngine.togglePower("ray");
        else if (e.code === "KeyC") soloEngine.swapQuestion();
      } else if (inDuo) {
        if (e.code === "KeyW" && duoEngines[0]) duoEngines[0].fire();
        if ((e.code === "ArrowUp" || e.code === "Enter") && duoEngines[1]) duoEngines[1].fire();
      }
      updateKeyMove();
    });

    global.addEventListener("keyup", (e) => {
      if (!keys[e.code]) return;
      keys[e.code] = false;
      updateKeyMove();
    });

    global.addEventListener("blur", () => {
      Object.keys(keys).forEach(k => { keys[k] = false; });
      if (soloEngine) soloEngine.setMove(0);
      duoEngines.forEach(en => { if (en) en.setMove(0); });
    });
  }

  /* ==================== MASCOTA DE ÁNIMO Y AVISOS ==================== */
  function showMascotReaction(containerEl, imgEl, speechEl, key, mood, text) {
    if (!containerEl || !imgEl || !speechEl) return;
    imgEl.src = mood === "happy" ? "assets/img/mascot_happy.jpg" : "assets/img/mascot_encourage.jpg";
    speechEl.textContent = text;
    containerEl.classList.toggle("encourage", mood !== "happy");
    containerEl.classList.add("show");
    clearTimeout(mascotTimers[key]);
    mascotTimers[key] = setTimeout(() => containerEl.classList.remove("show"), 2200);
  }

  function showBanner(el, key, msg, tone) {
    if (!el) return;
    el.textContent = msg;
    el.className = `feedback-banner show ${tone === "good" ? "good" : tone === "warn" ? "warn" : ""}`;
    clearTimeout(feedbackTimers[key]);
    feedbackTimers[key] = setTimeout(() => el.classList.remove("show"), 1850);
  }

  /* ==================== DICTADO (solo Individual y Online; NUNCA en Dúo) ==================== */
  function speakQuestion(text) {
    if (selectedMode === "duo" || !text) return;
    Audio.speak(text, selectedSubject, {
      onStart: () => { if (soloEngine) soloEngine.setProfeTalking(true); },
      onEnd: () => { if (soloEngine) soloEngine.setProfeTalking(false); }
    });
  }

  /* ==================== INDIVIDUAL / ONLINE ==================== */
  function startSoloOrOnlineGame() {
    cleanupEngines();
    const token = ++startToken;
    if (Audio.setInGame) Audio.setInGame(true);
    startScreen.classList.add("hidden");
    duoScreen.classList.add("hidden");
    $("endModal").classList.add("hidden");
    gameScreen.classList.remove("hidden");

    const subjMeta = Curriculum.getSubjectMeta(selectedSubject);
    $("hudContextLabel").textContent = useCustomBank ? "Banco Profe" : `${selectedGrade}º · ${subjMeta.short}`;

    const isOnline = selectedMode === "online";
    const isSolo = selectedMode === "solo";
    const hasTimer = onlineDuration > 0;
    $("onlineTimerBox").classList.toggle("hidden", !hasTimer);
    $("soloProgressWrap").classList.toggle("hidden", isOnline);
    // El dictado está disponible en Individual y Online; en Dúo PDI no existe esta pantalla
    $("dictationToggleBtn").classList.remove("hidden");
    $("speakPromptBtn").classList.remove("hidden");

    const province = Passport.getProvinceForLevel(currentLevel);
    if (isOnline) {
      $("hudLevel").textContent = `🌐 ${getOnlineRoomLabel()}`;
    } else {
      $("hudLevel").textContent = `${province.icon} ${province.name} (Nv.${currentLevel})`;
    }

    const goalHits = 8 + currentLevel * 2;
    const seed = isOnline
      ? `${getOnlineRoomKey()}-${selectedSubject}`
      : `${Date.now()}-${currentLevel}`;

    requestAnimationFrame(() => {
      if (token !== startToken) return;
      soloEngine = new BubbleEngine($("gameCanvas"), {
        cols: global.innerWidth < 540 ? 7 : 9,
        initialRows: Math.min(6, 4 + Math.floor((currentLevel - 1) / 2)),
        goalHits,
        mode: selectedMode,
        grade: selectedGrade,
        subject: selectedSubject,
        seed,
        customQuestions: useCustomBank ? customBank : null,
        mathTopics: selectedMathTopics,
        showGuide: showAimGuide,
        province,
        profeSprites: null, // Avatar solo en portada para no molestar durante la partida
        profeHelp: false,
        accentColor: "#1E6B38",
        onPromptChange: (q) => {
          $("promptTag").textContent = q.tag || "Reto";
          $("promptText").textContent = q.prompt;
          lastSoloPromptText = q.prompt;
          speakQuestion(q.prompt);
        },
        onHudUpdate: (st) => updateSoloHud(st),
        onFeedback: (msg, tone) => showBanner($("feedbackBanner"), "solo", msg, tone),
        onMascotReaction: (mood, msg) => showMascotReaction($("mascotToast"), $("mascotImg"), $("mascotSpeech"), "solo", mood, msg),
        onBonusTime: (sec) => {
          if (onlineDuration > 0) {
            remainingSeconds += sec;
            $("hudTimer").textContent = formatTime(remainingSeconds);
          }
        },
        onLevelComplete: (st) => handleSoloEnd(true, st),
        onGameOver: (st) => handleSoloEnd(false, st)
      });

      if (hasTimer) {
        remainingSeconds = onlineDuration;
        $("hudTimer").textContent = formatTime(remainingSeconds);
        timerInterval = setInterval(() => {
          remainingSeconds--;
          $("hudTimer").textContent = formatTime(Math.max(0, remainingSeconds));
          if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            if (soloEngine && !soloEngine.finished) {
              soloEngine.finished = true;
              handleSoloEnd(true, soloEngine.getStats(), true);
            }
          }
        }, 1000);
      }
    });
  }

  function updateSoloHud(st) {
    $("hudScore").textContent = st.score;
    $("hudGoalText").textContent = `Meta: ${st.hits} / ${st.goalHits} aciertos`;
    $("hudGoalFill").style.width = `${Math.min(100, Math.round((st.hits / st.goalHits) * 100))}%`;

    const comboBadge = $("comboBadge");
    if (st.streak >= 2) {
      comboBadge.textContent = `Combo ×${st.streak}`;
      comboBadge.classList.remove("hidden");
    } else {
      comboBadge.classList.add("hidden");
    }

    $("pwDartCount").textContent = st.powerups.dart;
    $("pwBombCount").textContent = st.powerups.bomb;
    $("pwRayCount").textContent = st.powerups.ray;
    document.querySelectorAll("#powerupsBar .power-btn").forEach(btn => {
      const pw = btn.dataset.power;
      btn.classList.toggle("active-power", st.activePower === pw);
      btn.disabled = st.powerups[pw] <= 0;
    });
  }

  function handleSoloEnd(won, st, isTimeUp) {
    lastEndStats = st;
    Audio.stopSpeaking();
    if (soloEngine) { soloEngine.setMove(0); soloEngine.setProfeTalking(false); }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }

    const isOnline = selectedMode === "online";
    let unlockInfo = null;
    if ((won && !isTimeUp) || (isOnline && isTimeUp)) {
      Audio.playWin();
      if (!isOnline) {
        unlockInfo = Passport.unlockProvinceByLevel(currentLevel);
        syncPassportBadge();
      }
    } else if (isTimeUp) {
      Audio.playGameOver();
    } else {
      Audio.playGameOver();
    }

    // Evaluación LOMLOE automática
    Classroom.recordEvaluation({
      student: playerNameInput.value.trim() || "Explorador/a",
      grade: selectedGrade,
      subject: selectedSubject,
      subjectName: useCustomBank ? "Banco Profe" : Curriculum.getSubjectMeta(selectedSubject).name,
      mode: selectedMode,
      score: st.score,
      hits: st.hits,
      shots: st.shots,
      accuracy: st.accuracy,
      bestStreak: st.bestStreak
    });

    if (isOnline) {
      Ranking.addScore(getOnlineRoomKey(), {
        name: playerNameInput.value.trim() || "Explorador/a",
        score: st.score,
        accuracy: st.accuracy,
        streak: st.bestStreak,
        grade: selectedGrade,
        subject: selectedSubject
      });
    }

    $("endEmoji").textContent = (isOnline || isTimeUp) ? "⏱️" : (won ? "🏆" : "💪");
    $("endTitle").textContent = (isOnline || isTimeUp)
      ? "¡Tiempo terminado!"
      : (won && unlockInfo ? `¡${unlockInfo.province.icon} ${unlockInfo.province.name} superada!` : "¡Casi lo consigues!");
    $("endSubtitle").textContent = isOnline
      ? `Puntuación guardada en la sala abierta de ${getOnlineRoomLabel()}`
      : isTimeUp
        ? `Conseguiste ${st.hits} de ${st.goalHits} aciertos antes de agotarse el reloj.`
        : (won && unlockInfo
          ? (unlockInfo.isNew
            ? `¡Nuevo sello desbloqueado en tu Pasaporte Andaluz (${unlockInfo.totalUnlocked}/8)!`
            : `¡Excelente recorrido por ${unlockInfo.province.monument}!`)
          : "Las pompas llegaron a la línea. ¡Inténtalo de nuevo!");

    $("endScore").textContent = st.score;
    $("endAccuracy").textContent = `${st.accuracy}%`;
    $("endStreak").textContent = `×${st.bestStreak}`;

    const revBox = $("endReviewBox");
    if (st.mistakes && st.mistakes.length > 0) {
      $("endReviewList").innerHTML = st.mistakes.map(m => `<li><strong>${escapeHtml(m.prompt)}</strong> → ${escapeHtml(m.tip)}</li>`).join("");
      revBox.classList.remove("hidden");
    } else {
      revBox.classList.add("hidden");
    }

    const primBtn = $("endPrimaryBtn");
    const rankBtn = $("endRankingBtn");
    if (isOnline) {
      primBtn.textContent = "🔄 Repetir Reto";
      rankBtn.classList.remove("hidden");
    } else if (won && !isTimeUp) {
      primBtn.textContent = `➡ Nivel ${currentLevel + 1}`;
      rankBtn.classList.add("hidden");
    } else {
      primBtn.textContent = "🔄 Reintentar nivel";
      rankBtn.classList.add("hidden");
    }
    primBtn.onclick = () => {
      Audio.playClick();
      if (!isOnline && won && !isTimeUp) currentLevel++;
      startSoloOrOnlineGame();
    };

    $("endModal").classList.remove("hidden");
  }

  /* ==================== DÚO PDI (sin dictado para que no se crucen voces) ==================== */
  function startDuoGame() {
    cleanupEngines();
    const token = ++startToken;
    if (Audio.setInGame) Audio.setInGame(true);
    startScreen.classList.add("hidden");
    gameScreen.classList.add("hidden");
    $("duoWinModal").classList.add("hidden");
    duoScreen.classList.remove("hidden");

    const duoGoal = 12;
    const duoHasTimer = onlineDuration > 0;
    remainingSeconds = onlineDuration;
    $("duoTimer").textContent = duoHasTimer ? formatTime(remainingSeconds) : "∞";
    $("duoTopName1").textContent = duoPlayerNames[0];
    $("duoTopName2").textContent = duoPlayerNames[1];
    $("duoHeaderName1").textContent = duoPlayerNames[0];
    $("duoHeaderName2").textContent = duoPlayerNames[1];
    ["duoScore1", "duoScore2", "duoHits1", "duoHits2"].forEach(id => { $(id).textContent = "0"; });
    $("duoMetaBadge").textContent = `Meta: ${duoGoal} aciertos`;

    const baseSeed = `DUO-${Date.now()}`;
    requestAnimationFrame(() => {
      if (token !== startToken) return;
      const accents = ["#1E6B38", "#C4492A"];
      for (let idx = 0; idx < 2; idx++) {
        duoEngines[idx] = new BubbleEngine($(`duoCanvas${idx}`), {
          cols: 7,
          initialRows: 4,
          goalHits: duoGoal,
          mode: "duo",
          grade: selectedGrade,
          subject: selectedSubject,
          seed: `${baseSeed}-P${idx}`,
          customQuestions: useCustomBank ? customBank : null,
          mathTopics: selectedMathTopics,
          showGuide: showAimGuide,
          profeSprites: null,
          profeHelp: false,
          accentColor: accents[idx],
          onPromptChange: (q) => { $(`duoPrompt${idx}`).textContent = q.prompt; },
          onHudUpdate: (st) => updateDuoPlayerHud(idx, st),
          onFeedback: (msg, tone) => showBanner($(`duoStatus${idx}`), `duo${idx}`, msg, tone),
          onMascotReaction: (mood, msg) => showMascotReaction($(`duoMascot${idx}`), $(`duoMascotImg${idx}`), $(`duoMascotSpeech${idx}`), `duo${idx}`, mood, msg),
          onLevelComplete: () => finishDuoGame(idx)
        });
      }
      if (duoHasTimer) {
        timerInterval = setInterval(() => {
          remainingSeconds--;
          $("duoTimer").textContent = formatTime(Math.max(0, remainingSeconds));
          if (remainingSeconds <= 0) finishDuoGame(null);
        }, 1000);
      }
    });
  }

  function updateDuoPlayerHud(idx, st) {
    $(`duoScore${idx + 1}`).textContent = st.score;
    $(`duoHits${idx + 1}`).textContent = st.hits;
    $(`d${idx}Dart`).textContent = st.powerups.dart;
    $(`d${idx}Bomb`).textContent = st.powerups.bomb;
    $(`d${idx}Ray`).textContent = st.powerups.ray;
    document.querySelectorAll(`.duo-pw-btn[data-duo-player="${idx}"]`).forEach(btn => {
      const pw = btn.dataset.duoPw;
      btn.classList.toggle("active-power", st.activePower === pw);
      btn.disabled = st.powerups[pw] <= 0;
    });
  }

  function finishDuoGame(winnerByGoal) {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    const s0 = duoEngines[0] ? duoEngines[0].getStats() : { score: 0, hits: 0 };
    const s1 = duoEngines[1] ? duoEngines[1].getStats() : { score: 0, hits: 0 };
    duoEngines.forEach(en => { if (en) { en.finished = true; en.setMove(0); } });
    Audio.playWin();

    const subjName = useCustomBank ? "Banco Profe" : Curriculum.getSubjectMeta(selectedSubject).name;
    [s0, s1].forEach((st, i) => {
      Classroom.recordEvaluation({
        student: duoPlayerNames[i],
        grade: selectedGrade,
        subject: selectedSubject,
        subjectName: subjName,
        mode: "duo",
        score: st.score,
        hits: st.hits,
        shots: st.shots || st.hits,
        accuracy: st.accuracy || 100,
        bestStreak: st.bestStreak || 0
      });
    });

    let title = "¡Empate perfecto!";
    let sub = "¡Ambos equipos jugaron de maravilla!";
    if (winnerByGoal === 0 || (winnerByGoal === null && s0.score > s1.score)) {
      title = `¡Gana ${duoPlayerNames[0]}! 🟢`;
      sub = winnerByGoal === 0 ? "Alcanzó primero la meta de aciertos" : "Mayor puntuación al acabar el tiempo";
    } else if (winnerByGoal === 1 || (winnerByGoal === null && s1.score > s0.score)) {
      title = `¡Gana ${duoPlayerNames[1]}! 🟠`;
      sub = winnerByGoal === 1 ? "Alcanzó primero la meta de aciertos" : "Mayor puntuación al acabar el tiempo";
    }

    $("duoWinnerTitle").textContent = title;
    $("duoWinnerSub").textContent = sub;
    $("duoFinalScore1").textContent = s0.score;
    $("duoFinalScore2").textContent = s1.score;
    $("duoFinalHits1").textContent = `${s0.hits} aciertos`;
    $("duoFinalHits2").textContent = `${s1.hits} aciertos`;
    $("duoWinModal").classList.remove("hidden");
  }

  /* ==================== EVENTOS DE JUEGO ==================== */
  function bindGameEvents() {
    $("backMenuBtn").onclick = goToMenu;
    $("duoBackBtn").onclick = goToMenu;
    $("endMenuBtn").onclick = goToMenu;
    $("duoWinMenuBtn").onclick = goToMenu;
    $("duoRematchBtn").onclick = () => { Audio.playClick(); startDuoGame(); };
    $("endRankingBtn").onclick = () => { Audio.playClick(); openRankingModal(); };

    $("swapBubbleBtn").onclick = () => { if (soloEngine) soloEngine.swapQuestion(); };
    $("speakPromptBtn").onclick = () => { if (lastSoloPromptText) speakQuestion(lastSoloPromptText); };

    $("dictationToggleBtn").onclick = () => {
      Audio.playClick();
      const on = Audio.toggleDictation();
      syncAudioButtons();
      if (on && lastSoloPromptText) speakQuestion(lastSoloPromptText);
    };

    $("padToggleBtn").onclick = () => { Audio.playClick(); padVisible = !padVisible; applyPadVisibility(); handleResize(); };

    document.querySelectorAll("#powerupsBar .power-btn").forEach(btn => {
      btn.onclick = () => { if (soloEngine) soloEngine.togglePower(btn.dataset.power); };
    });
    document.querySelectorAll(".duo-pw-btn[data-duo-pw]").forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.duoPlayer);
        if (duoEngines[idx]) duoEngines[idx].togglePower(btn.dataset.duoPw);
      };
    });
    document.querySelectorAll("[data-duo-swap]").forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.duoSwap);
        if (duoEngines[idx]) duoEngines[idx].swapQuestion();
      };
    });

    $("sfxToggleBtn").onclick = () => { Audio.toggleSfx(); syncAudioButtons(); };
    $("duoSfxBtn").onclick = () => { Audio.toggleSfx(); syncAudioButtons(); };
    $("musicToggleBtn").onclick = () => { Audio.toggleMusic(); syncAudioButtons(); };
    $("startGuideBtn").onclick = toggleAimGuide;
    $("guideToggleBtn").onclick = toggleAimGuide;
    $("duoGuideBtn").onclick = toggleAimGuide;

    const getFsElement = () =>
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement ||
      null;

    const isFsActive = () => !!getFsElement() || document.body.classList.contains("pseudo-fullscreen");

    const syncFsButtons = () => {
      const active = isFsActive();
      document.querySelectorAll(".fs-toggle-btn").forEach(b => {
        b.textContent = active ? "✕" : "⛶";
        b.title = active ? "Salir de pantalla completa (Esc)" : "Pantalla completa (PDI / Móvil)";
        b.classList.toggle("fs-active", active);
      });
    };

    const enterPseudoFs = () => {
      document.body.classList.add("pseudo-fullscreen");
      syncFsButtons();
      setTimeout(handleResize, 80);
    };

    const exitPseudoFs = () => {
      document.body.classList.remove("pseudo-fullscreen");
      syncFsButtons();
      setTimeout(handleResize, 80);
    };

    let fsFallbackTimer = null;

    const toggleFullscreen = () => {
      Audio.playClick();
      clearTimeout(fsFallbackTimer);
      if (isFsActive()) {
        const fsEl = getFsElement();
        if (fsEl) {
          try {
            const ex = document.exitFullscreen || document.webkitExitFullscreen || document.mozCancelFullScreen || document.msExitFullscreen;
            if (ex) {
              const r = ex.call(document);
              if (r && typeof r.catch === "function") r.catch(() => {});
            }
          } catch (_) {}
        }
        exitPseudoFs();
        return;
      }

      const el = document.documentElement;
      const req = el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen || el.msRequestFullscreen;
      if (req && document.fullscreenEnabled !== false) {
        try {
          const res = req.call(el);
          if (res && typeof res.then === "function") {
            res.then(() => {
              clearTimeout(fsFallbackTimer);
              if (!getFsElement()) enterPseudoFs();
              else { syncFsButtons(); handleResize(); }
            }).catch(() => {
              clearTimeout(fsFallbackTimer);
              enterPseudoFs();
            });
          }
          // Seguro por si el navegador/iframe deja la promesa colgada o ignora silenciosamente
          fsFallbackTimer = setTimeout(() => {
            if (!getFsElement()) enterPseudoFs();
            else { syncFsButtons(); handleResize(); }
          }, 180);
          return;
        } catch (_) {
          // Si falla la API nativa, entra al modo inmersivo CSS inmediatamente
        }
      }
      enterPseudoFs();
    };

    document.querySelectorAll(".fs-toggle-btn").forEach(btn => {
      btn.onclick = toggleFullscreen;
    });

    ["fullscreenchange", "webkitfullscreenchange", "mozfullscreenchange", "MSFullscreenChange"].forEach(ev => {
      document.addEventListener(ev, () => {
        if (!getFsElement()) document.body.classList.remove("pseudo-fullscreen");
        syncFsButtons();
        setTimeout(handleResize, 120);
      });
    });

    global.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        // Primero cierra modales abiertos; si no, sale de pseudo-fullscreen
        const openModal = document.querySelector(".modal-backdrop:not(.hidden)");
        if (openModal) {
          openModal.classList.add("hidden");
        } else if (document.body.classList.contains("pseudo-fullscreen")) {
          exitPseudoFs();
        }
      }
    });

    global.addEventListener("resize", handleResize);
    global.addEventListener("orientationchange", () => setTimeout(handleResize, 220));
    syncFsButtons();
  }

  function handleResize() {
    if (soloEngine) soloEngine.resize();
    duoEngines.forEach(en => { if (en) en.resize(); });
  }

  function openRankingModal() {
    const room = getOnlineRoomKey();
    const label = getOnlineRoomLabel();
    const list = Ranking.getRoomScores(room);
    $("rankingMeta").textContent = `Sala abierta · ${label} · Mejores puntuaciones`;
    const container = $("rankingList");
    if (!list.length) {
      container.innerHTML = `<div style="padding:1.25rem;text-align:center;color:#574E42;font-weight:700;">Aún no hay puntuaciones en la sala abierta de <strong>${escapeHtml(label)}</strong>.<br/>¡Juega una partida en Online Reto para estrenar el podio!</div>`;
    } else {
      const medals = ["🥇", "🥈", "🥉"];
      container.innerHTML = list.map((item, idx) => {
        const sub = Curriculum.getSubjectMeta(item.subject).short;
        return `
          <div class="rank-row ${idx === 0 ? "top1" : ""}">
            <div style="display:flex;align-items:center;gap:0.45rem;">
              <span class="rank-pos">${medals[idx] || `#${idx + 1}`}</span>
              <div>
                <div>${escapeHtml(item.name)}</div>
                <div class="rank-meta">${item.grade}º · ${escapeHtml(sub)} · ${item.accuracy}% · Racha ×${item.streak}</div>
              </div>
            </div>
            <div style="font-family:var(--font-display);font-size:1.05rem;color:#1E6B38;">${item.score} pts</div>
          </div>`;
      }).join("");
    }
    $("rankingModal").classList.remove("hidden");
  }

  function cleanupEngines() {
    startToken++;
    Audio.stopSpeaking();
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    if (soloEngine) { soloEngine.destroy(); soloEngine = null; }
    for (let i = 0; i < 2; i++) {
      if (duoEngines[i]) { duoEngines[i].destroy(); duoEngines[i] = null; }
    }
    Object.keys(keys).forEach(k => { keys[k] = false; });
  }

  function goToMenu() {
    Audio.playClick();
    if (Audio.setInGame) Audio.setInGame(false);
    cleanupEngines();
    gameScreen.classList.add("hidden");
    duoScreen.classList.add("hidden");
    $("endModal").classList.add("hidden");
    $("duoWinModal").classList.add("hidden");
    startScreen.classList.remove("hidden");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const sp = $("roamingSprite");
    if (sp) sp.style.opacity = "0";
    initMenu();
    syncAudioButtons();
    if (global.speechSynthesis) global.speechSynthesis.getVoices();
  });
})(window);
