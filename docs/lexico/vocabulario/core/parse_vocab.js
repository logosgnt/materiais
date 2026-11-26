// Mantido por compatibilidade: agora fai o mesmo que `node core/xerar_json.js grego`.
process.argv[2] = "grego";
require("./xerar_json");
