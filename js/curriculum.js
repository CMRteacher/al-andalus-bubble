/* ==========================================================================
   Al-Ándalus Bubble — Gran Banco Curricular Primaria (1º a 6º · 4 Materias)
   + Generador Procedural de Matemáticas con Filtro Docente + Banco Propio
   ========================================================================== */
(function (global) {
  "use strict";

  const AlAndalus = (global.AlAndalus = global.AlAndalus || {});

  const GRADES = [
    { id: 1, num: "1º", label: "Primaria" },
    { id: 2, num: "2º", label: "Primaria" },
    { id: 3, num: "3º", label: "Primaria" },
    { id: 4, num: "4º", label: "Primaria" },
    { id: 5, num: "5º", label: "Primaria" },
    { id: 6, num: "6º", label: "Primaria" }
  ];

  const SUBJECTS = [
    { id: "matematicas", name: "Matemáticas", short: "Mates", icon: "🧮", desc: "Cálculo y lógica" },
    { id: "lengua", name: "Lengua", short: "Lengua", icon: "📖", desc: "Ortografía y léxico" },
    { id: "conocimiento", name: "Conocimiento", short: "Cono · AND", icon: "🌿", desc: "Ciencia y Andalucía" },
    { id: "ingles", name: "Inglés", short: "Inglés", icon: "🇬🇧", desc: "Vocabulario y verbos" }
  ];

  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || "ANDALUS");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createRng(seed) {
    let a = typeof seed === "number" ? (seed >>> 0) : hashSeed(seed);
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randInt(rng, min, max) {
    return Math.floor(rng() * (max - min + 1)) + min;
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function shuffle(rng, arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function makeNumericDistractors(rng, answer, spread, minVal) {
    const set = new Set([String(answer)]);
    const out = [];
    let guard = 0;
    while (out.length < 5 && guard < 70) {
      guard++;
      const delta = randInt(rng, -spread, spread);
      const cand = answer + delta;
      if (cand === answer || cand < minVal) continue;
      const key = String(cand);
      if (!set.has(key)) {
        set.add(key);
        out.push(key);
      }
    }
    return out;
  }

  /* ==========================================================================
     1. GENERADOR PROCEDURAL DE MATEMÁTICAS AMPLIADO (1º a 6º)
     Tipos: "suma", "resta", "mult", "div", "frac", "avanzado"
     ========================================================================== */
  function generateMathQuestion(grade, rng, mathTopics) {
    const allowed = Array.isArray(mathTopics) && mathTopics.length > 0 ? mathTopics : null;
    const pickTopic = (defaults) => {
      if (!allowed) return pick(rng, defaults);
      const valid = defaults.filter(t => allowed.includes(t));
      return pick(rng, valid.length ? valid : allowed);
    };

    const topic = grade === 1
      ? pickTopic(["suma", "resta", "frac"])
      : grade === 2
        ? pickTopic(["suma", "resta", "mult", "frac"])
        : grade === 3
          ? pickTopic(["mult", "div", "frac", "suma", "resta"])
          : pickTopic(["mult", "div", "frac", "avanzado", "suma"]);

    if (topic === "suma") {
      if (grade === 1 && rng() < 0.3) {
        const n = randInt(rng, 4, 19);
        return { tag: "Posterior", prompt: `Siguiente de ${n}`, answer: String(n + 1), distractors: makeNumericDistractors(rng, n + 1, 4, 1), tip: `Después de ${n} va ${n + 1}` };
      }
      const maxA = grade === 1 ? 12 : grade === 2 ? 50 : grade === 3 ? 150 : 320;
      const maxB = grade === 1 ? 9 : grade === 2 ? 30 : grade === 3 ? 60 : 150;
      const a = randInt(rng, Math.max(2, Math.floor(maxA * 0.2)), maxA);
      const b = randInt(rng, 2, maxB);
      const ans = a + b;
      return { tag: "Suma", prompt: `${a} + ${b} = ?`, answer: String(ans), distractors: makeNumericDistractors(rng, ans, Math.max(5, Math.round(ans * 0.14)), 1), tip: `${a} + ${b} = ${ans}` };
    }

    if (topic === "resta") {
      if (grade === 1 && rng() < 0.3) {
        const n = randInt(rng, 4, 19);
        return { tag: "Anterior", prompt: `Anterior a ${n}`, answer: String(n - 1), distractors: makeNumericDistractors(rng, n - 1, 4, 1), tip: `Antes de ${n} va ${n - 1}` };
      }
      const maxA = grade === 1 ? 18 : grade === 2 ? 70 : grade === 3 ? 180 : 400;
      const a = randInt(rng, Math.max(6, Math.floor(maxA * 0.35)), maxA);
      const b = randInt(rng, 2, Math.max(3, Math.floor(a * 0.65)));
      const ans = a - b;
      return { tag: "Resta", prompt: `${a} − ${b} = ?`, answer: String(ans), distractors: makeNumericDistractors(rng, ans, Math.max(5, Math.round(maxA * 0.1)), 0), tip: `${a} − ${b} = ${ans}` };
    }

    if (topic === "mult") {
      if (grade >= 5 && rng() < 0.32) {
        const a = randInt(rng, 3, 9), b = randInt(rng, 2, 8), c = randInt(rng, 3, 14);
        const ans = a * b + c;
        return { tag: "Combinada", prompt: `${a} × ${b} + ${c} = ?`, answer: String(ans), distractors: makeNumericDistractors(rng, ans, 12, 5), tip: `${a}×${b}=${a*b}, +${c}=${ans}` };
      }
      const a = grade <= 2 ? pick(rng, [2, 3, 5, 10]) : grade === 3 ? randInt(rng, 3, 9) : randInt(rng, 6, 14);
      const b = grade <= 3 ? randInt(rng, 2, 9) : randInt(rng, 3, 9);
      const ans = a * b;
      return { tag: "Tabla", prompt: `${a} × ${b} = ?`, answer: String(ans), distractors: makeNumericDistractors(rng, ans, Math.max(8, Math.round(ans * 0.2)), 2), tip: `${a} × ${b} = ${ans}` };
    }

    if (topic === "div") {
      const b = grade <= 3 ? randInt(rng, 2, 9) : randInt(rng, 3, 9);
      const q = grade <= 3 ? randInt(rng, 2, 9) : randInt(rng, 4, 12);
      const a = b * q;
      return { tag: "División", prompt: `${a} ÷ ${b} = ?`, answer: String(q), distractors: makeNumericDistractors(rng, q, 5, 1), tip: `${a} ÷ ${b} = ${q}` };
    }

    if (topic === "frac") {
      if (grade <= 2) {
        const a = randInt(rng, 2, 12);
        const ans = a * 2;
        return { tag: "Doble", prompt: `El doble de ${a}`, answer: String(ans), distractors: makeNumericDistractors(rng, ans, 6, 2), tip: `Doble de ${a} = ${ans}` };
      }
      if (grade === 3) {
        const half = randInt(rng, 6, 45);
        return { tag: "Mitad", prompt: `La mitad de ${half * 2}`, answer: String(half), distractors: makeNumericDistractors(rng, half, 8, 2), tip: `Mitad de ${half * 2} = ${half}` };
      }
      const denom = pick(rng, [2, 3, 4, 5, 6]);
      const unit = randInt(rng, 3, 14);
      const total = denom * unit;
      return { tag: "Fracción", prompt: `1/${denom} de ${total}`, answer: String(unit), distractors: makeNumericDistractors(rng, unit, 6, 1), tip: `1/${denom} de ${total} = ${unit}` };
    }

    // Avanzado: porcentajes, potencias, raíces, romanos, medidas y geometría
    const subType = randInt(rng, 0, 5);
    if (subType === 0 && grade >= 5) {
      const pct = pick(rng, [10, 20, 25, 50, 75]);
      const base = pick(rng, [40, 80, 100, 120, 200]);
      const ans = (base * pct) / 100;
      return { tag: "Porcentaje", prompt: `${pct}% de ${base}`, answer: String(ans), distractors: makeNumericDistractors(rng, ans, 16, 2), tip: `${pct}% de ${base} = ${ans}` };
    }
    if (subType === 1 && grade >= 5) {
      const base = randInt(rng, 3, 12);
      const ans = base * base;
      return { tag: "Potencia", prompt: `${base}² = ?`, answer: String(ans), distractors: makeNumericDistractors(rng, ans, 16, 4), tip: `${base} × ${base} = ${ans}` };
    }
    if (subType === 2 && grade >= 5) {
      const root = randInt(rng, 4, 12);
      const sq = root * root;
      return { tag: "Raíz", prompt: `√${sq} = ?`, answer: String(root), distractors: makeNumericDistractors(rng, root, 4, 2), tip: `√${sq} = ${root}` };
    }
    if (subType === 3) {
      const romans = [["X", "10"], ["XV", "15"], ["XX", "20"], ["XL", "40"], ["L", "50"], ["XC", "90"], ["C", "100"], ["D", "500"]];
      const [rom, val] = pick(rng, romans);
      const num = Number(val);
      return { tag: "Romanos", prompt: `Número romano ${rom}`, answer: val, distractors: makeNumericDistractors(rng, num, Math.max(10, Math.round(num * 0.4)), 5), tip: `${rom} = ${val}` };
    }
    if (subType === 4) {
      const km = pick(rng, [1, 2, 3, 4, 5, 1.5, 2.5]);
      const ans = km * 1000;
      return { tag: "Medidas", prompt: `${km} km en metros`, answer: `${ans} m`, distractors: [ans / 10, ans + 500, Math.max(100, ans - 500), ans + 1000].map(v => `${v} m`), tip: `1 km = 1000 m → ${ans} m` };
    }
    const side = randInt(rng, 4, 18);
    const ans = side * 4;
    return { tag: "Perímetro", prompt: `Perímetro cuadrado lado ${side} cm`, answer: `${ans} cm`, distractors: makeNumericDistractors(rng, ans, 12, 8).map(v => `${v} cm`), tip: `4 × ${side} = ${ans} cm` };
  }

  /* ==========================================================================
     2. GRAN BANCO CURRICULAR (1º a 6º · LENGUA, CONOCIMIENTO/ANDALUCÍA, INGLÉS)
     ========================================================================== */
  const BANKS = {
    lengua: {
      1: [
        ["Contrario de GRANDE", "Pequeño", ["Alto", "Largo", "Fuerte", "Nuevo"], "Antónimo", "Grande ↔ Pequeño"],
        ["Contrario de DÍA", "Noche", ["Sol", "Tarde", "Luz", "Luna"], "Antónimo", "Día ↔ Noche"],
        ["Contrario de FRÍO", "Calor", ["Hielo", "Nieve", "Agua", "Viento"], "Antónimo", "Frío ↔ Calor"],
        ["Contrario de FELIZ", "Triste", ["Alegre", "Alto", "Rápido", "Bueno"], "Antónimo", "Feliz ↔ Triste"],
        ["Contrario de ALTO", "Bajo", ["Ancho", "Largo", "Grande", "Fino"], "Antónimo", "Alto ↔ Bajo"],
        ["Contrario de ABRIR", "Cerrar", ["Entrar", "Salir", "Mirar", "Tocar"], "Antónimo", "Abrir ↔ Cerrar"],
        ["Contrario de NUEVO", "Viejo", ["Limpio", "Claro", "Suave", "Corto"], "Antónimo", "Nuevo ↔ Viejo"],
        ["Plural de FLOR", "Flores", ["Flors", "Flore", "Floris", "Floras"], "Plural", "Flor → Flores"],
        ["Plural de LÁPIZ", "Lápices", ["Lápizs", "Lapizes", "Lápis", "Lapicero"], "Plural", "Lápiz → Lápices"],
        ["Plural de PEZ", "Peces", ["Pezs", "Pezas", "Peses", "Pecitos"], "Plural", "Pez → Peces (z → ces)"],
        ["Plural de ÁRBOL", "Árboles", ["Árbols", "Arbola", "Arbolis", "Árbole"], "Plural", "Árbol → Árboles"],
        ["Artículo para ___ casa", "La", ["El", "Los", "Unos", "Las"], "Artículo", "La casa (femenino)"],
        ["Artículo para ___ sol", "El", ["La", "Las", "Unas", "Los"], "Artículo", "El sol (masculino)"],
        ["Artículo para ___ nubes", "Las", ["La", "El", "Los", "Un"], "Artículo", "Las nubes (femenino plural)"],
        ["Sílabas de CA-SA", "2", ["1", "3", "4", "5"], "Sílabas", "CA-SA tiene 2 sílabas"],
        ["Sílabas de PE-LO-TA", "3", ["2", "4", "1", "5"], "Sílabas", "PE-LO-TA tiene 3 sílabas"],
        ["Sílabas de SOL", "1", ["2", "3", "4", "0"], "Sílabas", "SOL tiene 1 sílaba"],
        ["¿Cuál es una VOCAL?", "E", ["M", "P", "S", "T"], "Vocales", "Vocales: A, E, I, O, U"],
        ["Sinónimo de BONITO", "Guapo", ["Feo", "Malo", "Lento", "Viejo"], "Sinónimo", "Bonito = Guapo"],
        ["Sinónimo de CASA", "Hogar", ["Calle", "Coche", "Árbol", "Río"], "Sinónimo", "Casa = Hogar / Vivienda"]
      ],
      2: [
        ["Sinónimo de ALEGRE", "Contento", ["Triste", "Lento", "Serio", "Cansado"], "Sinónimo", "Alegre = Contento"],
        ["Sinónimo de RÁPIDO", "Veloz", ["Lento", "Pequeño", "Bajo", "Suave"], "Sinónimo", "Rápido = Veloz"],
        ["Sinónimo de CAMINAR", "Andar", ["Dormir", "Comer", "Mirar", "Reír"], "Sinónimo", "Caminar = Andar"],
        ["Sinónimo de PEQUEÑO", "Chico", ["Enorme", "Alto", "Ancho", "Largo"], "Sinónimo", "Pequeño = Chico"],
        ["Antónimo de LLENO", "Vacío", ["Grande", "Pesado", "Ancho", "Alto"], "Antónimo", "Lleno ↔ Vacío"],
        ["Antónimo de SUBIR", "Bajar", ["Saltar", "Correr", "Abrir", "Mirar"], "Antónimo", "Subir ↔ Bajar"],
        ["Antónimo de LIMPIO", "Sucio", ["Claro", "Nuevo", "Dulce", "Seco"], "Antónimo", "Limpio ↔ Sucio"],
        ["Antónimo de DULCE", "Amargo", ["Suave", "Rico", "Rojo", "Tierno"], "Antónimo", "Dulce ↔ Amargo"],
        ["¿Cuál es un VERBO (deporte)?", "Correr", ["Mesa", "Azul", "Perro", "Nube"], "Verbo", "Correr es una acción"],
        ["¿Cuál es un VERBO (escuela)?", "Escribir", ["Libro", "Verde", "Lápiz", "Silla"], "Verbo", "Escribir es una acción"],
        ["¿Cuál es un SUSTANTIVO?", "Olivo", ["Cantar", "Verde", "Saltar", "Rápido"], "Sustantivo", "Olivo nombra un árbol"],
        ["¿Cuál es un ADJETIVO?", "Suave", ["Mesa", "Correr", "Gato", "Nube"], "Adjetivo", "Suave dice cómo es algo"],
        ["Femenino de LEÓN", "Leona", ["Leonesa", "Leonita", "Leóna", "Leonae"], "Género", "León → Leona"],
        ["Femenino de ACTOR", "Actriz", ["Actora", "Actrisa", "Actorae", "Actrix"], "Género", "Actor → Actriz"],
        ["Con RR: pe___o (animal)", "Perro", ["Pero", "Pelo", "Pera", "Peto"], "Ortografía", "Sonido fuerte entre vocales: RR"],
        ["Completa: ___eso (comida)", "Queso", ["Ceso", "Keso", "Gueso", "Zeso"], "Ortografía", "Que / Qui van con QU"],
        ["Se escribe con MP:", "Campo", ["Canpo", "Cambo", "Cánpo", "Canbo"], "Ortografía", "Antes de P y B se escribe M"],
        ["Familia de PAN:", "Panadero", ["Pantalón", "Pantalla", "Pantera", "Pandereta"], "Familia", "Pan → Panadero"],
        ["Sílabas de MA-RI-PO-SA", "4", ["3", "5", "2", "6"], "Sílabas", "MA-RI-PO-SA = 4 sílabas"],
        ["Signo de exclamación:", "¡!", ["¿?", "...", ";;", "::"], "Puntuación", "¡Qué alegría! usa ¡!"]
      ],
      3: [
        ["Palabra AGUDA con tilde:", "Camión", ["Árbol", "Pájaro", "Mesa", "Lápiz"], "Acentuación", "Camión carga la voz al final"],
        ["Palabra AGUDA sin tilde:", "Reloj", ["Música", "Silla", "Césped", "Sábado"], "Acentuación", "Re-LOJ es aguda sin tilde"],
        ["Palabra ESDRÚJULA (objeto):", "Brújula", ["Reloj", "Camino", "Jardín", "Papel"], "Acentuación", "Brú-ju-la: antepenúltima"],
        ["Palabra ESDRÚJULA (día):", "Sábado", ["Martes", "Jueves", "Abril", "Verano"], "Acentuación", "Sá-ba-do siempre lleva tilde"],
        ["Palabra LLANA (planta):", "Árbol", ["Canción", "Música", "Café", "Sábado"], "Acentuación", "Ár-bol: penúltima sílaba"],
        ["Palabra LLANA (útil escolar):", "Lápiz", ["Sofá", "Pájaro", "Balón", "Médico"], "Acentuación", "Lá-piz es llana acabada en Z"],
        ["¿Cuál es un ADJETIVO?", "Luminoso", ["Correr", "Ventana", "Sevilla", "Cantar"], "Adjetivo", "Luminoso expresa cualidad"],
        ["Pasado de CANTAR:", "Cantó", ["Canta", "Cantará", "Canto", "Cantamos"], "Verbo", "Cantó ocurrió en el pasado"],
        ["Futuro de VIVIR:", "Vivirá", ["Vivió", "Vive", "Vivía", "Vivo"], "Verbo", "Vivirá ocurrirá después"],
        ["Presente de SALTAR:", "Salta", ["Saltó", "Saltará", "Saltaba", "Salté"], "Verbo", "Salta ocurre ahora"],
        ["Prefijo contrario de POSIBLE:", "Imposible", ["Reposible", "Subposible", "Desposible", "Inposible"], "Prefijos", "Antes de P va M: imposible"],
        ["Prefijo de REPETIR hacer:", "Rehacer", ["Deshacer", "Inhacer", "Subhacer", "Prehacer"], "Prefijos", "Re- significa volver a hacer"],
        ["Sinónimo de INMENSO:", "Enorme", ["Diminuto", "Corto", "Débil", "Breve"], "Sinónimo", "Inmenso = Enorme"],
        ["Sinónimo de VALIENTE:", "Audaz", ["Cobarde", "Tímido", "Lento", "Débil"], "Sinónimo", "Valiente = Audaz"],
        ["Aumentativo de PERRO:", "Perrazo", ["Perrito", "Perrillo", "Perrezno", "Perrera"], "Sufijos", "-azo forma aumentativos"],
        ["Diminutivo de FLOR:", "Florecilla", ["Floraza", "Florón", "Florista", "Florero"], "Sufijos", "-illa forma diminutivos"],
        ["Gentilicio de CÓRDOBA:", "Cordobés", ["Cordobano", "Cordobeño", "Cordobino", "Cordobita"], "Gentilicio", "Córdoba → Cordobés/a"],
        ["Gentilicio de GRANADA:", "Granadino", ["Granadés", "Granadeño", "Granadano", "Granadense"], "Gentilicio", "Granada → Granadino/a"],
        ["Colectivo de ÁRBOLES:", "Bosque", ["Rama", "Hoja", "Fruta", "Raíz"], "Colectivo", "Bosque = conjunto de árboles"],
        ["Colectivo de ABEJAS:", "Enjambre", ["Miel", "Panal", "Colmena", "Flor"], "Colectivo", "Enjambre = grupo de abejas"]
      ],
      4: [
        ["Se escribe con B (-ble):", "Amable", ["Amavle", "Serbir", "Bibía", "Lluber"], "Ortografía", "-ble siempre va con B"],
        ["Se escribe con B (pasado):", "Cantaba", ["Cantava", "Nueba", "Biene", "Bolver"], "Ortografía", "Imperfectos en -aba van con B"],
        ["Se escribe con V (tras N):", "Invierno", ["Inbierno", "Bolver", "Biento", "Nuve"], "Ortografía", "Después de N se escribe V"],
        ["Se escribe con V (-avo):", "Octavo", ["Octabo", "Amavle", "Cavaña", "Bolar"], "Ortografía", "Adjetivos en -avo/-eve van con V"],
        ["Se escribe con H (hue-):", "Huevo", ["Ueso", "Uerta", "Ueco", "Uela"], "Ortografía", "Hie-, Hue- siempre llevan H"],
        ["Se escribe con H (hie-):", "Hielo", ["Ielo", "Ueso", "Umar", "Abitar"], "Ortografía", "Empieza por hie- → con H"],
        ["Se escribe con J (-aje):", "Viaje", ["Viage", "Relog", "Mensage", "PaisaGe"], "Ortografía", "Terminaciones -aje van con J"],
        ["Se escribe con G:", "Recoger", ["Recojer", "TeGer", "CruGir", "ViaGe"], "Ortografía", "Verbos en -ger van con G"],
        ["Gentilicio de HUELVA:", "Onubense", ["Huelvino", "Huelvés", "Huelvano", "Huelvico"], "Gentilicio", "Huelva → Onubense"],
        ["Gentilicio de CÁDIZ:", "Gaditano", ["Cadiceño", "Cadizano", "Caditense", "Cadicés"], "Gentilicio", "Cádiz → Gaditano/a"],
        ["Gentilicio de MÁLAGA:", "Malagueño", ["Malagano", "Malagués", "Malagita", "Malacés"], "Gentilicio", "Málaga → Malagueño/a"],
        ["Gentilicio de SEVILLA:", "Sevillano", ["Sevillés", "Sevillense", "Sevilleño", "Sevillita"], "Gentilicio", "Sevilla → Sevillano/a"],
        ["Pronombre 1ª persona pl.:", "Nosotros", ["Vosotros", "Ellos", "Tú", "Usted"], "Pronombres", "1ª plural: nosotros/as"],
        ["Pronombre 2ª persona sg.:", "Tú", ["Yo", "Él", "Nosotros", "Ellas"], "Pronombres", "2ª singular: tú"],
        ["Palabra con HIATO (con tilde):", "País", ["Tierra", "Ciudad", "Aire", "Fuego"], "Hiato", "Pa-ís separa vocales con tilde"],
        ["Palabra con HIATO (abiertas):", "Poeta", ["Cielo", "Agua", "Reina", "Ruido"], "Hiato", "Po-e-ta: dos vocales abiertas"],
        ["Palabra con DIPTONGO:", "Cielo", ["María", "Poeta", "Baúl", "Río"], "Diptongo", "Cie-lo une i+e en una sílaba"],
        ["Palabra COMPUESTA (lluvia):", "Paraguas", ["Aguado", "Lluvioso", "Nublado", "Parada"], "Léxico", "Para + aguas = Paraguas"],
        ["Palabra COMPUESTA (colegio):", "Sacapuntas", ["Puntera", "Afilado", "Lápices", "Sacador"], "Léxico", "Saca + puntas"],
        ["Sujeto: 'El patio huele a azahar'", "El patio", ["Huele", "A azahar", "Azahar", "Huele a"], "Sintaxis", "¿Quién huele? El patio"]
      ],
      5: [
        ["PREPOSICIÓN de origen:", "Desde", ["Pero", "Aunque", "Muy", "Rápido"], "Preposición", "A, ante, bajo, con, de, desde..."],
        ["PREPOSICIÓN de dirección:", "Hacia", ["Porque", "Sino", "Siempre", "Allí"], "Preposición", "Hacia indica dirección"],
        ["CONJUNCIÓN concesiva:", "Aunque", ["Sobre", "Hacia", "Entre", "Según"], "Conjunción", "Aunque une oraciones"],
        ["CONECTOR adversativo:", "Sin embargo", ["Bajo", "Contra", "Hasta", "Mediante"], "Conjunción", "Equivale a 'pero'"],
        ["Tilde: '___ eres genial'", "Tú", ["Tu", "Te", "Mi", "El"], "Tilde", "Tú (pronombre) lleva tilde"],
        ["Tilde: 'Quiero ___ de menta'", "Té", ["Te", "De", "Se", "Mas"], "Tilde", "Té (infusión) lleva tilde"],
        ["Tilde: '___ que lo sabes'", "Sé", ["Se", "Si", "De", "Mi"], "Tilde", "Sé (verbo saber) lleva tilde"],
        ["Tilde: 'Quiero ___ libros'", "Más", ["Mas", "Mi", "El", "Tu"], "Tilde", "Más (cantidad) lleva tilde"],
        ["'Tus ojos son dos luceros':", "Metáfora", ["Hipérbole", "Onomatopeya", "Aliteración", "Diálogo"], "Literatura", "Identifica ojos con luceros"],
        ["'Lloré ríos de lágrimas':", "Hipérbole", ["Metáfora", "Símil", "Fábula", "Diálogo"], "Literatura", "Exageración = Hipérbole"],
        ["'Fuerte como un roble':", "Comparación", ["Metáfora", "Hipérbole", "Onomatopeya", "Rima"], "Literatura", "Usa 'como' → Símil / Comparación"],
        ["'El viento susurraba':", "Personif.", ["Hipérbole", "Sigla", "Acrónimo", "Hiato"], "Literatura", "Atribuye acción humana al viento"],
        ["Determinante demostrativo:", "Aquella", ["Mío", "Tres", "Algún", "Ella"], "Determinante", "Este, ese, aquel..."],
        ["Determinante posesivo:", "Nuestro", ["Aquel", "Cinco", "Mucho", "Qué"], "Determinante", "Indica pertenencia"],
        ["Adverbio de LUGAR:", "Cerca", ["Ayer", "Mucho", "Quizá", "Bien"], "Adverbio", "Cerca indica lugar"],
        ["Adverbio de TIEMPO:", "Pronto", ["Allí", "Despacio", "Bastante", "Tampoco"], "Adverbio", "Pronto indica tiempo"],
        ["Adverbio de MODO:", "Despacio", ["Mañana", "Lejos", "Nunca", "Poco"], "Adverbio", "Despacio indica cómo"],
        ["Gentilicio de JAÉN:", "Jienense", ["Jaenino", "Jaenés", "Jaenita", "Jaelano"], "Gentilicio", "Jaén → Jienense"],
        ["Gentilicio de ALMERÍA:", "Almeriense", ["Almerino", "Almeriés", "Almerano", "Almerita"], "Gentilicio", "Almería → Almeriense"],
        ["Predicado: 'Lorca escribió poemas'", "Escribió poemas", ["Lorca", "Poemas", "Lorca escribió", "Escribió"], "Sintaxis", "Lo que se dice del sujeto"]
      ],
      6: [
        ["Poeta granadino de 'Romancero Gitano'", "Lorca", ["Bécquer", "Cervantes", "Quevedo", "Góngora"], "Literatura", "Federico García Lorca"],
        ["Nobel de Moguer ('Platero y yo')", "J.R. Jiménez", ["Machado", "Lorca", "Alberti", "Cernuda"], "Literatura", "Juan Ramón Jiménez"],
        ["Poeta sevillano de 'Campos de Castilla'", "A. Machado", ["Góngora", "Bécquer", "Alberti", "Lorca"], "Literatura", "Antonio Machado"],
        ["Poeta gaditano de 'Marinero en tierra'", "R. Alberti", ["Lorca", "Bécquer", "Quevedo", "Machado"], "Literatura", "Rafael Alberti (El Puerto)"],
        ["Poeta sevillano de las 'Rimas'", "Bécquer", ["Góngora", "Cervantes", "Alberti", "Lorca"], "Literatura", "Gustavo Adolfo Bécquer"],
        ["C. Directo: 'Compré libros'", "Libros", ["Compré", "Yo", "Ayer", "Muchos"], "Sintaxis", "¿Qué compré? Libros"],
        ["C. Indirecto: 'Di agua al perro'", "Al perro", ["Agua", "Di", "Yo", "Hoy"], "Sintaxis", "¿A quién? Al perro (le di)"],
        ["Oración en VOZ PASIVA:", "Fue pintado", ["Pintó bien", "Pinta hoy", "Pintará", "Pintaba"], "Verbos", "Ser + participio = pasiva"],
        ["Lexema de 'FLORISTERÍA':", "Flor-", ["Flori-", "-ería", "Florist-", "-ía"], "Morfología", "La raíz común es flor-"],
        ["Lexema de 'SUBMARINO':", "Mar-", ["Sub-", "-ino", "Subma-", "Mari-"], "Morfología", "Prefijo sub- + mar + -ino"],
        ["¿Cuál es una SIGLA?", "ONU", ["Avda.", "Dr.", "Etc.", "Pág."], "Léxico", "ONU = iniciales"],
        ["¿Cuál es una ABREVIATURA?", "Avda.", ["OVNI", "ONU", "ESO", "IVA"], "Léxico", "Avda. = Avenida"],
        ["Modo de '¡Ojalá llueva!'", "Subjuntivo", ["Indicativo", "Imperativo", "Infinitivo", "Gerundio"], "Verbos", "Deseo / duda → Subjuntivo"],
        ["Modo de '¡Ven aquí!'", "Imperativo", ["Subjuntivo", "Indicativo", "Participio", "Condicional"], "Verbos", "Orden → Imperativo"],
        ["Modo de 'Mañana viajaremos'", "Indicativo", ["Subjuntivo", "Imperativo", "Gerundio", "Infinitivo"], "Verbos", "Hecho real → Indicativo"],
        ["Palabra PARASINTÉTICA:", "Aterrizar", ["Soleado", "Sacapuntas", "Submarino", "Panadero"], "Morfología", "a- + tierra + -izar"],
        ["Homófono de 'OLA' (mar):", "Hola", ["Hora", "Olla", "Ala", "Hala"], "Semántica", "Ola / Hola"],
        ["Homófono de 'BACA' (coche):", "Vaca", ["Bala", "Bata", "Vaga", "Baja"], "Semántica", "Baca / Vaca"],
        ["Conector de CAUSA:", "Porque", ["Sin embargo", "Además", "Luego", "Aunque"], "Cohesión", "Introduce una causa"],
        ["Conector de OPOSICIÓN:", "No obstante", ["Por tanto", "Además", "Primero", "Porque"], "Cohesión", "Equivale a 'sin embargo'"]
      ]
    },

    conocimiento: {
      1: [
        ["Colores de la bandera de Andalucía", "Verde y blanca", ["Roja y azul", "Amarilla", "Negra y roja", "Morada"], "Andalucía", "Verde, blanca y verde"],
        ["Sentido con el que OÍMOS", "Oído", ["Vista", "Olfato", "Gusto", "Tacto"], "Sentidos", "Oímos con el oído"],
        ["Sentido con el que OLEMOS", "Olfato", ["Gusto", "Vista", "Oído", "Tacto"], "Sentidos", "Olemos con la nariz"],
        ["Sentido con el que VEMOS", "Vista", ["Oído", "Tacto", "Gusto", "Olfato"], "Sentidos", "Vemos con los ojos"],
        ["Sentido con el que SABOREAMOS", "Gusto", ["Olfato", "Tacto", "Vista", "Oído"], "Sentidos", "Saboreamos con la lengua"],
        ["Animal MAMÍFERO:", "Lince", ["Águila", "Rana", "Sardina", "Hormiga"], "Animales", "El lince ibérico es mamífero"],
        ["Animal que nace de HUEVO:", "Águila", ["Perro", "Gato", "Caballo", "Delfín"], "Animales", "Las aves son ovíparas"],
        ["Animal que vive en el AGUA:", "Delfín", ["Conejo", "Zorro", "Búho", "Lobo"], "Animales", "El delfín es mamífero marino"],
        ["Estación más calurosa", "Verano", ["Invierno", "Otoño", "Primavera", "Enero"], "Estaciones", "En verano hace más calor"],
        ["Estación en que caen las hojas", "Otoño", ["Primavera", "Verano", "Invierno", "Julio"], "Estaciones", "En otoño caen las hojas"],
        ["Estación en que nacen flores", "Primavera", ["Invierno", "Otoño", "Verano", "Diciembre"], "Estaciones", "La primavera llena todo de flores"],
        ["Parte de la planta bajo tierra", "Raíz", ["Hoja", "Flor", "Tallo", "Fruto"], "Plantas", "La raíz absorbe agua"],
        ["Parte verde que toma la luz", "Hoja", ["Raíz", "Semilla", "Piedra", "Tierra"], "Plantas", "Las hojas captan luz solar"],
        ["Estrella que da luz y calor", "El Sol", ["La Luna", "Marte", "Saturno", "Cometa"], "Universo", "El Sol es nuestra estrella"],
        ["Satélite que brilla de noche", "La Luna", ["El Sol", "Venus", "Júpiter", "Tierra"], "Universo", "La Luna gira en torno a la Tierra"],
        ["Fruto del olivo andaluz", "Aceituna", ["Naranja", "Uva", "Bellota", "Almendra"], "Andalucía", "Del olivo nace la aceituna"],
        ["Días de una semana", "7", ["5", "6", "8", "10"], "Tiempo", "7 días tiene la semana"],
        ["Meses de un año", "12", ["10", "7", "14", "8"], "Tiempo", "El año tiene 12 meses"]
      ],
      2: [
        ["Estado del HIELO", "Sólido", ["Líquido", "Gaseoso", "Vapor", "Nube"], "Agua", "Hielo = agua sólida"],
        ["Estado del VAPOR de agua", "Gaseoso", ["Sólido", "Líquido", "Hielo", "Roca"], "Agua", "Vapor = gas"],
        ["Estado del agua de un RÍO", "Líquido", ["Sólido", "Gaseoso", "Hielo", "Humo"], "Agua", "El río fluye en líquido"],
        ["Planeta donde vivimos", "Tierra", ["Marte", "Venus", "Júpiter", "Mercurio"], "Universo", "Vivimos en la Tierra"],
        ["Planeta rojo del sistema solar", "Marte", ["Tierra", "Saturno", "Urano", "Mercurio"], "Universo", "Marte es el planeta rojo"],
        ["¿Cuántas provincias tiene Andalucía?", "8", ["6", "7", "9", "10"], "Andalucía", "Andalucía tiene 8 provincias"],
        ["Capital de Andalucía", "Sevilla", ["Málaga", "Granada", "Córdoba", "Cádiz"], "Andalucía", "Sevilla es la capital"],
        ["Árbol típico de Andalucía", "Olivo", ["Abeto", "Baobab", "Cactus", "Bambú"], "Andalucía", "Andalucía es tierra de olivares"],
        ["Animales que comen solo plantas", "Herbívoros", ["Carnívoros", "Omnívoros", "Insectos", "Reptiles"], "Animales", "Herbívoros comen plantas"],
        ["Animales que comen carne y plantas", "Omnívoros", ["Herbívoros", "Carnívoros", "Aves", "Peces"], "Animales", "Omnívoros comen de todo"],
        ["Terreno rodeado de agua", "Isla", ["Valle", "Cabo", "Sierra", "Llanura"], "Paisaje", "Isla rodeada de agua"],
        ["Elevación alta del terreno", "Montaña", ["Playa", "Llanura", "Río", "Lago"], "Paisaje", "Montaña = terreno elevado"],
        ["Órgano que bombea la sangre", "Corazón", ["Pulmón", "Estómago", "Cerebro", "Hígado"], "Cuerpo", "El corazón impulsa la sangre"],
        ["Órganos para respirar", "Pulmones", ["Riñones", "Huesos", "Dientes", "Ojos"], "Cuerpo", "Respiramos con los pulmones"],
        ["Mes del Día de Andalucía", "Febrero", ["Marzo", "Abril", "Mayo", "Enero"], "Andalucía", "28 de febrero"],
        ["Alimento rico en vitaminas", "Naranja", ["Caramelo", "Refresco", "Sal", "Azúcar"], "Salud", "Las frutas aportan vitaminas"],
        ["Contenedor para papel y cartón", "Azul", ["Amarillo", "Verde", "Gris", "Rojo"], "Reciclaje", "Azul = papel y cartón"],
        ["Contenedor para envases de plástico", "Amarillo", ["Azul", "Verde", "Marrón", "Negro"], "Reciclaje", "Amarillo = plástico y latas"]
      ],
      3: [
        ["Río más largo de Andalucía", "Guadalquivir", ["Genil", "Guadiana", "Ebro", "Tajo"], "Andalucía", "El Guadalquivir cruza Andalucía"],
        ["Parque Nacional en Huelva/Sevilla", "Doñana", ["Teide", "Ordesa", "Timanfaya", "Picos"], "Andalucía", "Doñana es refugio del lince"],
        ["Animal INVERTEBRADO:", "Mariposa", ["Lagarto", "Rana", "Pez", "Gato"], "Animales", "Sin columna vertebral"],
        ["Animal ANFIBIO:", "Rana", ["Serpiente", "Águila", "Tiburón", "Perro"], "Animales", "Anfibios: agua y tierra"],
        ["Animal REPTIL:", "Camaleón", ["Sapo", "Ballena", "Gaviota", "Trucha"], "Animales", "El camaleón habita costas andaluzas"],
        ["Pico más alto de la Península", "Mulhacén", ["Aneto", "Teide", "Veleta", "Almanzor"], "Andalucía", "Mulhacén (3.479 m, Granada)"],
        ["Provincia de la Alhambra", "Granada", ["Córdoba", "Sevilla", "Málaga", "Jaén"], "Andalucía", "La Alhambra está en Granada"],
        ["Provincia de la Mezquita", "Córdoba", ["Almería", "Cádiz", "Huelva", "Málaga"], "Andalucía", "Mezquita-Catedral de Córdoba"],
        ["Provincia de la Giralda", "Sevilla", ["Cádiz", "Jaén", "Almería", "Huelva"], "Andalucía", "La Giralda está en Sevilla"],
        ["Provincia famosa por sus olivos", "Jaén", ["Huelva", "Cádiz", "Málaga", "Almería"], "Andalucía", "Jaén: capital mundial del aceite"],
        ["Proceso en que la planta crea comida", "Fotosíntesis", ["Digestión", "Evaporación", "Erosión", "Fusión"], "Plantas", "Fotosíntesis con luz solar"],
        ["Vertebrados con escamas y branquias", "Peces", ["Anfibios", "Reptiles", "Aves", "Mamíferos"], "Animales", "Los peces tienen branquias"],
        ["Mar al sur-este de Andalucía", "Mediterráneo", ["Cantábrico", "Rojo", "Negro", "Báltico"], "Geografía", "Almería, Granada y Málaga"],
        ["Océano al oeste de Andalucía", "Atlántico", ["Índico", "Pacífico", "Ártico", "Antártico"], "Geografía", "Huelva y Cádiz"],
        ["Río afluente principal del Guadalquivir", "Genil", ["Duero", "Segura", "Miño", "Júcar"], "Andalucía", "El Genil pasa por Granada"],
        ["Instrumento para medir temperatura", "Termómetro", ["Brújula", "Regla", "Balanza", "Reloj"], "Ciencia", "Mide grados ºC"],
        ["Instrumento para orientarse", "Brújula", ["Termómetro", "Lupa", "Vaso", "Imán"], "Geografía", "La brújula señala el Norte"],
        ["Conjunto de huesos del cuerpo", "Esqueleto", ["Músculo", "Piel", "Sangre", "Pulmón"], "Cuerpo", "El esqueleto nos sostiene"]
      ],
      4: [
        ["Cordillera más alta de Andalucía", "Sierra Nevada", ["Pirineos", "Gredos", "Cazorla", "Morena"], "Andalucía", "En Granada y Almería"],
        ["Ciudad romana cerca de Sevilla", "Itálica", ["Mérida", "Tarraco", "Numancia", "Segovia"], "Historia", "Itálica (Santiponce)"],
        ["Ruinas romanas junto al mar en Cádiz", "Baelo Claudia", ["Alhambra", "Alcazaba", "Giralda", "Mezquita"], "Historia", "En Tarifa (Cádiz)"],
        ["Aparato que transforma alimentos", "Digestivo", ["Respiratorio", "Circulatorio", "Excretor", "Locomotor"], "Cuerpo", "Extrae nutrientes"],
        ["Aparato que transporta la sangre", "Circulatorio", ["Digestivo", "Excretor", "Nervioso", "Óseo"], "Cuerpo", "Corazón y vasos sanguíneos"],
        ["Gas que necesitamos al respirar", "Oxígeno", ["Helio", "Metano", "Neón", "Argón"], "Ciencia", "Respiramos O₂"],
        ["Energía que viene del viento", "Eólica", ["Solar", "Térmica", "Nuclear", "Química"], "Energía", "Molinos / aerogeneradores"],
        ["Energía que viene del Sol", "Solar", ["Eólica", "Mareomotriz", "Carbón", "Petróleo"], "Energía", "Placas fotovoltaicas"],
        ["Desierto famoso de Almería", "Tabernas", ["Sáhara", "Atacama", "Monegros", "Gobi"], "Andalucía", "Único desierto de Europa"],
        ["Estrecho entre Europa y África", "Gibraltar", ["Bósforo", "Magallanes", "Bering", "Mesina"], "Geografía", "Estrecho de Gibraltar (Cádiz)"],
        ["Antigua civilización andaluza", "Tartessos", ["Vikingos", "Incas", "Mayas", "Etruscos"], "Historia", "Tartessos en el suroeste"],
        ["Hueso más largo del cuerpo", "Fémur", ["Cráneo", "Radio", "Costilla", "Tibia"], "Cuerpo", "El fémur está en el muslo"],
        ["Cabo más famoso de Almería", "Cabo de Gata", ["Finisterre", "Creus", "Palos", "Trafalgar"], "Andalucía", "Parque Natural Cabo de Gata"],
        ["Dólmenes Patrimonio Mundial (Málaga)", "Antequera", ["Ronda", "Marbella", "Nerja", "Estepona"], "Andalucía", "Dólmenes de Antequera"],
        ["Cambio de agua líquida a vapor", "Evaporación", ["Condensación", "Fusión", "Erosión", "Lluvia"], "Agua", "El calor evapora el agua"],
        ["Fuerza que nos atrae al suelo", "Gravedad", ["Magnetismo", "Electricidad", "Rozamiento", "Viento"], "Ciencia", "La gravedad atrae hacia la Tierra"],
        ["Movimiento de la Tierra sobre sí misma", "Rotación", ["Traslación", "Órbita", "Eclipse", "Marea"], "Universo", "Origina el día y la noche"],
        ["Movimiento de la Tierra en torno al Sol", "Traslación", ["Rotación", "Marea", "Viento", "Sismo"], "Universo", "Dura 365 días (estaciones)"]
      ],
      5: [
        ["Capital del Califato de Al-Ándalus", "Córdoba", ["Sevilla", "Granada", "Toledo", "Málaga"], "Al-Ándalus", "Califato de Córdoba (929)"],
        ["Ciudad palatina cerca de Córdoba", "Medina Azahara", ["Alhambra", "Giralda", "Alcazaba", "Torre Oro"], "Al-Ándalus", "Fundada por Abderramán III"],
        ["Alminar almohade de Sevilla", "La Giralda", ["Alcázar", "Alhambra", "Mezquita", "Calahorra"], "Al-Ándalus", "Símbolo de Sevilla"],
        ["Último reino musulmán (1492)", "Granada", ["Córdoba", "Sevilla", "Murcia", "Jaén"], "Al-Ándalus", "Reino Nazarí de Granada"],
        ["Torre junto al Guadalquivir (Sevilla)", "Torre del Oro", ["Torre Vela", "Giralda", "Alcazaba", "Faro"], "Andalucía", "Torre defensiva almohade"],
        ["Unidad más pequeña con vida", "Célula", ["Átomo", "Tejido", "Órgano", "Hueso"], "Biología", "Todos los seres vivos tienen células"],
        ["Reino al que pertenecen las setas", "Hongos", ["Plantas", "Animales", "Bacterias", "Algas"], "Biología", "Reino Fungi"],
        ["Puerto del que salió Colón en 1492", "Palos", ["Cádiz", "Málaga", "Almería", "Motril"], "Andalucía", "Palos de la Frontera (Huelva)"],
        ["Mezcla sin componentes visibles", "Homogénea", ["Heterogénea", "Sólida", "Pura", "Rocosa"], "Materia", "Ej.: agua con sal disuelta"],
        ["Capa gaseosa que rodea la Tierra", "Atmósfera", ["Hidrosfera", "Geosfera", "Biosfera", "Corteza"], "Geografía", "Contiene el aire"],
        ["Conjunto de aguas de la Tierra", "Hidrosfera", ["Atmósfera", "Geosfera", "Litosfera", "Nube"], "Geografía", "Mares, ríos, lagos y glaciares"],
        ["Cordillera al norte de Andalucía", "Sierra Morena", ["Pirineos", "Cantábrica", "Ibérica", "Bética"], "Andalucía", "Límite norte andaluz"],
        ["Ciudades Patrimonio Mundial en Jaén", "Úbeda y Baeza", ["Linares", "Andújar", "Cazorla", "Bailén"], "Andalucía", "Joyas del Renacimiento"],
        ["Organela vegetal con clorofila", "Cloroplasto", ["Núcleo", "Vacuola", "Membrana", "Hueso"], "Biología", "Realiza la fotosíntesis"],
        ["Método para separar agua y arena", "Filtración", ["Imantación", "Fusión", "Combustión", "Erosión"], "Materia", "El filtro retiene la arena"],
        ["Capital de España", "Madrid", ["Sevilla", "Barcelona", "Valencia", "Bilbao"], "Geografía", "Madrid es la capital"],
        ["Río más caudaloso de España", "Ebro", ["Guadalquivir", "Tajo", "Duero", "Segura"], "Geografía", "Desemboca en el Mediterráneo"],
        ["Primer rey del Califato de Córdoba", "Abderramán III", ["Almanzor", "Boabdil", "Trajano", "Carlos I"], "Al-Ándalus", "Proclamó el Califato en 929"]
      ],
      6: [
        ["Fecha del Día de Andalucía", "28 de febrero", ["12 de octubre", "6 diciembre", "1 de mayo", "19 de marzo"], "Andalucía", "Referéndum del 28F de 1980"],
        ["Padre de la Patria Andaluza", "Blas Infante", ["Goya", "Picasso", "Velázquez", "Murillo"], "Andalucía", "Impulsó himno y bandera"],
        ["Constitución de 1812 ('La Pepa')", "Cádiz", ["Madrid", "Sevilla", "Granada", "Toledo"], "Historia", "19 de marzo de 1812 en Cádiz"],
        ["Pintor malagueño del cubismo", "Picasso", ["Velázquez", "Murillo", "Dalí", "Sorolla"], "Andalucía", "Pablo Ruiz Picasso"],
        ["Pintor sevillano de 'Las Meninas'", "Velázquez", ["Picasso", "Goya", "El Greco", "Miró"], "Andalucía", "Diego Velázquez"],
        ["Material conductor de electricidad", "Cobre", ["Madera", "Plástico", "Vidrio", "Goma"], "Física", "Los metales conducen bien"],
        ["Material AISLANTE de electricidad", "Plástico", ["Cobre", "Hierro", "Oro", "Aluminio"], "Física", "El plástico no conduce"],
        ["Célula del sistema nervioso", "Neurona", ["Glóbulo", "Plaqueta", "Bacteria", "Espora"], "Biología", "Transmite impulsos nerviosos"],
        ["Cambio directo de sólido a gas", "Sublimación", ["Fusión", "Condensación", "Solidificación", "Filtración"], "Materia", "Sólido → gas"],
        ["Institución legislativa andaluza", "Parlamento", ["Ayuntamiento", "Tribunal", "Senado", "Cabildo"], "Sociedad", "Parlamento de Andalucía"],
        ["Cirujano sabio de Al-Ándalus", "Abulcasis", ["Newton", "Galileo", "Darwin", "Pasteur"], "Al-Ándalus", "Nacido en Medina Azahara"],
        ["Filósofo cordobés de Al-Ándalus", "Averroes", ["Platón", "Sócrates", "Descartes", "Kant"], "Al-Ándalus", "Ibn Rushd (Averroes)"],
        ["Año de la Constitución Española actual", "1978", ["1812", "1931", "1986", "1992"], "Historia", "Aprobada el 6 dic. 1978"],
        ["Año de la Expo Universal de Sevilla", "1992", ["1980", "1978", "2000", "1965"], "Andalucía", "Expo'92 en la Cartuja"],
        ["Moneda común de la Unión Europea", "Euro", ["Peseta", "Dólar", "Libra", "Franco"], "Sociedad", "El euro circula desde 2002"],
        ["Científica española del ADN (El Ejido)", "M. Salas", ["Curie", "Darwin", "Pasteur", "Edison"], "Ciencia", "Margarita Salas, pionera"],
        ["Órgano coordinador del sistema nervioso", "Cerebro", ["Corazón", "Hígado", "Estómago", "Riñón"], "Cuerpo", "El encéfalo / cerebro"],
        ["Energía NO renovable:", "Petróleo", ["Solar", "Eólica", "Hidráulica", "Geotérmica"], "Energía", "Combustible fósil limitado"]
      ]
    },

    ingles: {
      1: [
        ["Color: ROJO", "Red", ["Blue", "Green", "Yellow", "Pink"], "Colors", "Rojo = Red"],
        ["Color: AZUL", "Blue", ["Red", "Orange", "White", "Black"], "Colors", "Azul = Blue"],
        ["Color: VERDE", "Green", ["Yellow", "Purple", "Brown", "Grey"], "Colors", "Verde = Green"],
        ["Color: AMARILLO", "Yellow", ["Red", "Blue", "Black", "White"], "Colors", "Amarillo = Yellow"],
        ["Color: BLANCO", "White", ["Black", "Green", "Pink", "Brown"], "Colors", "Blanco = White"],
        ["Número 3 en inglés", "Three", ["Two", "Four", "Five", "One"], "Numbers", "3 = Three"],
        ["Número 7 en inglés", "Seven", ["Six", "Eight", "Five", "Nine"], "Numbers", "7 = Seven"],
        ["Número 10 en inglés", "Ten", ["Two", "Three", "Eight", "One"], "Numbers", "10 = Ten"],
        ["Animal: PERRO", "Dog", ["Cat", "Bird", "Fish", "Duck"], "Animals", "Perro = Dog"],
        ["Animal: GATO", "Cat", ["Dog", "Cow", "Pig", "Frog"], "Animals", "Gato = Cat"],
        ["Animal: PÁJARO", "Bird", ["Fish", "Horse", "Bear", "Ant"], "Animals", "Pájaro = Bird"],
        ["Animal: PEZ", "Fish", ["Frog", "Cat", "Dog", "Bee"], "Animals", "Pez = Fish"],
        ["Saludo: HOLA", "Hello", ["Bye", "Thanks", "Night", "Please"], "Greetings", "Hola = Hello"],
        ["Despedida: ADIÓS", "Goodbye", ["Hello", "Morning", "Yes", "Good"], "Greetings", "Adiós = Goodbye"],
        ["Familia: MADRE", "Mum", ["Dad", "Brother", "Sister", "Uncle"], "Family", "Madre = Mum"],
        ["Familia: PADRE", "Dad", ["Mum", "Sister", "Aunt", "Baby"], "Family", "Padre = Dad"],
        ["Naturaleza: SOL", "Sun", ["Moon", "Star", "Rain", "Cloud"], "Nature", "Sol = Sun"],
        ["Naturaleza: ÁRBOL", "Tree", ["Flower", "River", "Rock", "Sky"], "Nature", "Árbol = Tree"]
      ],
      2: [
        ["Día: LUNES", "Monday", ["Sunday", "Friday", "Tuesday", "May"], "Days", "Lunes = Monday"],
        ["Día: VIERNES", "Friday", ["Monday", "Thursday", "Sunday", "Week"], "Days", "Viernes = Friday"],
        ["Día: DOMINGO", "Sunday", ["Saturday", "Monday", "Tuesday", "Day"], "Days", "Domingo = Sunday"],
        ["Cuerpo: MANO", "Hand", ["Foot", "Head", "Nose", "Ear"], "Body", "Mano = Hand"],
        ["Cuerpo: OJOS", "Eyes", ["Ears", "Legs", "Arms", "Teeth"], "Body", "Ojos = Eyes"],
        ["Cuerpo: CABEZA", "Head", ["Hand", "Knee", "Mouth", "Foot"], "Body", "Cabeza = Head"],
        ["Comida: MANZANA", "Apple", ["Banana", "Bread", "Milk", "Cheese"], "Food", "Manzana = Apple"],
        ["Comida: AGUA", "Water", ["Juice", "Milk", "Cake", "Egg"], "Food", "Agua = Water"],
        ["Comida: PAN", "Bread", ["Butter", "Rice", "Fish", "Meat"], "Food", "Pan = Bread"],
        ["Comida: LECHE", "Milk", ["Water", "Tea", "Soup", "Cake"], "Food", "Leche = Milk"],
        ["Colegio: LÁPIZ", "Pencil", ["Book", "Chair", "Bag", "Ruler"], "School", "Lápiz = Pencil"],
        ["Colegio: LIBRO", "Book", ["Pen", "Desk", "Rubber", "Board"], "School", "Libro = Book"],
        ["Colegio: MOCHILA", "Schoolbag", ["Table", "Window", "Door", "Clock"], "School", "Mochila = Schoolbag"],
        ["Tiempo: SOLEADO", "Sunny", ["Rainy", "Windy", "Snowy", "Cold"], "Weather", "Soleado = Sunny"],
        ["Tiempo: LLUVIOSO", "Rainy", ["Sunny", "Hot", "Dry", "Warm"], "Weather", "Lluvioso = Rainy"],
        ["Número 12 en inglés", "Twelve", ["Twenty", "Two", "Eleven", "Ten"], "Numbers", "12 = Twelve"],
        ["Número 15 en inglés", "Fifteen", ["Fifty", "Five", "Fourteen", "Twelve"], "Numbers", "15 = Fifteen"],
        ["Número 20 en inglés", "Twenty", ["Twelve", "Two", "Thirty", "Ten"], "Numbers", "20 = Twenty"]
      ],
      3: [
        ["Casa: COCINA", "Kitchen", ["Bedroom", "Garden", "Garage", "Hall"], "House", "Cocina = Kitchen"],
        ["Casa: DORMITORIO", "Bedroom", ["Bathroom", "Kitchen", "Roof", "Door"], "House", "Dormitorio = Bedroom"],
        ["Casa: JARDÍN", "Garden", ["Kitchen", "Attic", "Wall", "Floor"], "House", "Jardín = Garden"],
        ["Ropa: ZAPATOS", "Shoes", ["Hat", "Coat", "Shirt", "Socks"], "Clothes", "Zapatos = Shoes"],
        ["Ropa: CAMISETA", "T-shirt", ["Trousers", "Boots", "Scarf", "Gloves"], "Clothes", "Camiseta = T-shirt"],
        ["Número 40 en inglés", "Forty", ["Fourteen", "Four", "Fifty", "Thirty"], "Numbers", "40 = Forty"],
        ["Número 80 en inglés", "Eighty", ["Eighteen", "Eight", "Ninety", "Sixty"], "Numbers", "80 = Eighty"],
        ["Número 100 en inglés", "Hundred", ["Thousand", "Twenty", "Ninety", "Ten"], "Numbers", "100 = One hundred"],
        ["Rutina: DESAYUNO", "Breakfast", ["Lunch", "Dinner", "Snack", "Sleep"], "Routines", "Desayuno = Breakfast"],
        ["Rutina: CENA", "Dinner", ["Breakfast", "Lunch", "Morning", "Play"], "Routines", "Cena = Dinner"],
        ["Animal: TORTUGA", "Turtle", ["Shark", "Eagle", "Tiger", "Camel"], "Animals", "Tortuga = Turtle"],
        ["Animal: ÁGUILA", "Eagle", ["Duck", "Owl", "Hen", "Swan"], "Animals", "Águila = Eagle"],
        ["Verbo: NADAR", "Swim", ["Jump", "Read", "Cook", "Draw"], "Verbs", "Nadar = Swim"],
        ["Verbo: LEER", "Read", ["Write", "Run", "Sing", "Dance"], "Verbs", "Leer = Read"],
        ["Mes: AGOSTO", "August", ["April", "Autumn", "October", "June"], "Months", "Agosto = August"],
        ["Mes: FEBRERO", "February", ["January", "Friday", "March", "May"], "Months", "Febrero = February"],
        ["Opuesto de BIG", "Small", ["Tall", "Fast", "Long", "Hot"], "Opposites", "Big ↔ Small"],
        ["Opuesto de HOT", "Cold", ["Warm", "Sunny", "Dry", "New"], "Opposites", "Hot ↔ Cold"]
      ],
      4: [
        ["Opuesto de FAST", "Slow", ["Quick", "High", "Strong", "Thin"], "Opposites", "Fast ↔ Slow"],
        ["Opuesto de HAPPY", "Sad", ["Glad", "Funny", "Kind", "Rich"], "Opposites", "Happy ↔ Sad"],
        ["Opuesto de HEAVY", "Light", ["Dark", "Big", "Tall", "Hard"], "Opposites", "Heavy ↔ Light"],
        ["Profesión: BOMBERO", "Firefighter", ["Doctor", "Chef", "Pilot", "Farmer"], "Jobs", "Bombero = Firefighter"],
        ["Profesión: MAESTRO/A", "Teacher", ["Nurse", "Driver", "Baker", "Actor"], "Jobs", "Maestro/a = Teacher"],
        ["Lugar: BIBLIOTECA", "Library", ["Bookshop", "Hospital", "Bakery", "Museum"], "Town", "Biblioteca = Library"],
        ["Lugar: MUSEO", "Museum", ["Station", "Cinema", "Park", "School"], "Town", "Museo = Museum"],
        ["Hora: 3:30 = Half past ___", "Three", ["Four", "Two", "Six", "Thirty"], "Time", "3:30 = Half past three"],
        ["Hora: 5:15 = Quarter past ___", "Five", ["Four", "Six", "Fifteen", "Three"], "Time", "5:15 = Quarter past five"],
        ["She ___ tennis every day", "plays", ["play", "playing", "played", "is play"], "Grammar", "3ª persona singular + -s"],
        ["We ___ from Andalusia", "are", ["is", "am", "be", "was"], "Grammar", "We are"],
        ["He ___ got a green bike", "has", ["have", "is", "are", "do"], "Grammar", "He has got"],
        ["Traducción: PRIMAVERA", "Spring", ["Summer", "Winter", "Autumn", "Storm"], "Seasons", "Primavera = Spring"],
        ["Traducción: OTOÑO", "Autumn", ["Spring", "Winter", "August", "April"], "Seasons", "Otoño = Autumn"],
        ["Comida: ACEITE DE OLIVA", "Olive oil", ["Juice", "Butter", "Salt", "Honey"], "Food", "Aceite de oliva = Olive oil"],
        ["Deporte: BALONCESTO", "Basketball", ["Football", "Tennis", "Cycling", "Golf"], "Sports", "Baloncesto = Basketball"],
        ["Transporte: AVIÓN", "Plane", ["Train", "Ship", "Bus", "Bike"], "Transport", "Avión = Plane"],
        ["¿Dónde? en inglés", "Where", ["Who", "When", "Why", "What"], "Questions", "Where = Dónde"]
      ],
      5: [
        ["Pasado de GO", "Went", ["Goed", "Gone", "Going", "Goes"], "Past Simple", "Go → Went"],
        ["Pasado de EAT", "Ate", ["Eated", "Eaten", "Eat", "Eating"], "Past Simple", "Eat → Ate"],
        ["Pasado de SEE", "Saw", ["Seed", "Seen", "See", "Saws"], "Past Simple", "See → Saw"],
        ["Pasado de HAVE", "Had", ["Haved", "Has", "Having", "Hads"], "Past Simple", "Have → Had"],
        ["Pasado de MAKE", "Made", ["Maked", "Making", "Makes", "Maden"], "Past Simple", "Make → Made"],
        ["Pasado de DRINK", "Drank", ["Drinked", "Drunk", "Drinks", "Drink"], "Past Simple", "Drink → Drank"],
        ["Comparativo de TALL", "Taller", ["Tallest", "More tall", "Talling", "Tall"], "Grammar", "Adjetivo corto + -er"],
        ["Comparativo de GOOD", "Better", ["Gooder", "Best", "More good", "Worse"], "Grammar", "Good → Better"],
        ["Comparativo de FAST", "Faster", ["Fastest", "More fast", "Fast", "Fasting"], "Grammar", "Fast → Faster"],
        ["Preposición: DETRÁS DE", "Behind", ["Between", "Under", "Next to", "Above"], "Prepositions", "Detrás de = Behind"],
        ["Preposición: ENTRE", "Between", ["Behind", "In front", "Under", "Over"], "Prepositions", "Entre = Between"],
        ["Preposición: DEBAJO DE", "Under", ["On", "Above", "Behind", "Near"], "Prepositions", "Debajo de = Under"],
        ["Traducción: PUENTE", "Bridge", ["Tower", "Castle", "River", "Square"], "Town", "Puente = Bridge"],
        ["Traducción: MONTAÑA", "Mountain", ["Valley", "Island", "Forest", "Beach"], "Nature", "Montaña = Mountain"],
        ["Traducción: CASTILLO", "Castle", ["Bridge", "Church", "Market", "Port"], "Town", "Castillo = Castle"],
        ["There ___ many olive trees", "are", ["is", "am", "was", "be"], "Grammar", "Plural → There are"],
        ["I ___ watching a movie", "am", ["is", "are", "be", "were"], "Grammar", "I am + -ing"],
        ["¿Por qué? en inglés", "Why", ["Who", "Where", "When", "Which"], "Questions", "Why = Por qué"]
      ],
      6: [
        ["Pasado de WRITE", "Wrote", ["Writed", "Written", "Write", "Writing"], "Irregular", "Write → Wrote"],
        ["Pasado de BUY", "Bought", ["Buyed", "Brought", "Built", "Broke"], "Irregular", "Buy → Bought"],
        ["Pasado de THINK", "Thought", ["Thinked", "Taught", "Threw", "Took"], "Irregular", "Think → Thought"],
        ["Pasado de SPEAK", "Spoke", ["Speaked", "Spoken", "Speak", "Speaks"], "Irregular", "Speak → Spoke"],
        ["Pasado de BRING", "Brought", ["Bringed", "Bought", "Built", "Broke"], "Irregular", "Bring → Brought"],
        ["Superlativo de BIG", "Biggest", ["Bigger", "Most big", "Bigest", "More big"], "Grammar", "Big → The biggest"],
        ["Superlativo de BAD", "Worst", ["Baddest", "Worse", "Best", "More bad"], "Grammar", "Bad → Worse → Worst"],
        ["Superlativo de GOOD", "Best", ["Goodest", "Better", "Most good", "Worst"], "Grammar", "Good → Better → Best"],
        ["Modal para CONSEJO (deberías)", "Should", ["Mustn't", "Can't", "Might", "Did"], "Modals", "Should = deberías"],
        ["Modal para OBLIGACIÓN", "Must", ["May", "Could", "Might", "Would"], "Modals", "Must = debes"],
        ["Futuro: She is ___ to travel", "going", ["go", "went", "goes", "will"], "Future", "Be going to + verb"],
        ["Futuro simple: We ___ visit", "will", ["are", "did", "was", "have"], "Future", "Will + infinitive"],
        ["Conector: SIN EMBARGO", "However", ["Because", "During", "Until", "While"], "Connectors", "However = Sin embargo"],
        ["Conector: ADEMÁS", "Moreover", ["Although", "Unless", "Before", "Since"], "Connectors", "Moreover = Además"],
        ["Traducción: MEDIO AMBIENTE", "Environment", ["Weather", "Country", "Village", "Season"], "Vocabulary", "Environment"],
        ["Traducción: RECICLAR", "Recycle", ["Reduce", "Reuse", "Repair", "Remove"], "Vocabulary", "Recycle = Reciclar"],
        ["Opuesto de ANCIENT", "Modern", ["Old", "Historic", "Heavy", "Wide"], "Vocabulary", "Ancient ↔ Modern"],
        ["Opuesto de DANGEROUS", "Safe", ["Scary", "Wild", "Loud", "Dark"], "Vocabulary", "Dangerous ↔ Safe"]
      ]
    }
  };

  /* ---------- Banco personalizado del docente (LocalStorage + CSV/JSON) ---------- */
  const CUSTOM_KEY = "alandalus_bubble_custom_bank_v1";

  function loadCustomBank() {
    try {
      const raw = global.localStorage.getItem(CUSTOM_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveCustomBank(list) {
    try {
      global.localStorage.setItem(CUSTOM_KEY, JSON.stringify(list || []));
    } catch (_) {}
  }

  function parseCsvQuestions(csvText) {
    const lines = String(csvText || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const out = [];
    lines.forEach(line => {
      const sep = line.includes(";") ? ";" : ",";
      const cols = line.split(sep).map(s => s.trim());
      if (cols.length < 3) return;
      if (cols[0].toLowerCase() === "pregunta") return;
      const prompt = cols[0];
      const answer = cols[1];
      const distractors = cols.slice(2, 5).filter(Boolean);
      const tip = cols[5] || `${prompt} → ${answer}`;
      if (prompt && answer && distractors.length >= 1) {
        while (distractors.length < 3) distractors.push(`${answer}?`);
        out.push({ prompt, answer, distractors, tag: "Profe", tip });
      }
    });
    return out;
  }

  /* ---------- Constructor de mazo infinito SIN REPETICIONES ---------- */
  function createQuestionDeck(grade, subject, seed, customQuestions, mathTopics) {
    const rng = createRng(seed || `${grade}-${subject}-${Date.now()}`);
    const useCustom = Array.isArray(customQuestions) && customQuestions.length >= 3;
    let pool = [];
    let idx = 0;
    const recentPrompts = [];
    const usedMathPrompts = new Set();

    function cleanItem(q) {
      const ans = String(q.answer);
      const ansLower = ans.trim().toLowerCase();
      const dist = (q.distractors || []).map(String).filter(d => d.trim().toLowerCase() !== ansLower);
      const uniqueDist = Array.from(new Set(dist));
      while (uniqueDist.length < 3) uniqueDist.push(`${ans}?`);
      return {
        prompt: String(q.prompt),
        answer: ans,
        distractors: uniqueDist,
        tag: q.tag || "Reto",
        tip: q.tip || `${q.prompt} → ${ans}`
      };
    }

    function refillBank() {
      const rawList = useCustom
        ? customQuestions
        : ((BANKS[subject] && BANKS[subject][grade]) || BANKS.lengua[3]).map(item => ({
            prompt: item[0], answer: item[1], distractors: item[2], tag: item[3] || "Reto", tip: item[4] || `${item[0]} → ${item[1]}`
          }));

      // Deduplica por enunciado para asegurar variedad real
      const seen = new Set();
      const unique = [];
      for (let i = 0; i < rawList.length; i++) {
        const key = String(rawList[i].prompt || "").trim().toLowerCase();
        if (!key || seen.has(key)) continue;
        seen.add(key);
        unique.push(cleanItem(rawList[i]));
      }

      pool = shuffle(rng, unique);
      // Evita que la primera pregunta del nuevo ciclo coincida con las últimas 5
      if (pool.length > 5 && recentPrompts.length) {
        let guard = 0;
        while (recentPrompts.includes(pool[0].prompt.toLowerCase()) && guard < pool.length) {
          pool.push(pool.shift());
          guard++;
        }
      }
      idx = 0;
    }

    if (useCustom || subject !== "matematicas") {
      refillBank();
    }

    return {
      rng,
      next() {
        if (!useCustom && subject === "matematicas") {
          let q = null;
          for (let tries = 0; tries < 40; tries++) {
            const cand = generateMathQuestion(grade, rng, mathTopics);
            const key = cand.prompt.trim().toLowerCase();
            if (!usedMathPrompts.has(key)) {
              usedMathPrompts.add(key);
              if (usedMathPrompts.size > 250) usedMathPrompts.clear();
              q = cand;
              break;
            }
          }
          return cleanItem(q || generateMathQuestion(grade, rng, mathTopics));
        }
        if (idx >= pool.length) {
          refillBank();
        }
        const item = pool[idx++];
        recentPrompts.push(item.prompt.toLowerCase());
        if (recentPrompts.length > 5) recentPrompts.shift();
        return item;
      }
    };
  }

  function getBankStats() {
    const stats = {};
    let total = 0;
    Object.keys(BANKS).forEach(subj => {
      stats[subj] = {};
      Object.keys(BANKS[subj]).forEach(g => {
        const n = BANKS[subj][g].length;
        stats[subj][g] = n;
        total += n;
      });
    });
    return { total, bySubject: stats };
  }

  AlAndalus.Curriculum = {
    GRADES,
    SUBJECTS,
    createRng,
    createQuestionDeck,
    getBankStats,
    loadCustomBank,
    saveCustomBank,
    parseCsvQuestions,
    getSubjectMeta(id) {
      return SUBJECTS.find(s => s.id === id) || SUBJECTS[0];
    }
  };
})(window);
