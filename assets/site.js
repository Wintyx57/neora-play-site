// Commun à toutes les pages : menu, apparition, progression de lecture, boutons Copier, recherche de l'aide.
(function () {
  var root = document.documentElement;
  var fr = document.documentElement.lang === "fr", M = window.NEORA_MOTS || {}, L = function (f, e) { return fr ? f : document.documentElement.lang === "en" || !(e in M) ? e : M[e]; }; // la page dit sa langue ; au-delà du français et de l'anglais, les mots viennent de src/langues/
  var isHome = document.body.classList.contains("home");
  var anim = root.classList.contains("anim");
  var $ = function (id) {
    return document.getElementById(id);
  };

  // Menu du téléphone
  var burger = $("burger"),
    menu = $("menu");
  function setMenu(open) {
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute(
      "aria-label",
      open ? L("Fermer le menu", "Close the menu") : L("Ouvrir le menu", "Open the menu"),
    );
    root.classList.toggle("menu-open", open);
    document.querySelectorAll("main, footer").forEach(function (el) {
      el.inert = open;
    });
    if (open) {
      menu.hidden = false;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          menu.classList.add("open");
        });
      });
      menu.querySelector("a").focus({ preventScroll: true });
    } else {
      menu.classList.remove("open");
      setTimeout(function () {
        if (!menu.classList.contains("open")) menu.hidden = true;
      }, 260);
    }
  }
  burger.addEventListener("click", function () {
    setMenu(burger.getAttribute("aria-expanded") !== "true");
  });
  addEventListener("keydown", function (e) {
    if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") {
      setMenu(false);
      burger.focus();
    }
  });

  // Téléphone tourné : le bouton du menu disparaît, le menu aussi
  matchMedia("(min-width: 901px)").addEventListener("change", function (e) {
    if (e.matches && burger.getAttribute("aria-expanded") === "true")
      setMenu(false);
  });

  // La liste des langues se referme d'un appui à côté, d'Échap, ou quand on la quitte au clavier
  var tongues = document.querySelector(".langue");
  if (tongues) {
    addEventListener("pointerdown", function (e) { if (tongues.open && !tongues.contains(e.target)) tongues.open = false; });
    addEventListener("keydown", function (e) { if (e.key === "Escape" && tongues.open) { tongues.open = false; tongues.querySelector("summary").focus(); } });
    tongues.addEventListener("focusout", function (e) { if (e.relatedTarget && !tongues.contains(e.relatedTarget)) tongues.open = false; });
  }

  // Boutons Copier
  document.querySelectorAll("[data-copy]").forEach(function (b) {
    var label = b.textContent.trim(),
      name = b.getAttribute("aria-label") || label,
      timer;
    function say(text, ok) {
      b.textContent = text;
      b.setAttribute("aria-label", text);
      b.classList.toggle("ok", ok);
      clearTimeout(timer);
      timer = setTimeout(function () {
        b.textContent = label;
        b.setAttribute("aria-label", name);
        b.classList.remove("ok");
      }, 1800);
    }
    function byHand() {
      // Le navigateur refuse : l'adresse est sélectionnée, prête à copier.
      var code = b.parentNode.querySelector("code");
      if (code) getSelection().selectAllChildren(code);
      say(L("Sélectionné", "Selected"), false);
    }
    b.addEventListener("click", function () {
      if (!navigator.clipboard) return byHand();
      navigator.clipboard.writeText(b.getAttribute("data-copy")).then(function () {
        say(L("Copié", "Copied"), true);
      }, byHand);
    });
  });

  // Recherche dans l'aide
  var q = $("q");
  if (q) {
    var items = [].slice.call(document.querySelectorAll(".faq details")),
      groups = [].slice.call(document.querySelectorAll(".faq section")),
      count = $("count"),
      fold = function (s) {
        return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/’/g, "'").toLowerCase();
      };
    q.addEventListener("input", function () {
      var term = fold(q.value.trim()),
        found = 0,
        only = null;
      items.forEach(function (d) {
        // data-mots : ce que l'on tape et que la réponse n'écrit pas (« EPG », « buffering »…). Plusieurs mots : tous présents, dans n'importe quel ordre.
        var text = fold(d.textContent + " " + (d.dataset.mots || ""));
        var hit = term.split(/\s+/).every(function (w) { return text.indexOf(w) >= 0; });
        d.hidden = !hit;
        if (hit) found++, (only = d);
        if (d.dataset.auto) { d.open = false; delete d.dataset.auto; }
      });
      groups.forEach(function (g) {
        g.hidden = !g.querySelector("details:not([hidden])");
      });
      // Une seule réponse : elle s'ouvre. Le champ monte sous la barre, les réponses juste dessous.
      if (term && found === 1 && !only.open) only.open = !!(only.dataset.auto = "1");
      if (term && !root.classList.contains("cherche-on")) {
        root.classList.add("cherche-on");
        scrollTo({ top: q.getBoundingClientRect().top + scrollY - $("nav").offsetHeight - 24, behavior: anim ? "smooth" : "auto" });
      } else if (!term) root.classList.remove("cherche-on");
      count.textContent = !term ? "" : found > 1 ? found + L(" réponses", " answers") : found ? L("1 réponse", "1 answer") : L("Aucune réponse trouvée. Essayez un autre mot, ou écrivez-moi en bas de page.", "No answer found. Try another word, or write to me: my address is at the bottom of the page.");
    });
  }

  // La barre du haut se pose sur la page, et son point dit où l'on en est.
  var nav = $("nav"),
    bar = $("bar");
  function onScroll() {
    var max = root.scrollHeight - innerHeight;
    nav.classList.toggle("solid", scrollY > 24);
    bar.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max) : 0);
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  // Apparition à l'arrivée dans l'écran
  if (anim) {
    var seen = new IntersectionObserver(
      function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            seen.unobserve(e.target);
          }
        });
      },
      { rootMargin: innerHeight < 521 ? "0px 0px 8% 0px" : "0px 0px -4% 0px" },
    );
    document.querySelectorAll(".rv").forEach(function (el) {
      var row = [].indexOf.call(el.parentNode.children, el);
      el.style.setProperty("--d", (row % 4) * 50 + "ms");
      seen.observe(el);
    });
  }

  // L'arche des guides montre celui que l'on vise.
  var pics = [].slice.call(document.querySelectorAll("#garche img"));
  document.querySelectorAll("#glist .g").forEach(function (g, i) {
    function show() {
      pics.forEach(function (p, j) {
        p.classList.toggle("on", i === j);
      });
    }
    g.addEventListener("pointerenter", show);
    g.addEventListener("focus", show);
  });

  // Ce que Néora lit : à la souris, viser suffit ; au doigt et au clavier, ce sont de vrais choix.
  if (matchMedia("(hover: hover)").matches)
    document.querySelectorAll("#lits label").forEach(function (l) {
      l.addEventListener("pointerenter", function () {
        l.querySelector("input").checked = true;
      });
    });

  if (isHome) return;

  // Le titre monte mot à mot, l'arche s'ouvre
  document.querySelectorAll(".w").forEach(function (w, i) {
    w.style.setProperty("--i", i);
  });
  nav.classList.add("still");
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      root.classList.add("ready");
    });
  });

  // Le point du sommaire suit la lecture.
  var toc = document.querySelector(".toc"),
    steps = [].slice.call(document.querySelectorAll(".step, .toc + .legal h2[id]"));
  if (!toc || !steps.length) return;
  var links = steps.map(function (s) {
      return toc.querySelector('a[href="#' + s.id + '"]');
    }),
    now = -1;
  function read() {
    var line = innerHeight * 0.38,
      at = 0;
    steps.forEach(function (s, i) {
      if (s.getBoundingClientRect().top < line) at = i;
    });
    if (scrollY + innerHeight > root.scrollHeight - 4) at = steps.length - 1;
    if (at === now) return;
    now = at;
    steps.forEach(function (s, i) {
      var on = i === at;
      s.classList.toggle("on", on);
      if (!links[i]) return;
      links[i].classList.toggle("on", on);
      if (on) {
        links[i].setAttribute("aria-current", "step");
        toc.style.setProperty("--y", links[i].offsetTop + links[i].offsetHeight / 2 - 3.5 + "px");
      } else links[i].removeAttribute("aria-current");
    });
  }
  addEventListener("scroll", read, { passive: true });
  addEventListener("resize", function () {
    now = -1;
    read();
  });
  read();
})();
