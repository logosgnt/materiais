// Xera o JSON que usa a web a partir de fonte.md.
// Uso: node core/xerar_json.js latin   (ou grego; sen argumento, as dúas)

const { xerarJson, materia } = require("./fonte");

const nomes = process.argv[2] ? [process.argv[2]] : ["latin", "grego"];

for (const nome of nomes) {
  const entries = xerarJson(nome);
  const conCurso = entries.filter(e => e.curso).length;
  console.log(`${nome}: ${entries.length} entradas (${conCurso} con curso) → ${materia(nome).json}`);
}
