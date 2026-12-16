/* ==========================================================================
   graphe.js — la page Réalisations : un graphe de notes façon Obsidian, en ASCII
   --------------------------------------------------------------------------
   Chargé seulement par realisations.html (après ascii.js et essaim.js).
   Les données (notes, liens) sont dans <script id="graphe-donnees"> : elles
   sont générées par _src/generer.py, comme le reste de la page.

   1. Le graphe : une petite simulation de forces (répulsion entre notes,
      ressorts sur les liens, gravité douce vers le centre, notes qui ne se
      chevauchent pas). La disposition est calculée D'AVANCE, d'un coup, au
      chargement (toujours la même) : le graphe est posé, rien ne dérive.
      Glisser une note relance doucement la simulation, qui se repose
      ensuite et s'arrête.
   2. Le dessin, sur un canvas (devicePixelRatio) : une trame de points qui
      suit le fond, les liens en pointillés de caractères « · » (un toutes
      les 2 cellules, une sur une quand le lien est allumé), les notes en
      glyphes mono (◉ hub, ● réalisation, ○ TP, ◇ compétence) et leurs
      libellés en mono minuscules. Les « · » et les libellés passent par
      l'atlas de glyphes commun (Ascii.atlas) ; on ne dessine qu'une image
      quand quelque chose change, dans la boucle unique (Ascii.boucle).
   3. Explorer : survol d'une note = ses liens et ses voisines s'allument,
      le reste s'estompe ; glisser le fond = se déplacer ; molette, pincement
      ou boutons − + = zoomer ; « recentrer ». L'index des notes (à gauche)
      fait la même chose au survol et au focus clavier.
   4. Entrée en scène : le cadre du graphe est une pièce de l'essaim (les
      agents le tracent) ; ensuite les notes sortent des hubs et les liens
      se tapent, en 1,5 s au plus. Clic, Échap ou Tab : tout s'affiche.
   5. Le panneau (une page Notion) : clic sur une réalisation → le graphe
      glisse et se resserre sur la gauche, la note s'ouvre à droite (clone
      de son <template>, le même contenu que sa page seule). Fermer : ×,
      Échap ou clic sur le fond. L'adresse suit (realisations.html#<slug>),
      le bouton Retour referme ou rouvre. Le focus va au titre de la note,
      puis revient à la note de l'index. Téléphone : plein écran, « ← graphe ».
   Mouvement réduit : disposition affichée d'un coup, aucune animation.
   Sans JavaScript : l'index des notes (de vrais liens) suffit.
   ========================================================================== */
