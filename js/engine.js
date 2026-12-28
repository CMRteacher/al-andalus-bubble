/* ==========================================================================
   Al-Ándalus Bubble — Motor Arcade 90s (física exacta, respuestas siempre
   alcanzables, control por flechas, la Profe como operaria del cañón)
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});

  // Paleta realista de máquina arcade años 90
  const BUBBLE_PALETTES = [
    { name: "Esmeralda", hi: "#F2FFF4", mid: "#2D9B4E", deep: "#104A21", caustic: "#B8F7C8", particle: "#2D9B4E" },
    { name: "Oro Viejo", hi: "#FFFCE8", mid: "#E6A318", deep: "#825004", caustic: "#FFF0B3", particle: "#E6A318" },
    { name: "Carmesí",   hi: "#FFF2F0", mid: "#D93B2B", deep: "#78130B", caustic: "#FFC9C2", particle: "#D93B2B" },
    { name: "Cobalto",   hi: "#EDF7FF", mid: "#1F74BC", deep: "#0B3763", caustic: "#BEE0FF", particle: "#1F74BC" },
    { name: "Terracota", hi: "#FFF5EC", mid: "#D4642C", deep: "#70290B", caustic: "#FFD6BF", particle: "#D4642C" },
    { name: "Granada",   hi: "#FAF0FF", mid: "#8E44AD", deep: "#431757", caustic: "#EAC7FA", particle: "#8E44AD" }
  ];

  const HEX_DIRS_EVEN = [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];
  const HEX_DIRS_ODD = [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
  const MIN_A = -Math.PI + 0.19;
  const MAX_A = -0.19;

  class BubbleEngine {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.opts = Object.assign({
        cols: 9,
        initialRows: 5,
        goalHits: 10,
        mode: "solo",
        grade: 3,
        subject: "matematicas",
        seed: null,
        customQuestions: null,
        mathTopics: null,
        showGuide: true,
        province: null,
        profeSprites: null,
        profeHelp: false,
        accentColor: "#1E6B38",
        onPromptChange: () => {},
        onHudUpdate: () => {},
        onFeedback: () => {},
        onMascotReaction: () => {},
        onBonusTime: () => {},
        onLevelComplete: () => {},
        onGameOver: () => {}
      }, options || {});

      this.deck = AlAndalus.Curriculum.createQuestionDeck(
        this.opts.grade, this.opts.subject, this.opts.seed,
        this.opts.customQuestions, this.opts.mathTopics
      );
      this.rng = this.deck.rng;
      this.showGuide = this.opts.showGuide !== false;

      this.cols = this.opts.cols;
      this.maxRows = 12;
      this.parityOffset = 0;

      this.grid = [];
      this.currentQuestion = null;
      this.nextQuestion = null;
      this.score = 0;
      this.hits = 0;
      this.shots = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.consecutiveMisses = 0;
      this.mistakes = [];
      this.powerups = { dart: 3, bomb: 2, ray: 2 };
      this.activePower = null;
      this.paused = false;
      this.finished = false;

      this.aimAngle = -Math.PI / 2;
      this.targetAimAngle = -Math.PI / 2;
      this.moveDir = 0;
      this.activePointerId = null;
      this.cancelAim = false;
      this.projectile = null;
      this.shotColorIdx = 0;
      this.nextColorIdx = 1;
      this.recoil = 0;
      this.gearAngle = 0;
      this.boardSlideY = 0;

      // La Profe como operaria del cañón
      this.profeThrow = 0;
      this.profeCheer = 0;
      this.profeTalking = false;
      this.helpBombs = [];
      this._profeBox = null;

      this.particles = [];
      this.coins = [];
      this.shockwaves = [];
      this.fallingBubbles = [];
      this.floatingTexts = [];
      this.ambientMotes = [];
      this.shakeTime = 0;
      this.time = 0;
      this.rafId = null;
      this.lastTs = 0;

      this.width = 600;
      this.height = 500;
      this.R = 26;
      this.dx = 52;
      this.dy = 45;
      this.boardLeft = 20;
      this.boardRight = 580;
      this.topY = 36;
      this.launchX = 300;
      this.launchY = 452;
      this.dangerY = 390;

      this._bindEvents();
      this.resize();
      this._initMotes();
      this._initBoard();
      this._startLoop();
    }

    /* ---------- Geometría ---------- */
    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = rect.width;
      this.height = rect.height;
      this.canvas.width = Math.round(rect.width * dpr);
      this.canvas.height = Math.round(rect.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const padX = 16;
      const maxRByW = (this.width - padX * 2) / (this.cols * 2 + 0.25);
      const maxRByH = (this.height - 114) / (this.maxRows * 1.66);
      this.R = Math.max(16, Math.min(34, Math.min(maxRByW, maxRByH)));
      this.dx = this.R * 2;
      this.dy = this.R * Math.sqrt(3);

      const totalGridW = this.cols * this.dx;
      this.boardLeft = Math.max(10, (this.width - totalGridW) / 2);
      this.boardRight = this.boardLeft + totalGridW;
      this.topY = this.R + 18;
      this.launchX = this.width / 2;
      this.launchY = this.height - Math.max(48, this.R * 1.8);
      this.dangerY = this.launchY - this.R * 2.35;

      if (this.projectile) {
        this.projectile.x = Math.max(this.boardLeft + this.R, Math.min(this.boardRight - this.R, this.projectile.x));
      }
      this._profeBox = null;
    }

    _initMotes() {
      this.ambientMotes = [];
      for (let i = 0; i < 16; i++) {
        this.ambientMotes.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          r: 1.5 + Math.random() * 2.6,
          vy: -8 - Math.random() * 14,
          vx: (Math.random() - 0.5) * 10,
          alpha: 0.12 + Math.random() * 0.22
        });
      }
    }

    isOddRow(r) { return ((r + this.parityOffset) & 1) === 1; }
    colsForRow(r) { return this.isOddRow(r) ? this.cols - 1 : this.cols; }

    _baseX(r, c) {
      return this.boardLeft + this.R + (this.isOddRow(r) ? this.R : 0) + c * this.dx;
    }

    cellCenter(r, c) {
      return { x: this._baseX(r, c), y: this.topY + r * this.dy + this.boardSlideY };
    }

    getNeighbors(r, c) {
      const dirs = this.isOddRow(r) ? HEX_DIRS_ODD : HEX_DIRS_EVEN;
      const out = [];
      for (let i = 0; i < dirs.length; i++) {
        const nr = r + dirs[i][0];
        const nc = c + dirs[i][1];
        if (nr >= 0 && nr < this.maxRows && nc >= 0 && nc < this.colsForRow(nr)) out.push([nr, nc]);
      }
      return out;
    }

    /* ---------- Una burbuja está "expuesta" si ningún tiro recto desde abajo la bloquea ---------- */
    _isExposed(r, c) {
      const x = this._baseX(r, c);
      const lim = this.R * 1.7;
      for (let r2 = r + 1; r2 < this.grid.length; r2++) {
        const row = this.grid[r2];
        for (let c2 = 0; c2 < row.length; c2++) {
          if (row[c2] && Math.abs(this._baseX(r2, c2) - x) < lim) return false;
        }
      }
      return true;
    }

    /* ---------- Tablero ---------- */
    _poolLabels(questions) {
      const labels = [];
      questions.forEach(q => {
        if (!q) return;
        labels.push(q.answer);
        q.distractors.slice(0, 3).forEach(d => labels.push(d));
      });
      return labels;
    }

    _initBoard() {
      this.grid = [];
      for (let r = 0; r < this.maxRows; r++) {
        this.grid.push(new Array(this.colsForRow(r)).fill(null));
      }
      const seedQuestions = [];
      for (let i = 0; i < 6; i++) seedQuestions.push(this.deck.next());
      this.currentQuestion = seedQuestions[0];
      this.nextQuestion = seedQuestions[1];
      const labels = this._poolLabels(seedQuestions);

      for (let r = 0; r < this.opts.initialRows; r++) {
        for (let c = 0; c < this.colsForRow(r); c++) {
          this.grid[r][c] = {
            text: labels[Math.floor(this.rng() * labels.length)],
            colorIdx: Math.floor(this.rng() * BUBBLE_PALETTES.length),
            pulse: 0
          };
        }
      }

      this._ensureAnswerOnBoard(this.currentQuestion, 2);
      this._maybeSpawnSpecialBubble(true);
      this.shotColorIdx = Math.floor(this.rng() * BUBBLE_PALETTES.length);
      this.nextColorIdx = Math.floor(this.rng() * BUBBLE_PALETTES.length);
      this._emitPrompt();
      this._emitHud();
    }

    /* Garantiza que SIEMPRE haya respuestas correctas al alcance de un tiro directo */
    _ensureAnswerOnBoard(question, minCount, depth) {
      if (!question) return;
      depth = depth || 0;
      const ans = question.answer;
      let total = 0;
      const exposedAnswer = [];
      const exposedOther = [];

      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (!b) continue;
          total++;
          if (!this._isExposed(r, c)) continue;
          if (b.text === ans) exposedAnswer.push([r, c]);
          else if (!b.special) exposedOther.push([r, c]);
        }
      }

      if (total < Math.max(8, this.cols) && depth < 3) {
        this._prependNewRow();
        return this._ensureAnswerOnBoard(question, minCount, depth + 1);
      }

      const need = Math.max(0, (minCount || 2) - exposedAnswer.length);
      exposedOther.sort((a, b) => b[0] - a[0]);
      for (let i = 0; i < need && exposedOther.length; i++) {
        const span = Math.min(exposedOther.length, Math.max(3, this.cols));
        const idx = Math.floor(this.rng() * span);
        const cell = exposedOther.splice(idx, 1)[0];
        this.grid[cell[0]][cell[1]].text = ans;
        this.grid[cell[0]][cell[1]].pulse = 1;
      }
    }

    _prependNewRow() {
      this.parityOffset ^= 1;
      const newCols = this.colsForRow(0);
      const row = new Array(newCols).fill(null);
      const labels = this._poolLabels([this.currentQuestion, this.nextQuestion]);
      for (let c = 0; c < newCols; c++) {
        row[c] = {
          text: labels[Math.floor(this.rng() * labels.length)] || "?",
          colorIdx: Math.floor(this.rng() * BUBBLE_PALETTES.length),
          pulse: 0.6
        };
      }
      this.grid.unshift(row);
      this.grid.pop();
      this.boardSlideY = -this.dy;
      for (let r = 0; r < this.grid.length; r++) {
        const expected = this.colsForRow(r);
        while (this.grid[r].length > expected) this.grid[r].pop();
        while (this.grid[r].length < expected) this.grid[r].push(null);
      }
    }

    _maybeSpawnSpecialBubble(force) {
      let hasSpecial = false;
      const candidates = [];
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (!b) continue;
          if (b.special) hasSpecial = true;
          else if ((!this.currentQuestion || b.text !== this.currentQuestion.answer) && this._isExposed(r, c)) {
            candidates.push([r, c]);
          }
        }
      }
      if (hasSpecial || candidates.length < 2) return;
      if (!force && this.rng() > 0.34) return;
      const [rr, cc] = candidates[Math.floor(this.rng() * candidates.length)];
      const kind = this.rng() < 0.52 ? "rainbow" : "chest";
      this.grid[rr][cc].special = kind;
      this.grid[rr][cc].text = kind === "rainbow" ? "🌈" : "🎁";
      this.grid[rr][cc].pulse = 1;
    }

    /* ---------- Controles ---------- */
    _bindEvents() {
      this._onPointerDown = (e) => {
        if (this.paused || this.finished || this.activePointerId !== null) return;
        AlAndalus.Audio.unlock();
        e.preventDefault();
        this.activePointerId = e.pointerId;
        if (this.canvas.setPointerCapture) {
          try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
        }
        this._updateAimFromEvent(e);
      };

      this._onPointerMove = (e) => {
        if (this.paused || this.finished) return;
        if (this.activePointerId !== null) {
          if (e.pointerId !== this.activePointerId) return;
          this._updateAimFromEvent(e);
        } else if (e.pointerType === "mouse") {
          this._updateAimFromEvent(e);
        }
      };

      this._onPointerUp = (e) => {
        if (e.pointerId !== this.activePointerId) return;
        this.activePointerId = null;
        if (!this.paused && !this.finished) {
          this._updateAimFromEvent(e, true);
          if (!this.cancelAim) {
            this.aimAngle = this.targetAimAngle;
            this.fire();
          }
        }
        this.cancelAim = false;
      };

      this._onPointerCancel = (e) => {
        if (e.pointerId === this.activePointerId) {
          this.activePointerId = null;
          this.cancelAim = false;
        }
      };

      this.canvas.addEventListener("pointerdown", this._onPointerDown);
      this.canvas.addEventListener("pointermove", this._onPointerMove);
      this.canvas.addEventListener("pointerup", this._onPointerUp);
      this.canvas.addEventListener("pointercancel", this._onPointerCancel);
    }

    _updateAimFromEvent(e, isRelease) {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const dx = x - this.launchX;
      const dy = y - this.launchY;

      if (y > this.launchY + this.R * 0.78) {
        this.cancelAim = true;
        return;
      }
      this.cancelAim = false;

      let angle = Math.atan2(dy, dx);
      if (angle > 0) angle = dx < 0 ? MIN_A : MAX_A;
      else angle = Math.max(MIN_A, Math.min(MAX_A, angle));
      this.targetAimAngle = angle;
      if (isRelease) {
        this.gearAngle += (angle - this.aimAngle) * 2.6;
        this.aimAngle = angle;
      }
    }

    /* Movimiento continuo con flechas / botones táctiles: dir = -1, 0, 1 */
    setMove(dir) {
      this.moveDir = dir > 0 ? 1 : dir < 0 ? -1 : 0;
    }

    nudgeAim(deltaRad) {
      this.targetAimAngle = Math.max(MIN_A, Math.min(MAX_A, this.targetAimAngle + deltaRad));
    }

    setShowGuide(enabled) { this.showGuide = !!enabled; }
    setProfeTalking(on) { this.profeTalking = !!on; }

    /* ---------- Acciones ---------- */
    togglePower(kind) {
      if (this.paused || this.finished) return;
      if (!this.powerups[kind] || this.powerups[kind] <= 0) {
        this.opts.onFeedback("No te quedan usos de este comodín", "warn");
        return;
      }
      this.activePower = this.activePower === kind ? null : kind;
      AlAndalus.Audio.playClick();
      this._emitHud();
    }

    swapQuestion() {
      if (this.paused || this.finished || this.projectile) return;
      AlAndalus.Audio.playClick();
      const tmp = this.currentQuestion;
      this.currentQuestion = this.nextQuestion || this.deck.next();
      this.nextQuestion = this.deck.next() || tmp;
      this.consecutiveMisses = 0;
      this._ensureAnswerOnBoard(this.currentQuestion, 2);
      this._emitPrompt();
      this.opts.onFeedback("Pregunta cambiada 🔄", "neutral");
    }

    fire() {
      if (this.paused || this.finished || this.projectile) return;
      const speed = Math.max(840, this.R * 37);
      const power = this.activePower;
      if (power && this.powerups[power] > 0) {
        this.powerups[power]--;
        this.activePower = null;
        AlAndalus.Audio.playPowerup(power);
        if (power === "bomb") this.profeThrow = 1;
      } else {
        AlAndalus.Audio.playShoot();
      }

      this.recoil = 1;
      const mx = this.launchX + Math.cos(this.aimAngle) * this.R * 1.45;
      const my = this.launchY + Math.sin(this.aimAngle) * this.R * 1.45;
      this._spawnParticles(mx, my, "#E6A318", 9);

      this.projectile = {
        x: this.launchX,
        y: this.launchY,
        vx: Math.cos(this.aimAngle) * speed,
        vy: Math.sin(this.aimAngle) * speed,
        colorIdx: this.shotColorIdx,
        power: power || null,
        age: 0,
        trail: []
      };

      this.shotColorIdx = this.nextColorIdx;
      this.nextColorIdx = Math.floor(this.rng() * BUBBLE_PALETTES.length);
      this.shots++;
      this._emitHud();
    }

    /* ---------- Simulación ---------- */
    _step(dt) {
      this.time += dt;
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.recoil > 0) this.recoil = Math.max(0, this.recoil - dt * 7.2);
      if (this.profeThrow > 0) this.profeThrow = Math.max(0, this.profeThrow - dt * 1.1);
      if (this.profeCheer > 0) this.profeCheer = Math.max(0, this.profeCheer - dt);
      if (this.boardSlideY < 0) this.boardSlideY = Math.min(0, this.boardSlideY + this.dy * 4.5 * dt);

      // Movimiento continuo del cañón (teclado / botones)
      if (this.moveDir !== 0) {
        this.targetAimAngle = Math.max(MIN_A, Math.min(MAX_A, this.targetAimAngle + this.moveDir * 1.7 * dt));
      }
      const diff = this.targetAimAngle - this.aimAngle;
      if (Math.abs(diff) > 0.0008) {
        const d = diff * Math.min(1, dt * 22);
        this.aimAngle += d;
        this.gearAngle += d * 2.6;
      }

      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) { m.y = this.height + 10; m.x = Math.random() * this.width; }
      }

      // Rebote elástico de las burbujas
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (!b) continue;
          if (b.pulse > 0) b.pulse = Math.max(0, b.pulse - dt * 2.2);
          if (b.ox || b.oy || b.vx || b.vy) {
            const damp = Math.pow(0.06, dt);
            b.vx = ((b.vx || 0) - (b.ox || 0) * 170 * dt) * damp;
            b.vy = ((b.vy || 0) - (b.oy || 0) * 170 * dt) * damp;
            b.ox = (b.ox || 0) + b.vx * dt;
            b.oy = (b.oy || 0) + b.vy * dt;
            if (Math.abs(b.ox) < 0.08 && Math.abs(b.oy) < 0.08 && Math.abs(b.vx) < 0.5 && Math.abs(b.vy) < 0.5) {
              b.ox = 0; b.oy = 0; b.vx = 0; b.vy = 0;
            }
          }
        }
      }

      for (let i = this.coins.length - 1; i >= 0; i--) {
        const cn = this.coins[i];
        cn.vy += 980 * dt;
        cn.x += cn.vx * dt;
        cn.y += cn.vy * dt;
        cn.spin += 11 * dt;
        cn.life -= dt * 0.9;
        if (cn.life <= 0 || cn.y > this.height + 30) this.coins.splice(i, 1);
      }

      // Bombas de ayuda lanzadas por la Profe
      for (let i = this.helpBombs.length - 1; i >= 0; i--) {
        const hb = this.helpBombs[i];
        hb.t += dt / hb.dur;
        hb.spin += dt * 9;
        if (hb.t >= 1) {
          this.helpBombs.splice(i, 1);
          this._explodeHelpBomb(hb);
        }
      }

      if (this.projectile) this._stepProjectile(dt);

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 11);
        sw.alpha -= dt * 2.4;
        if (sw.alpha <= 0) this.shockwaves.splice(i, 1);
      }

      for (let i = this.fallingBubbles.length - 1; i >= 0; i--) {
        const fb = this.fallingBubbles[i];
        fb.vy += 1250 * dt;
        fb.x += fb.vx * dt;
        fb.y += fb.vy * dt;
        fb.alpha = Math.max(0, fb.alpha - dt * 0.72);
        if (fb.y > this.height + this.R * 2 || fb.alpha <= 0.02) this.fallingBubbles.splice(i, 1);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 450 * dt;
        pt.life -= dt * 1.75;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 50 * dt;
        ft.life -= dt * 1.05;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    _stepProjectile(dt) {
      const p = this.projectile;
      p.age += dt;
      if (p.age > 3.5) { this._resolveCeilingImpact(p); return; }

      const totalDist = Math.hypot(p.vx * dt, p.vy * dt);
      const steps = Math.max(6, Math.ceil(totalDist / 3.5));
      const subDt = dt / steps;
      const minX = this.boardLeft + this.R;
      const maxX = this.boardRight - this.R;

      for (let s = 0; s < steps; s++) {
        p.x += p.vx * subDt;
        p.y += p.vy * subDt;

        if (p.x <= minX) {
          p.x = minX + (minX - p.x);
          p.vx = Math.abs(p.vx);
          AlAndalus.Audio.playBounce();
          this._spawnParticles(minX, p.y, "#E6A318", 8);
          this._spawnShockwave(minX, p.y, "#E6A318", this.R * 1.1);
        } else if (p.x >= maxX) {
          p.x = maxX - (p.x - maxX);
          p.vx = -Math.abs(p.vx);
          AlAndalus.Audio.playBounce();
          this._spawnParticles(maxX, p.y, "#E6A318", 8);
          this._spawnShockwave(maxX, p.y, "#E6A318", this.R * 1.1);
        }

        const hit = this._findCollidingBubble(p.x, p.y);
        if (hit) {
          const finalHit = this._preferCorrectOnGraze(p.x, p.y, hit);
          this._resolveImpact(p, finalHit.r, finalHit.c);
          return;
        }
        if (p.y <= this.topY) { this._resolveCeilingImpact(p); return; }
      }

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 12) p.trail.shift();
    }

    _findCollidingBubble(px, py) {
      let best = null;
      let bestDist = Infinity;
      const threshold = this.R * 1.72;
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          if (!this.grid[r][c]) continue;
          const pos = this.cellCenter(r, c);
          const d = Math.hypot(px - pos.x, py - pos.y);
          if (d <= threshold && d < bestDist) { bestDist = d; best = { r, c }; }
        }
      }
      return best;
    }

    // Asistencia justa en roces: si rozas otra burbuja pero casi tocas una correcta, cuenta la correcta
    _preferCorrectOnGraze(px, py, hit) {
      if (!this.currentQuestion) return hit;
      const cur = this.grid[hit.r][hit.c];
      if (cur && (cur.text === this.currentQuestion.answer || cur.special)) return hit;
      const grazeR = this.R * 1.88;
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (!b) continue;
          if (b.text === this.currentQuestion.answer || b.special) {
            const pos = this.cellCenter(r, c);
            if (Math.hypot(px - pos.x, py - pos.y) <= grazeR) return { r, c };
          }
        }
      }
      return hit;
    }

    _randomDistractor() {
      const q = this.currentQuestion;
      if (!q || !q.distractors.length) return "?";
      return q.distractors[Math.floor(this.rng() * q.distractors.length)];
    }

    _resolveCeilingImpact(p) {
      this.projectile = null;
      if (p.power === "ray") { this._triggerRay(0); return; }
      const spot = this._findNearestEmptyCell(p.x, this.topY);
      if (spot) this.grid[spot.r][spot.c] = { text: this._randomDistractor(), colorIdx: p.colorIdx, pulse: 0.6 };
      this._handleMiss();
    }

    _resolveImpact(p, hr, hc) {
      this.projectile = null;
      const target = this.grid[hr][hc];
      if (!target) return;
      const q = this.currentQuestion;
      const isAnswer = (b) => q && b && b.text === q.answer;

      const posImpact = this.cellCenter(hr, hc);
      this._applyElasticShock(posImpact.x, posImpact.y, this.R * 4.2, 165);

      if (p.power === "dart") {
        const ok = isAnswer(target);
        this._popCells([[hr, hc]], ok ? 140 : 75, "📌 ¡Pincho!");
        if (ok) this._registerCorrectHit(false);
        else this._afterNonHit();
        return;
      }

      if (p.power === "bomb") {
        const cells = [[hr, hc]];
        let ok = isAnswer(target);
        this.getNeighbors(hr, hc).forEach(([nr, nc]) => {
          if (this.grid[nr][nc]) {
            if (isAnswer(this.grid[nr][nc])) ok = true;
            cells.push([nr, nc]);
          }
        });
        this._spawnShockwave(posImpact.x, posImpact.y, "#E6A318", this.R * 3.8);
        this._popCells(cells, 45, "💣 ¡Bomba!");
        this.shakeTime = 0.28;
        if (ok) this._registerCorrectHit(false);
        else this._afterNonHit();
        return;
      }

      if (p.power === "ray") { this._triggerRay(hr); return; }

      if (target.special === "rainbow") {
        const cells = [[hr, hc]];
        this.getNeighbors(hr, hc).forEach(([nr, nc]) => { if (this.grid[nr][nc]) cells.push([nr, nc]); });
        this._spawnShockwave(posImpact.x, posImpact.y, "#E6A318", this.R * 3.5);
        this._popCells(cells, 65, "🌈 ¡Arcoíris!");
        this.shakeTime = 0.22;
        this._registerCorrectHit(false);
        return;
      }

      if (target.special === "chest") {
        this._spawnShockwave(posImpact.x, posImpact.y, "#F4CE6A", this.R * 3.2);
        this._spawnParticles(posImpact.x, posImpact.y, "#E6A318", 22);
        this._popCells([[hr, hc]], 250, "🎁 ¡Cofre Andaluz!");
        AlAndalus.Audio.playBonusTime();
        if (this.opts.mode === "online") {
          this.opts.onBonusTime(10);
          this.opts.onFeedback("🎁 ¡Cofre Andaluz! +250 pts y +10s ⏱️", "good");
          this.opts.onMascotReaction("happy", "¡Tesoro encontrado! +250 pts y +10s 🎁");
        } else {
          this.opts.onFeedback("🎁 ¡Cofre Andaluz! +250 puntos extra", "good");
          this.opts.onMascotReaction("happy", "¡Menudo tesoro andaluz! +250 pts 🎁");
        }
        this._afterNonHit();
        return;
      }

      if (isAnswer(target)) {
        const cluster = this._collectCluster(hr, hc, target.colorIdx, target.text);
        this._registerCorrectHit(true, cluster);
      } else {
        const spot = this._findNearestEmptyCell(p.x, p.y);
        if (spot) this.grid[spot.r][spot.c] = { text: this._randomDistractor() || target.text, colorIdx: p.colorIdx, pulse: 0.7 };
        this._handleMiss();
      }
    }

    _afterNonHit() {
      this._ensureAnswerOnBoard(this.currentQuestion, 2);
      this._emitHud();
    }

    _triggerRay(rowIdx) {
      const cells = [];
      let ok = false;
      const q = this.currentQuestion;
      for (let c = 0; c < this.grid[rowIdx].length; c++) {
        const b = this.grid[rowIdx][c];
        if (b) {
          if (q && b.text === q.answer) ok = true;
          cells.push([rowIdx, c]);
        }
      }
      this._popCells(cells, 40, "⚡ ¡Rayo Fila!");
      this.shakeTime = 0.22;
      if (ok) this._registerCorrectHit(false);
      else this._afterNonHit();
    }

    _collectCluster(startR, startC, colorIdx, answerText) {
      const visited = new Set([`${startR},${startC}`]);
      const queue = [[startR, startC]];
      const result = [[startR, startC]];
      while (queue.length) {
        const [r, c] = queue.shift();
        const neigh = this.getNeighbors(r, c);
        for (let i = 0; i < neigh.length; i++) {
          const [nr, nc] = neigh[i];
          const key = `${nr},${nc}`;
          if (visited.has(key)) continue;
          const b = this.grid[nr][nc];
          if (b && !b.special && (b.colorIdx === colorIdx || b.text === answerText)) {
            visited.add(key);
            queue.push([nr, nc]);
            result.push([nr, nc]);
          }
        }
      }
      return result;
    }

    _popCells(cells, ptsPerBubble, label) {
      if (!cells.length) return 0;
      let sumX = 0, sumY = 0, n = 0;
      cells.forEach(([r, c]) => {
        const b = this.grid[r][c];
        if (!b) return;
        const pos = this.cellCenter(r, c);
        sumX += pos.x; sumY += pos.y; n++;
        const pal = BUBBLE_PALETTES[b.colorIdx % BUBBLE_PALETTES.length];
        this._spawnParticles(pos.x, pos.y, pal.particle, 12);
        this._spawnShockwave(pos.x, pos.y, pal.mid, this.R * 1.85);
        this.grid[r][c] = null;
      });
      if (!n) return 0;

      const basePts = n * ptsPerBubble;
      this.score += basePts;
      const cx = sumX / n;
      const cy = sumY / n;
      this._spawnCoins(cx, cy, Math.min(10, 3 + n));
      this.floatingTexts.push({ x: cx, y: cy, text: `${label} +${basePts}`, color: "#1E6B38", life: 1.1 });

      const fallen = this._dropFloatingBubbles();
      if (fallen > 0) {
        const bonus = fallen * 35;
        this.score += bonus;
        AlAndalus.Audio.playAvalanche(fallen);
        this.floatingTexts.push({ x: this.width / 2, y: cy + 28, text: `🌊 ¡Avalancha ×${fallen}! +${bonus}`, color: "#C4492A", life: 1.3 });
      }
      return fallen;
    }

    _dropFloatingBubbles() {
      const anchored = new Set();
      const queue = [];
      for (let c = 0; c < this.grid[0].length; c++) {
        if (this.grid[0][c]) { anchored.add(`0,${c}`); queue.push([0, c]); }
      }
      while (queue.length) {
        const [r, c] = queue.shift();
        const neigh = this.getNeighbors(r, c);
        for (let i = 0; i < neigh.length; i++) {
          const [nr, nc] = neigh[i];
          const key = `${nr},${nc}`;
          if (!anchored.has(key) && this.grid[nr][nc]) { anchored.add(key); queue.push([nr, nc]); }
        }
      }
      let count = 0;
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (b && !anchored.has(`${r},${c}`)) {
            const pos = this.cellCenter(r, c);
            this.fallingBubbles.push({
              x: pos.x, y: pos.y,
              vx: (this.rng() - 0.5) * 150, vy: -100 - this.rng() * 90,
              colorIdx: b.colorIdx, text: b.text, alpha: 1
            });
            this.grid[r][c] = null;
            count++;
          }
        }
      }
      return count;
    }

    _registerCorrectHit(popClusterNow, cluster) {
      this.hits++;
      this.streak++;
      this.consecutiveMisses = 0;
      this.profeCheer = 1.4;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      AlAndalus.Audio.playPop(this.streak);

      if (popClusterNow && cluster) {
        const mult = Math.min(4, 1 + Math.floor((this.streak - 1) / 2));
        this._popCells(cluster, 50 * mult, this.streak >= 2 ? `¡Combo ×${this.streak}!` : "¡Bien!");
      }

      if (this.opts.mode === "online" && this.streak > 0 && this.streak % 3 === 0) {
        AlAndalus.Audio.playBonusTime();
        this.opts.onBonusTime(5);
        this.floatingTexts.push({ x: this.width / 2, y: this.height * 0.42, text: "⏱️ +5s por racha!", color: "#D48E15", life: 1.35 });
      }

      const cheers = ["¡Olé, qué puntería!", "¡Brillante, sigue así!", "¡De matrícula de honor!", "¡Eres un/a crack!", "¡Fabuloso, genial!"];
      const cheerMsg = cheers[this.hits % cheers.length];

      // Comodín de regalo cada 3 aciertos seguidos
      if (this.streak > 0 && this.streak % 3 === 0) {
        const kinds = ["dart", "bomb", "ray"];
        const prize = kinds[Math.floor(this.rng() * kinds.length)];
        this.powerups[prize]++;
        const names = { dart: "📌 Pincho", bomb: "💣 Bomba", ray: "⚡ Rayo" };
        const msg = `¡Racha ×${this.streak}! Ganas +1 ${names[prize]}`;
        this.opts.onFeedback(msg, "good");
        this.opts.onMascotReaction("happy", msg);
      } else {
        this.opts.onFeedback(cheerMsg, "good");
        this.opts.onMascotReaction("happy", cheerMsg);
      }

      if (this.opts.mode !== "online" && this.hits >= this.opts.goalHits) {
        this.finished = true;
        this._emitHud();
        this.opts.onLevelComplete(this.getStats());
        return;
      }

      this.currentQuestion = this.nextQuestion || this.deck.next();
      this.nextQuestion = this.deck.next();
      this._ensureAnswerOnBoard(this.currentQuestion, 2);
      this._maybeSpawnSpecialBubble(false);
      this._emitPrompt();
      this._emitHud();
    }

    _handleMiss() {
      this.streak = 0;
      this.consecutiveMisses++;
      AlAndalus.Audio.playMiss();
      this.shakeTime = 0.16;

      const encouragements = [
        "¡Casi! Tú puedes, inténtalo otra vez 💪",
        "¡No pasa nada! De los fallos se aprende 🌟",
        "¡Muy cerca! Mira bien la pista 👇",
        "¡Ánimo, a la siguiente aciertas! ✨"
      ];
      const q = this.currentQuestion;
      if (q) {
        const already = this.mistakes.some(m => m.prompt === q.prompt);
        if (!already && this.mistakes.length < 6) {
          this.mistakes.push({ prompt: q.prompt, answer: q.answer, tip: q.tip });
        }
        this.opts.onFeedback(`Pista: ${q.tip}`, "warn");
        this.opts.onMascotReaction("encourage", encouragements[(this.shots + this.consecutiveMisses) % encouragements.length]);
      }

      this._checkDangerLine();
      if (this.finished) { this._emitHud(); return; }

      // El nuevo tapón pudo tapar las respuestas: se reponen a la vista
      this._ensureAnswerOnBoard(this.currentQuestion, 2);

      // Ayuda de la Profe: tras 3 fallos seguidos lanza una bomba a la respuesta
      if (this.opts.profeHelp && this.consecutiveMisses >= 3) {
        this._profeHelp();
        this.consecutiveMisses = 0;
      }
      this._emitHud();
    }

    _checkDangerLine() {
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          if (!this.grid[r][c]) continue;
          const pos = this.cellCenter(r, c);
          if (pos.y + this.R >= this.dangerY) {
            if (this.opts.mode === "duo") {
              for (let rr = this.grid.length - 1; rr >= Math.max(0, this.grid.length - 3); rr--) {
                for (let cc = 0; cc < this.grid[rr].length; cc++) this.grid[rr][cc] = null;
              }
              this.score = Math.max(0, this.score - 50);
              this.opts.onFeedback("¡Línea alcanzada! -50 pts", "warn");
            } else {
              this.finished = true;
              this.opts.onGameOver(this.getStats());
            }
            return;
          }
        }
      }
    }

    _findNearestEmptyCell(x, y) {
      let best = null;
      let bestDist = Infinity;
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          if (this.grid[r][c]) continue;
          const anchored = r === 0 || this.getNeighbors(r, c).some(([nr, nc]) => !!this.grid[nr][nc]);
          if (!anchored) continue;
          const pos = this.cellCenter(r, c);
          const d = Math.hypot(x - pos.x, y - pos.y);
          if (d < bestDist) { bestDist = d; best = { r, c }; }
        }
      }
      return best;
    }

    /* ---------- La Profe lanza una bomba de ayuda ---------- */
    _layoutProfe() {
      if (this._profeBox) return this._profeBox;
      const sprites = this.opts.profeSprites;
      const idle = sprites && sprites.idle;
      let aspect = 0.72;
      if (idle && idle.naturalWidth) aspect = idle.naturalWidth / idle.naturalHeight;
      const h = Math.min(this.R * 4.1, this.height * 0.26);
      const w = h * aspect;
      const cx = Math.max(this.boardLeft + w * 0.5 + 2, this.launchX - this.R * 3.4 - w * 0.5);
      this._profeBox = { cx, bottom: this.height - 2, w, h };
      return this._profeBox;
    }

    _profeHandPos() {
      const b = this._layoutProfe();
      return { x: b.cx + b.w * 0.22, y: b.bottom - b.h * 0.78 };
    }

    _profeHelp() {
      if (this.helpBombs.length || !this.currentQuestion) return;
      const ans = this.currentQuestion.answer;
      let cands = [];
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (b && b.text === ans && this._isExposed(r, c)) cands.push([r, c]);
        }
      }
      if (!cands.length) {
        for (let r = 0; r < this.grid.length; r++) {
          for (let c = 0; c < this.grid[r].length; c++) {
            if (this.grid[r][c] && this.grid[r][c].text === ans) cands.push([r, c]);
          }
        }
      }
      if (!cands.length) return;
      cands.sort((a, b) => b[0] - a[0]);
      const [tr, tc] = cands[0];
      const hand = this._profeHandPos();
      const tp = this.cellCenter(tr, tc);
      this.profeThrow = 1;
      this.helpBombs.push({ sx: hand.x, sy: hand.y, tx: tp.x, ty: tp.y, r: tr, c: tc, t: 0, dur: 0.95, spin: 0 });
      if (AlAndalus.Audio.playThrow) AlAndalus.Audio.playThrow();
      this.opts.onFeedback("🧑‍🏫 ¡La profe te lanza una bomba de ayuda!", "good");
      this.opts.onMascotReaction("encourage", "¡Tranquilo/a! La profe te echa una mano 💣");
    }

    _explodeHelpBomb(hb) {
      this._spawnShockwave(hb.tx, hb.ty, "#D48E15", this.R * 3.6);
      this._spawnParticles(hb.tx, hb.ty, "#E6A318", 16);
      AlAndalus.Audio.playPowerup("bomb");
      this.shakeTime = 0.25;
      const b = this.grid[hb.r] && this.grid[hb.r][hb.c];
      if (b && this.currentQuestion && b.text === this.currentQuestion.answer) {
        const cells = [[hb.r, hb.c]];
        this.getNeighbors(hb.r, hb.c).forEach(([nr, nc]) => { if (this.grid[nr][nc]) cells.push([nr, nc]); });
        this._popCells(cells, 45, "💣 ¡Ayuda de la profe!");
        this._registerCorrectHit(false);
        this.streak = 0;
      }
    }

    /* ---------- Efectos ---------- */
    _spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = this.rng() * Math.PI * 2;
        const spd = 80 + this.rng() * 210;
        this.particles.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 50,
          r: 2.5 + this.rng() * 4.2, color, life: 1
        });
      }
    }

    _spawnShockwave(x, y, color, maxR) {
      this.shockwaves.push({ x, y, r: this.R * 0.4, maxR, color, alpha: 0.85 });
    }

    _spawnCoins(x, y, count) {
      for (let i = 0; i < count; i++) {
        const a = -Math.PI * 0.85 + this.rng() * Math.PI * 0.7;
        const spd = 190 + this.rng() * 220;
        this.coins.push({
          x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 90,
          spin: this.rng() * Math.PI * 2, r: 6 + this.rng() * 3.5, life: 1.25
        });
      }
    }

    _applyElasticShock(ix, iy, radius, strength) {
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (!b) continue;
          const pos = this.cellCenter(r, c);
          const dx = pos.x - ix;
          const dy = pos.y - iy;
          const d = Math.hypot(dx, dy);
          if (d > 1 && d < radius) {
            const f = (1 - d / radius) * strength;
            b.vx = (b.vx || 0) + (dx / d) * f;
            b.vy = (b.vy || 0) + (dy / d) * f;
          }
        }
      }
    }

    /* ---------- Guía de apuntado (mismo origen y paso que el proyectil) ---------- */
    _computeAimPath() {
      const pts = [{ x: this.launchX, y: this.launchY }];
      let x = this.launchX;
      let y = this.launchY;
      let dx = Math.cos(this.aimAngle);
      const dy = Math.sin(this.aimAngle);
      const step = 3.5;
      const minX = this.boardLeft + this.R;
      const maxX = this.boardRight - this.R;
      let bounces = 0;

      for (let i = 0; i < 420; i++) {
        x += dx * step;
        y += dy * step;
        if (x <= minX) {
          x = minX + (minX - x); dx = Math.abs(dx); bounces++;
          pts.push({ x: minX, y });
          if (bounces > 2) break;
        } else if (x >= maxX) {
          x = maxX - (x - maxX); dx = -Math.abs(dx); bounces++;
          pts.push({ x: maxX, y });
          if (bounces > 2) break;
        }
        if (y <= this.topY) { pts.push({ x, y: this.topY }); break; }
        if (this._findCollidingBubble(x, y)) { pts.push({ x, y }); break; }
      }
      if (pts.length === 1) pts.push({ x, y });
      return pts;
    }

    /* ==================== RENDER ==================== */
    _render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, this.width, this.height);
      this._drawAtmosphere();

      if (this.shakeTime > 0) {
        const mag = this.shakeTime * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      this._drawFrame();

      if (!this.projectile && !this.finished && this.showGuide) this._drawAimPearls();

      const hintActive = this.consecutiveMisses >= 2 && this.currentQuestion;
      for (let r = 0; r < this.grid.length; r++) {
        for (let c = 0; c < this.grid[r].length; c++) {
          const b = this.grid[r][c];
          if (!b) continue;
          const pos = this.cellCenter(r, c);
          const scale = 1 + b.pulse * 0.12;
          const hinted = hintActive && b.text === this.currentQuestion.answer;
          this._drawBubble3D(pos.x + (b.ox || 0), pos.y + (b.oy || 0), this.R * 0.96 * scale, b.colorIdx, b.text, 1, null, hinted, b.special);
        }
      }

      for (let i = 0; i < this.fallingBubbles.length; i++) {
        const fb = this.fallingBubbles[i];
        this._drawBubble3D(fb.x, fb.y, this.R * 0.92, fb.colorIdx, fb.text, fb.alpha);
      }

      if (this.projectile) {
        const p = this.projectile;
        for (let i = 0; i < p.trail.length; i++) {
          const tr = p.trail[i];
          const ratio = (i + 1) / p.trail.length;
          ctx.fillStyle = `rgba(230, 163, 24, ${ratio * 0.38})`;
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, this.R * 0.42 * ratio, 0, Math.PI * 2);
          ctx.fill();
        }
        this._drawLauncherOrb(p.x, p.y, p.colorIdx, p.power, 0.95);
      }

      for (let i = 0; i < this.shockwaves.length; i++) {
        const sw = this.shockwaves[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      this._drawProfeOperator();
      this._drawCannon();
      this._drawHelpBombs();

      for (let i = 0; i < this.coins.length; i++) {
        const cn = this.coins[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, cn.life));
        ctx.translate(cn.x, cn.y);
        const rx = Math.max(1.8, Math.abs(Math.cos(cn.spin)) * cn.r);
        const g = ctx.createLinearGradient(-rx, -cn.r, rx, cn.r);
        g.addColorStop(0, "#FFF7B8");
        g.addColorStop(0.5, "#E6A318");
        g.addColorStop(1, "#8A5604");
        ctx.fillStyle = g;
        ctx.strokeStyle = "#6B4003";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, cn.r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(pt.x - pt.r * 0.25, pt.y - pt.r * 0.25, pt.r * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = 0; i < this.floatingTexts.length; i++) {
        const ft = this.floatingTexts[i];
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life));
        ctx.font = `800 ${Math.round(Math.max(15, this.R * 0.65))}px "Fredoka", "Trebuchet MS", sans-serif`;
        ctx.textAlign = "center";
        ctx.lineWidth = 4.5;
        ctx.strokeStyle = "#FCF7EB";
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawAtmosphere() {
      const ctx = this.ctx;
      const prov = this.opts.province;
      const W = this.width;
      const H = this.height;

      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, prov ? prov.bgTop : "#D9EBF7");
      bg.addColorStop(0.55, prov ? prov.bgMid : "#F7EEDA");
      bg.addColorStop(1, prov ? prov.bgBot : "#E5D0A6");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      const sunX = W * 0.16, sunY = H * 0.08;
      const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, W * 0.65);
      glow.addColorStop(0, prov ? prov.sun : "rgba(255, 232, 160, 0.6)");
      glow.addColorStop(1, "rgba(255, 232, 160, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      ctx.translate(sunX, sunY);
      ctx.rotate(this.time * 0.04);
      ctx.fillStyle = "rgba(255, 240, 190, 0.14)";
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-22, Math.max(W, H));
        ctx.lineTo(22, Math.max(W, H));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.save();
      for (let i = 0; i < 3; i++) {
        const cx = ((this.time * (12 + i * 4.5) + i * (W * 0.42)) % (W + 200)) - 100;
        const cy = H * (0.12 + i * 0.1);
        const s = 0.78 + i * 0.18;
        ctx.fillStyle = "rgba(160, 190, 210, 0.4)";
        ctx.beginPath();
        ctx.arc(cx, cy + 5 * s, 23 * s, 0, Math.PI * 2);
        ctx.arc(cx + 22 * s, cy - 2 * s, 27 * s, 0, Math.PI * 2);
        ctx.arc(cx + 48 * s, cy + 5 * s, 21 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(cx, cy, 22 * s, 0, Math.PI * 2);
        ctx.arc(cx + 22 * s, cy - 8 * s, 26 * s, 0, Math.PI * 2);
        ctx.arc(cx + 48 * s, cy, 20 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Escenario por capas: Sierra Nevada, Giralda, Mezquita, Alhambra, cipreses
      const baseH = H;
      ctx.save();
      const mtn = ctx.createLinearGradient(0, baseH - 210, 0, baseH);
      mtn.addColorStop(0, "rgba(30, 107, 56, 0.2)");
      mtn.addColorStop(1, "rgba(24, 48, 82, 0.08)");
      ctx.fillStyle = mtn;
      ctx.beginPath();
      ctx.moveTo(0, baseH);
      ctx.lineTo(0, baseH - 125);
      ctx.quadraticCurveTo(W * 0.18, baseH - 198, W * 0.36, baseH - 120);
      ctx.quadraticCurveTo(W * 0.58, baseH - 210, W * 0.8, baseH - 126);
      ctx.quadraticCurveTo(W * 0.92, baseH - 165, W, baseH - 108);
      ctx.lineTo(W, baseH);
      ctx.closePath();
      ctx.fill();

      const skyY = baseH - 58;
      const gx = W * 0.11;
      ctx.fillStyle = "rgba(218, 170, 98, 0.36)";
      ctx.fillRect(gx - 14, skyY - 86, 14, 144);
      ctx.fillStyle = "rgba(150, 104, 40, 0.34)";
      ctx.fillRect(gx, skyY - 86, 14, 144);
      ctx.fillStyle = "rgba(196, 73, 42, 0.4)";
      ctx.fillRect(gx - 10, skyY - 106, 20, 22);
      ctx.beginPath();
      ctx.moveTo(gx, skyY - 126);
      ctx.lineTo(gx - 9, skyY - 106);
      ctx.lineTo(gx + 9, skyY - 106);
      ctx.closePath();
      ctx.fill();

      const mx = W * 0.27;
      for (let a = 0; a < 3; a++) {
        const ax = mx + a * 30;
        ctx.fillStyle = "rgba(180, 134, 66, 0.3)";
        ctx.fillRect(ax, skyY - 36, 7, 94);
        ctx.fillStyle = a % 2 === 0 ? "rgba(196, 73, 42, 0.32)" : "rgba(30, 107, 56, 0.26)";
        ctx.beginPath();
        ctx.arc(ax + 15, skyY - 34, 15, Math.PI, 0);
        ctx.lineTo(ax + 30, skyY - 22);
        ctx.lineTo(ax, skyY - 22);
        ctx.closePath();
        ctx.fill();
      }

      const alX = W * 0.76;
      ctx.fillStyle = "rgba(214, 120, 84, 0.34)";
      ctx.fillRect(alX - 30, skyY - 54, 54, 112);
      ctx.fillStyle = "rgba(150, 66, 38, 0.32)";
      ctx.fillRect(alX + 24, skyY - 54, 24, 112);
      ctx.fillStyle = "rgba(196, 73, 42, 0.38)";
      ctx.fillRect(alX - 24, skyY - 92, 28, 42);
      for (let m = 0; m < 5; m++) ctx.fillRect(alX - 30 + m * 16, skyY - 62, 10, 9);

      const sway = Math.sin(this.time * 1.9) * 3.5;
      ctx.fillStyle = "rgba(30, 107, 56, 0.3)";
      ctx.beginPath();
      ctx.moveTo(alX + 58 + sway, skyY - 62);
      ctx.quadraticCurveTo(alX + 67, skyY - 25, alX + 58, skyY + 12);
      ctx.quadraticCurveTo(alX + 49, skyY - 25, alX + 58 + sway, skyY - 62);
      ctx.fill();

      const ground = ctx.createLinearGradient(0, baseH - 65, 0, baseH);
      ground.addColorStop(0, "rgba(212, 142, 21, 0.24)");
      ground.addColorStop(1, "rgba(30, 107, 56, 0.22)");
      ctx.fillStyle = ground;
      ctx.beginPath();
      ctx.moveTo(0, baseH);
      ctx.lineTo(0, baseH - 44);
      ctx.quadraticCurveTo(W * 0.28, baseH - 68, W * 0.56, baseH - 38);
      ctx.quadraticCurveTo(W * 0.82, baseH - 16, W, baseH - 50);
      ctx.lineTo(W, baseH);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(28, 26, 23, 0.24)";
      ctx.lineWidth = 1.6;
      for (let b = 0; b < 2; b++) {
        const bx = ((this.time * (26 + b * 9) + b * 170) % (W + 80)) - 40;
        const by = H * (0.26 + b * 0.08) + Math.sin(this.time * 4 + b) * 6;
        const flap = Math.sin(this.time * 9 + b * 2) * 3.5;
        ctx.beginPath();
        ctx.moveTo(bx - 7, by + flap);
        ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 3, by - 4, bx + 7, by + flap);
        ctx.stroke();
      }

      if (prov) {
        ctx.font = `800 12px "Trebuchet MS", system-ui, sans-serif`;
        ctx.fillStyle = "rgba(28, 26, 23, 0.4)";
        ctx.textAlign = "right";
        ctx.fillText(`${prov.icon} ${prov.name} · ${prov.monument}`, W - 14, H - 10);
      }
      ctx.restore();

      ctx.save();
      for (let i = 0; i < this.ambientMotes.length; i++) {
        const m = this.ambientMotes[i];
        ctx.fillStyle = `rgba(212, 142, 21, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawFrame() {
      const ctx = this.ctx;
      const beamH = 12;
      const bg = ctx.createLinearGradient(0, 0, 0, beamH);
      bg.addColorStop(0, "#4B5D6B");
      bg.addColorStop(0.45, "#8FA3B0");
      bg.addColorStop(1, "#25323C");
      ctx.fillStyle = bg;
      ctx.fillRect(this.boardLeft - 10, 0, (this.boardRight - this.boardLeft) + 20, beamH);
      ctx.fillStyle = "#E6A318";
      for (let rx = this.boardLeft; rx <= this.boardRight; rx += 36) {
        ctx.beginPath();
        ctx.arc(rx, beamH * 0.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      const pw = 10;
      const gl = ctx.createLinearGradient(this.boardLeft - pw, 0, this.boardLeft, 0);
      gl.addColorStop(0, "#3D2B12"); gl.addColorStop(0.35, "#D9A441"); gl.addColorStop(0.65, "#F6DC8C"); gl.addColorStop(1, "#5C3E0E");
      ctx.fillStyle = gl;
      ctx.fillRect(this.boardLeft - pw, beamH, pw, this.dangerY - beamH);
      const gr = ctx.createLinearGradient(this.boardRight, 0, this.boardRight + pw, 0);
      gr.addColorStop(0, "#5C3E0E"); gr.addColorStop(0.35, "#F6DC8C"); gr.addColorStop(0.65, "#D9A441"); gr.addColorStop(1, "#3D2B12");
      ctx.fillStyle = gr;
      ctx.fillRect(this.boardRight, beamH, pw, this.dangerY - beamH);

      ctx.save();
      ctx.strokeStyle = "rgba(196, 73, 42, 0.5)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(this.boardLeft, this.dangerY);
      ctx.lineTo(this.boardRight, this.dangerY);
      ctx.stroke();
      ctx.restore();
    }

    _drawAimPearls() {
      const ctx = this.ctx;
      const path = this._computeAimPath();
      const color = this.activePower === "dart" ? "#C4492A" : this.activePower === "bomb" ? "#D48E15" : this.activePower === "ray" ? "#1E6B38" : "#183052";
      const spacing = 16;
      let carry = (this.time * 42) % spacing;

      ctx.save();
      for (let i = 0; i < path.length - 1; i++) {
        const a = path[i], b = path[i + 1];
        const segLen = Math.hypot(b.x - a.x, b.y - a.y);
        if (segLen < 1) continue;
        const ux = (b.x - a.x) / segLen, uy = (b.y - a.y) / segLen;
        let d = i === 0 ? Math.max(this.R * 1.5, carry) : carry;
        while (d < segLen) {
          const px = a.x + ux * d, py = a.y + uy * d;
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.arc(px, py, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FFFFFF";
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.arc(px - 1, py - 1, 1.3, 0, Math.PI * 2);
          ctx.fill();
          d += spacing;
        }
        carry = d - segLen;
      }
      const end = path[path.length - 1];
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 7 + Math.sin(this.time * 8) * 1.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    /* ---------- La Profe de operaria ---------- */
    _currentPose() {
      if (this.profeThrow > 0.02) return "throw";
      if (this.profeCheer > 0) return "wave";
      if (this.profeTalking) return (Math.floor(this.time * 5.5) % 2 === 0) ? "talk" : "idle";
      return "idle";
    }

    _drawProfeOperator() {
      const sprites = this.opts.profeSprites;
      if (!sprites) return;
      const pose = this._currentPose();
      const cand = sprites[pose];
      const img = (cand && cand.complete && cand.naturalWidth) ? cand : sprites.idle;
      if (!img || !img.naturalWidth) return;

      const ctx = this.ctx;
      const box = this._layoutProfe();
      ctx.save();
      ctx.fillStyle = "rgba(20, 30, 40, 0.26)";
      ctx.beginPath();
      ctx.ellipse(box.cx, box.bottom - 2, box.w * 0.38, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      const breathe = 1 + Math.sin(this.time * 2.3) * 0.012;
      const sway = Math.sin(this.time * 1.4) * 0.025;
      const lean = this.profeThrow > 0 ? -0.16 * this.profeThrow : 0;
      const hop = this.profeCheer > 0 ? -Math.abs(Math.sin(this.time * 9)) * this.R * 0.35 : 0;
      ctx.translate(box.cx + (this.profeThrow > 0 ? this.profeThrow * this.R * 0.45 : 0), box.bottom + hop);
      ctx.rotate(sway + lean);
      ctx.scale(1 / breathe, breathe);
      ctx.drawImage(img, -box.w / 2, -box.h, box.w, box.h);
      ctx.restore();
    }

    _drawHelpBombs() {
      const ctx = this.ctx;
      for (let i = 0; i < this.helpBombs.length; i++) {
        const hb = this.helpBombs[i];
        const t = Math.min(1, hb.t);
        const x = hb.sx + (hb.tx - hb.sx) * t;
        const arc = Math.max(this.R * 3, this.height * 0.22);
        const y = hb.sy + (hb.ty - hb.sy) * t - Math.sin(Math.PI * t) * arc;
        const rad = this.R * 0.62;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(hb.spin);
        const g = ctx.createRadialGradient(-rad * 0.35, -rad * 0.35, rad * 0.1, 0, 0, rad);
        g.addColorStop(0, "#6A6F78");
        g.addColorStop(0.5, "#23272D");
        g.addColorStop(1, "#08090B");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#B5760A";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "#8A5A0A";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -rad);
        ctx.quadraticCurveTo(rad * 0.5, -rad * 1.4, rad * 0.8, -rad * 1.25);
        ctx.stroke();
        ctx.fillStyle = Math.floor(this.time * 18) % 2 ? "#FFE082" : "#FF7043";
        ctx.beginPath();
        ctx.arc(rad * 0.8, -rad * 1.25, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    /* ---------- Cañón ---------- */
    _drawCannon() {
      const ctx = this.ctx;
      const lx = this.launchX;
      const ly = this.launchY;
      const R = this.R;

      ctx.save();
      const fs = ctx.createRadialGradient(lx, ly + R * 1.15, R * 0.2, lx, ly + R * 1.15, R * 2.5);
      fs.addColorStop(0, "rgba(20, 30, 40, 0.3)");
      fs.addColorStop(1, "rgba(20, 30, 40, 0)");
      ctx.fillStyle = fs;
      ctx.beginPath();
      ctx.ellipse(lx, ly + R * 1.15, R * 2.4, R * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();

      this._drawBrassGear(lx - R * 1.05, ly + R * 0.55, R * 0.62, 10, this.gearAngle);
      this._drawBrassGear(lx + R * 1.05, ly + R * 0.55, R * 0.62, 10, -this.gearAngle + 0.3);

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(this.aimAngle + Math.PI / 2);
      const rec = this.recoil * R * 0.32;
      const bw = R * 1.28;
      const bl = R * 1.72;

      const bg = ctx.createLinearGradient(-bw / 2, 0, bw / 2, 0);
      bg.addColorStop(0, "#0A1A31"); bg.addColorStop(0.22, "#1F4C85"); bg.addColorStop(0.42, "#8FB8E8");
      bg.addColorStop(0.62, "#1B4276"); bg.addColorStop(0.86, "#10294A"); bg.addColorStop(1, "#08162B");
      ctx.fillStyle = bg;
      this._roundRect(ctx, -bw / 2, -bl + rec, bw, bl * 1.05, R * 0.28);
      ctx.fill();
      ctx.strokeStyle = "#06101E";
      ctx.lineWidth = 2;
      ctx.stroke();

      const brass = ctx.createLinearGradient(-bw * 0.62, 0, bw * 0.62, 0);
      brass.addColorStop(0, "#7A5407"); brass.addColorStop(0.25, "#E8B931"); brass.addColorStop(0.45, "#FFF3B0");
      brass.addColorStop(0.7, "#C89212"); brass.addColorStop(1, "#6B4805");
      ctx.fillStyle = brass;
      this._roundRect(ctx, -bw * 0.6, -bl - 2 + rec, bw * 1.2, R * 0.34, R * 0.14);
      ctx.fill();
      ctx.strokeStyle = "#6B4805";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = brass;
      this._roundRect(ctx, -bw * 0.56, -bl * 0.45 + rec, bw * 1.12, R * 0.22, R * 0.1);
      ctx.fill();

      const glow = ctx.createRadialGradient(0, -bl + rec, 1, 0, -bl + rec, bw * 0.5);
      glow.addColorStop(0, "rgba(255, 252, 220, 0.95)");
      glow.addColorStop(1, "rgba(255, 240, 160, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(0, -bl + 2 + rec, bw * 0.42, R * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const base = ctx.createRadialGradient(lx - R * 0.4, ly + R * 0.1, R * 0.15, lx, ly + R * 0.45, R * 1.65);
      base.addColorStop(0, "#FFFDF5"); base.addColorStop(0.4, "#F2E2B8"); base.addColorStop(0.85, "#C59326"); base.addColorStop(1, "#7B5509");
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.arc(lx, ly + R * 0.42, R * 1.32, Math.PI, 0);
      ctx.lineTo(lx + R * 1.5, ly + R * 1.05);
      ctx.lineTo(lx - R * 1.5, ly + R * 1.05);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#6B4805";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = this.opts.accentColor;
      ctx.beginPath();
      ctx.arc(lx, ly + R * 0.52, R * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFF3B0";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (!this.projectile) this._drawLauncherOrb(lx, ly - R * 0.05, this.shotColorIdx, this.activePower, 0.94);

      const nx = lx + R * 2.25;
      const ny = ly + R * 0.55;
      if (nx + R * 0.7 < this.width) {
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        ctx.strokeStyle = "#C59326";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(nx, ny, R * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        this._drawBubble3D(nx, ny, R * 0.52, this.nextColorIdx, "", 0.95);
      }
      ctx.restore();
    }

    _drawBrassGear(cx, cy, radius, teeth, angle) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const g = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 2, 0, 0, radius);
      g.addColorStop(0, "#FFF2B2"); g.addColorStop(0.55, "#D4A017"); g.addColorStop(1, "#7A5508");
      ctx.fillStyle = g;
      ctx.strokeStyle = "#5C3E04";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rr = i % 2 === 0 ? radius : radius * 0.78;
        const a = (i * Math.PI) / teeth;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#5C3E04";
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    _drawLauncherOrb(x, y, colorIdx, power, scale) {
      const rad = this.R * (scale || 0.94);
      if (power === "dart") this._drawBubble3D(x, y, rad, 4, "📌", 1, "#C4492A");
      else if (power === "bomb") this._drawBubble3D(x, y, rad, 1, "💣", 1, "#D48E15");
      else if (power === "ray") this._drawBubble3D(x, y, rad, 0, "⚡", 1, "#1E6B38");
      else this._drawBubble3D(x, y, rad, colorIdx, "✦", 1);
    }

    _drawBubble3D(x, y, radius, colorIdx, text, alpha, ringOverride, isHinted, special) {
      const ctx = this.ctx;
      const pal = BUBBLE_PALETTES[colorIdx % BUBBLE_PALETTES.length];

      ctx.save();
      ctx.globalAlpha = alpha;

      if (isHinted || special) {
        const pulse = 0.55 + 0.45 * Math.sin(this.time * 6.5);
        ctx.save();
        ctx.strokeStyle = special === "rainbow"
          ? `hsla(${(this.time * 160) % 360}, 85%, 58%, 0.9)`
          : `rgba(230, 163, 24, ${0.6 + pulse * 0.4})`;
        ctx.lineWidth = 3.8;
        ctx.beginPath();
        ctx.arc(x, y, radius + 3 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const drop = ctx.createRadialGradient(x + radius * 0.14, y + radius * 0.22, radius * 0.25, x + radius * 0.14, y + radius * 0.22, radius * 1.15);
      drop.addColorStop(0, "rgba(18, 28, 40, 0.28)");
      drop.addColorStop(1, "rgba(18, 28, 40, 0)");
      ctx.fillStyle = drop;
      ctx.beginPath();
      ctx.arc(x + radius * 0.14, y + radius * 0.22, radius * 1.12, 0, Math.PI * 2);
      ctx.fill();

      const sg = ctx.createRadialGradient(x - radius * 0.34, y - radius * 0.36, radius * 0.08, x + radius * 0.08, y + radius * 0.1, radius * 1.08);
      if (special === "rainbow") {
        const h = (this.time * 120) % 360;
        sg.addColorStop(0, "#FFFFFF");
        sg.addColorStop(0.32, `hsl(${h}, 92%, 76%)`);
        sg.addColorStop(0.68, `hsl(${(h + 110) % 360}, 85%, 62%)`);
        sg.addColorStop(1, `hsl(${(h + 220) % 360}, 80%, 42%)`);
      } else if (special === "chest") {
        sg.addColorStop(0, "#FFFDF0"); sg.addColorStop(0.3, "#FFE680"); sg.addColorStop(0.7, "#E8A618"); sg.addColorStop(1, "#8A5605");
      } else {
        sg.addColorStop(0, pal.hi); sg.addColorStop(0.26, pal.hi); sg.addColorStop(0.66, pal.mid); sg.addColorStop(1, pal.deep);
      }
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      const caustic = ctx.createRadialGradient(x + radius * 0.32, y + radius * 0.38, radius * 0.04, x + radius * 0.28, y + radius * 0.34, radius * 0.62);
      caustic.addColorStop(0, "rgba(255, 255, 255, 0.55)");
      caustic.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = caustic;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.96, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = ringOverride ? 3 : 1.9;
      ctx.strokeStyle = ringOverride || pal.deep;
      ctx.beginPath();
      ctx.arc(x, y, radius - 0.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.ellipse(x - radius * 0.32, y - radius * 0.38, radius * 0.28, radius * 0.14, -0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.beginPath();
      ctx.arc(x - radius * 0.48, y - radius * 0.18, radius * 0.08, 0, Math.PI * 2);
      ctx.fill();

      if (text) {
        const str = String(text);
        const maxW = radius * 1.54;
        let lines = [str];
        if (str.length > 7 && str.includes(" ")) {
          const parts = str.split(" ");
          const mid = Math.ceil(parts.length / 2);
          lines = [parts.slice(0, mid).join(" "), parts.slice(mid).join(" ")];
        } else if (str.length >= 9) {
          ctx.font = `800 ${Math.max(8, Math.round(radius * 0.36))}px "Trebuchet MS", system-ui, sans-serif`;
          if (ctx.measureText(str).width > maxW) {
            const cut = Math.ceil(str.length / 2);
            lines = [str.slice(0, cut) + "-", str.slice(cut)];
          }
        }

        let fontSize = Math.round(radius * (lines.length > 1 ? 0.42 : 0.6));
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        while (fontSize > 7) {
          ctx.font = `800 ${fontSize}px "Trebuchet MS", system-ui, sans-serif`;
          const widest = Math.max(...lines.map(l => ctx.measureText(l).width));
          if (widest <= maxW) break;
          fontSize -= 0.5;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius - 2.5, 0, Math.PI * 2);
        ctx.clip();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.fillStyle = "#14110D";
        if (lines.length === 1) {
          ctx.strokeText(lines[0], x, y + 1);
          ctx.fillText(lines[0], x, y + 1);
        } else {
          const lh = fontSize * 1.1;
          ctx.strokeText(lines[0], x, y - lh * 0.46);
          ctx.fillText(lines[0], x, y - lh * 0.46);
          ctx.strokeText(lines[1], x, y + lh * 0.52);
          ctx.fillText(lines[1], x, y + lh * 0.52);
        }
        ctx.restore();
      }
      ctx.restore();
    }

    /* ---------- Bucle ---------- */
    _startLoop() {
      this.lastTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastTs) / 1000);
        this.lastTs = now;
        if (!this.paused) {
          this._step(dt);
          this._render();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    _emitPrompt() {
      if (this.currentQuestion) this.opts.onPromptChange(this.currentQuestion);
    }

    _emitHud() {
      this.opts.onHudUpdate(this.getStats());
    }

    getStats() {
      const accuracy = this.shots > 0 ? Math.min(100, Math.round((this.hits / this.shots) * 100)) : 100;
      return {
        score: this.score,
        hits: this.hits,
        goalHits: this.opts.goalHits,
        shots: this.shots,
        accuracy,
        streak: this.streak,
        bestStreak: this.bestStreak,
        powerups: Object.assign({}, this.powerups),
        activePower: this.activePower,
        mistakes: this.mistakes.slice()
      };
    }

    destroy() {
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.moveDir = 0;
      this.canvas.removeEventListener("pointerdown", this._onPointerDown);
      this.canvas.removeEventListener("pointermove", this._onPointerMove);
      this.canvas.removeEventListener("pointerup", this._onPointerUp);
      this.canvas.removeEventListener("pointercancel", this._onPointerCancel);
    }
  }

  AlAndalus.BubbleEngine = BubbleEngine;
})(window);
