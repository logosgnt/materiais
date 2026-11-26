// Incorpora ao vocabulario central a lista de palabras dun curso.
//
// Uso:
//   node core/engadir_lista.js 4ESO lista.txt            → só mostra o informe
//   node core/engadir_lista.js 4ESO lista.txt --aplicar  → modifica fonte.md e o JSON
//   (opcional) --materia grego   (por defecto, latin)
//
// A lista pode ter unha palabra por liña, con ou sen significado:
//   amo, amas, amare, amavi, amatum: amar
//   - puella, -ae - rapaza
//   rosa
//
// Que fai:
//   · Se a palabra xa está no vocabulario, márcaa co curso (se xa tiña un
//     curso anterior, mantense o anterior: o vocabulario é acumulativo).
//   · Se non está e trae significado, engádea na súa letra, xa marcada.
//   · O que non se pode decidir só (homógrafos, palabras sen significado que
//     non están no vocabulario, significados distintos) sae no informe.

const fs = require("fs");
const { CURSOS, TAG_RE, materia, lerFonte, xerarJson } = require("./fonte");

const args = process.argv.slice(2);
const aplicar = args.includes("--aplicar");
const materiaIdx = args.indexOf("--materia");
const nomeMateria = materiaIdx > -1 ? args[materiaIdx + 1] : "latin";
const posicionais = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--materia");
const [cursoArg, listaPath] = posicionais;

if (!cursoArg || !listaPath) {
  console.error("Uso: node core/engadir_lista.js 4ESO|1BAC|2BAC lista.txt [--aplicar] [--materia latin|grego]");
  process.exit(1);
}

const curso = cursoArg.toUpperCase().replace(/[^0-9A-Z]/g, "");
if (!CURSOS.includes(curso)) {
  console.error(`Curso descoñecido: ${cursoArg}. Usa ${CURSOS.join(", ")}.`);
  process.exit(1);
}

const m = materia(nomeMateria);
const lines = lerFonte(nomeMateria);