(function () {
  "use strict";

  /* ==========================================================================
     RÉGLAGES
     ========================================================================== */
  var R = {
    taille: 13, interligne: 17,                          // px : libellés et liens (mono du site)
    glyphes: { hub: "◉", real: "●", tp: "○", comp: "◇" },
    tailles: { hub: 26, real: 17, tp: 13, comp: 16 },     // px des glyphes des notes
    rayons: { hub: 19, real: 8, tp: 5, comp: 7 },         // px : les liens s'arrêtent là ; zone de clic = rayon + 9 px
    charges: { hub: -620, real: -460, tp: -150, comp: -320 },   // répulsion
    longueurs: { hub: 125, tp: 78, tpReal: 120, real: 175, comp: 95 },  // longueur des ressorts
    gravite: 0.05,                                       // vers le centre (plus forte sur l'axe court)
    ticks: 420,                                          // itérations de la disposition calculée d'avance
    entree: 1450,                                        // ms : entrée en scène complète
    ouverture: 280,                                      // ms : le graphe glisse à gauche, le panneau arrive
    fondu: 90, apparition: 180,                          // ms : une note remplace l'autre dans le panneau
    zoomMin: 0.25, zoomMax: 3, cadrageMax: 1.2,
    estompe: 0.18                                        // opacité des notes hors du voisinage survolé
  };
  /* ========================================================================== */

  var doc = document, html = doc.documentElement, win = window;
  var Ascii = win.Ascii;
  var scene = doc.querySelector("[data-graphe]");
  var source = doc.getElementById("graphe-donnees");
  if (!scene || !source || !Ascii || !Ascii.boucle || !Ascii.COULEURS) { html.classList.remove("graphe-js"); return; }

  var reduit = !!Ascii.reduit;
  var C = Ascii.COULEURS;
  var EASE = "cubic-bezier(.23, 1, .32, 1)";
  var GRILLE = "#161c36";
  var mqMobile = win.matchMedia("(max-width: 819.98px)");

  var cadre = scene.querySelector(".graphe-cadre");
  var barre = scene.querySelector(".graphe-barre");
  var aide = scene.querySelector(".graphe-aide");
  var bulle = scene.querySelector(".graphe-bulle");
  var index = scene.querySelector(".graphe-index");
  var panneau = doc.getElementById("panneau");
  var porteNote = panneau ? panneau.querySelector("[data-panneau-note]") : null;
  var lienSeule = panneau ? panneau.querySelector(".panneau-seule") : null;
  var boutonComp = scene.querySelector("[data-competences]");

  var donnees;
  try { donnees = JSON.parse(source.textContent); } catch (e) { html.classList.remove("graphe-js"); return; }

  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sortie(u) { return 1 - Math.pow(1 - u, 3); }           // ease-out
  function sortieForte(u) { return 1 - Math.pow(1 - u, 5); }      // ease-out fort (interface)
  function maintenant() { return performance.now(); }

  /* ------------------------------------------------------------------
     Les notes et les liens
     ------------------------------------------------------------------ */
  var N = [], parId = {}, L = [];
  donnees.noeuds.forEach(function (d, i) {
    var n = {
      id: d.id, t: d.t, nom: d.nom, lib: d.nom.toLowerCase(), hub: d.hub || null, bulle: d.bulle || null,
      avenir: !!d.avenir, ordre: i, ouvrable: d.t === "real",
      x: 0, y: 0, vx: 0, vy: 0, fx: null, fy: null,
      actif: d.t !== "comp", vis: 1, lum: 1, cible: 1, voisins: [], liens: [],
      r: R.rayons[d.t], q: R.charges[d.t], sx: 0, sy: 0, car: 0, depuis: null, e0: 0, ed: 0
    };
    N.push(n); parId[n.id] = n;
  });
  donnees.liens.forEach(function (d) {
    var a = parId[d[0]], b = parId[d[1]];
    if (!a || !b) return;
    var l = { a: a, b: b, genre: d[2], lum: 1, cible: 1, e0: 0, ed: 0, depuis: a };
    var ta = a.t, tb = b.t;
    l.dist = d[2] === "comp" ? R.longueurs.comp
      : (ta === "tp" || tb === "tp") ? (ta === "real" || tb === "real" ? R.longueurs.tpReal : R.longueurs.tp)
      : (ta === "real" && tb === "real") ? R.longueurs.real : R.longueurs.hub;
    L.push(l);
    a.liens.push(l); b.liens.push(l);
    a.voisins.push(b); b.voisins.push(a);
  });
  // ressorts : la force et l'équilibre dépendent du nombre de liens de chaque bout (comme d3)
  function compter(n) { var k = 0; n.liens.forEach(function (l) { if (l.a.actif && l.b.actif) k++; }); return k || 1; }
  function preparerRessorts() {
    L.forEach(function (l) {
      var ca = compter(l.a), cb = compter(l.b);
      l.force = 1 / Math.min(ca, cb);
      l.biais = ca / (ca + cb);
    });
  }

  /* ------------------------------------------------------------------
     Mesures (au démarrage et au redimensionnement seulement)
     ------------------------------------------------------------------ */
  var cv = doc.createElement("canvas");
  cv.className = "graphe-toile";
  cv.setAttribute("aria-hidden", "true");
  cadre.insertBefore(cv, cadre.firstChild);
  var ctx = cv.getContext("2d");
  var W = 0, H = 0, dpr = 1, cw = 7.8, barreH = 44, aideH = 24, indexW = 0;
  var atlas = null, T = {}, gPoint = 0;

  function mesurer() {
    var w = cadre.clientWidth, h = cadre.clientHeight;
    if (!w || !h) return false;
    var change = Math.abs(w - W) > 0.5 || Math.abs(h - H) > 0.5;
    W = w; H = h;
    var d = Ascii.dpr ? Ascii.dpr() : Math.min(2, win.devicePixelRatio || 1);
    if (d !== dpr || !atlas) { dpr = d; preparerAtlas(); sprites = {}; motifPas = 0; change = true; }
    // (redimensionner un canvas l'efface : seulement si la taille change vraiment)
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    barreH = barre ? barre.offsetHeight : 44;
    aideH = aide && aide.offsetParent ? aide.offsetHeight + 10 : 12;
    indexW = !mqMobile.matches && index ? index.offsetWidth : 0;
    lireLargeurPanneau();
    return change;
  }

  // L'atlas commun (une tuile par caractère et par couleur, dessinée une fois)
  function preparerAtlas() {
    cw = (Ascii.ratioMono ? Ascii.ratioMono() : 0.6) * R.taille;
    atlas = null;
    try {
      if (typeof Ascii.atlas === "function") atlas = Ascii.atlas(R.taille, cw, R.interligne, dpr);
      else if (typeof Ascii.Atlas === "function") atlas = new Ascii.Atlas(R.taille, cw, R.interligne, dpr);
    } catch (e) { atlas = null; }
    if (atlas && (!atlas.teinte || !atlas.tuile || !atlas.poser || !Ascii.idGlyphe)) atlas = null;
    if (!atlas) return;
    ["pale", "structure", "doux", "texte", "titre", "menthe", "nuit"].forEach(function (k) { T[k] = atlas.teinte(C[k] || "#7f88b5"); });
    gPoint = Ascii.idGlyphe("·");
    // Toutes les tuiles d'un coup, avant la première image (créer une tuile entre deux
    // drawImage obligerait le navigateur à recopier tout l'atlas : voir figures.js)
    var vus = { "·": true };
    N.forEach(function (n) {
      n.g = [];
      for (var i = 0; i < n.lib.length; i++) { var c = n.lib[i]; n.g.push(c === " " ? -1 : Ascii.idGlyphe(c)); vus[c] = true; }
    });
    gAvenir = "à venir".split("").map(function (c) { vus[c] = true; return c === " " ? -1 : Ascii.idGlyphe(c); });
    Object.keys(vus).forEach(function (c) {
      if (c === " ") return;
      ["pale", "structure", "doux", "texte", "titre", "menthe"].forEach(function (k) { atlas.tuile(Ascii.idGlyphe(c), T[k]); });
    });
  }
  var gAvenir = [];

  // Les glyphes des notes (◉ ● ○ ◇), à leur taille : une petite image chacun, dessinée une fois
  var sprites = {};
  var sonde = doc.createElement("canvas").getContext("2d");
  function sprite(glyphe, taille, couleur) {
    var cle = glyphe + "|" + taille + "|" + couleur;
    var s = sprites[cle];
    if (s) return s;
    var police = Math.round(taille * dpr) + "px " + (Ascii.MONO || "monospace");
    sonde.font = police;
    var m = sonde.measureText(glyphe);
    var px = Math.ceil(taille * 1.6 * dpr);
    var c = doc.createElement("canvas");
    c.width = c.height = px;
    var x = c.getContext("2d");
    x.font = police; x.fillStyle = couleur; x.textBaseline = "alphabetic";
    var gauche = m.actualBoundingBoxLeft || 0, droite = m.actualBoundingBoxRight || m.width;
    var haut = m.actualBoundingBoxAscent || taille * dpr * 0.7, bas = m.actualBoundingBoxDescent || 0;
    // centré sur l'encre du glyphe (et non sur la ligne de texte) : ● et ◉ tombent pile sur le point
    x.fillText(glyphe, px / 2 - (droite - gauche) / 2 + gauche, px / 2 + (haut - bas) / 2);
    return (sprites[cle] = c);
  }

  /* ------------------------------------------------------------------
     1. La disposition : une simulation de forces, calculée d'avance
     ------------------------------------------------------------------ */
  var gx = R.gravite, gy = R.gravite;
  function graine(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // Boîte de chaque note (glyphe + libellé), pour qu'elles ne se chevauchent pas
  function boites() {
    N.forEach(function (n) {
      var lw = n.lib.length * cw;
      var montre = n.t !== "tp";                       // les TP n'affichent leur nom qu'au survol
      n.hw = montre ? Math.max(n.r + 8, lw / 2 + 10) : n.r + 9;
      n.haut = n.r + 6;
      n.bas = montre ? n.r + 26 + (n.avenir ? 16 : 0) : n.r + 8;
    });
  }

  function positionsDeDepart() {
    var alea = graine(20261216);
    var depart = { "h-formation": [-250, 30], "h-weecloz": [210, -10], "h-veille": [0, -175], "h-stage": [330, 205] };
    var etire = Math.sqrt(borne(gy / gx, 0.5, 2.5));
    N.forEach(function (n) {
      if (n.t === "hub") { var p = depart[n.id] || [0, 0]; n.x = p[0] * etire; n.y = p[1] / etire; }
    });
    var tps = N.filter(function (n) { return n.t === "tp"; });
    N.forEach(function (n) {
      if (n.t === "hub") return;
      if (n.t === "tp") {
        var f = parId[n.hub], i = tps.indexOf(n), a = Math.PI * (0.6 + 0.8 * i / Math.max(1, tps.length - 1));
        var rr = 100 + 30 * (i % 2);
        n.x = f.x + Math.cos(a) * rr * etire; n.y = f.y - Math.sin(a) * rr / etire;
        return;
      }
      // une réalisation (ou une compétence) : au milieu de ses voisines déjà placées, un peu décalée
      var sx = 0, sy = 0, k = 0;
      n.voisins.forEach(function (v) { if (v.t === "hub" || v.t === "real") { sx += v.x; sy += v.y; k++; } });
      var ang = alea() * Math.PI * 2;
      n.x = (k ? sx / k : 0) + Math.cos(ang) * 40; n.y = (k ? sy / k : 0) + Math.sin(ang) * 40;
    });
  }

  // Une itération (comme d3-force : forces × alpha, puis vitesses amorties)
  function tic(alpha) {
    var n = N.length, i, j, a, b, dx, dy, d2, f;
    for (i = 0; i < n; i++) {
      a = N[i];
      if (!a.actif) continue;
      for (j = i + 1; j < n; j++) {
        b = N[j];
        if (!b.actif) continue;
        dx = b.x - a.x; dy = b.y - a.y; d2 = dx * dx + dy * dy;
        if (d2 > 640000) continue;
        if (d2 < 1) { dx = 0.7 * (i - j); dy = 0.5; d2 = dx * dx + dy * dy; }
        if (d2 < 400) d2 = Math.sqrt(400 * d2);
        f = alpha / d2;
        a.vx += dx * b.q * f; a.vy += dy * b.q * f;
        b.vx -= dx * a.q * f; b.vy -= dy * a.q * f;
      }
    }
    for (i = 0; i < L.length; i++) {
      var l = L[i];
      a = l.a; b = l.b;
      if (!a.actif || !b.actif) continue;
      dx = b.x + b.vx - a.x - a.vx; dy = b.y + b.vy - a.y - a.vy;
      var d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      var k = (d - l.dist) / d * alpha * l.force;
      dx *= k; dy *= k;
      b.vx -= dx * l.biais; b.vy -= dy * l.biais;
      a.vx += dx * (1 - l.biais); a.vy += dy * (1 - l.biais);
    }
    for (i = 0; i < n; i++) {
      a = N[i];
      if (!a.actif) continue;
      var poids = a.liens.length ? 1 : 0.8;             // une note isolée (le stage) flotte un peu plus loin
      a.vx -= a.x * gx * alpha * poids; a.vy -= a.y * gy * alpha * poids;
    }
    for (i = 0; i < n; i++) {
      a = N[i];
      if (!a.actif) continue;
      if (a.fx !== null) { a.x = a.fx; a.y = a.fy; a.vx = a.vy = 0; continue; }
      a.vx *= 0.6; a.vy *= 0.6;
      a.x += a.vx; a.y += a.vy;
    }
    // aucune note sur une autre (boîtes glyphe + libellé)
    for (i = 0; i < n; i++) {
      a = N[i];
      if (!a.actif) continue;
      for (j = i + 1; j < n; j++) {
        b = N[j];
        if (!b.actif) continue;
        dx = b.x - a.x; dy = (b.y + (b.bas - b.haut) / 2) - (a.y + (a.bas - a.haut) / 2);
        var ox = a.hw + b.hw - Math.abs(dx), oy = (a.haut + a.bas + b.haut + b.bas) / 2 - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        // part du déplacement de chacune : une note tenue sous le pointeur ne bouge pas
        var ma = a.fx !== null ? 0 : b.fx !== null ? 1 : 0.5, mb = 1 - ma;
        if (ox < oy) { var px = ox * 0.5 * (dx < 0 ? -1 : 1); a.x -= px * ma * 2; b.x += px * mb * 2; }
        else { var py = oy * 0.5 * (dy < 0 ? -1 : 1); a.y -= py * ma * 2; b.y += py * mb * 2; }
      }
    }
  }

  function disposer() {
    preparerRessorts();
    var alpha = 1;
    for (var k = 0; k < R.ticks; k++) { tic(alpha); alpha += (0 - alpha) * 0.0228; }
    N.forEach(function (n) { n.vx = n.vy = 0; });
  }

  // Simulation vivante (une note glissée) : elle repart doucement puis se repose et s'arrête
  var alphaSim = 0, alphaCible = 0;
  function simuler() {
    if (alphaSim < 0.003 && alphaCible === 0) { alphaSim = 0; return false; }
    alphaSim += (alphaCible - alphaSim) * 0.05;
    tic(alphaSim);
    return true;
  }
  function rechauffer(cible) { if (reduit) return; alphaCible = cible; if (alphaSim < cible * 0.6) alphaSim = Math.max(alphaSim, cible * 0.6); reveiller(); }

  /* ------------------------------------------------------------------
     La caméra : écran = monde × k + (x, y)
     ------------------------------------------------------------------ */
  var cam = { x: 0, y: 0, k: 1 }, camAnim = null, cameraLibre = false;

  // La largeur du panneau ouvert (60 % du cadre, un peu moins sur tablette : voir graphe.css), lue
  // une fois à l'ouverture et au redimensionnement, jamais à chaque image
  var largeurPanneauLue = 0;
  function largeurPanneau() { return largeurPanneauLue || W * 0.6; }
  function lireLargeurPanneau() { largeurPanneauLue = panneau && !panneau.hidden ? panneau.offsetWidth : 0; }
  // La zone du canvas où le graphe doit tenir (sans l'index posé à gauche, ni le panneau)
  function zone() {
    var mob = mqMobile.matches;
    var z = { g: 14, d: W - 14, h: barreH + 8, b: H - aideH - 6 };
    if (!mob && ouverte) z.d = W - largeurPanneau() - 18;
    else if (!mob) z.g = indexW + 22;
    return z;
  }
  // Le k qui fait tenir ces notes dans la zone (libellés compris), puis le centrage
  function cadrage(liste) {
    var z = zone(), lw = z.d - z.g, lh = z.b - z.h;
    function etendue(k) {
      var g = Infinity, d = -Infinity, h = Infinity, b = -Infinity;
      liste.forEach(function (n) {
        // panneau ouvert : seuls la note ouverte et ses voisines gardent leur libellé (les autres sont estompées)
        var sansLib = n.t === "tp" || (ouverte && n.voisins && n !== ouverte && ouverte.voisins.indexOf(n) < 0);
        var demi = sansLib ? n.r + 4 : Math.max(n.r, n.lib.length * cw / 2 + 4);
        g = Math.min(g, n.x * k - demi); d = Math.max(d, n.x * k + demi);
        h = Math.min(h, n.y * k - n.r - 4); b = Math.max(b, n.y * k + (sansLib ? n.r + 4 : n.r + 24 + (n.avenir ? 16 : 0)));
      });
      return { g: g, d: d, h: h, b: b };
    }
    var bas = 0.15, haut = R.cadrageMax;
    for (var i = 0; i < 26; i++) {
      var m = (bas + haut) / 2, e = etendue(m);
      if (e.d - e.g <= lw && e.b - e.h <= lh) bas = m; else haut = m;
    }
    var k = bas, e2 = etendue(k);
    return { k: k, x: z.g + (lw - (e2.d - e2.g)) / 2 - e2.g, y: z.h + (lh - (e2.b - e2.h)) / 2 - e2.h };
  }
  function cadrer(anime) {
    var liste = N.filter(function (n) { return n.actif; });
    // panneau ouvert (grand écran) : les hubs et les réalisations tiennent dans les 40 % de gauche
    if (ouverte && !mqMobile.matches) liste = liste.filter(function (n) { return n.t !== "tp"; });
    if (!liste.length || !W) return;
    cameraLibre = false;
    allerA(cadrage(liste), anime ? R.ouverture : 0);
  }
  function allerA(c, duree) {
    if (!duree || reduit) { camAnim = null; cam.x = c.x; cam.y = c.y; cam.k = c.k; reveiller(); return; }
    camAnim = { t0: maintenant(), duree: duree, de: { x: cam.x, y: cam.y, k: cam.k }, a: c };
    reveiller();
  }
  function avancerCamera(t) {
    if (!camAnim) return false;
    var u = borne((t - camAnim.t0) / camAnim.duree, 0, 1), e = sortieForte(u), A = camAnim.de, B = camAnim.a;
    cam.k = A.k + (B.k - A.k) * e; cam.x = A.x + (B.x - A.x) * e; cam.y = A.y + (B.y - A.y) * e;
    if (u >= 1) { camAnim = null; return false; }
    return true;
  }
  // Zoom autour d'un point de l'écran (molette, pincement, boutons)
  function zoomerVers(k, px, py, duree) {
    k = borne(k, R.zoomMin, R.zoomMax);
    var base = camAnim ? camAnim.a : cam;
    var c = { k: k, x: px - (px - base.x) * k / base.k, y: py - (py - base.y) * k / base.k };
    cameraLibre = true;
    allerA(c, duree || 0);
  }

  /* ------------------------------------------------------------------
     État : survol (graphe ou index), note ouverte, voisinage allumé
     ------------------------------------------------------------------ */
  var survol = null, survolToile = false, ouverte = null, foyer = null;
  function majCibles() {
    foyer = survol || ouverte;
    N.forEach(function (n) { n.voisin = false; });
    if (foyer) foyer.voisins.forEach(function (v) { v.voisin = true; });
    N.forEach(function (n) {
      n.cible = !foyer || n === foyer || n.voisin ? 1 : n === ouverte ? 0.7 : R.estompe;
    });
    L.forEach(function (l) { l.cible = !foyer || l.a === foyer || l.b === foyer ? 1 : R.estompe * 0.8; });
    // l'index suit : la note survolée (dans le graphe ou l'index) y est mise en évidence
    if (index) {
      index.querySelectorAll(".est-survol").forEach(function (el) { el.classList.remove("est-survol"); });
      if (survol) index.querySelectorAll('[data-note="' + survol.id + '"]').forEach(function (el) { el.classList.add("est-survol"); });
    }
    reveiller();
  }
  function fondreLum(dt) {
    var k = reduit ? 1 : 1 - Math.exp(-dt * 16), bouge = false;
    function suivre(o) {
      var e = o.cible - o.lum;
      if (Math.abs(e) > 0.004) { o.lum += e * k; bouge = true; } else o.lum = o.cible;
    }
    N.forEach(suivre); L.forEach(suivre);
    return bouge;
  }
  function survoler(n, depuisToile) {
    if (survol === n && survolToile === depuisToile) return;
    survol = n; survolToile = !!(n && depuisToile);
    majCibles();
    majBulle();
  }

  /* ------------------------------------------------------------------
     2. Le dessin
     ------------------------------------------------------------------ */
  var motif = null, motifPas = 0;
  function trame() {
    var s = 34 * cam.k;
    while (s < 22) s *= 2;
    while (s >= 44) s /= 2;
    var p = Math.max(6, Math.round(s * dpr));
    if (p !== motifPas) {
      var c = doc.createElement("canvas"), x = c.getContext("2d"), q = Math.max(1, Math.round(dpr * 0.75));
      c.width = c.height = p;
      x.fillStyle = GRILLE;
      x.fillRect(Math.floor(p / 2), Math.floor(p / 2), q, q);
      motif = ctx.createPattern(c, "repeat");
      motifPas = p;
    }
    var ox = ((Math.round(cam.x * dpr) % p) + p) % p, oy = ((Math.round(cam.y * dpr) % p) + p) % p;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = motif;
    ctx.fillRect(-ox, -oy, cv.width, cv.height);
    ctx.restore();
  }

  // Un caractère de l'atlas, centré en (x, y) px CSS
  function car(g, teinte, x, y) {
    atlas.poser(ctx, atlas.tuile(g, teinte), Math.round(x * dpr - atlas.tw / 2), Math.round(y * dpr - atlas.th / 2));
  }
  function couleurDe(nomTeinte) { return C[nomTeinte] || C.doux; }

  // Un lien en pointillés : un « · » tous les « pas » px, des deux côtés du milieu (motif symétrique)
  function pointilles(ax, ay, bx, by, pas, teinte, alpha, prog, tete) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy);
    if (d < pas * 0.6) return;
    var n = Math.floor(d / pas), ux = dx / d, uy = dy / d, debut = (d - n * pas) / 2;
    var dernier = prog >= 1 ? n : Math.floor(n * prog);
    ctx.globalAlpha = alpha;
    if (!atlas) { ctx.fillStyle = couleurDe(teinte); }
    for (var i = 0; i <= dernier; i++) {
      var x = ax + ux * (debut + i * pas), y = ay + uy * (debut + i * pas);
      if (atlas) car(gPoint, i === dernier && tete ? T.menthe : T[teinte], x, y);
      else ctx.fillRect(Math.round(x * dpr) - dpr, Math.round(y * dpr) - dpr, 2 * dpr, 2 * dpr);
    }
  }

  // Un libellé en mono, centré sous la note, sur un fond sombre (les pointillés passent dessous)
  function libelle(glyphes, texte, x, y, teinte, alpha, nb) {
    var n = texte.length, w = n * cw, x0 = x - w / 2;
    if (nb <= 0 || alpha <= 0.01) return;
    // le fond sombre ne couvre que ce qui est déjà tapé
    ctx.globalAlpha = alpha * 0.8;
    ctx.fillStyle = C.nuit;
    ctx.fillRect(Math.round((x0 - 4) * dpr), Math.round((y - 8.5) * dpr), Math.round((Math.min(n, nb) * cw + 8) * dpr), Math.round(17 * dpr));
    ctx.globalAlpha = alpha;
    if (atlas) {
      for (var i = 0; i < Math.min(n, nb); i++) if (glyphes[i] >= 0) car(glyphes[i], T[teinte], x0 + i * cw + cw / 2, y);
    } else {
      ctx.font = Math.round(R.taille * dpr) + "px " + (Ascii.MONO || "monospace");
      ctx.fillStyle = couleurDe(teinte); ctx.textBaseline = "middle"; ctx.textAlign = "left";
      ctx.fillText(texte.slice(0, nb), x0 * dpr, y * dpr);
    }
  }

  // Le libellé est-il affiché ? (comme Obsidian : selon le zoom, toujours au survol)
  function visibiliteLibelle(n) {
    if (n === foyer || n === ouverte || (foyer && n.voisin)) return 1;
    if (n.t === "hub") return 1;
    if (n.t === "tp") return borne((cam.k - 1.3) / 0.2, 0, 1);
    return borne((cam.k - 0.42) / 0.12, 0, 1);
  }

  function priorite(n) {
    if (n === foyer) return 0;
    if (n === ouverte) return 1;
    if (foyer && n.voisin) return 2;
    return n.t === "hub" ? 3 : n.t === "real" ? 4 : n.t === "comp" ? 5 : 6;
  }
  function teintesDe(n) {
    if (n === foyer || n === ouverte) return { g: "menthe", l: "menthe" };
    if (foyer && n.voisin) return { g: "titre", l: "titre" };
    if (n.avenir) return { g: "doux", l: "doux" };
    if (n.t === "hub") return { g: "titre", l: "titre" };
    if (n.t === "real") return { g: "texte", l: "texte" };
    if (n.t === "comp") return { g: "doux", l: "doux" };
    return { g: "structure", l: "doux" };
  }

  var visible = true;
  function dessiner(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, cv.width, cv.height);
    trame();
    var k = cam.k, i, n, l;
    // positions à l'écran (pendant l'entrée : depuis le hub, vers la place calculée)
    for (i = 0; i < N.length; i++) {
      n = N[i];
      var wx = n.x, wy = n.y;
      if (entree && n.depuis) {
        var u = borne((t - entree.t0 - n.e0) / n.ed, 0, 1), e = sortie(u);
        wx = n.depuis.x + (n.x - n.depuis.x) * e; wy = n.depuis.y + (n.y - n.depuis.y) * e;
      }
      n.sx = wx * k + cam.x; n.sy = wy * k + cam.y;
    }
    // les liens
    for (i = 0; i < L.length; i++) {
      l = L[i];
      var a = l.a, b = l.b;
      if (!(a.actif || a.sortante) || !(b.actif || b.sortante)) continue;
      var prog = 1;
      if (entree) prog = borne((t - entree.t0 - l.e0) / l.ed, 0, 1);
      if (prog <= 0) continue;
      var allume = !!foyer && (a === foyer || b === foyer);
      var tp = a.t === "tp" || b.t === "tp";
      var alpha = Math.min(a.vis, b.vis) * l.lum * (allume ? 1 : tp ? 0.95 : 0.9);
      if (alpha < 0.02) continue;
      var de = l.depuis === b ? b : a, vers = de === a ? b : a;
      var dx = vers.sx - de.sx, dy = vers.sy - de.sy, d = Math.sqrt(dx * dx + dy * dy) || 1;
      var r0 = de.r + 6, r1 = vers.r + 6;
      if (d <= r0 + r1 + 2) continue;
      var ux = dx / d, uy = dy / d;
      pointilles(de.sx + ux * r0, de.sy + uy * r0, vers.sx - ux * r1, vers.sy - uy * r1,
        allume ? cw : cw * 2, allume ? "titre" : tp || l.genre === "comp" ? "pale" : "structure", alpha, prog, prog < 1);
    }
    // les notes : d'abord celles qui sont estompées, puis le voisinage allumé (dessus)
    var ordre = N.slice().sort(function (p, q) { return (p.cible - q.cible) || (p.t === "tp" ? -1 : 0) - (q.t === "tp" ? -1 : 0); });
    for (i = 0; i < ordre.length; i++) {
      n = ordre[i];
      if (!(n.actif || n.sortante)) continue;
      var vis = n.vis;
      if (entree) { var ue = borne((t - entree.t0 - n.e0) / n.ed, 0, 1); vis *= borne(ue * 1.8, 0, 1); }
      var al = vis * n.lum;
      if (al < 0.02) continue;
      var te = teintesDe(n);
      if (n.avenir) {
        // à venir : un cercle en pointillés
        ctx.globalAlpha = al;
        for (var p = 0; p < 16; p++) {
          var an = p / 16 * Math.PI * 2;
          if (atlas) car(gPoint, T[te.g], n.sx + Math.cos(an) * 18, n.sy + Math.sin(an) * 18);
        }
      } else {
        var sp = sprite(R.glyphes[n.t], R.tailles[n.t], couleurDe(te.g));
        ctx.globalAlpha = al;
        ctx.drawImage(sp, Math.round(n.sx * dpr - sp.width / 2), Math.round(n.sy * dpr - sp.height / 2));
        if (n.t === "hub" && atlas) {
          // un hub : une couronne de « · » autour du glyphe (plus gros, sans quitter l'ASCII)
          ctx.globalAlpha = al * (te.g === "menthe" ? 0.9 : 0.55);
          for (var q = 0; q < 16; q++) {
            var aq = q / 16 * Math.PI * 2;
            car(gPoint, T[te.g === "titre" ? "structure" : te.g], n.sx + Math.cos(aq) * 18, n.sy + Math.sin(aq) * 18);
          }
        }
      }
    }
    // les libellés (au-dessus des liens et des notes). Comme sur une carte : par ordre
    // d'importance (survolée, ouverte, voisines, hubs, réalisations…), chaque libellé essaie
    // quatre places (dessous, à droite, à gauche, dessus) sans couvrir une note ni un autre
    // libellé ; s'il n'y en a aucune, il n'est pas écrit (le survol le fait réapparaître).
    var poses = [], etiquettes = [];
    var limiteD = ouverte && !mqMobile.matches ? W - largeurPanneau() - 4 : W - 2;   // pas de libellé sous le panneau
    for (i = 0; i < N.length; i++) {
      n = N[i];
      n.libRect = null;
      if (!(n.actif || n.sortante) || n.vis * n.lum < 0.02) continue;
      poses.push([n.sx - n.r - 2, n.sy - n.r - 2, n.sx + n.r + 2, n.sy + n.r + 2]);   // le glyphe de la note
      var alL = n.vis * n.lum * visibiliteLibelle(n);
      if (alL >= 0.02) etiquettes.push({ n: n, a: alL, p: priorite(n) });
    }
    etiquettes.sort(function (p, q) { return p.p - q.p || p.n.ordre - q.n.ordre; });
    for (i = 0; i < etiquettes.length; i++) {
      n = etiquettes[i].n;
      var al2 = etiquettes[i].a, nb = n.lib.length, w = n.lib.length * cw, haut2 = n.avenir ? 34 : 18;
      var places = [
        [n.sx, n.sy + n.r + 14],                         // dessous (la place d'Obsidian)
        [n.sx + n.r + 10 + w / 2, n.sy],                 // à droite
        [n.sx - n.r - 10 - w / 2, n.sy],                 // à gauche
        [n.sx, n.sy - n.r - 14]                          // dessus
      ], choix = null;
      if (n.avenir) places.length = 1;
      // pendant l'entrée, les notes volent encore : chaque libellé reste dessous (pas de saut)
      if (entree) choix = { x: places[0][0], y: places[0][1], rect: [places[0][0] - w / 2 - 4, places[0][1] - 9, places[0][0] + w / 2 + 4, places[0][1] - 9 + haut2] };
      for (var c = 0; c < places.length && !choix; c++) {
        var px = places[c][0], py = places[c][1];
        var rect = [px - w / 2 - 4, py - 9, px + w / 2 + 4, py - 9 + haut2];
        if (rect[0] < 2 || rect[2] > limiteD) continue;
        var libre = true;
        for (var j = 0; j < poses.length && libre; j++) {
          var o = poses[j];
          if (rect[0] < o[2] && rect[2] > o[0] && rect[1] < o[3] && rect[3] > o[1] &&
              !(o[0] === n.sx - n.r - 2 && o[1] === n.sy - n.r - 2)) libre = false;
        }
        if (libre) choix = { x: px, y: py, rect: rect };
      }
      // la note survolée, la note ouverte et les hubs sont toujours nommés (sinon, sur
      // téléphone, « formation » disparaissait au milieu de la couronne de ses TP)
      if (!choix && (etiquettes[i].p <= 1 || n.t === "hub")) choix ={ x: places[0][0], y: places[0][1], rect: [places[0][0] - w / 2 - 4, places[0][1] - 9, places[0][0] + w / 2 + 4, places[0][1] - 9 + haut2] };
      if (!choix) continue;
      poses.push(choix.rect);
      n.libRect = choix.rect;
      if (entree) {
        var ul = borne((t - entree.t0 - n.e0) / n.ed, 0, 1);
        nb = Math.ceil(n.lib.length * borne(ul * 1.25, 0, 1));
        if (ul <= 0) continue;
      }
      libelle(n.g || [], n.lib, choix.x, choix.y, teintesDe(n).l, al2, nb);
      if (n.avenir) libelle(gAvenir, "à venir", choix.x, choix.y + 16, "doux", al2 * 0.9, nb);
    }
    ctx.globalAlpha = 1;
    placerBulle();
  }

  /* ------------------------------------------------------------------
     La boucle : une image seulement quand quelque chose change
     ------------------------------------------------------------------ */
  var enBoucle = false, pret = false;
  function image(t, dt) {
    var actif = false;
    if (entree && t - entree.t0 >= entree.duree) finirEntree();
    if (entree) actif = true;
    if (avancerCamera(t)) actif = true;
    if (avancerTransition(t)) actif = true;
    else if (!entree && alphaSim > 0 && simuler()) actif = true;
    if (fondreLum(dt || 0.016)) actif = true;
    if (visible && pret) dessiner(t);
    if (!actif) { enBoucle = false; return false; }
    return true;
  }
  function reveiller() {
    if (enBoucle) return;
    enBoucle = true;
    Ascii.boucle(image, 25);
  }

  /* ------------------------------------------------------------------
     4. Entrée en scène (après le tracé du cadre par l'essaim)
     ------------------------------------------------------------------ */
  var entree = null, saute = false, attendEssaim = false;
  function preparerEntree() {
    // ordre : les hubs, puis les réalisations (sortent de leur hub), puis les TP
    var hubs = N.filter(function (n) { return n.t === "hub"; });
    var reels = N.filter(function (n) { return n.t === "real"; });
    var tps = N.filter(function (n) { return n.t === "tp"; });
    hubs.forEach(function (n, i) { n.e0 = i * 70; n.ed = 340; n.depuis = null; });
    reels.forEach(function (n, i) { n.e0 = 280 + i * 62; n.ed = 420; n.depuis = parId[n.hub]; });
    tps.forEach(function (n, i) { n.e0 = 640 + i * 30; n.ed = 340; n.depuis = parId[n.hub]; });
    var fin = 0;
    L.forEach(function (l) {
      if (l.genre === "comp") return;
      var p = l.a.e0 <= l.b.e0 ? l.a : l.b;          // le lien se tape depuis la note apparue la première
      l.depuis = p;
      l.e0 = Math.max(l.a.e0, l.b.e0) + 110;
      l.ed = 240;
      fin = Math.max(fin, l.e0 + l.ed);
    });
    N.forEach(function (n) { if (n.actif) fin = Math.max(fin, n.e0 + n.ed); });
    return Math.min(R.entree, fin);
  }
  function lancerEntree() {
    attendEssaim = false;
    if (saute || reduit) { pret = true; reveiller(); return; }
    var duree = preparerEntree();
    entree = { t0: maintenant(), duree: duree };
    pret = true;
    reveiller();
  }
  function finirEntree() {
    if (!entree) return;
    entree = null;
    N.forEach(function (n) { n.depuis = null; });
    reveiller();
  }
  function sauter() {
    saute = true;
    if (entree) finirEntree();
  }

  /* ------------------------------------------------------------------
     3. Explorer : souris, doigt, molette, boutons
     ------------------------------------------------------------------ */
  function pointDe(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  // La note sous le pointeur (son glyphe, ou son libellé s'il est affiché)
  function noteSous(x, y) {
    var meilleure = null, dmin = Infinity;
    for (var i = 0; i < N.length; i++) {
      var n = N[i];
      if (!n.actif || n.vis < 0.5) continue;
      var dx = x - n.sx, dy = y - n.sy, d = Math.sqrt(dx * dx + dy * dy), r = n.r + 9;
      if (d < r && d < dmin) { dmin = d; meilleure = n; continue; }
      var lr = n.libRect;
      if (lr && x >= lr[0] && x <= lr[2] && y >= lr[1] && y <= lr[3] && d < dmin) { dmin = d; meilleure = n; }
    }
    return meilleure;
  }
  function versMonde(x, y) { return { x: (x - cam.x) / cam.k, y: (y - cam.y) / cam.k }; }

  var pointeurs = {}, nbPointeurs = 0, geste = null;
  cv.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    sauter();
    var p = pointDe(e);
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* déjà relâché */ }
    if (!pointeurs[e.pointerId]) nbPointeurs++;
    pointeurs[e.pointerId] = p;
    if (nbPointeurs === 2) {
      // deux doigts : pincement (zoom) ; une note saisie est relâchée
      if (geste && geste.note) lacher(geste.note);
      var ids = Object.keys(pointeurs), a = pointeurs[ids[0]], b = pointeurs[ids[1]];
      geste = { type: "pince", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, k0: cam.k, m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, c0: { x: cam.x, y: cam.y } };
      return;
    }
    if (nbPointeurs > 2) return;
    var n = noteSous(p.x, p.y);
    camAnim = null;
    geste = { type: n ? "note" : "fond", note: n, x0: p.x, y0: p.y, cx: cam.x, cy: cam.y, bouge: false, tactile: e.pointerType !== "mouse" };
    if (n) { var m = versMonde(p.x, p.y); geste.ox = n.x - m.x; geste.oy = n.y - m.y; }
  });
  cv.addEventListener("pointermove", function (e) {
    var p = pointDe(e);
    if (pointeurs[e.pointerId]) pointeurs[e.pointerId] = p;
    if (!geste) {
      if (e.pointerType === "mouse") {
        var n = noteSous(p.x, p.y);
        survoler(n, true);
        cv.classList.toggle("sur-lien", !!(n && n.ouvrable));
        cv.classList.toggle("sur-note", !!(n && !n.ouvrable));
      }
      return;
    }
    if (geste.type === "pince") {
      var ids = Object.keys(pointeurs);
      if (ids.length < 2) return;
      var a = pointeurs[ids[0]], b = pointeurs[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y) || 1, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      var k = borne(geste.k0 * d / geste.d0, R.zoomMin, R.zoomMax);
      cam.k = k;
      cam.x = m.x - (geste.m0.x - geste.c0.x) * k / geste.k0;
      cam.y = m.y - (geste.m0.y - geste.c0.y) * k / geste.k0;
      cameraLibre = true;
      reveiller();
      return;
    }
    var dx = p.x - geste.x0, dy = p.y - geste.y0;
    if (!geste.bouge && dx * dx + dy * dy > 16) {
      geste.bouge = true;
      cv.classList.add("saisie");
      if (geste.note) { survoler(geste.note, false); bulle.hidden = true; rechauffer(0.28); }
    }
    if (!geste.bouge) return;
    if (geste.note) {
      var w = versMonde(p.x, p.y);
      geste.note.fx = w.x + geste.ox; geste.note.fy = w.y + geste.oy;
      if (reduit || alphaSim === 0) { geste.note.x = geste.note.fx; geste.note.y = geste.note.fy; }
      reveiller();
    } else {
      cam.x = geste.cx + dx; cam.y = geste.cy + dy;
      cameraLibre = true;
      reveiller();
    }
  });
  function lacher(n) {
    n.fx = n.fy = null;
    if (!reduit) { alphaCible = 0; reveiller(); }
  }
  function finGeste(e, annule) {
    if (pointeurs[e.pointerId]) { delete pointeurs[e.pointerId]; nbPointeurs--; }
    var g = geste;
    if (!g) return;
    if (g.type === "pince") { if (nbPointeurs === 0) geste = null; return; }
    geste = null;
    cv.classList.remove("saisie");
    if (g.note && g.bouge) { lacher(g.note); survoler(e.pointerType === "mouse" ? g.note : null, e.pointerType === "mouse"); return; }
    if (annule || g.bouge) return;
    // un clic (ou un toucher) sans déplacement
    if (g.note) {
      if (g.note.ouvrable) { ouvrir(g.note.id, { anime: true }); return; }
      if (g.tactile) survoler(survol === g.note ? null : g.note, true);   // au doigt : montrer le voisinage et la bulle
    } else {
      if (g.tactile && survol) survoler(null, false);
      if (ouverte) fermer({ anime: true });
    }
  }
  cv.addEventListener("pointerup", function (e) { finGeste(e, false); });
  cv.addEventListener("pointercancel", function (e) { finGeste(e, true); });
  cv.addEventListener("pointerleave", function (e) {
    if (e.pointerType === "mouse" && !geste) { survoler(null, false); cv.classList.remove("sur-lien", "sur-note"); }
  });
  // Au doigt : un glissement vertical sur le fond fait défiler la page (touch-action: pan-y) ;
  // toucher une note la saisit, deux doigts pincent : là, la page ne doit pas défiler.
  cv.addEventListener("touchstart", function (e) {
    if (e.touches.length > 1) { e.preventDefault(); return; }
    var r = cv.getBoundingClientRect(), t0 = e.touches[0];
    if (noteSous(t0.clientX - r.left, t0.clientY - r.top)) e.preventDefault();
  }, { passive: false });
  cv.addEventListener("wheel", function (e) {
    e.preventDefault();
    sauter();
    var p = pointDe(e), f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018) * (e.deltaMode === 1 ? 16 : 1));
    zoomerVers((camAnim ? camAnim.a.k : cam.k) * f, p.x, p.y, 0);
  }, { passive: false });

  // Boutons − + recentrer
  scene.querySelectorAll("[data-zoom]").forEach(function (b) {
    b.addEventListener("click", function () {
      var z = zone(), f = b.getAttribute("data-zoom") === "1" ? 1.4 : 1 / 1.4;
      zoomerVers((camAnim ? camAnim.a.k : cam.k) * f, (z.g + z.d) / 2, (z.h + z.b) / 2, 220);
    });
  });
  var boutonCentre = scene.querySelector("[data-recentrer]");
  if (boutonCentre) boutonCentre.addEventListener("click", function () { cadrer(true); });

  /* ---------- L'index : survol et focus allument la note dans le graphe ---------- */
  function noteDeLIndex(el) {
    var c = el && el.closest ? el.closest("[data-note]") : null;
    return c && index.contains(c) ? parId[c.getAttribute("data-note")] || null : null;
  }
  if (index) {
    index.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") survoler(noteDeLIndex(e.target), false); });
    index.addEventListener("pointerleave", function () { if (!index.contains(doc.activeElement)) survoler(null, false); });
    index.addEventListener("focusin", function (e) { survoler(noteDeLIndex(e.target), false); });
    index.addEventListener("focusout", function (e) { if (!index.contains(e.relatedTarget)) survoler(null, false); });
    index.addEventListener("click", function (e) {
      var a = e.target.closest("a.ix-note");
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      ouvrir(a.getAttribute("data-note"), { anime: true });
    });
  }

  /* ---------- L'info-bulle (le texte de la note survolée dans le graphe) ---------- */
  var bulleDe = null;
  function majBulle() {
    var n = survolToile && survol && survol.bulle && !(geste && geste.bouge) ? survol : null;
    if (n === bulleDe) return;
    bulleDe = n;
    if (!n) { bulle.hidden = true; return; }
    bulle.textContent = "";
    n.bulle.forEach(function (ligne, i) {
      var el = doc.createElement(i === 0 && n.bulle.length > 1 ? "b" : "span");
      el.textContent = ligne;
      bulle.appendChild(el);
    });
    bulle.hidden = false;
    bulle.__l = bulle.offsetWidth; bulle.__h = bulle.offsetHeight;
    placerBulle();
  }
  function placerBulle() {
    if (!bulleDe || bulle.hidden) return;
    var n = bulleDe, x = n.sx + 16, y = n.sy + n.r + 30;
    if (x + bulle.__l > W - 8) x = n.sx - bulle.__l - 16;
    if (y + bulle.__h > H - 8) y = n.sy - n.r - bulle.__h - 10;
    bulle.style.transform = "translate(" + Math.round(Math.max(8, x)) + "px," + Math.round(Math.max(barreH, y)) + "px)";
  }

  /* ------------------------------------------------------------------
     Les compétences (bascule) : 6 notes-étiquettes reliées aux
     réalisations qui les prouvent. La nouvelle disposition est calculée
     d'un coup, puis les notes y glissent (600 ms) ; mouvement réduit : d'un coup.
     ------------------------------------------------------------------ */
  var transition = null;
  function avancerTransition(t) {
    if (!transition) return false;
    var u = borne((t - transition.t0) / transition.duree, 0, 1), e = sortie(u);
    transition.liste.forEach(function (o) {
      o.n.x = o.x0 + (o.x1 - o.x0) * e; o.n.y = o.y0 + (o.y1 - o.y0) * e;
      o.n.vis = o.v0 + (o.v1 - o.v0) * e;
    });
    if (u >= 1) {
      transition.liste.forEach(function (o) { if (o.v1 === 0) { o.n.actif = false; o.n.sortante = false; } });
      transition = null;
      return false;
    }
    return true;
  }
  function basculerCompetences(oui) {
    var comps = N.filter(function (n) { return n.t === "comp"; });
    var avant = N.map(function (n) { return { n: n, x0: n.x, y0: n.y, v0: n.actif ? n.vis : 0 }; });
    comps.forEach(function (c) {
      if (oui && !c.actif) {
        // départ : au milieu des réalisations qu'elle relie, poussée vers l'extérieur
        var sx = 0, sy = 0;
        c.voisins.forEach(function (v) { sx += v.x; sy += v.y; });
        sx /= c.voisins.length || 1; sy /= c.voisins.length || 1;
        var d = Math.hypot(sx, sy) || 1;
        c.x = sx + sx / d * 70; c.y = sy + sy / d * 70;
        avant[N.indexOf(c)].x0 = sx; avant[N.indexOf(c)].y0 = sy;
      }
      c.actif = oui;
    });
    // la disposition d'arrivée, calculée d'un coup à partir de l'actuelle
    preparerRessorts();
    var alpha = 0.7;
    for (var i = 0; i < 260; i++) { tic(alpha); alpha += (0 - alpha) * 0.03; }
    N.forEach(function (n) { n.vx = n.vy = 0; });
    var liste = avant.map(function (o) {
      var n = o.n, sortante = n.t === "comp" && !oui;
      if (sortante) { n.actif = true; n.sortante = true; }
      return { n: n, x0: o.x0, y0: o.y0, x1: sortante ? o.x0 : n.x, y1: sortante ? o.y0 : n.y, v0: o.v0, v1: n.t === "comp" ? (oui ? 1 : 0) : 1 };
    });
    // la caméra cadre la disposition d'arrivée
    var cibles = liste.filter(function (o) { return o.v1 > 0; }).map(function (o) { return { x: o.x1, y: o.y1, r: o.n.r, t: o.n.t, lib: o.n.lib, avenir: o.n.avenir }; });
    if (ouverte && !mqMobile.matches) cibles = cibles.filter(function (c) { return c.t !== "tp"; });
    scene.classList.toggle("avec-competences", oui);
    if (reduit) {
      liste.forEach(function (o) { o.n.x = o.x1; o.n.y = o.y1; o.n.vis = o.v1; if (o.v1 === 0) { o.n.actif = false; o.n.sortante = false; } });
      allerA(cadrage(cibles), 0);
      majCibles();
      return;
    }
    liste.forEach(function (o) { o.n.x = o.x0; o.n.y = o.y0; o.n.vis = o.v0; });
    transition = { t0: maintenant(), duree: 600, liste: liste };
    allerA(cadrage(cibles), 600);
    majCibles();
  }
  if (boutonComp) boutonComp.addEventListener("click", function () {
    var oui = boutonComp.getAttribute("aria-pressed") !== "true";
    boutonComp.setAttribute("aria-pressed", oui ? "true" : "false");
    sauter();
    basculerCompetences(oui);
  });

  /* ------------------------------------------------------------------
     5. Le panneau (page Notion) et l'adresse (#slug)
     ------------------------------------------------------------------ */
  var notes = {};                                      // une note clonée une fois, réutilisée ensuite
  // dernière façon d'agir (clavier ou pointeur) : le repère de focus du titre n'est montré qu'au clavier
  var modalite = "pointeur";
  win.addEventListener("keydown", function (e) { if (e.key !== "Escape") modalite = "clavier"; }, true);
  win.addEventListener("pointerdown", function () { modalite = "pointeur"; }, true);
  var ouverteSlug = null, animPanneau = null, jeton = 0;
  function estSlug(s) { return !!(s && parId[s] && parId[s].ouvrable && doc.getElementById("note-" + s)); }
  function slugDuHash() {
    var h = "";
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = location.hash.slice(1); }
    return estSlug(h) ? h : h === "" ? "" : null;      // null : une autre ancre (« aller au contenu »…), on n'y touche pas
  }
  function cloner(slug) {
    if (notes[slug]) return notes[slug];
    var tpl = doc.getElementById("note-" + slug);
    if (!tpl || !tpl.content) return null;
    var art = tpl.content.firstElementChild.cloneNode(true);
    return (notes[slug] = art);
  }
  // Le schéma de production (figure ASCII) : dessiné et animé par figures.js, comme sur la page seule
  function activerFigures(art) {
    if (!Ascii.Figure) return;
    art.querySelectorAll("[data-figure]").forEach(function (el) {
      if (el.figure) return;
      try { el.figure = new Ascii.Figure(el); } catch (e) { el.classList.remove("vivante"); }
    });
  }
  function modalMobile(oui) {
    // téléphone : le panneau couvre l'écran, le reste de la page devient inerte
    var autres = [doc.querySelector(".nav"), doc.querySelector(".page-tete"), cadre, index, doc.querySelector(".pied"), doc.querySelector(".saut")];
    autres.forEach(function (el) { if (!el) return; if (oui) el.setAttribute("inert", ""); else el.removeAttribute("inert"); });
    html.classList.toggle("panneau-plein", oui);
  }
  function majIndex() {
    if (!index) return;
    index.querySelectorAll("a.ix-note").forEach(function (a) {
      if (a.getAttribute("data-note") === ouverteSlug) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  function titre() { return porteNote.querySelector(".note-titre"); }

  function poserNote(slug, anime, focus, clavier) {
    var art = cloner(slug), ancienne = porteNote.firstElementChild, mon = ++jeton;
    if (!art) return;
    function inserer() {
      if (mon !== jeton) return;
      if (ancienne && ancienne !== art && ancienne.parentNode) porteNote.removeChild(ancienne);
      if (art.parentNode !== porteNote) porteNote.appendChild(art);
      panneau.scrollTop = 0;
      activerFigures(art);
      if (anime && !reduit) art.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: R.apparition, easing: EASE });
      if (focus) { var h = titre(); if (h) { h.classList.toggle("sans-repere", !clavier); h.focus({ preventScroll: true }); } }
    }
    if (ancienne && ancienne !== art && anime && !reduit) {
      var a = ancienne.animate([{ opacity: 1 }, { opacity: 0 }], { duration: R.fondu, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" });
      a.onfinish = function () { inserer(); try { a.cancel(); } catch (e) { /* rien */ } };
    } else inserer();
  }

  function ouvrir(slug, o) {
    o = o || {};
    if (!estSlug(slug)) return;
    if (o.histoire !== false && slugDuHash() !== slug) history.pushState(null, "", "#" + slug);
    if (ouverteSlug === slug) { if (o.focus !== false) { var h = titre(); if (h) h.focus({ preventScroll: true }); } return; }
    var etaitOuvert = !!ouverteSlug, anime = !!o.anime && !reduit;
    ouverteSlug = slug; ouverte = parId[slug];
    if (lienSeule) lienSeule.href = "realisations/" + slug + ".html";
    if (!etaitOuvert) {
      if (animPanneau) { animPanneau.cancel(); animPanneau = null; }
      panneau.hidden = false;
      scene.classList.add("est-ouvert");
      lireLargeurPanneau();
      if (mqMobile.matches) modalMobile(true);
      if (anime) {
        animPanneau = panneau.animate(
          [{ opacity: 0, transform: mqMobile.matches ? "translateY(20px)" : "translateX(36px)" }, { opacity: 1, transform: "none" }],
          { duration: R.ouverture - 20, easing: EASE });
        animPanneau.onfinish = function () { animPanneau = null; };
      }
      poserNote(slug, false, o.focus !== false, modalite === "clavier");
    } else {
      poserNote(slug, anime, o.focus !== false, modalite === "clavier");
    }
    majIndex();
    majCibles();
    cadrer(anime);
  }

  function fermer(o) {
    o = o || {};
    if (!ouverteSlug) return;
    if (o.histoire !== false && location.hash) history.pushState(null, "", location.pathname + location.search);
    var slug = ouverteSlug, anime = !!o.anime && !reduit;
    ouverteSlug = null; ouverte = null;
    jeton++;
    scene.classList.remove("est-ouvert");
    modalMobile(false);
    if (animPanneau) { animPanneau.cancel(); animPanneau = null; }
    if (anime) {
      animPanneau = panneau.animate(
        [{ opacity: 1, transform: "none" }, { opacity: 0, transform: mqMobile.matches ? "translateY(20px)" : "translateX(28px)" }],
        { duration: 180, easing: "cubic-bezier(.4, 0, 1, 1)" });
      animPanneau.onfinish = function () { animPanneau = null; if (!ouverteSlug) panneau.hidden = true; };
    } else panneau.hidden = true;
    majIndex();
    majCibles();
    cadrer(anime);
    if (o.focus !== false && index) {
      // le focus revient à la note dans l'index (la première, la seule visible sans ouvrir les TP)
      var lien = index.querySelector('a.ix-note[data-note="' + slug + '"]');
      if (lien) lien.focus({ preventScroll: true });
    }
  }

  function synchroniser() {
    var s = slugDuHash();
    if (s === null) return;
    if (s) ouvrir(s, { anime: true, histoire: false });
    else fermer({ anime: true, histoire: false });
  }

  if (panneau && porteNote) {
    win.addEventListener("popstate", synchroniser);
    win.addEventListener("hashchange", synchroniser);
    panneau.addEventListener("click", function (e) {
      if (e.target.closest("[data-fermer]")) { fermer({ anime: true }); return; }
      // ancres internes à la note (« 2 documents, rubrique 08 ») : on défile dans le panneau
      var a = e.target.closest('a[href^="#n-"]');
      if (!a) return;
      var cible = panneau.querySelector(a.getAttribute("href"));
      if (!cible) return;
      e.preventDefault();
      var haut = panneau.querySelector(".panneau-barre"), decale = haut ? haut.offsetHeight + 8 : 8;
      panneau.scrollTo({ top: cible.getBoundingClientRect().top - panneau.getBoundingClientRect().top + panneau.scrollTop - decale, behavior: reduit ? "auto" : "smooth" });
      var h = cible.querySelector("h3");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && ouverteSlug && !e.defaultPrevented) fermer({ anime: true });
    });
    mqMobile.addEventListener && mqMobile.addEventListener("change", function () { if (ouverteSlug) modalMobile(mqMobile.matches); });
  }

  /* ------------------------------------------------------------------
     Démarrage
     ------------------------------------------------------------------ */
  function demarrer() {
    mesurer();
    // la gravité suit la forme de la zone : un graphe large sur grand écran, haut sur téléphone
    var z = zone(), forme = borne((z.d - z.g) / Math.max(1, z.b - z.h), 0.45, 2.6);
    var e = forme < 1 ? 0.9 : 0.3;                    // téléphone (zone haute) : le graphe se dresse franchement
    gx = R.gravite / Math.pow(forme, e); gy = R.gravite * Math.pow(forme, e);
    boites();
    positionsDeDepart();
    disposer();
    var s = panneau && porteNote ? slugDuHash() : null;
    if (s) ouvrir(s, { anime: false, histoire: false, focus: true });   // lien profond : la note est déjà ouverte
    cadrer(false);
    majCibles();

    // Entrée en scène : quand l'essaim a tracé le cadre (pièce « bloc »), les notes sortent des hubs
    var essaim = html.classList.contains("essaim") && !reduit && cadre.hasAttribute("data-piece");
    if (!essaim || cadre.getAttribute("data-etat") === "fait") lancerEntree();
    else {
      attendEssaim = true;
      var mo = new MutationObserver(function () {
        if (cadre.getAttribute("data-etat") === "fait") { mo.disconnect(); lancerEntree(); }
      });
      mo.observe(cadre, { attributes: true, attributeFilter: ["data-etat"] });
      // filet de sécurité : le cadre apparaît toujours (repli de l'essaim à 5 s)
      setTimeout(function () { if (attendEssaim) { mo.disconnect(); lancerEntree(); } }, 7000);
    }
    // Clic, Échap, Tab : tout s'affiche tout de suite (comme l'essaim)
    win.addEventListener("keydown", function (e) { if (e.key === "Escape" || e.key === "Tab") sauter(); }, true);
    win.addEventListener("pointerdown", sauter, true);

    if (win.ResizeObserver) new ResizeObserver(function () {
      if (mesurer() && (!cameraLibre || !pret)) cadrer(false);
      reveiller();
    }).observe(cadre);
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) reveiller(); }).observe(cadre);
    reveiller();
  }

  try { demarrer(); }
  catch (err) {
    // le graphe n'a pas pu démarrer : l'index des notes (de vrais liens) reste, en liste
    html.classList.remove("graphe-js");
    setTimeout(function () { throw err; });
    return;
  }

  // Pour les tests (console) : l'état du graphe
  win.__graphe = {
    reglages: R, noeuds: N, liens: L, camera: cam,
    etat: function () { return { ouverte: ouverteSlug, survol: survol && survol.id, entree: !!entree, attendEssaim: attendEssaim, sim: alphaSim, k: cam.k, enBoucle: enBoucle }; },
    ouvrir: function (s) { ouvrir(s, { anime: true }); }, fermer: function () { fermer({ anime: true }); },
    atlas: function () { return !!atlas; }
  };
})();
