/* ==========================================================================
   Al-Ándalus Bubble — Gestión de Clase, Ruleta 3D y Evaluación LOMLOE Andalucía
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});
  const CLASS_KEY = "alandalus_bubble_class_v1";
  const EVAL_KEY = "alandalus_bubble_eval_log_v1";

  /* ---------- Criterios de Evaluación LOMLOE Andalucía (Decreto 101/2023) ---------- */
  const LOMLOE_CRITERIA = {
    matematicas: {
      1: { code: "MAT.1.2.1", desc: "Realizar cálculos numéricos básicos (sumas, restas, dobles) con agilidad mental." },
      2: { code: "MAT.1.2.2", desc: "Aplicar estrategias de cálculo mental y tablas básicas en situaciones lúdicas." },
      3: { code: "MAT.2.2.1", desc: "Resolver operaciones de multiplicación, división y cálculo mental con precisión." },
      4: { code: "MAT.2.2.2", desc: "Utilizar fracciones sencillas, medidas y perímetros en contextos cotidianos." },
      5: { code: "MAT.3.2.1", desc: "Ejecutar operaciones combinadas, decimales, porcentajes y conversión de unidades." },
      6: { code: "MAT.3.2.2", desc: "Aplicar potencias, raíces cuadradas, porcentajes y cálculo de áreas con autonomía." }
    },
    lengua: {
      1: { code: "LCL.1.4.1", desc: "Reconocer sílabas, vocales, artículos y relaciones léxicas básicas (antónimos/plurales)." },
      2: { code: "LCL.1.9.1", desc: "Identificar categorías gramaticales elementales, sinónimos y reglas ortográficas iniciales." },
      3: { code: "LCL.2.9.1", desc: "Clasificar palabras según su acentuación, tiempos verbales y familias léxicas." },
      4: { code: "LCL.2.9.2", desc: "Aplicar normas ortográficas (b/v, g/j, h), diptongos, hiatos y gentilicios andaluces." },
      5: { code: "LCL.3.9.1", desc: "Analizar categorías gramaticales, tilde diacrítica y recursos literarios básicos." },
      6: { code: "LCL.3.8.1", desc: "Reconocer estructuras sintácticas, morfología y autores clave de la literatura andaluza." }
    },
    conocimiento: {
      1: { code: "CMN.1.2.1", desc: "Identificar los sentidos, seres vivos, estaciones y símbolos básicos de Andalucía." },
      2: { code: "CMN.1.5.1", desc: "Reconocer los estados del agua, paisajes, cuerpo humano y provincias andaluzas." },
      3: { code: "CMN.2.5.1", desc: "Localizar elementos del medio natural y patrimonio andaluz (Guadalquivir, Doñana, Alhambra)." },
      4: { code: "CMN.2.6.1", desc: "Comprender aparatos del cuerpo, energías renovables e historia antigua de Andalucía." },
      5: { code: "CMN.3.6.1", desc: "Valorar el legado histórico de Al-Ándalus, la célula, la materia y el relieve." },
      6: { code: "CMN.3.6.2", desc: "Interpretar hitos contemporáneos (28F, Cádiz 1812), arte andaluz y fenómenos físicos." }
    },
    ingles: {
      1: { code: "LEX.1.1.1", desc: "Comprender vocabulario básico en inglés (colores, números, animales y saludos)." },
      2: { code: "LEX.1.2.1", desc: "Reconocer léxico cotidiano en inglés (días, cuerpo, colegio, comida y clima)." },
      3: { code: "LEX.2.1.1", desc: "Asociar expresiones sobre rutinas, vivienda, ropa y números hasta 100." },
      4: { code: "LEX.2.2.1", desc: "Aplicar estructuras del presente simple, horas, profesiones y opuestos en inglés." },
      5: { code: "LEX.3.2.1", desc: "Utilizar pasado simple, comparativos y preposiciones de lugar en contextos breves." },
      6: { code: "LEX.3.2.2", desc: "Emplear verbos irregulares, superlativos, modales y conectores básicos en inglés." }
    }
  };

  function getCriterion(subject, grade) {
    const sub = LOMLOE_CRITERIA[subject] || LOMLOE_CRITERIA.matematicas;
    return sub[grade] || sub[3];
  }

  function getMasteryLevel(accuracy) {
    if (accuracy >= 90) return { label: "Sobresaliente", code: "SB", color: "#007A33" };
    if (accuracy >= 75) return { label: "Notable", code: "NT", color: "#1B8A4B" };
    if (accuracy >= 60) return { label: "Bien", code: "BI", color: "#C28B0B" };
    return { label: "En proceso", code: "EP", color: "#C46A4A" };
  }

  /* ---------- Persistencia de Clase y Registro de Evaluación ---------- */
  function loadClass() {
    try {
      const raw = global.localStorage.getItem(CLASS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students)) return parsed;
      }
    } catch (_) {}
    return {
      name: "3ºA Primaria",
      students: ["Lucía", "Mateo", "Sofía", "Hugo", "Martina", "Alejandro", "Valeria", "Daniel"]
    };
  }

  function saveClass(classData) {
    try {
      global.localStorage.setItem(CLASS_KEY, JSON.stringify(classData));
    } catch (_) {}
  }

  function loadEvalLog() {
    try {
      const raw = global.localStorage.getItem(EVAL_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveEvalLog(list) {
    try {
      global.localStorage.setItem(EVAL_KEY, JSON.stringify(list.slice(0, 200)));
    } catch (_) {}
  }

  function recordEvaluation(entry) {
    const crit = getCriterion(entry.subject, entry.grade);
    const mastery = getMasteryLevel(entry.accuracy);
    const cls = loadClass();
    const list = loadEvalLog();
    list.unshift({
      id: Date.now() + Math.random(),
      date: new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" }),
      time: new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }),
      className: cls.name || "Mi Clase",
      student: String(entry.student || "Explorador/a").slice(0, 24),
      grade: entry.grade || 3,
      subject: entry.subject || "matematicas",
      subjectName: entry.subjectName || "Matemáticas",
      mode: entry.mode || "solo",
      score: Number(entry.score) || 0,
      hits: Number(entry.hits) || 0,
      shots: Number(entry.shots) || 0,
      accuracy: Number(entry.accuracy) || 0,
      bestStreak: Number(entry.bestStreak) || 0,
      criterionCode: crit.code,
      criterionDesc: crit.desc,
      mastery: mastery.label,
      masteryCode: mastery.code
    });
    saveEvalLog(list);
    return list;
  }

  function clearEvalLog() {
    saveEvalLog([]);
  }

  /* ---------- Ruleta Aleatoria 3D en Canvas ---------- */
  const WHEEL_COLORS = [
    "#18A054", "#F0B429", "#DF6A47", "#2E96C2",
    "#8E63C7", "#E68A35", "#27A88C", "#D65A7B"
  ];

  class RouletteWheel {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.students = [];
      this.angle = 0;
      this.spinning = false;
      this.lastTickIdx = -1;
    }

    setStudents(list) {
      this.students = list && list.length ? list.slice() : ["Añade alumnos"];
      this.draw();
    }

    draw() {
      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) / 2 - 14;
      const n = this.students.length;
      const slice = (Math.PI * 2) / n;

      ctx.clearRect(0, 0, w, h);

      // Sombra exterior 3D
      ctx.save();
      ctx.shadowColor = "rgba(20, 40, 28, 0.28)";
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = "#D4A017";
      ctx.beginPath();
      ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Gajos de la ruleta
      for (let i = 0; i < n; i++) {
        const a0 = this.angle + i * slice;
        const a1 = a0 + slice;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length];
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Texto del alumno
        ctx.translate(cx, cy);
        ctx.rotate(a0 + slice / 2);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 ${n > 14 ? 11 : 13}px "Nunito", system-ui, sans-serif`;
        ctx.shadowColor = "rgba(0,0,0,0.4)";
        ctx.shadowBlur = 3;
        const name = String(this.students[i]).slice(0, 14);
        ctx.fillText(name, r - 12, 0);
        ctx.restore();
      }

      // Brillo cristalino superior 3D sobre la ruleta
      const gloss = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, 6, cx, cy, r);
      gloss.addColorStop(0, "rgba(255,255,255,0.32)");
      gloss.addColorStop(0.55, "rgba(255,255,255,0.04)");
      gloss.addColorStop(1, "rgba(0,0,0,0.16)");
      ctx.fillStyle = gloss;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Botón central metálico
      const hubGrad = ctx.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, 22);
      hubGrad.addColorStop(0, "#FFF6C2");
      hubGrad.addColorStop(0.6, "#E8B931");
      hubGrad.addColorStop(1, "#8A5E06");
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Puntero superior rojo/dorado 3D
      ctx.save();
      ctx.fillStyle = "#D6453A";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy - r + 14);
      ctx.lineTo(cx - 12, cy - r - 10);
      ctx.lineTo(cx + 12, cy - r - 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    spin(onComplete) {
      if (this.spinning || this.students.length === 0) return;
      this.spinning = true;
      const startAngle = this.angle;
      const extraTurns = (5 + Math.random() * 3) * Math.PI * 2;
      const duration = 2900;
      const t0 = performance.now();
      const n = this.students.length;
      const slice = (Math.PI * 2) / n;

      const tick = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        // Ease-out cúbico suave
        const ease = 1 - Math.pow(1 - p, 3);
        this.angle = startAngle + extraTurns * ease;
        this.draw();

        // Sonido de clic al pasar cada gajo
        const pointerAngle = ((-Math.PI / 2 - this.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const curIdx = Math.floor(pointerAngle / slice) % n;
        if (curIdx !== this.lastTickIdx) {
          this.lastTickIdx = curIdx;
          if (AlAndalus.Audio) AlAndalus.Audio.playClick();
        }

        if (p < 1) {
          requestAnimationFrame(tick);
        } else {
          this.spinning = false;
          const winner = this.students[curIdx];
          if (AlAndalus.Audio) AlAndalus.Audio.playWin();
          if (onComplete) onComplete(winner, curIdx);
        }
      };
      requestAnimationFrame(tick);
    }
  }

  /* ---------- Exportación de Criterios LOMLOE: PDF, CSV y Email ---------- */
  function exportEvalCsv() {
    const log = loadEvalLog();
    if (!log.length) {
      global.alert("Aún no hay partidas registradas para exportar.");
      return;
    }
    const header = [
      "Fecha", "Hora", "Clase", "Alumno/a", "Curso", "Materia", "Modo",
      "Puntos", "Aciertos", "Disparos", "Precisión (%)", "Mejor Racha",
      "Nivel Logro", "Código LOMLOE", "Criterio de Evaluación (Andalucía)"
    ];
    const rows = log.map(r => [
      r.date, r.time, r.className, r.student, `${r.grade}º Primaria`, r.subjectName, r.mode,
      r.score, r.hits, r.shots, r.accuracy, r.bestStreak,
      r.mastery, r.criterionCode, r.criterionDesc
    ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(";"));

    const csv = "\uFEFF" + header.join(";") + "\n" + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evaluacion_lomloe_${(loadClass().name || "clase").replace(/\s+/g, "_")}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildEmailSummaryText() {
    const cls = loadClass();
    const log = loadEvalLog();
    const lines = [
      `INFORME DE EVALUACIÓN LOMLOE (ANDALUCÍA) — AL-ÁNDALUS BUBBLE`,
      `Clase: ${cls.name} | Fecha: ${new Date().toLocaleDateString("es-ES")}`,
      `Creado por profeperdIA by Cris Méndez (@profeperdia)`,
      `------------------------------------------------------------`
    ];
    if (!log.length) {
      lines.push("Todavía no hay registros de partidas.");
    } else {
      log.slice(0, 30).forEach((r, i) => {
        lines.push(
          `${i + 1}. ${r.student} (${r.grade}º · ${r.subjectName}) — ${r.score} pts | ${r.accuracy}% [${r.mastery}] | ${r.criterionCode}: ${r.criterionDesc}`
        );
      });
    }
    return lines.join("\n");
  }

  function sendEvalEmail(toEmail) {
    const cls = loadClass();
    const subject = encodeURIComponent(`Evaluación LOMLOE Al-Ándalus Bubble — ${cls.name}`);
    const body = encodeURIComponent(buildEmailSummaryText());
    const dest = encodeURIComponent(String(toEmail || "").trim());
    global.location.href = `mailto:${dest}?subject=${subject}&body=${body}`;
  }

  function printEvalPdf() {
    const cls = loadClass();
    const log = loadEvalLog();
    const dateStr = new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
    const avgAcc = log.length
      ? Math.round(log.reduce((s, r) => s + r.accuracy, 0) / log.length)
      : 0;

    const rowsHtml = log.length
      ? log.map(r => `
        <tr>
          <td><strong>${escapeHtml(r.student)}</strong><br/><span class="muted">${r.date} ${r.time}</span></td>
          <td>${r.grade}º · ${escapeHtml(r.subjectName)}</td>
          <td><strong>${r.score}</strong> pts<br/><span class="muted">${r.hits}/${r.shots} (${r.accuracy}%)</span></td>
          <td><span class="badge-m">${escapeHtml(r.mastery)}</span></td>
          <td><strong>${escapeHtml(r.criterionCode)}</strong>: ${escapeHtml(r.criterionDesc)}</td>
        </tr>
      `).join("")
      : `<tr><td colspan="5" style="text-align:center;padding:24px;">Aún no hay partidas registradas. Juega con tu clase para generar el informe automático.</td></tr>`;

    const win = global.open("", "_blank", "width=1050,height=760");
    if (!win) {
      global.alert("Permite las ventanas emergentes para imprimir o guardar el informe en PDF.");
      return;
    }
    const baseHref = new URL(".", global.location.href).href;

    win.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <base href="${baseHref}" />
  <title>Informe LOMLOE — ${escapeHtml(cls.name)}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body { font-family: "Nunito", system-ui, sans-serif; color: #1E2D24; margin: 0; padding: 18px; background: #F4F9F5; }
    .toolbar { text-align: center; margin-bottom: 14px; }
    .btn { background: #007A33; color: #fff; border: none; border-radius: 10px; padding: 10px 22px; font-weight: 800; font-size: 14px; cursor: pointer; }
    .sheet { background: #fff; border: 4px solid #007A33; border-radius: 18px; padding: 22px 26px; max-width: 1020px; margin: 0 auto; }
    .head { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #D4A017; padding-bottom: 12px; margin-bottom: 14px; }
    .logo { width: 68px; height: 68px; border-radius: 50%; object-fit: cover; border: 3px solid #007A33; }
    h1 { margin: 0; font-size: 22px; color: #007A33; }
    .sub { margin: 3px 0 0; font-size: 13px; color: #52685B; font-weight: 700; }
    .kpis { display: flex; gap: 14px; margin-bottom: 14px; }
    .kpi { flex: 1; background: #EDF7F1; border: 1.5px solid #CFE3D7; border-radius: 12px; padding: 8px 12px; text-align: center; }
    .kpi .v { font-size: 20px; font-weight: 900; color: #007A33; }
    .kpi .l { font-size: 11px; text-transform: uppercase; color: #52685B; font-weight: 800; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th { background: #007A33; color: #fff; text-align: left; padding: 8px 9px; font-size: 11px; text-transform: uppercase; }
    td { border-bottom: 1px solid #DCEFE3; padding: 7px 9px; vertical-align: top; }
    .muted { color: #52685B; font-size: 11px; }
    .badge-m { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #FBF4DF; border: 1px solid #D4A017; font-weight: 800; font-size: 11px; }
    .foot { margin-top: 14px; display: flex; justify-content: space-between; font-size: 11px; color: #52685B; font-weight: 700; }
    @media print { .toolbar { display: none; } body { background: #fff; padding: 0; } .sheet { border-width: 2px; } }
  </style>
</head>
<body>
  <div class="toolbar">
    <button class="btn" onclick="window.print()">🖨️ Imprimir / Guardar Informe en PDF</button>
  </div>
  <div class="sheet">
    <div class="head">
      <div style="display:flex;align-items:center;gap:12px;">
        <img class="logo" src="assets/img/logo_profeperdia.jpg" alt="profeperdIA" />
        <div>
          <h1>Informe de Criterios de Evaluación LOMLOE (Andalucía)</h1>
          <p class="sub">Al-Ándalus Bubble · Clase: ${escapeHtml(cls.name)} · ${dateStr}</p>
        </div>
      </div>
      <div style="text-align:right;font-size:12px;font-weight:800;color:#007A33;">
        Decreto 101/2023 · Primaria<br/>@profeperdia
      </div>
    </div>

    <div class="kpis">
      <div class="kpi"><div class="l">Alumnos en clase</div><div class="v">${cls.students.length}</div></div>
      <div class="kpi"><div class="l">Partidas evaluadas</div><div class="v">${log.length}</div></div>
      <div class="kpi"><div class="l">Precisión media</div><div class="v">${avgAcc}%</div></div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Alumno/a</th>
          <th>Curso y Materia</th>
          <th>Resultado</th>
          <th>Nivel</th>
          <th>Criterio de Evaluación LOMLOE</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="foot">
      <div>📅 Generado el ${dateStr}</div>
      <div>✨ Creado por profeperdIA by Cris Méndez · instagram.com/profeperdia</div>
    </div>
  </div>
</body>
</html>`);
    win.document.close();
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  AlAndalus.Classroom = {
    LOMLOE_CRITERIA,
    getCriterion,
    getMasteryLevel,
    loadClass,
    saveClass,
    loadEvalLog,
    recordEvaluation,
    clearEvalLog,
    RouletteWheel,
    exportEvalCsv,
    buildEmailSummaryText,
    sendEvalEmail,
    printEvalPdf
  };
})(window);
