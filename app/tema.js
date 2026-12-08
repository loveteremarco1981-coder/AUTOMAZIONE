'use strict';
/* Eseguito subito, prima del disegno: tema scelto, protezione dall'inclusione in altre pagine,
   adattamento all'iPhone. Sta in un file a parte perché la pagina non ammette script scritti al suo interno. */

/* Se la pagina viene aperta dentro un'altra (riquadro di un sito estraneo), non mostra nulla */
try { if (window.top !== window.self) { document.documentElement.style.display = 'none'; window.top.location = window.self.location.href; } } catch (e) { document.documentElement.style.display = 'none'; }

    /* Tema scelto: applicato subito, prima del disegno */
    (function () {
      try {
        var p = localStorage.getItem("ui_theme") || "auto";
        var t = p === "light" || p === "dark" ? p : (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
        document.documentElement.dataset.theme = t;
      } catch (e) {}
      /* iPhone, app aperta dalla schermata Home: se il sistema lascia una striscia libera in fondo, l'app si adatta (.corta) */
      try {
        var casa = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
        var misura = function () {
          var alto = matchMedia("(orientation: portrait)").matches ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
          document.documentElement.classList.toggle("corta", casa && alto - window.innerHeight > 20);
        };
        if (casa) document.documentElement.classList.add("da-home");
        misura(); [200, 600, 1500, 3000].forEach(function (ms) { setTimeout(misura, ms); });
        window.addEventListener("pageshow", misura); window.addEventListener("resize", misura); window.addEventListener("orientationchange", function () { setTimeout(misura, 300); });
      } catch (e) {}
    })();
