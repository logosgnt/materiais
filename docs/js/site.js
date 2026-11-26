// Cabeceira, menú lateral e interruptor claro/escuro comúns a todas as páxinas.
// Cada páxina indica no <body>: data-root (camiño á raíz) e data-page (páxina activa).
(function () {
  var body = document.body;
  var root = body.dataset.root || ".";
  var page = body.dataset.page || "";

  var I = {
    home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.2V20h12v-9.8"/><path d="M10 20v-5.5h4V20"/>',
    book: '<path d="M4 5.5c2.2-1 5-1 7 .3v13c-2-1.3-4.8-1.3-7-.3z"/><path d="M20 5.5c-2.2-1-5-1-7 .3v13c2-1.3 4.8-1.3 7-.3z"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2.2"/><path d="M8 8.2h8M8 12h8M8 15.8h5"/>',
    ext: '<path d="M9 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/><path d="M14 4h6v6"/><path d="M20 4 11 13"/>',
    menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>'
  };
  function icon(name, cls) {
    return '<svg class="icon ' + (cls || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[name] + "</svg>";
  }

  function link(id, href, label, lead, extra) {
    var active = id === page ? " is-active" : "";
    var current = id === page ? ' aria-current="page"' : "";
    return '<a class="side-link' + active + '" href="' + href + '"' + current + (extra || "") + ">" + lead + "<span>" + label + "</span></a>";
  }
  function ext(href, label) {
    return '<a class="side-link" href="' + href + '" target="_blank" rel="noopener">' + '<span class="dot"></span><span>' + label + "</span>" + icon("ext", "ext") + "</a>";
  }

  var brand = '<a class="brand" href="' + root + '/"><span class="brand-mark">Lg</span><span>Latín e Grego</span></a>';

  var html =
    '<a class="skip-link" href="#main">Saltar ao contido</a>' +
    '<div class="bg-wash" aria-hidden="true"></div>' +
    '<header class="topbar">' +
      '<button class="icon-btn" id="navToggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="sidebar">' + icon("menu") + "</button>" +
      brand +
      '<button class="icon-btn" id="themeQuick" aria-label="Cambiar tema claro/escuro"></button>' +
    "</header>" +
    '<div class="sidebar-scrim" id="sidebarScrim"></div>' +
    '<aside class="sidebar" id="sidebar" aria-label="Menú">' +
      '<div class="sidebar-head">' + brand +
        '<button class="sidebar-close" id="sidebarClose" aria-label="Pechar menú">' + icon("close") + "</button>" +
      "</div>" +
      '<nav class="side-nav">' +
        link("inicio", root + "/", "Inicio", icon("home")) +
        '<p class="side-label">Vocabulario</p>' +
        link("vocab-latin", root + "/lexico/vocabulario/latin/", "Latín", '<span class="dot"></span>', ' data-subject="latin"') +
        link("vocab-grego", root + "/lexico/vocabulario/grego/", "Grego", '<span class="dot"></span>', ' data-subject="greek"') +
        '<p class="side-label">Consulta</p>' +
        link("dicionarios", root + "/lexico/diccionarios.html", "Dicionarios", icon("book")) +
        link("recursos", root + "/recursos/", "Blogs e webs", icon("doc")) +
        '<p class="side-label">Teoría e exercicios</p>' +
        ext("https://moronbandin.github.io/latout/", "Latín") +
        ext("https://moronbandin.github.io/grego/", "Grego") +
        ext("https://moronbandin.github.io/pau/", "PAU Clásicas") +
      "</nav>" +
      '<div class="sidebar-foot">' +
        '<div class="theme-switch" role="group" aria-label="Tema">' +
          '<button type="button" data-theme-set="light">' + icon("sun") + "Claro</button>" +
          '<button type="button" data-theme-set="dark">' + icon("moon") + "Escuro</button>" +
        "</div>" +
      "</div>" +
    "</aside>";

  body.insertAdjacentHTML("afterbegin", html);

  // ----- Tema -----
  var docEl = document.documentElement;
  function currentTheme() { return docEl.getAttribute("data-theme") === "dark" ? "dark" : "light"; }
  function setTheme(t) {
    docEl.setAttribute("data-theme", t);
    try { localStorage.setItem("tema", t); } catch (e) {}
    paint();
  }
  function paint() {
    var t = currentTheme();
    document.querySelectorAll("[data-theme-set]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-theme-set") === t));
    });
    var q = document.getElementById("themeQuick");
    if (q) q.innerHTML = icon(t === "dark" ? "sun" : "moon");
  }
  document.querySelectorAll("[data-theme-set]").forEach(function (b) {
    b.addEventListener("click", function () { setTheme(b.getAttribute("data-theme-set")); });
  });
  document.getElementById("themeQuick").addEventListener("click", function () {
    setTheme(currentTheme() === "dark" ? "light" : "dark");
  });
  paint();

  // ----- Menú móbil -----
  var toggle = document.getElementById("navToggle");
  var sidebar = document.getElementById("sidebar");
  var scrim = document.getElementById("sidebarScrim");
  function openNav() { sidebar.classList.add("open"); scrim.classList.add("open"); toggle.setAttribute("aria-expanded", "true"); body.classList.add("nav-open"); }
  function closeNav() { sidebar.classList.remove("open"); scrim.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); body.classList.remove("nav-open"); }
  toggle.addEventListener("click", openNav);
  document.getElementById("sidebarClose").addEventListener("click", closeNav);
  scrim.addEventListener("click", closeNav);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeNav(); });
})();
