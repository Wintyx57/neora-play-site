// La télécommande du téléphone commande l'écran de la TV, avec les mêmes touches et les mêmes réponses que l'appli.
(function () {
  var $ = function (id) { return document.getElementById(id); }, tv = $("devtv"), tel = $("devph"), devs = $("devs");
  if (!tv || !tel) return;
  var fr = document.documentElement.lang === "fr", M = window.NEORA_MOTS || {}, L = function (f, e) { return fr ? f : document.documentElement.lang === "en" || !(e in M) ? e : M[e]; }; // la page dit sa langue ; au-delà du français et de l'anglais, les mots viennent de src/langues/
  var root = document.documentElement, anim = root.classList.contains("anim");
  var small = Math.max(screen.width, screen.height) < 1000;
  var here = document.currentScript.src; // les images sont rangées à côté de ce fichier
  // image, chaîne, programme, début, fin, suivant, lettres, couleur du logo, lumière de l'image
  var C = [
    ["debat", L("Méridien Info", "Longitude News"), L("Le Débat", "The Debate"), "20:30", "22:00", L("Édition de la nuit", "Late Edition"), L("MI", "LN"), "#3fc653", "58 108 214"],
    ["entretien", L("Monde Direct", "World Live"), L("Le Grand Entretien", "The Big Interview"), "20:30", "21:30", L("Édition spéciale", "Special Edition"), L("MD", "WL"), "#dcd94c", "126 156 212"],
    ["journal", L("Région Info", "Regional News"), L("Le Journal", "The News"), "20:30", "21:00", L("Routes de France", "Roads of France"), L("RI", "RN"), "#96dd4e", "150 134 190"],
    ["tennis", L("Virage Sport", "Corner Sports"), L("Tennis\u00a0: Open d’Automne", "Tennis: Autumn Open"), "19:00", "22:00", L("Judo\u00a0: Open d’Hiver", "Judo: Winter Open"), L("VS", "CS"), "#41d3cf", "214 112 62"],
    ["finale", L("Grand Stade", "Grand Stadium"), L("Football\u00a0: la Grande Finale", "Soccer: The Grand Final"), "20:00", "22:00", L("Le Club du Dimanche", "Sunday Club"), "GS", "#4ba2e2", "92 156 110"],
    ["moto", "Moto Max", L("Moto\u00a0: Grand Prix des Lacs", "Moto: Lakes Grand Prix"), "20:30", "22:00", L("Auto\u00a0: les 6 Heures du Lac", "Racing: 6 Hours of the Lake"), "MM", "#7f7cf0", "226 128 104"],
    ["vaisseau", L("Grand Écran", "Big Screen"), L("Grand classique", "Great Classic"), "20:00", "22:10", L("Garde de nuit", "The Night Ward"), L("GÉ", "BS"), "#b07cf0", "54 132 214"],
    ["noir", L("Minuit Ciné", "Midnight Cinema"), L("Film noir", "Film noir"), "20:30", "22:15", "Thriller", "MC", "#e774dc", "206 92 78"],
    ["elephants", L("Méridien Nature", "Longitude Nature"), L("La marche des géants", "March of the Giants"), "20:00", "21:15", L("Cités de pierre", "Cities of Stone"), L("MN", "NA"), "#f0a24a", "240 134 48"],
    ["inventeurs", "Kids Tempo", L("Les Petits Inventeurs", "The Little Inventors"), "20:30", "21:00", L("L’heure du conte", "Story Time"), "KT", "#ef6a4c", "226 172 104"],
    ["contes", L("Dessins Animés", "Cartoon Time"), L("Contes animés", "Animated Tales"), "20:20", "21:05", L("Les Petits Inventeurs", "The Little Inventors"), L("DA", "CT"), "#efb04a", "226 146 104"],
    ["concert", L("Grande Scène", "Main Stage"), L("Le grand concert", "The Big Concert"), "20:00", "22:00", L("Danse sous les étoiles", "Starlight Ballroom"), L("SC", "MS"), "#ee5f97", "160 96 220"],
  ];
  var min = function (h) { return +h.slice(0, 2) * 60 + +h.slice(3); }, NOW = min("20:47");
  var left = function (c) { return min(c[4]) - NOW; };
  var stays = function (c) { var m = left(c); var h = m < 60 ? m + L(" min", " min") : L("1 h ", "1h ") + ("0" + (m - 60)).slice(-2) + L("", "m"); return L("reste {0}", "{0} left").replace("{0}", h); };
  var done = function (c) { return Math.round((100 * (NOW - min(c[3]))) / (min(c[4]) - min(c[3]))) + "%"; };
  var pic = function (i) { return new URL("img/" + C[i][0] + (small ? "-m" : "") + ".webp", here).href; };
  var svg = function (d, fill) { return '<svg viewBox="0 0 24 24" aria-hidden="true" ' + (fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + ">" + d + "</svg>"; };
  var I = {
    back: svg('<path d="m15 5-7 7 7 7"/>'), star: svg('<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>'),
    pause: svg('<rect x="6.5" y="5" width="3.6" height="14" rx="1"/><rect x="13.9" y="5" width="3.6" height="14" rx="1"/>', 1),
    play: svg('<path d="M8 5.2v13.6a.9.9 0 0 0 1.4.7l10-6.8a.9.9 0 0 0 0-1.4l-10-6.8a.9.9 0 0 0-1.4.7z"/>', 1),
    live: svg('<circle cx="12" cy="12" r="3"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10"/>'),
    son: svg('<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
    muet: svg('<path d="M4 9.5v5h3.4L12 18.6V5.4L7.4 9.5z"/><path d="m16 9.5 5 5m0-5-5 5"/>'),
  };

  // L'écran
  var ec = document.createElement("div");
  ec.className = "ec"; ec.dataset.m = "full"; ec.setAttribute("aria-hidden", "true");
  var logo = function (c) { return '<i class="logo" style="--c:' + c[7] + '">' + c[6] + "</i>"; };
  var vue = function (i, badge) { return '<i class="vue" style="--cx:' + (i % 4) + ";--cy:" + Math.floor(i / 4) + '">' + (badge ? logo(C[i]) : "") + "</i>"; };
  var said = function (c, bar) { return '<div class="dit"><strong>' + c[2] + "</strong><span>" + c[1] + "  ·  " + stays(c) + "</span>" + (bar ? '<i class="fil" style="--l:' + done(c) + '"></i>' : "") + "</div>"; };
  ec.innerHTML =
    '<div class="voile"></div><div class="ban"><div class="qui"><div class="case"><i class="logo"></i></div><div><div class="nom"></div><b class="titre"></b><div class="temps"></div></div></div><i class="fil"></i><div class="suite2"></div><div class="mode"></div></div>' +
    '<div class="liste-tv"><b>' + L("TOUTES", "ALL") + '</b><div class="suiv">' + C.map(function (c, i) { return '<div class="rang">' + vue(i, 1) + said(c, 1) + "</div>"; }).join("") + "</div></div>" +
    '<div class="mur"><div class="haut">' + document.querySelector(".brand svg").outerHTML + '<b>NÉORA</b><span>' + L("Accueil", "Home") + '</span><span class="ici">' + L("Direct", "Live TV") + "</span><span>" + L("Films", "Movies") + "</span><span>" + L("Séries", "Series") + '</span></div><div class="corps"><div class="apercu"></div><div class="grille">' +
    C.map(function (c, i) { return '<div class="tuile">' + vue(i, 1) + said(c) + "</div>"; }).join("") + "</div></div></div>" +
    '<div class="opt"></div><div class="vol"><span></span><i></i><em></em></div><div class="puce"></div><div class="tape"></div><div class="mot"></div>';
  tv.appendChild(ec);
  var q = function (s) { return ec.querySelector(s); }, qa = function (s) { return [].slice.call(ec.querySelectorAll(s)); };
  var rows = qa(".rang"), tiles = qa(".tuile"), slide = q(".liste-tv .suiv"), ear = $("teledit");
  var plans = [tv.querySelector(".plan")];
  plans.push(tv.insertBefore(plans[0].cloneNode(false), ec));
  plans[1].classList.remove("on");
  var lums = [0, 1].map(function (n) { var l = document.createElement("i"); l.className = "lum" + (n ? "" : " on"); l.style.setProperty("--sol", C[4][8]); return tv.parentNode.insertBefore(l, tv); });

  // L'état
  var ch = 4, last = 3, mode = "full", at = 0, vol = 8, mute = false, held = false, late = 0, favs = {}, typed = "", opts = [], face = 0, wanted = 4;
  var T = {}; // une minuterie par chose affichée
  function after(name, ms, fn) { clearTimeout(T[name]); T[name] = setTimeout(fn, ms); }
  function show(cls, ms) { ec.classList.add(cls); after(cls, ms, function () { ec.classList.remove(cls); }); }
  function clock(s) { return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }

  var keep = {};
  function fetchPic(i) { i = (i + C.length) % C.length; if (!keep[i]) { keep[i] = new Image(); keep[i].src = pic(i); } return keep[i]; }
  function picture(i) {
    wanted = i;
    var im = fetchPic(i), put = function () {
      if (wanted !== i) return;
      var next = plans[1 - face], img = document.createElement("img");
      img.alt = ""; img.src = im.src; img.style.transformOrigin = [62, 40, 55, 30][i % 4] + "% " + [40, 60, 30][i % 3] + "%";
      next.replaceChildren(img); next.classList.add("on"); plans[face].classList.remove("on");
      lums[1 - face].style.setProperty("--sol", C[i][8]); lums[1 - face].classList.add("on"); lums[face].classList.remove("on"); face = 1 - face;
      fetchPic(i + 1);
    };
    (im.decode ? im.decode() : Promise.resolve()).then(put, put);
  }
  function banner(ms) {
    ec.classList.remove("t");
    var c = C[ch], b = q(".ban");
    b.querySelector(".logo").textContent = c[6]; b.querySelector(".logo").style.setProperty("--c", c[7]);
    b.querySelector(".nom").textContent = c[1]; b.querySelector(".nom").classList.toggle("fav", !!favs[ch]);
    b.querySelector(".titre").textContent = c[2];
    b.querySelector(".temps").textContent = c[3] + " – " + c[4] + "   ·   " + stays(c);
    b.querySelector(".fil").style.setProperty("--l", done(c));
    b.querySelector(".suite2").textContent = L("Ensuite", "Next") + "   " + c[4] + "   " + c[5];
    b.querySelector(".mode").innerHTML = L("←  liste des chaînes<i>·</i>↑ ↓  zapper", "←  channel list<i>·</i>↑ ↓  change channel") + "<i>·</i>→  " + C[last][1] + "<i>·</i>OK  " + L("options", "options");
    show("b", ms || 4200);
  }
  function tune(i) {
    i = (i + C.length) % C.length;
    go("full");
    if (i !== ch) { last = ch; ch = i; live(); picture(i); }
    banner();
  }
  function live() { held = false; late = 0; chip(); }
  function chip() {
    ec.classList.toggle("p", held || late > 0);
    q(".puce").innerHTML = held ? I.pause + L("EN PAUSE", "PAUSED") + "  ·  " + clock(late) : late ? I.play + L("DIFFÉRÉ", "DELAYED") + "  ·  − " + clock(late) : q(".puce").innerHTML;
    tv.classList.toggle("fige", held);
  }
  function pause() { held = !held; if (held && !late) late = 1; chip(); banner(3000); }
  setInterval(function () { if (held && tv.isConnected) { late++; chip(); } }, 1000);
  var news = "";
  function word(t) { news = t + ". "; q(".mot").textContent = t; show("t", 2200); }
  function sound() {
    q(".vol span").textContent = mute ? 0 : vol; q(".vol i").style.setProperty("--n", mute ? 0 : vol / 15); q(".vol em").innerHTML = mute || !vol ? I.muet : I.son;
    show("v", 2000);
  }

  // Les panneaux
  function go(m) {
    mode = m; ec.dataset.m = m;
    if (m !== "full") ec.classList.remove("b", "v");
    if (m === "list" || m === "wall") at = ch;
    if (m === "opt") {
      at = 0;
      opts = [[L("Chaîne précédente", "Previous channel"), C[last][1], I.back, function () { tune(last); }]];
      if (late) opts.push([L("Revenir au direct", "Back to live"), L("Vous regardez avec {0} de retard", "You’re watching {0} behind live").replace("{0}", clock(late)), I.live, function () { live(); word(L("Retour au direct", "Back to live")); }]);
      opts.push([favs[ch] ? L("Retirer des favoris", "Remove from Favorites") : L("Ajouter aux favoris", "Add to Favorites"), "", I.star, function () { favs[ch] = !favs[ch]; stars(); word(favs[ch] ? C[ch][1] + L(" ajoutée aux favoris", " added to Favorites") : L("Retirée des favoris", "Removed from Favorites")); }]);
      opts.push(held ? [L("Reprendre", "Resume"), "", I.play, pause] : [L("Mettre le direct en pause", "Pause live TV"), L("La chaîne continue d’être enregistrée sur l’appareil", "The channel keeps recording on the device"), I.pause, pause]);
    }
    draw();
  }
  function stars() { [rows, tiles].forEach(function (g) { g.forEach(function (el, i) { el.querySelector("strong").classList.toggle("fav", !!favs[i]); }); }); }
  function draw() {
    if (mode === "list") {
      rows.forEach(function (r, i) { r.classList.toggle("f", i === at); });
      var h = rows[0].offsetHeight, room = Math.max(1, Math.floor((slide.parentNode.clientHeight - rows[0].offsetTop) / h - 0.4));
      var skip = Math.max(0, Math.min(C.length - room, at - Math.floor(room / 2)));
      slide.style.transform = "translateY(" + -h * skip + "px)"; slide.parentNode.classList.toggle("bas", skip > 0);
    }
    if (mode === "wall") {
      tiles.forEach(function (t, i) { t.classList.toggle("f", i === at); });
      q(".apercu").innerHTML = vue(at) + "<small>" + C[at][1] + "</small><strong>" + C[at][2] + "</strong>" + stays(C[at]);
    }
    if (mode === "opt") q(".opt").innerHTML = "<b>" + C[ch][1] + "</b>" + opts.map(function (o, i) { return '<div class="ligne' + (i === at ? " f" : "") + '"><div><strong>' + o[0] + "</strong>" + (o[1] ? "<span>" + o[1] + "</span>" : "") + "</div>" + o[2] + "</div>"; }).join("");
  }
  function move(d, n) { var to = at + d; if (to >= 0 && to < n) { at = to; draw(); } }

  function act(k) {
    if (typed && !/^(\d|del|grid|mute|vol)/.test(k)) { typed = ""; clearTimeout(T.tape); q(".tape").textContent = ""; }
    var full = mode === "full", n = mode === "opt" ? opts.length : C.length;
    if (k === "chup" || k === "chdown") return tune(ch + (k === "chup" ? 1 : -1));
    if (k === "last") return tune(last);
    if (k === "up" || k === "down") { var d = k === "up" ? -1 : 1; return full ? tune(ch - d) : move(mode === "wall" ? d * 4 : d, n); }
    if (k === "left") return full ? go("list") : mode === "wall" ? at % 4 && move(-1, n) : 0;
    if (k === "right") return full ? tune(last) : mode === "wall" ? at % 4 < 3 && move(1, n) : mode === "list" ? go("full") : 0;
    if (k === "ok") {
      if (full) return ec.classList.contains("b") ? go("opt") : banner();
      if (mode === "opt") { var o = opts[at]; go("full"); return o[3](); }
      return tune(at);
    }
    if (k === "back") return go(full ? "wall" : "full");
    if (k === "menu") return go(mode === "opt" ? "full" : "opt");
    if (k === "play") { if (!full) go("full"); return pause(); }
    if (k === "mute") { mute = !mute; return sound(); }
    if (k === "volup" || k === "voldown") { mute = false; vol = Math.max(0, Math.min(15, vol + (k === "volup" ? 1 : -1))); return sound(); }
    if (k === "grid") { var on = tel.classList.toggle("num"); tel.querySelector('[data-k="grid"]').setAttribute("aria-expanded", on); return; }
    if (k === "del") { typed = typed.slice(0, -1); }
    else { if (typed.length < 5) typed += k; }
    if (!full) go("full");
    q(".tape").textContent = typed;
    after("tape", 1300, function () {
      var no = +typed, had = typed; typed = ""; q(".tape").textContent = "";
      if (!had) return;
      if (C[no - 1]) tune(no - 1); else word(L("Pas de chaîne ", "No channel ") + no);
      if (taken) tell();
    });
  }
  // Ce que l'écran montre, dit à voix haute aux lecteurs d'écran
  function tell() {
    var c = C[mode === "full" || mode === "opt" ? ch : at];
    ear.textContent = news + (mode === "opt" ? L("Options, ", "Options, ") + opts[at][0] : (mode === "list" ? L("Liste des chaînes, ", "Channel list, ") : mode === "wall" ? L("Toutes les chaînes, ", "All channels, ") : held ? L("En pause, ", "Paused, ") : "") + c[1] + ", " + c[2]); news = "";
  }
  function light(k) {
    var b = tel.querySelector('[data-k="' + k + '"]'); if (!b) return;
    b.classList.add("hit"); clearTimeout(b.lit); b.lit = setTimeout(function () { b.classList.remove("hit"); }, 170);
    if (b.closest(".zones") && !from) { // l'appui se voit aussi sur le pavé, d'où qu'il vienne
      glow.style.setProperty("--x", b.offsetLeft + b.offsetWidth / 2 + "px"); glow.style.setProperty("--y", b.offsetTop + b.offsetHeight / 2 + "px");
      pad.classList.add("touch"); after("lueur", 260, function () { if (!from) pad.classList.remove("touch"); });
    }
  }
  var taken = false;
  function press(k, auto) {
    if (!auto) { taken = true; devs.classList.add("vif"); after("vif", 160, function () { devs.classList.remove("vif"); }); }
    light(k); act(k);
    if (auto) return;
    if (k === "volup" || k === "voldown") ear.textContent = L("Volume ", "Volume ") + vol; else if (k === "mute") ear.textContent = mute ? L("Son coupé", "Sound off") : L("Son rétabli", "Sound on"); else if (!/^(\d|del|grid)$/.test(k)) tell();
  }

  // Les doigts et le clavier
  var slid = false;
  tel.addEventListener("click", function (e) {
    var b = e.target.closest("[data-k]"); if (!b) return;
    if (slid && e.detail && pad.contains(b)) { slid = false; return; }
    press(b.dataset.k);
  });
  tel.addEventListener("keydown", function (e) {
    var k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key] || (/^\d$/.test(e.key) ? e.key : "");
    if (!k || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); press(k);
  });
  var pad = tel.querySelector(".pave"), glow = pad.querySelector(".lueur"), from = null;
  function follow(e) { var r = pad.getBoundingClientRect(); glow.style.setProperty("--x", e.clientX - r.left + "px"); glow.style.setProperty("--y", e.clientY - r.top + "px"); }
  pad.addEventListener("pointerdown", function (e) { slid = false; from = { x: e.clientX, y: e.clientY }; follow(e); pad.classList.add("touch"); });
  pad.addEventListener("pointermove", function (e) {
    if (!from) return;
    follow(e);
    if (tel.classList.contains("num")) return;
    var dx = e.clientX - from.x, dy = e.clientY - from.y, step = 44; // un pas par 44 px, comme dans l'appli
    if (Math.max(Math.abs(dx), Math.abs(dy)) < step) return;
    if (slid && mode === "full") return; // plein écran : un geste, une chaîne
    slid = true; from = { x: e.clientX, y: e.clientY };
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) { pad.addEventListener(t, function () { from = null; pad.classList.remove("touch"); }); });

  // Tant que personne n'y touche, la télécommande se montre toute seule
  var tour = [["up", 1500], ["up", 3600], ["left", 3600], ["down", 1100], ["down", 520], ["ok", 900], ["volup", 3400], ["voldown", 420], ["back", 2600], ["right", 1500], ["up", 700], ["left", 700], ["ok", 900], ["last", 3600], ["last", 3600]], step = 0, due = 0, seen = false, off = false;
  var stopper = devs.querySelector(".pause");
  stopper.addEventListener("click", function () { setTimeout(function () { off = stopper.classList.contains("off"); life(); }); });
  function life() {
    off = stopper.classList.contains("off");
    tv.style.setProperty("--vie", seen && !off && !held ? "running" : "paused");
    tel.classList.toggle("appel", anim && seen && !off && !taken && devs.classList.contains("here"));
  }
  new IntersectionObserver(function (es) {
    seen = es[es.length - 1].isIntersecting; life();
    if (seen) { fetchPic(ch + 1); due = 0; }
  }, { threshold: 0.35 }).observe(tv);
  setInterval(function () {
    life();
    if (!anim || taken || off || !seen || document.hidden || !devs.classList.contains("here") || !tv.isConnected) return;
    var now = performance.now();
    if (!due) { due = now + tour[step][1]; return; }
    if (now < due) return;
    press(tour[step][0], true);
    step = (step + 1) % tour.length; due = now + tour[step][1];
  }, 90);
})();
