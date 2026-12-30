// Les scènes de l'accueil. Le défilement reste natif : seuls les mouvements le suivent, avec un léger amorti.
(function () {
  var root = document.documentElement;
  var fr = document.documentElement.lang === "fr", M = window.NEORA_MOTS || {}, L = function (f, e) { return fr ? f : document.documentElement.lang === "en" || !(e in M) ? e : M[e]; }; // la page dit sa langue ; au-delà du français et de l'anglais, les mots viennent de src/langues/
  var here = document.currentScript.src; // les images et l'arche sont rangées à côté de ce fichier
  var $ = function (id) { return document.getElementById(id); };
  var all = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };
  all(".w").forEach(function (w, i) { w.style.setProperty("--i", i); });

  // Au téléphone, les programmes d'une heure se font glisser : ils se parcourent alors aussi au clavier.
  function reach() { all(".cells").forEach(function (c) { if (getComputedStyle(c).overflowX === "auto") { c.tabIndex = 0; c.setAttribute("aria-label", L("Programmes de ", "Programs at ") + c.previousElementSibling.querySelector("b").textContent); } else c.removeAttribute("tabindex"); }); }
  reach(); addEventListener("resize", reach);

  // La mosaïque des chaînes (175 Ko) se charge à l'approche de la scène, pas à l'ouverture.
  new IntersectionObserver(function (es, o) { if (es.some(function (e) { return e.isIntersecting; })) { o.disconnect(); document.querySelector(".s-dev").style.setProperty("--mosaique", "url(" + new URL("img/mosaique.webp", here).href + ")"); } }, { rootMargin: "150% 0px" }).observe(document.querySelector(".s-dev"));
  if (!root.classList.contains("anim")) return;
  // Texte très agrandi dans le navigateur : l'ouverture ne tiendrait plus dans l'écran. La page se lit alors sans animation, rien n'est coupé.
  var tall = document.querySelector(".copy");
  if (tall && tall.querySelector("h1").offsetTop < document.getElementById("nav").offsetHeight - 6) { root.classList.remove("anim"); return; }

  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var settle = function (t) { return 1 - Math.pow(1 - t, 3); };
  var inout = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var vw = 0, vh = 0, gl = null;
  var small = Math.max(screen.width, screen.height) < 1000; // un téléphone : les images de moitié suffisent
  var big = !small && innerWidth * devicePixelRatio > 1800 && !(navigator.connection && navigator.connection.saveData); // un écran très fin : les grandes

  // Les titres partent quand Anton est là, sans jamais rester bloqués.
  var started = false;
  function start() { if (started) return; started = true; requestAnimationFrame(function () { root.classList.add("ready"); }); }
  if (document.fonts && document.fonts.ready) document.fonts.load('80px Anton').then(start, start);
  setTimeout(start, 700);

  // 1. On entre par l'arche, l'image remplit l'écran, l'appli apparaît dessus, puis l'écran prend sa place.
  var copy = $("copy"), cap = $("cap"), openpin = $("openpin"), dev, dui, dbase, rest = { x: 0, y: 0, c: 1 };
  var late = false, inView = true;
  new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; if (dev) playing(dev, late && inView); }).observe(openpin);
  function open(p) {
    var out = settle(seg(p, 0.01, 0.13));
    copy.style.opacity = 1 - out;
    copy.style.transform = "translate3d(0," + -out * vh * 0.12 + "px,0)";
    copy.classList.toggle("gone", out >= 1); // le titre reste lu, le bouton invisible ne se vise plus
    var z = seg(p, 0.02, 0.4), e = inout(seg(p, 0.42, 0.7)), ui = seg(p, 0.55, 0.67);
    if (gl) {
      gl.hero(openpin, z);
      dev.style.visibility = z >= 1 ? "visible" : "hidden";
      dev.style.transform = "translate3d(" + rest.x * (1 - e) + "px," + rest.y * (1 - e) + "px,0) scale(" + Math.pow(rest.c, 1 - e) + ")";
    } else {
      var a = inout(seg(p, 0.05, 0.5));
      ui = 1; dev.style.visibility = "visible";
      $("slot").style.opacity = 1 - seg(p, 0.12, 0.34);
      dev.style.transform = "translate3d(0," + (1 - a) * vh * 1.05 + "px,0) scale(" + (0.8 + a * 0.2) + ")";
    }
    dui.style.opacity = ui;
    $("stage").style.setProperty("--lum", e);
    var c = seg(p, 0.66, 0.75);
    cap.style.opacity = c;
    cap.style.visibility = c ? "visible" : "hidden";
    cap.style.transform = "translate3d(0," + (1 - settle(c)) * 24 + "px,0)";
    // La vidéo couvre la photo, puis s'efface d'un trait en remontant : jamais deux écrans mêlés. Elle repart de sa première image.
    var v = dev.querySelector("video"), up = p >= 0.7;
    v.style.opacity = up && dev.classList.contains("on") ? 1 : 0;
    if (late && !up) setTimeout(function () { if (!late) v.currentTime = 0; }, 280);
    late = up;
    playing(dev, late && inView);
  }

  // 2. La rangée : la première place garde le focus, les films viennent à elle, un pas par appui. OK ouvre le film.
  // Au bout, la rangée s'arrête et c'est le focus qui avance, comme sur une TV : jamais de vide après la dernière affiche.
  var rail = $("rail"), posters = all(".poster"), backs = all("#backs img"), films = all(".film"), prev = $("prev"), next = $("next"), ok = $("ok"), railpin = $("railpin");
  var stepW = 0, most = 0, on = 0, N = posters.length;
  function off(i) { return -Math.min(i * stepW, most); }
  function fetchBack(i) { var b = backs[i]; if (b && b.dataset.src) { b.src = small ? b.dataset.m : big ? b.dataset.src.replace(".webp", "-g.webp") : b.dataset.src; b.removeAttribute("data-src"); } }
  function railFn(p, e) {
    var i = Math.round(seg(p, 0.05, 0.95) * (N - 1));
    if (p <= 0 || p >= 1) film(false);
    if (e > 0) { fetchBack(i + 1); fetchBack(i + 2); }
    if (performance.now() < until && i !== aim) return; // la page rejoint le film déjà choisi
    pick(i);
  }
  function pick(i) {
    if (i === on) return;
    on = i; fetchBack(i);
    rail.style.transform = "translate3d(" + off(i) + "px,0,0)";
    [posters, backs, films].forEach(function (g) { g.forEach(function (el, j) { el.classList.toggle("on", i === j); }); });
    ends();
  }
  function film(open) { // l'image a tout l'écran, comme sur la page d'un film
    railpin.classList.toggle("open", open);
    ok.setAttribute("aria-label", open ? L("Revenir à la rangée", "Back to the row") : L("Ouvrir le film", "Open the movie"));
  }
  function press() { film(!railpin.classList.contains("open")); }
  function ends() { prev.setAttribute("aria-disabled", on === 0); next.setAttribute("aria-disabled", on === N - 1); }
  var aim = 0, until = 0;
  function go(d) { goto(on + d); }
  function goto(i) {
    i = Math.max(0, Math.min(N - 1, i));
    aim = i; until = performance.now() + 900;
    fetchBack(i + 1); pick(i);
    var s = scenes[1], f = 0.05 + (0.9 * i) / (N - 1);
    scrollTo({ top: s.top + s.span * f, behavior: "smooth" });
  }
  var from = null, dx = 0, t0 = 0, drag = false, slid = false;
  function place(d) { rail.style.transform = "translate3d(" + (d + off(on)) + "px,0,0)"; }
  railpin.addEventListener("pointerdown", function (e) { slid = false; if (e.pointerType === "mouse" || e.target.closest(".pad")) return; from = e.clientX; dx = 0; t0 = e.timeStamp; drag = false; });
  railpin.addEventListener("pointermove", function (e) {
    if (from === null) return;
    dx = e.clientX - from;
    if (!drag && Math.abs(dx) < 8) return;
    drag = true; rail.style.transition = "none";
    place((on === 0 && dx > 0) || (off(on) === -most && dx < 0) ? dx * 0.3 : dx);
  });
  ["pointerup", "pointercancel"].forEach(function (t) {
    railpin.addEventListener(t, function (e) {
      if (from === null) return;
      from = null;
      if (!drag) return;
      slid = true; rail.style.transition = "";
      var fast = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > 0.35, n = Math.round(-dx / stepW) || (fast || Math.abs(dx) > stepW * 0.3 ? (dx < 0 ? 1 : -1) : 0);
      place(0);
      if (t === "pointerup" && n) { film(false); go(n); }
    });
  });
  ends();
  prev.addEventListener("click", function () { go(-1); });
  next.addEventListener("click", function () { go(1); });
  ok.addEventListener("click", press);
  posters.forEach(function (el, i) { el.addEventListener("click", function () { if (slid) { slid = false; return; } if (i === on) press(); else goto(i); }); });
  addEventListener("keydown", function (e) {
    var side = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, here = document.activeElement;
    if ((!side && e.key !== "Enter" && e.key !== "Escape") || e.altKey || e.metaKey || e.ctrlKey || Math.abs(railpin.getBoundingClientRect().top) > 4) return;
    if (side) { e.preventDefault(); go(side); }
    else if (e.key === "Escape") film(false);
    else if (here === document.body || !here) press();
  });

  // 3. Le guide : une heure après l'autre. Les deux dernières restent dessous, l'écran n'est jamais vide.
  var hrows = $("hrows"), hrow = all(".hrow"), cells = all(".cells"), hon = 0, tops = [], H = hrow.length - 2;
  function guideFn(p) {
    var k = Math.round(seg(p, 0.1, 0.9) * (H - 1));
    if (k === hon) return;
    hon = k; hours();
  }
  function hours() {
    hrows.style.transform = "translate3d(0," + -(tops[hon] || 0) + "px,0)";
    cells.forEach(function (c, j) { c.style.transform = "translate3d(" + Math.max(-1, j - hon) * vw * 0.035 + "px,0,0)"; });
    hrow.forEach(function (h, j) { h.classList.toggle("on", j === hon); h.classList.toggle("past", j < hon); });
  }

  // 4. Une chaîne en plein cadre laisse la place aux trois autres, puis l'écran s'écarte pour le texte.
  var edge = 72, porty = 0, full = 1, quad = $("quad"), qs = all("figure", quad), qcap = all("figcaption", quad), mt = $("multitxt"), ringtv = $("ringtv");
  function multiFn(p) {
    var a = inout(seg(p, 0.06, 0.46)), b = inout(seg(p, 0.52, 0.86)), g = 4;
    var hw = (vw - g) / 2 / vw, hh = (vh - g) / 2 / vh;
    var fw = mix(1, hw, a), fh = mix(1, hh, a); // les trois autres restent collées à la première pendant qu'elle rétrécit
    qs.forEach(function (q, i) {
      var c = i % 2, l = i > 1;
      q.style.transform = "translate3d(" + (c ? fw * vw + g : 0) + "px," + (l ? fh * vh + g : 0) + "px,0) scale(" + (c ? hw : fw) + "," + (l ? hh : fh) + ")";
      qcap[i].style.opacity = seg(p, 0.42, 0.52);
    });
    var port = vw < vh, ex = port ? 20 : vw * 0.4, w = vw - ex - (port ? 20 : edge), s = w / vw, hp = (w * 9) / 16, h = hp / vh;
    var ey = port ? porty : (vh + 60 - hp) / 2;
    quad.style.transform = "translate3d(" + ex * b + "px," + ey * b + "px,0) scale(" + mix(1, s, b) + "," + mix(1, h, b) + ")";
    quad.style.borderRadius = (16 * b) / mix(1, s, b) + "px / " + (16 * b) / mix(1, h, b) + "px";
    ringtv.style.cssText = "left:" + ex + "px;top:" + ey + "px;width:" + w + "px;height:" + hp + "px;opacity:" + seg(p, 0.82, 0.92);
    qs.forEach(function (q, i) { // l'image entière (16:9) couvre toujours sa case, quelle qu'en soit la forme
      var tx = (i % 2 ? hw : fw) * mix(1, s, b), ty = (i > 1 ? hh : fh) * mix(1, h, b), k = Math.max((tx * vw) / full, (ty * vh * 16) / 9 / full);
      q.firstChild.style.transform = "translate(-50%,-50%) scale(" + k / tx + "," + k / ty + ")";
      qcap[i].style.transform = "translate(" + (12 / tx - 12) + "px," + (12 - 12 / ty) + "px) scale(" + 1 / tx + "," + 1 / ty + ")"; // toujours à 12 px du bord
    });
    var c = seg(p, 0.74, 0.88);
    mt.style.opacity = c;
    mt.style.transform = "translate3d(0," + (1 - settle(c)) * 40 + "px,0)";
  }

  // 5. La TV, puis le téléphone qui la commande (tele.js). Au téléphone, l'écran et les touches se partagent la page.
  var devtv = $("devtv").parentNode, devph = $("devph"), devtext = $("devtext"), devs = $("devs"), devTop = 0, devCompact = false;
  function devFn(p, e) {
    var x = (cur - devTop) / vh + 1, a = settle(seg(x, 0.25, 1)), b = devCompact ? settle(seg(x, 0.5, 1)) : inout(seg(x, 0.8, 1.45)), t = devCompact ? seg(e, 0.12, 0.45) : seg(x, 0.3, 0.7);
    devtext.style.opacity = t;
    devtext.style.transform = "translate3d(0," + (1 - settle(t)) * 48 + "px,0)";
    devtv.style.transform = devCompact ? "none" : "translate3d(" + (1 - a) * -6 + "%,0,0) scale(" + (0.94 + a * 0.06) + ")";
    devph.style.transform = devCompact ? "translate3d(0," + (1 - b) * 90 + "px,0)" : "translate3d(0," + (1 - b) * 70 + "%,0) rotate(" + (1 - b) * 9 + "deg)";
    devph.style.opacity = devCompact ? b : seg(x, 0.76, 0.98);
    devs.classList.toggle("here", b > 0.92);
  }

  // 6. Le registre, puis le citron recouvre tout depuis le point.
  var rows = all(".row"), reg = $("reg"), regpin = $("regpin"), regfoot = $("regfoot"), flood = $("flood"), say = $("say");
  var sayW = all("h2 span", say), sayP = say.querySelector("p"), q = 0;
  function regFn(p, e) {
    var x = e + p * 2.4;
    q = 0.3 + 0.7 * p;
    rows.forEach(function (r, i) {
      var a = 0.42 + i * 0.13, val = settle(seg(x, a + 0.04, a + 0.2));
      r.style.setProperty("--r", settle(seg(x, a, a + 0.14)));
      r.children[0].style.opacity = seg(x, a, a + 0.1);
      r.children[1].firstChild.style.transform = "translate3d(0," + (1 - val) * 115 + "%,0)";
    });
    regfoot.style.opacity = seg(x, 0.95, 1.1);
    var f, shift = 0;
    if (gl) { // les mots partent d'abord, l'arche vient ensuite
      if (q > 0.44 && q < 0.7) gl.dive(regpin, seg(q, 0.465, 0.535), inout(seg(q, 0.53, 0.66)), seg(q, 0.665, 0.68));
      reg.style.opacity = 1 - seg(q, 0.41, 0.46);
      reg.style.visibility = q >= 0.46 ? "hidden" : "visible";
      f = seg(q, 0.64, 0.66);
      flood.style.transform = "none";
      flood.style.opacity = f;
      shift = 0.06;
    } else {
      f = inout(seg(q, 0.48, 0.66));
      flood.style.transform = "scale(" + f + ")";
      reg.style.visibility = f >= 1 ? "hidden" : "visible";
    }
    say.style.visibility = f > 0.6 ? "visible" : "hidden";
    sayW.forEach(function (w, j) {
      var t = settle(seg(q, shift + 0.6 + j * 0.025, shift + 0.67 + j * 0.025));
      w.style.opacity = t;
      w.style.transform = "translate3d(0," + (1 - t) * 30 + "px,0)";
    });
    var s = settle(seg(q, shift + 0.74, shift + 0.81));
    sayP.style.opacity = s;
    sayP.style.transform = "translate3d(0," + (1 - s) * 20 + "px,0)";
  }

  // Les vidéos ne se chargent qu'à l'approche, jouent seulement à l'écran, et s'arrêtent d'un bouton.
  var stopped = false;
  function playing(box, want) {
    var v = box.querySelector("video");
    if (!v || box.dataset.want === String(want)) return;
    box.dataset.want = want;
    if (want && !v.src) v.src = v.dataset.src;
    if (want && !stopped) v.play().then(function () { box.classList.add("on"); }, function () {});
    if (!want) v.pause();
  }
  all(".pause").forEach(function (b) {
    b.addEventListener("click", function () {
      stopped = !stopped;
      all("video").forEach(function (v) { if (stopped) v.pause(); else if (v.parentNode.dataset.want === "true") v.play().then(function () { v.parentNode.classList.add("on"); }, function () {}); });
      all(".pause").forEach(function (o) { o.classList.toggle("off", stopped); o.setAttribute("aria-label", stopped ? L("Relancer la vidéo", "Play the video") : L("Mettre la vidéo en pause", "Pause the video")); });
    });
  });

  var fns = { open: open, rail: railFn, guide: guideFn, multi: multiFn, dev: devFn, reg: regFn };
  var scenes = all("[data-scene]").map(function (el) { return { el: el, name: el.dataset.scene, fn: fns[el.dataset.scene], top: 0, span: 1, last: -1, in: -1 }; });

  function box(el) { // la place au repos, sans les mouvements en cours
    var x = 0, y = 0, e = el;
    while (e && !e.classList.contains("pin")) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x: x, y: y, w: el.offsetWidth, h: el.offsetHeight };
  }
  function measure() {
    if (!openpin.isConnected) return; // aperçu : l'accueil n'est plus la page affichée
    vw = root.clientWidth;
    vh = openpin.clientHeight;
    scenes.forEach(function (s) { var r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.span = Math.max(1, r.height - vh); s.last = s.in = -1; });
    var tel = $("tel"), tv = $("tv"), was = dev;
    dev = tel.offsetWidth ? tel : tv;
    if (was && was !== dev) playing(was, false);
    dui = dev.querySelector(".ui");
    var b = box(dev);
    rest = { x: vw / 2 - (b.x + b.w / 2), y: vh / 2 - (b.y + b.h / 2), c: Math.max(vw / b.w, vh / b.h) * 1.002 };
    stepW = posters[1].offsetLeft - posters[0].offsetLeft;
    most = Math.max(0, rail.offsetWidth - vw); if (most) most += posters[0].offsetWidth * 0.07; // l'affiche choisie grandit de 7 % : elle garde la marge
    rail.style.transform = "translate3d(" + off(on) + "px,0,0)";
    railpin.style.setProperty("--drop", $("lane").offsetHeight - 24 + "px");
    tops = hrow.map(function (h) { return h.offsetTop - hrow[0].offsetTop; });
    hours();
    openpin.style.setProperty("--free", copy.children[0].offsetTop + "px");
    full = Math.max(vw, (vh * 16) / 9);
    qs.forEach(function (q) { q.firstChild.style.width = full + "px"; q.firstChild.style.height = (full * 9) / 16 + "px"; });
    edge = parseFloat(getComputedStyle(reg).paddingRight) || 72;
    if (vw < vh) { // au téléphone, l'écran et son texte se tiennent au milieu
      var hq = ((vw - 40) * 9) / 16;
      porty = Math.max(88, (vh + 48 - hq - 36 - mt.offsetHeight) / 2);
      mt.style.top = porty + hq + 36 + "px";
    } else mt.style.top = "";
    // Sans WebGL, le cercle part du dernier « Aucune » et doit couvrir tout l'écran.
    devCompact = getComputedStyle(devs).position === "sticky";
    devTop = devCompact ? $("devat").getBoundingClientRect().top + scrollY : scenes[4].top;
    var last = rows[rows.length - 1], v = last.children[1], cx = v.offsetLeft + v.offsetWidth / 2, cy = last.offsetTop + last.offsetHeight / 2;
    var d = 2.1 * Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy));
    flood.style.width = flood.style.height = d + "px"; flood.style.left = cx - d / 2 + "px"; flood.style.top = cy - d / 2 + "px";
    if (gl) { var s = box($("slot")); gl.layout(s.x, s.y, s.w, s.h); }
  }

  var cur = scrollY, running = false, then = 0, citron = false;
  function frame(now) {
    if (!openpin.isConnected) { running = false; return; } // aperçu : une autre page est affichée
    var dt = Math.min(48, now - then || 16), target = scrollY;
    then = now;
    cur += (target - cur) * (1 - Math.exp(-dt / 70));
    if (Math.abs(target - cur) < 0.15 || Math.abs(target - cur) > vh * 3) cur = target;
    render();
    if (cur !== target) requestAnimationFrame(frame); else running = false;
  }
  function render() {
    scenes.forEach(function (s) {
      var p = clamp((cur - s.top) / s.span), e = clamp((cur - s.top) / vh + 1);
      if (p !== s.last || e !== s.in) { s.last = p; s.in = e; s.fn(p, e); }
    });
    var r = scenes[scenes.length - 1];
    var c = r.top + r.span + vh - cur > 60 && r.last > 0 && q > (gl ? 0.612 : 0.63);
    if (c !== citron) { citron = c; root.classList.toggle("on-citron", c); }
    if (gl && scenes[0].last >= 1 && (q <= 0.44 || q >= 0.7)) gl.off();
  }
  function wake() { if (!running) { running = true; then = performance.now(); requestAnimationFrame(frame); } }
  var lastW = 0, parts = [];
  function map() { parts = all("main > *").map(function (el) { var r = el.getBoundingClientRect(); return { el: el, top: r.top + scrollY, h: r.height }; }); }
  function resize() {
    var w = root.clientWidth;
    if (w === lastW && Math.abs(openpin.clientHeight - vh) < 2) return;
    lastW = w;
    var was = null, f = 0; // on garde sa place : la même section, au même avancement
    parts.forEach(function (s) { if (s.top <= cur + 1) was = s; });
    if (was) f = (cur - was.top) / Math.max(1, was.h - vh);
    measure(); map();
    if (was && cur > 1) { var n = parts.filter(function (s) { return s.el === was.el; })[0]; cur = n.top + f * Math.max(1, n.h - vh); scrollTo({ top: cur, behavior: "instant" }); }
    wake();
  }
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", resize);
  addEventListener("load", function () { measure(); map(); wake(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); wake(); });
  new ResizeObserver(function () { measure(); wake(); }).observe(copy.children[0]); // Safari pose Anton bien après « ready »
  measure(); map();
  render();

  function plain() { root.classList.add("nogl"); }
  (function () {
    var c = document.createElement("canvas"), n = navigator;
    if (!c.getContext("webgl2") || (n.connection && n.connection.saveData) || (n.deviceMemory && n.deviceMemory < 3)) return plain();
    var base = function (f) { return new URL(f, here).href; };
    Promise.all([import(base("three.module.min.js")), import(base("arche.js"))]).then(function (m) {
      var canvas = $("gl");
      var made = m[1].createArche(m[0], canvas, [
        { src: base(small ? "img/fond-1001-m.webp" : big ? "img/fond-1001-g.webp" : "img/fond-1001.webp"), fx: 0.81, tint: [255, 118, 34] },
        { src: base(small ? "img/tortue-m.webp" : "img/tortue.webp"), fx: 0.66, tint: [38, 170, 196] },
        { src: base(small ? "img/vaisseau-m.webp" : "img/vaisseau.webp"), fx: 0.27, tint: [64, 132, 255] },
        { src: base(small ? "img/elephants-m.webp" : "img/elephants.webp"), fx: 0.66, tint: [255, 146, 40] },
        { src: base(small ? "img/finale-m.webp" : "img/finale.webp"), fx: 0.36, tint: [70, 132, 255] },
      ]);
      canvas.addEventListener("webglcontextlost", function () { gl = null; canvas.style.display = "none"; root.classList.remove("gl"); plain(); measure(); wake(); });
      made.ready.then(function () { gl = made; root.classList.add("gl"); measure(); render(); wake(); });
    }).catch(plain);
  })();
})();