// ---------------------------------------------------------------
// Normalización para comparar palabras
// ---------------------------------------------------------------
function norm(text) {
  return (text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ς/g, "σ")
    .replace(/j/g, "i")
    .replace(/v/g, "u")
    .replace(/[^\p{L}\p{N}\s,]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lemma(voz) {
  return norm(voz.split(/[,(:]/)[0]).split(" ")[0];
}

// a entrada é unha expresión (in animo volvere) e non unha palabra
function eExpresion(voz) {
  const primeira = voz.split(/[,(]/)[0].trim();
  return /\s/.test(primeira) && !/\s(\+|-|1ª|2ª|3ª|4ª|adv|prep|conx)/.test(primeira);
}

function formas(voz) {
  return norm(voz).replace(/,/g, " ").split(" ").filter(Boolean).join(" ");
}

// ---------------------------------------------------------------
// Índice das entradas principais de fonte.md
// ---------------------------------------------------------------
const indice = new Map();
lines.forEach((line, i) => {
  if (!/^-\s+/.test(line)) return;
  const content = line.replace(/^-\s+/, "").replace(TAG_RE, "");
  const colon = content.indexOf(":");
  const voz = colon === -1 ? content : content.slice(0, colon);
  const significado = colon === -1 ? "" : content.slice(colon + 1).trim();
  const tag = line.match(TAG_RE);
  const item = { line: i, voz: voz.trim(), significado, curso: tag ? tag[1].toUpperCase() : null };
  const key = lemma(voz);
  if (!indice.has(key)) indice.set(key, []);
  indice.get(key).push(item);
});

// ---------------------------------------------------------------
// Escoller a entrada que corresponde (homógrafos: adeo verbo / adeo adv.)
// ---------------------------------------------------------------
const STOP = new Set("para como unha unhas uns cando onde desde sobre entre polo pola polos polas outro outra cousa algo facer que con dos das por ser sen ata mais moi tan ver".split(" "));

function clase(voz) {
  const v = voz.toLowerCase();
  const partes = v.split(",").map(x => x.trim()).filter(Boolean);
  if (/\b(conx|adv|prep|interx)\./.test(v) && !/\((1|2|3|4)[,)]|irreg\./.test(v)) return "i";
  if (/\((1|2|3|4)[,)]|irreg\.|\bsum\b|\b[1-4]ª/.test(v)) return "v";
  if (partes.slice(1).some(t => /(are|ere|ire|ari|eri|iri|esse|velle|ferre)$/.test(t.replace(/\(.*\)/g, "").trim().split(" ")[0]))) return "v";
  if (/(^|\s|\()(m|f|n)\.|(m|f|n)\. pl/.test(v)) return "n";
  if (partes.length >= 2 && partes.slice(1).some(t => /^-?(a|um|e|is, -e)$/.test(t) || /(a|um)$/.test(t) && partes.length === 3)) return "a";
  if (partes.length >= 2) return "n";
  if (partes.length === 1 && !/\s/.test(partes[0])) return "i";
  return "u";
}

function palabras(text) {
  return new Set(norm(text).split(/[\s,]+/).filter(w => w.length >= 3 && !STOP.has(w)).map(w => w.slice(0, 5)));
}

function escoller(item, todos) {
  if (!todos.length) return { candidatos: [] };
  const palabrasSo = todos.filter(c => !eExpresion(c.voz) || eExpresion(item.voz));
  const base = palabrasSo.length ? palabrasSo : todos;
  const naoRef = base.filter(c => !/^(ver|=)\s/.test(c.significado));
  const cands = naoRef.length ? naoRef : base;

  const propio = s => /^\p{Lu}/u.test(s.trim());
  const exactos = cands.filter(c => formas(c.voz) === formas(item.voz) && propio(c.voz) === propio(item.voz));
  if (exactos.length === 1) return { candidatos: exactos };
  const ci = clase(item.voz);
  const pi = palabras(item.significado);

  // forte: mesma clase; feble: a entrada do vocabulario non ten enunciado (nos: nós)
  const puntuados = cands.map(c => {
    const cc = clase(c.voz);
    const mesmoTipo = propio(c.voz) === propio(item.voz);
    const forte = mesmoTipo && (ci === cc || ci === "u" || cc === "u");
    const mt = mesmoTipo;
    const feble = mesmoTipo && !forte && cc === "i";
    const pc = palabras(c.significado);
    const ov = [...pi].some(w => pc.has(w));
    return { c, forte, feble, ov: ov && mt, p: (forte ? 4 : feble ? 1 : 0) + (ov && mt ? 2 : 0) };
  }).sort((a, b) => b.p - a.p);

  const best = puntuados[0];
  const empate = puntuados.filter(x => x.p === best.p).length > 1;

  if (!empate && (best.forte || best.ov)) return { candidatos: [best.c] };
  if (best.p === 0 && item.significado) return { candidatos: [] }; // homógrafo distinto: entrada nova
  return { dubidosa: true, candidatos: cands };
}

// ---------------------------------------------------------------
// Ler a lista do curso
// ---------------------------------------------------------------
function parseLista(text) {
  const out = [];
  for (let raw of text.split(/\r?\n/)) {
    let line = raw.trim();
    if (!line || /^#/.test(line) || /^\p{L}$/u.test(line)) continue;
    line = line.replace(/^([-*•·]|\d+[.)])\s+/, "").replace(TAG_RE, "").trim();
    if (!line) continue;

    let voz = line;
    let significado = "";
    const sep = line.match(/^(.*?)(?::\s+|\s+[-–—]\s+|\t+)(.*)$/);
    if (sep) {
      voz = sep[1].trim();
      significado = sep[2].trim();
    } else if (line.endsWith(":")) {
      voz = line.slice(0, -1).trim();
    }
    out.push({ voz, significado, orixinal: raw.trim() });
  }
  return out;
}

const lista = parseLista(fs.readFileSync(listaPath, "utf8"));

// ---------------------------------------------------------------
// Comparar
// ---------------------------------------------------------------
const orde = c => CURSOS.indexOf(c);
const informe = { marcadas: [], xaMarcadas: [], novas: [], dubidosas: [], senSignificado: [], significadoDistinto: [] };
const cambiosLinha = new Map(); // nº de liña → curso
const novas = [];
const vistas = new Set();

for (const item of lista) {
  const key = lemma(item.voz);
  if (!key || vistas.has(formas(item.voz))) continue;
  vistas.add(formas(item.voz));

  const escolla = escoller(item, indice.get(key) || []);

  if (escolla.dubidosa) {
    informe.dubidosas.push({ item, candidatos: escolla.candidatos });
    continue;
  }

  const candidatos = escolla.candidatos;

  if (candidatos.length === 1) {
    const c = candidatos[0];
    const actual = cambiosLinha.get(c.line) || c.curso;
    if (actual && orde(actual) <= orde(curso)) {
      informe.xaMarcadas.push({ item, c, actual });
    } else {
      cambiosLinha.set(c.line, curso);
      informe.marcadas.push({ item, c, antes: actual });
    }
    if (item.significado && norm(item.significado) !== norm(c.significado) && !/^(ver|=)\s/.test(c.significado)) {
      informe.significadoDistinto.push({ item, c });
    }
    continue;
  }

  if (!item.significado) {
    informe.senSignificado.push({ item });
    continue;
  }

  novas.push(item);
  informe.novas.push({ item });
}

// ---------------------------------------------------------------
// Informe
// ---------------------------------------------------------------
const out = [];
out.push(`# Informe: ${listaPath} → ${nomeMateria}, ${curso}${aplicar ? "" : " (proba, sen cambios)"}`);
out.push("");
out.push(`Palabras na lista: ${lista.length}`);
out.push(`· Marcadas como ${curso}: ${informe.marcadas.length}`);
out.push(`· Xa estaban nun curso igual ou anterior: ${informe.xaMarcadas.length}`);
out.push(`· Novas (engádense ao vocabulario): ${informe.novas.length}`);
out.push(`· Dubidosas (homógrafos, decidir a man): ${informe.dubidosas.length}`);
out.push(`· Non están no vocabulario e non traen significado: ${informe.senSignificado.length}`);
out.push(`· Significado distinto do vocabulario (só aviso): ${informe.significadoDistinto.length}`);

const seccion = (titulo, rows) => {
  if (!rows.length) return;
  out.push("", `## ${titulo}`, "");
  rows.forEach(r => out.push(`- ${r}`));
};

seccion("Cambian de curso", informe.marcadas.filter(x => x.antes).map(({ item, c, antes }) => `${c.voz}${antes ? ` (antes ${antes})` : ""}`));
seccion("Novas", informe.novas.map(({ item }) => `${item.voz}: ${item.significado}`));
seccion("Dubidosas", informe.dubidosas.map(({ item, candidatos }) =>
  `${item.voz} → ${candidatos.map(c => `«${c.voz}: ${c.significado}»`).join(" / ")}`));
seccion("Sen significado e non están no vocabulario", informe.senSignificado.map(({ item }) => item.voz));
seccion("Significado distinto", informe.significadoDistinto.map(({ item, c }) =>
  `${c.voz} — vocabulario: «${c.significado}» · lista: «${item.significado}»`));

console.log(out.join("\n"));

if (!aplicar) {
  console.log("\nPara gardar os cambios, repite a orde engadindo --aplicar.");
  process.exit(0);
}

// ---------------------------------------------------------------
// Aplicar: etiquetas e novas entradas en fonte.md
// ---------------------------------------------------------------
for (const [i, c] of cambiosLinha) {
  lines[i] = `${lines[i].replace(TAG_RE, "")} [${c}]`;
}

const collator = new Intl.Collator(m.locale);
const sortKey = voz => norm(voz).replace(/^[^\p{L}]+/u, "");
const seccionDe = voz => (sortKey(voz)[0] || "#").toUpperCase();

for (const item of novas.sort((a, b) => collator.compare(sortKey(b.voz), sortKey(a.voz)))) {
  const texto = `- ${item.voz}: ${item.significado} [${curso}]`;
  const letra = seccionDe(item.voz);

  // localizar a sección (## A, ## Β...) comparando sen acentos
  let inicio = lines.findIndex(l => /^##\s+/.test(l) && norm(l.replace(/^##\s+/, "")).toUpperCase() === norm(letra).toUpperCase());
  if (inicio === -1) {
    // non existe: creala no seu lugar alfabético
    const seguinte = lines.findIndex(l => /^##\s+/.test(l) &&
      collator.compare(norm(l.replace(/^##\s+/, "")), norm(letra)) > 0);
    if (seguinte === -1) lines.push("", `## ${letra}`, "", texto);
    else lines.splice(seguinte, 0, `## ${letra}`, "", texto, "");
    continue;
  }

  let fin = lines.findIndex((l, i) => i > inicio && /^##\s+/.test(l));
  if (fin === -1) fin = lines.length;

  let pos = -1;
  for (let i = inicio + 1; i < fin; i++) {
    if (!/^-\s+/.test(lines[i])) continue;
    const voz = lines[i].replace(/^-\s+/, "").split(":")[0];
    if (collator.compare(sortKey(voz), sortKey(item.voz)) > 0) {
      pos = i;
      break;
    }
  }

  if (pos === -1) {
    // ao final da sección, despois da última liña con contido
    let last = fin - 1;
    while (last > inicio && !lines[last].trim()) last--;
    lines.splice(last + 1, 0, "", texto);
  } else {
    lines.splice(pos, 0, texto, "");
  }
}

fs.writeFileSync(m.fonte, lines.join("\n"), "utf8");
const entries = xerarJson(nomeMateria);
console.log(`\nGardado. ${entries.filter(e => e.curso).length} de ${entries.length} entradas teñen curso.`);
