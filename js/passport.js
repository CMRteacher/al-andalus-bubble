/* ==========================================================================
   Al-Ándalus Bubble — Pasaporte Andaluz (8 Provincias), Curiosidades y Diploma PDF
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});
  const PASSPORT_KEY = "alandalus_bubble_passport_v1";

  const PROVINCES = [
    {
      id: "sevilla",
      name: "Sevilla",
      monument: "La Giralda",
      icon: "🕌",
      fact: "La Giralda fue alminar almohade y hoy tiene una giraldilla que gira con el viento.",
      bgTop: "#EBF7F2", bgMid: "#FBF9EE", bgBot: "#EADDB8",
      sun: "rgba(255, 232, 160, 0.52)", arch: "rgba(0, 122, 51, 0.06)"
    },
    {
      id: "granada",
      name: "Granada",
      monument: "La Alhambra",
      icon: "🏰",
      fact: "La Alhambra significa 'la Roja' y junto a ella se alza el Mulhacén en Sierra Nevada.",
      bgTop: "#F8ECE7", bgMid: "#FBF5F1", bgBot: "#E8D0C4",
      sun: "rgba(244, 185, 152, 0.48)", arch: "rgba(196, 106, 74, 0.075)"
    },
    {
      id: "cordoba",
      name: "Córdoba",
      monument: "Mezquita-Catedral",
      icon: "🏛️",
      fact: "La Mezquita de Córdoba posee más de 850 columnas y famosos arcos bicolores.",
      bgTop: "#FBF4E4", bgMid: "#FFFBF2", bgBot: "#EBD6B3",
      sun: "rgba(246, 206, 91, 0.5)", arch: "rgba(183, 124, 10, 0.075)"
    },
    {
      id: "malaga",
      name: "Málaga",
      monument: "Costa del Sol",
      icon: "☀️",
      fact: "En Málaga nació Pablo Picasso y disfruta de más de 300 días de sol al año.",
      bgTop: "#E4F5FC", bgMid: "#F4FBFE", bgBot: "#CEEAF7",
      sun: "rgba(255, 244, 180, 0.55)", arch: "rgba(29, 107, 148, 0.07)"
    },
    {
      id: "cadiz",
      name: "Cádiz",
      monument: "La Caleta y La Pepa",
      icon: "⛵",
      fact: "Cádiz es una de las ciudades más antiguas de Europa y cuna de la Constitución de 1812.",
      bgTop: "#E3F2FA", bgMid: "#F5FAFD", bgBot: "#D2E8F5",
      sun: "rgba(255, 240, 190, 0.48)", arch: "rgba(43, 122, 158, 0.07)"
    },
    {
      id: "huelva",
      name: "Huelva",
      monument: "Parque de Doñana",
      icon: "🐆",
      fact: "En Doñana habita el lince ibérico y de Palos zarparon las carabelas en 1492.",
      bgTop: "#E3F5EB", bgMid: "#F3FBF6", bgBot: "#CBE9D6",
      sun: "rgba(218, 246, 200, 0.5)", arch: "rgba(0, 122, 51, 0.075)"
    },
    {
      id: "jaen",
      name: "Jaén",
      monument: "Mar de Olivos",
      icon: "🫒",
      fact: "Jaén cuenta con más de 66 millones de olivos y castillos impresionantes.",
      bgTop: "#EDF5E4", bgMid: "#F8FBF2", bgBot: "#D9E8C8",
      sun: "rgba(235, 224, 140, 0.5)", arch: "rgba(95, 148, 52, 0.07)"
    },
    {
      id: "almeria",
      name: "Almería",
      monument: "Tabernas y Cabo de Gata",
      icon: "🌵",
      fact: "El desierto de Tabernas en Almería es el único desierto de Europa y plató de cine.",
      bgTop: "#FBF1E3", bgMid: "#FFF9F0", bgBot: "#EED7BA",
      sun: "rgba(255, 212, 140, 0.55)", arch: "rgba(196, 106, 74, 0.07)"
    }
  ];

  const CURIOSITIES = [
    "¿Sabías que el Guadalquivir viene del árabe y significa «Río Grande»? 🌊",
    "¿Sabías que en Sierra Nevada (Granada) está el Mulhacén, el pico más alto de la Península? 🏔️",
    "¿Sabías que la Alhambra de Granada significa «la Roja» por el color de sus muros al atardecer? 🏰",
    "¿Sabías que el Parque Nacional de Doñana (Huelva) es el hogar del lince ibérico? 🐆",
    "¿Sabías que en el desierto de Tabernas (Almería) se rodaron cientos de películas de aventuras? 🎬",
    "¿Sabías que la Mezquita de Córdoba tiene más de 850 columnas de mármol y granito? 🏛️",
    "¿Sabías que Andalucía es el mayor productor de aceite de oliva del mundo entero? 🫒",
    "¿Sabías que en Cádiz se aprobó en 1812 la primera Constitución española, llamada «La Pepa»? 📜",
    "¿Sabías que Andalucía está bañada por dos aguas: el océano Atlántico y el mar Mediterráneo? ⛵",
    "¿Sabías que el 28 de febrero celebramos el Día de Andalucía con su bandera verde y blanca? 💚🤍💚",
    "¿Sabías que en Málaga nació Pablo Picasso y en Sevilla Diego Velázquez? 🎨",
    "¿Sabías que desde Palos de la Frontera (Huelva) partieron las carabelas de Colón en 1492? 🧭"
  ];

  function loadUnlocked() {
    try {
      const raw = global.localStorage.getItem(PASSPORT_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveUnlocked(arr) {
    try {
      global.localStorage.setItem(PASSPORT_KEY, JSON.stringify(arr));
    } catch (_) {}
  }

  function unlockProvinceByLevel(level) {
    const prov = PROVINCES[(Math.max(1, level) - 1) % PROVINCES.length];
    const unlocked = loadUnlocked();
    let isNew = false;
    if (!unlocked.includes(prov.id)) {
      unlocked.push(prov.id);
      saveUnlocked(unlocked);
      isNew = true;
    }
    return { province: prov, isNew, totalUnlocked: unlocked.length };
  }

  function getProvinceForLevel(level) {
    return PROVINCES[(Math.max(1, level) - 1) % PROVINCES.length];
  }

  /* ==================== DIPLOMA IMPRIMIBLE EN PDF ==================== */
  function openDiplomaPdf(info) {
    const name = escapeHtml(info.playerName || "Explorador/a");
    const grade = info.grade ? `${info.grade}º de Primaria` : "Primaria";
    const subject = escapeHtml(info.subjectName || "Andalucía");
    const score = Number(info.score) || 0;
    const accuracy = Number(info.accuracy) || 100;
    const streak = Number(info.bestStreak) || 0;
    const province = info.province || PROVINCES[0];
    const unlocked = loadUnlocked();
    const dateStr = new Date().toLocaleDateString("es-ES", {
      day: "numeric", month: "long", year: "numeric"
    });

    const stampsHtml = PROVINCES.map(p => {
      const has = unlocked.includes(p.id);
      return `<span class="stamp ${has ? "on" : ""}">${p.icon} ${p.name}</span>`;
    }).join("");

    const win = global.open("", "_blank", "width=1024,height=740");
    if (!win) {
      global.alert("Permite las ventanas emergentes en tu navegador para imprimir el Diploma en PDF.");
      return;
    }

    const baseHref = new URL(".", global.location.href).href;

    win.document.write(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <base href="${baseHref}" />
  <title>Diploma Al-Ándalus Bubble — ${name}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0; padding: 18px; background: #EEF6F0;
      font-family: "Nunito", "Trebuchet MS", system-ui, sans-serif;
      color: #1E2D24; display: flex; flex-direction: column; align-items: center;
    }
    .print-bar {
      margin-bottom: 14px; display: flex; gap: 10px;
    }
    .print-btn {
      background: #007A33; color: #fff; border: none; border-radius: 12px;
      padding: 10px 22px; font-size: 15px; font-weight: 800; cursor: pointer;
    }
    .cert {
      width: 960px; max-width: 100%; background: #FFFFFF;
      border: 8px solid #007A33; border-radius: 26px; padding: 26px 34px;
      box-shadow: 0 12px 36px rgba(0, 122, 51, 0.16);
      position: relative; overflow: hidden; text-align: center;
    }
    .cert::before {
      content: ""; position: absolute; inset: 8px;
      border: 3px dashed #D4A017; border-radius: 18px; pointer-events: none;
    }
    .top-row {
      display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;
    }
    .logo-img {
      width: 96px; height: 96px; border-radius: 50%; object-fit: cover;
      border: 4px solid #007A33; box-shadow: 0 4px 12px rgba(0,0,0,0.12);
    }
    .mascot-img {
      width: 96px; height: 96px; border-radius: 50%; object-fit: cover;
      border: 4px solid #D4A017; box-shadow: 0 4px 12px rgba(0,0,0,0.12);
    }
    .badge {
      display: inline-block; background: #DCEFE3; color: #007A33;
      padding: 5px 16px; border-radius: 999px; font-size: 13px; font-weight: 800;
      text-transform: uppercase; letter-spacing: 0.08em;
    }
    h1 {
      margin: 8px 0 4px; font-size: 38px; color: #007A33; letter-spacing: 0.02em;
    }
    .sub { margin: 0; font-size: 16px; color: #52685B; font-weight: 700; }
    .student-name {
      margin: 14px auto 10px; font-size: 40px; font-weight: 900; color: #C46A4A;
      border-bottom: 3px solid #E8B931; display: inline-block; padding: 0 28px 4px;
    }
    .desc { font-size: 17px; margin: 6px 0 14px; font-weight: 600; }
    .stats {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 12px 0 16px;
    }
    .stat {
      background: #F4FAF6; border: 2px solid #CFE3D7; border-radius: 14px; padding: 10px;
    }
    .stat .lbl { font-size: 11px; text-transform: uppercase; color: #52685B; font-weight: 800; }
    .stat .val { font-size: 24px; font-weight: 900; color: #007A33; }
    .stamps {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 10px 0 14px;
    }
    .stamp {
      font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px;
      background: #F2F4F2; color: #94A39B; border: 1.5px solid #DCE3DF;
    }
    .stamp.on {
      background: #FBF4DF; color: #7A5908; border-color: #D4A017;
    }
    .footer {
      display: flex; justify-content: space-between; align-items: flex-end;
      margin-top: 12px; padding-top: 10px; border-top: 1.5px solid #DCEFE3;
      font-size: 13px; color: #52685B; font-weight: 700;
    }
    @media print {
      body { background: #fff; padding: 0; }
      .print-bar { display: none; }
      .cert { box-shadow: none; width: 100%; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="print-btn" onclick="window.print()">🖨️ Imprimir / Guardar en PDF</button>
  </div>
  <div class="cert">
    <div class="top-row">
      <img class="logo-img" src="assets/img/logo_profeperdia.jpg" alt="La Profe PerdIA" />
      <div>
        <div class="badge">🌿 Al-Ándalus Bubble · @profeperdIA</div>
        <h1>DIPLOMA DE EXCELENCIA</h1>
        <p class="sub">Se otorga este reconocimiento didáctico a:</p>
      </div>
      <img class="mascot-img" src="assets/img/mascot_happy.jpg" alt="Mascota Lince Andaluz" />
    </div>

    <div class="student-name">${name}</div>
    <p class="desc">
      Por su brillante participación en <strong>${grade} · ${subject}</strong>, explorando Andalucía
      y conquistando el sello de <strong>${province.icon} ${province.name} (${province.monument})</strong>.
    </p>

    <div class="stats">
      <div class="stat"><div class="lbl">Puntuación</div><div class="val">${score}</div></div>
      <div class="stat"><div class="lbl">Precisión</div><div class="val">${accuracy}%</div></div>
      <div class="stat"><div class="lbl">Mejor Racha</div><div class="val">×${streak}</div></div>
      <div class="stat"><div class="lbl">Pasaporte</div><div class="val">${unlocked.length}/8</div></div>
    </div>

    <div class="stamps">${stampsHtml}</div>

    <div class="footer">
      <div>📅 ${dateStr}</div>
      <div>✨ Creado por <strong>profeperdIA by Cris Méndez</strong> · <a href="https://www.instagram.com/profeperdia/" target="_blank" rel="noopener noreferrer" style="color:#007A33;text-decoration:none;">@profeperdia</a></div>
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

  AlAndalus.Passport = {
    PROVINCES,
    CURIOSITIES,
    loadUnlocked,
    unlockProvinceByLevel,
    getProvinceForLevel,
    openDiplomaPdf
  };
})(window);
