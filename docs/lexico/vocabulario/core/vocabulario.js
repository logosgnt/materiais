(() => {
// ------------------------------------------------------------
// Configuración (desde o HTML)
// ------------------------------------------------------------
const config = window.VOCABULARIO_CONFIG || {};
const MODE = config.mode === "latin" ? "latin" : "greek";
const DATA_URL = config.dataUrl || "vocabulario_grego.json";
const USE_CURSOS = Boolean(config.cursos);

const CURSOS = [
  { id: "4ESO", label: "4.º ESO" },
  { id: "1BAC", label: "1.º BAC" },
  { id: "2BAC", label: "2.º BAC" }
];
const CURSO_ORDE = Object.fromEntries(CURSOS.map((c, i) => [c.id, i]));
const cursoLabel = id => (CURSOS.find(c => c.id === id) || {}).label || id;

const GREEK_ALPHABET = [
  "Α","Β","Γ","Δ","Ε","Ζ","Η","Θ","Ι","Κ","Λ","Μ",
  "Ν","Ξ","Ο","Π","Ρ","Σ","Τ","Υ","Φ","Χ","Ψ","Ω"
];
const LATIN_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const ALPHABET = MODE === "greek" ? GREEK_ALPHABET : LATIN_ALPHABET;
const LOCALE = MODE === "greek" ? "el" : "gl";

// ------------------------------------------------------------
// Elementos
// ------------------------------------------------------------
const $ = id => document.getElementById(id);
const results = $("results");
const search = $("search");
const lettersDiv = $("letters");
const cursosDiv = $("cursos");
const count = $("count");
const printBtn = $("print-btn");
const printInfo = $("print-info");
results.classList.add(MODE === "greek" ? "vocab-greek" : "vocab-latin");

// ------------------------------------------------------------
// Estado (sincronizado coa URL: ?curso=1BAC&q=amo&letra=A)
// ------------------------------------------------------------
const params = new URLSearchParams(location.search);
const state = {
  q: params.get("q") || "",
  curso: USE_CURSOS && CURSO_ORDE[(params.get("curso") || "").toUpperCase()] !== undefined
    ? params.get("curso").toUpperCase()
    : "",
  letra: params.get("letra") || ""
};

let data = [];

// ------------------------------------------------------------
// Carga
// ------------------------------------------------------------
fetch(DATA_URL)
  .then(res => {
    if (!res.ok) throw new Error(`${DATA_URL}: ${res.status}`);
    return res.json();
  })
  .then(json => {
    const collator = new Intl.Collator(LOCALE);
    data = json
      .filter(e => e.voz)
      .map(e => prepare(e))
      .sort((a, b) => collator.compare(a.sortKey, b.sortKey));

    if (search) search.value = state.q;
    if (USE_CURSOS) createCursos();
    update();
  })
  .catch(err => {
    console.error("Erro cargando o vocabulario:", err);
    showMessage("Non se puido cargar o vocabulario. Proba a recargar a páxina.");
  });

function prepare(e) {
  const vozNorm = normalize(e.voz);
  const tokens = vozNorm
    .split(/[\s,;/()]+/)
    .map(t => t.replace(/^-+/, ""))
    .filter(Boolean);
  const ref = (e.significado || "").match(/^(?:ver|=)\s+(.+)$/);

  return {
    ...e,
    initial: getInitial(e.voz),
    sortKey: vozNorm.replace(/^[^\p{L}]+/u, ""),
    tokens,
    vozNorm,
    sigNorm: normalize(e.significado),
    ref: ref ? ref[1].trim() : null
  };
}

// ------------------------------------------------------------
// Eventos
// ------------------------------------------------------------
let timer = null;
if (search) {
  search.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = search.value.trim();
      if (state.q) state.letra = "";
      update();
    }, 90);
  });

  search.addEventListener("keydown", ev => {
    if (ev.key === "Escape") {
      search.value = "";
      state.q = "";
      update();
    }
  });
}

document.addEventListener("keydown", ev => {
  if (ev.key === "/" && document.activeElement !== search) {
    ev.preventDefault();
    search?.focus();
  }
});

if (printBtn) printBtn.addEventListener("click", () => window.print());

results.addEventListener("click", ev => {
  const link = ev.target.closest("a.ref");
  if (!link) return;
  ev.preventDefault();
  state.q = link.dataset.q;
  state.letra = "";
  if (search) search.value = state.q;
  update();
  search?.scrollIntoView({ block: "nearest" });
});

// ------------------------------------------------------------
// Filtros
// ------------------------------------------------------------
function inCurso(e) {
  if (!state.curso) return true;
  return e.curso !== undefined && CURSO_ORDE[e.curso] <= CURSO_ORDE[state.curso];
}

