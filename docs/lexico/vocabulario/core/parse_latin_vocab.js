// Mantido por compatibilidade: agora fai o mesmo que `node core/xerar_json.js latin`.
process.argv[2] = "latin";
require("./xerar_json");
