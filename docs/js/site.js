// Cabeceira e menú lateral comúns a todas as páxinas.
// Cada páxina indica no <body>: data-root (camiño á raíz) e data-page (páxina activa).
(function () {
  var body = document.body;
  var root = body.dataset.root || ".";
  var page = body.dataset.page || "";

  function item(id, href, label) {
    var cur = id === page ? ' aria-current="page"' : "";
    return '<li><a href="' + href + '"' + cur + ">" + label + "</a></li>";
  }
  function ext(href, label) {
    return '<li><a href="' + href + '" target="_blank" rel="noopener">' + label + "</a></li>";
  }

  var vocabLatin = root + "/lexico/vocabulario/latin/";

  var html =
    '<a class="skip-link" href="#main">Saltar ao contido</a>' +
    '<header class="site-header">' +
      "<div>" +
        '<p class="site-title"><a href="' + root + '/">Latín e Grego</a></p>' +
        '<p class="site-tagline">Departamento de Latín e Grego · materiais para o alumnado</p>' +
      "</div>" +
      '<div class="header-tools">' +
        '<button class="text-btn menu-btn" id="menuBtn" aria-expanded="false" aria-controls="sidebar">Menú</button>' +
        '<button class="text-btn" id="themeBtn" type="button"></button>' +
      "</div>" +
    "</header>" +
    '<aside class="sidebar" id="sidebar" aria-label="Menú">' +
      '<nav class="widget"><h2>Navegación</h2><ul>' +
        item("inicio", root + "/", "Inicio") +
        item("vocab-latin", vocabLatin, "Vocabulario de latín") +
        item("vocab-grego", root + "/lexico/vocabulario/grego/", "Vocabulario de grego") +
        item("dicionarios", root + "/lexico/diccionarios.html", "Dicionarios") +
        item("recursos", root + "/recursos/", "Blogs e webs") +
      "</ul></nav>" +
      '<div class="widget latin"><h2>Latín por cursos</h2><ul>' +
        item("", vocabLatin + "?curso=4ESO", "4.º ESO") +
        item("", vocabLatin + "?curso=1BAC", "1.º BAC (Latín I)") +
        item("", vocabLatin + "?curso=2BAC", "2.º BAC (Latín II)") +
      "</ul></div>" +
      '<div class="widget greek"><h2>Teoría e exercicios</h2><ul>' +
        ext("https://moronbandin.github.io/latout/", "Latín") +
        ext("https://moronbandin.github.io/grego/", "Grego") +
        ext("https://moronbandin.github.io/pau/", "PAU Clásicas") +
      "</ul></div>" +
    "</aside>";

  body.insertAdjacentHTML("afterbegin", html);

  // ----- Tema claro / escuro -----
  var docEl = document.documentElement;
  var themeBtn = document.getElementById("themeBtn");
  function paint() {
    var dark = docEl.getAttribute("data-theme") === "dark";
    themeBtn.textContent = dark ? "☀ Modo claro" : "☾ Modo escuro";
    themeBtn.setAttribute("aria-pressed", String(dark));
  }
  themeBtn.addEventListener("click", function () {
    var t = docEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
    docEl.setAttribute("data-theme", t);
    try { localStorage.setItem("tema", t); } catch (e) {}
    paint();
  });
  paint();

  // ----- Menú no móbil -----
  var menuBtn = document.getElementById("menuBtn");
  var sidebar = document.getElementById("sidebar");
  menuBtn.addEventListener("click", function () {
    var open = sidebar.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
})();