function score(e, q, qAlt) {
  if (!q) return 0;
  const starts = t => t.startsWith(q) || (qAlt && t.startsWith(qAlt));
  if (e.tokens[0] && starts(e.tokens[0])) return e.tokens[0] === q || e.tokens[0] === qAlt ? 1 : 2;
  if (e.tokens.some(starts)) return 3;
  if (e.vozNorm.includes(q) || (qAlt && e.vozNorm.includes(qAlt))) return 4;
  if (e.sigNorm.includes(q)) return 5;
  return 0;
}

function update() {
  const q = normalize(state.q);
  const qAlt = MODE === "greek" ? normalize(latinToGreek(state.q)) : null;

  const base = data.filter(inCurso);
  let list = base;

  if (q) {
    list = base
      .map(e => ({ e, s: score(e, q, qAlt) }))
      .filter(x => x.s > 0)
      .sort((a, b) => a.s - b.s)
      .map(x => x.e);
  }

  createLetters(base);

  if (state.letra) list = list.filter(e => e.initial === state.letra);

  render(list, Boolean(q), base.length);

  // Se non aparece no curso escollido, avisar de que está noutro posterior
  if (q && state.curso && list.length === 0) {
    const fora = data.filter(e => !inCurso(e) && score(e, q, qAlt) > 0);
    if (fora.length) {
      results.innerHTML = "";
      const p = document.createElement("p");
      p.className = "empty";
      const cursos = [...new Set(fora.map(e => cursoLabel(e.curso)))].join(", ");
      p.append(`«${state.q}» non está no vocabulario ata ${cursoLabel(state.curso)}. Aparece en ${cursos}. `);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "link-btn";
      btn.textContent = "Ver en todos os cursos";
      btn.addEventListener("click", () => {
        state.curso = "";
        markCursos();
        update();
      });
      p.appendChild(btn);
      results.appendChild(p);
    }
  }
  syncUrl();
}

function syncUrl() {
  const p = new URLSearchParams();
  if (state.curso) p.set("curso", state.curso);
  if (state.q) p.set("q", state.q);
  if (state.letra) p.set("letra", state.letra);
  const qs = p.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}

// ------------------------------------------------------------
// Cursos
// ------------------------------------------------------------
function createCursos() {
  if (!cursosDiv) return;
  cursosDiv.hidden = false;
  cursosDiv.innerHTML = "";

  const options = [{ id: "", label: "Todo" }, ...CURSOS];
  options.forEach(c => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "seg";
    btn.dataset.curso = c.id;
    const total = c.id ? data.filter(e => e.curso && CURSO_ORDE[e.curso] <= CURSO_ORDE[c.id]).length : data.length;
    btn.innerHTML = `<span>${c.label}</span><small>${total}</small>`;
    btn.addEventListener("click", () => {
      state.curso = c.id;
      state.letra = "";
      markCursos();
      update();
    });
    cursosDiv.appendChild(btn);
  });

  markCursos();
}

function markCursos() {
  cursosDiv?.querySelectorAll(".seg").forEach(b => {
    b.setAttribute("aria-pressed", String(b.dataset.curso === state.curso));
  });
}

// ------------------------------------------------------------
// Letras
// ------------------------------------------------------------
function createLetters(base) {
  if (!lettersDiv) return;
  const present = new Set(base.map(e => e.initial));
  lettersDiv.innerHTML = "";

  const make = (letter, label) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "letter-chip";
    btn.textContent = label;
    btn.setAttribute("aria-pressed", String(state.letra === letter));
    if (letter && !present.has(letter)) btn.disabled = true;
    btn.addEventListener("click", () => {
      state.letra = letter;
      if (letter && state.q) {
        state.q = "";
        if (search) search.value = "";
      }
      update();
    });
    lettersDiv.appendChild(btn);
  };

  make("", "Todo");
  ALPHABET.forEach(l => make(l, l));
}

// ------------------------------------------------------------
// Render
// ------------------------------------------------------------
function render(list, isSearch, baseTotal) {
  results.innerHTML = "";
  updateCount(list.length, baseTotal, isSearch);
  updatePrintInfo();

  if (list.length === 0) {
    if (state.curso && baseTotal === 0) {
      showMessage(`Aínda non hai palabras marcadas para ${cursoLabel(state.curso)}. Mentres tanto, podes consultar todo o vocabulario en «Todo».`);
    } else {
      showMessage("Non hai resultados para esa busca.");
    }
    return;
  }

  const frag = document.createDocumentFragment();
  let section = null;

  list.forEach(e => {
    if (!isSearch && e.initial !== section) {
      section = e.initial;
      const h = document.createElement("h2");
      h.className = "letter-heading";
      h.textContent = section;
      frag.appendChild(h);
    }
    frag.appendChild(renderEntry(e));
  });

  results.appendChild(frag);
}

