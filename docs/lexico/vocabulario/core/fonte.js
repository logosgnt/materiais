// Lectura e escritura dos ficheiros fonte.md do vocabulario.
//
// Formato dunha entrada en fonte.md:
//
//   - abduco, abducis, abducere, abduxi, abductum: levar fóra, sacar [1BAC]
//     1. abducere exercitum: retirar o exército
//
// A etiqueta final [4ESO], [1BAC] ou [2BAC] indica o primeiro curso no que
// aparece a palabra. É opcional: sen etiqueta, a palabra só se ve en "Todo".

const fs = require("fs");
const path = require("path");

const CURSOS = ["4ESO", "1BAC", "2BAC"];
const TAG_RE = /\s*\[(4ESO|1BAC|2BAC)\]\s*$/i;

const MATERIAS = {
  latin: {
    fonte: path.join(__dirname, "../latin/fonte.md"),
    json: path.join(__dirname, "../latin/vocabulario_latin.json"),
    locale: "gl",
    requireMeaning: true,
    cleanVoz: true,
    trailingNewline: true
  },
  grego: {
    fonte: path.join(__dirname, "../grego/fonte.md"),
    json: path.join(__dirname, "../grego/vocabulario_grego.json"),
    locale: "el",
    requireMeaning: false,
    cleanVoz: false,
    trailingNewline: false
  }
};

function materia(nome) {
  const m = MATERIAS[nome];
  if (!m) {
    throw new Error(`Materia descoñecida: ${nome}. Usa "latin" ou "grego".`);
  }
  return m;
}

// Le fonte.md e devolve as liñas e os bloques de entradas (cada bloque
// coñece as liñas que ocupa, para poder reescribir o ficheiro sen tocar o resto).
function lerFonte(nome) {
  const text = fs.readFileSync(materia(nome).fonte, "utf8");
  return text.split(/\r?\n/);
}

function parseEntradas(lines, { requireMeaning, cleanVoz }) {
  const entries = [];
  let current = null;

  const push = () => {
    if (!current) return;
    current.voz = cleanVoz ? clean(current.voz) : current.voz.trim();
    current.significado = current.significado
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n[ \t]+/g, "\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();

    if (current.voz && (!requireMeaning || current.significado)) {
      const entry = { voz: current.voz, significado: current.significado };
      if (current.curso) entry.curso = current.curso;
      entries.push(entry);
    }
    current = null;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    if (/^\s*#{1,6}\s+/.test(line)) {
      push();
      continue;
    }

    if (/^\s*-\s+/.test(line)) {
      push();
      let content = line.replace(/^\s*-\s+/, "").trim();
      let curso = null;
      const tag = content.match(TAG_RE);
      if (tag) {
        curso = tag[1].toUpperCase();
        content = content.replace(TAG_RE, "");
      }

      const colon = content.indexOf(":");
      current = colon === -1
        ? { voz: content, significado: "", curso }
        : { voz: content.slice(0, colon), significado: content.slice(colon + 1).trim(), curso };
      continue;
    }

    if (current) current.significado += `\n${trimmed}`;
  }

  push();
  return entries;
}

function clean(text) {
  return (text || "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim();
}

function xerarJson(nome) {
  const m = materia(nome);
  const entries = parseEntradas(lerFonte(nome), m);
  const json = JSON.stringify(entries, null, 2) + (m.trailingNewline ? "\n" : "");
  fs.writeFileSync(m.json, json, "utf8");
  return entries;
}

module.exports = { CURSOS, TAG_RE, MATERIAS, materia, lerFonte, parseEntradas, xerarJson, clean };