function renderEntry(e) {
  const div = document.createElement("div");
  div.className = "entry";

  const head = document.createElement("span");
  head.className = "headword";
  head.lang = MODE === "greek" ? "grc" : "la";
  head.textContent = e.voz;
  div.appendChild(head);

  if (e.ref) {
    const sep = document.createElement("span");
    sep.className = "meaning";
    const verb = e.significado.startsWith("=") ? " = " : " → ver ";
    sep.append(verb);
    const a = document.createElement("a");
    a.className = "ref";
    a.href = `?q=${encodeURIComponent(e.ref)}`;
    a.dataset.q = e.ref.split(/[\s,]+/)[0];
    a.lang = head.lang;
    a.textContent = e.ref;
    sep.appendChild(a);
    div.appendChild(sep);
  } else if (e.significado) {
    const { main, subs } = parseMeaning(e.significado);
    if (main) {
      div.append(": ");
      const meaning = document.createElement("span");
      meaning.className = "meaning";
      meaning.textContent = main;
      div.appendChild(meaning);
    }
    if (subs.length) {
      const ul = document.createElement("ul");
      ul.className = "subs";
      subs.forEach(s => {
        const li = document.createElement("li");
        appendStructuredSubentry(li, s, head.lang);
        ul.appendChild(li);
      });
      div.appendChild(ul);
    }
  }

  if (USE_CURSOS && e.curso) {
    const badge = document.createElement("span");
    badge.className = "curso-badge";
    badge.textContent = cursoLabel(e.curso);
    div.appendChild(badge);
  }

  return div;
}

function showMessage(text) {
  results.innerHTML = "";
  const p = document.createElement("p");
  p.className = "empty";
  p.textContent = text;
  results.appendChild(p);
}

function updateCount(shown, baseTotal, isSearch) {
  if (!count) return;
  const filtered = isSearch || state.letra;
  const label = n => `${n} ${n === 1 ? "entrada" : "entradas"}`;
  count.textContent = filtered ? `${shown} de ${label(baseTotal)}` : label(shown);
}

function updatePrintInfo() {
  if (!printInfo) return;
  const parts = [];
  if (state.curso) {
    const idx = CURSO_ORDE[state.curso];
    const prev = CURSOS.slice(0, idx).map(c => c.label);
    parts.push(`Vocabulario ata ${cursoLabel(state.curso)}${prev.length ? ` (inclúe ${prev.join(" e ")})` : ""}`);
  }
  if (state.q) parts.push(`Busca: «${state.q}»`);
  if (state.letra) parts.push(`Letra ${state.letra}`);
  printInfo.textContent = parts.join(" · ");
}

// ------------------------------------------------------------
// Significados con subentradas
// ------------------------------------------------------------
function parseMeaning(text) {
  const main = [];
  const subs = [];
  text.split("\n").forEach(l => {
    const line = l.trim();
    if (!line) return;
    if (/^\d+\./.test(line)) {
      subs.push(line.replace(/^\d+\.\s*/, ""));
    } else if (subs.length) {
      subs[subs.length - 1] += `\n${line}`;
    } else {
      main.push(line);
    }
  });
  return { main: main.join(" "), subs };
}

function appendStructuredSubentry(container, text, lang) {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  if (!lines.length) return;
  appendSubLine(container, lines[0], true, lang);
  lines.slice(1).forEach(line => {
    const extra = document.createElement("div");
    extra.className = "sub-note";
    appendSubLine(extra, line, false, lang);
    container.appendChild(extra);
  });
}

function appendSubLine(container, text, highlight, lang) {
  const sep = text.indexOf(":");
  if (sep > -1 && highlight) {
    const term = document.createElement("span");
    term.className = "subterm";
    term.lang = lang;
    term.textContent = text.slice(0, sep);
    container.appendChild(term);
    container.append(`:${text.slice(sep + 1)}`);
    return;
  }
  container.append(text);
}

// ------------------------------------------------------------
// Normalización
// ------------------------------------------------------------
function normalize(str) {
  let s = (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
  if (MODE === "greek") return s.replace(/ς/g, "σ").replace(/\s+/g, " ").trim();
  return s.replace(/j/g, "i").replace(/v/g, "u").replace(/\s+/g, " ").trim();
}

function getInitial(voz) {
  const clean = (voz || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  for (const c of clean) {
    const u = c.toUpperCase();
    if (ALPHABET.includes(u)) return u;
  }
  return "#";
}

// Latín → grego (básico), para buscar no grego con teclado latino
function latinToGreek(str) {
  const pairs = [
    ["ph","φ"],["th","θ"],["ch","χ"],["ps","ψ"],["ks","ξ"],
    ["f","φ"],["3","ξ"],["8","θ"],["a","α"],["b","β"],["g","γ"],["d","δ"],
    ["e","ε"],["z","ζ"],["h","η"],["i","ι"],["k","κ"],["c","κ"],["l","λ"],["m","μ"],
    ["n","ν"],["x","χ"],["o","ο"],["p","π"],["r","ρ"],["s","σ"],["t","τ"],
    ["u","υ"],["y","υ"],["w","ω"]
  ];
  let s = (str || "").toLowerCase();
  pairs.forEach(([a, b]) => { s = s.split(a).join(b); });
  return s;
}
})();
