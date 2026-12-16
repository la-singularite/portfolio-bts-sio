/* ==========================================================================
   ascii.js — le socle commun à toutes les pages
   --------------------------------------------------------------------------
   1. Ascii.boucle : LA boucle d'animation du site. Un seul
      requestAnimationFrame pour tout : l'essaim, le champ du hero, les
      figures, les compteurs, la barre de navigation s'y « abonnent ».
      Quand plus personne n'a rien à animer, elle s'arrête toute seule.
   2. Ascii.Atlas : chaque caractère, dans chaque couleur, est dessiné UNE
      seule fois dans une petite image (l'atlas). Ensuite on le recopie avec
      drawImage, ce qui est beaucoup plus rapide que fillText.
   3. Le champ du hero : tout le fond est rempli de caractères (des lignes
      de niveau - \ | / qui dérivent lentement). Rien ne suit le curseur :
      ce sont les caractères qui réagissent à son passage (ils changent de
      glyphe, s'éclairent, puis retombent en laissant un sillage), comme
      au passage des agents et des ondes de leur frappe.
   4. L'enseigne : le nom du pied de page, converti en caractères à partir
      de la vraie police (on dessine le texte, puis chaque case devient un
      caractère plus ou moins dense).
   Ce fichier est chargé en premier (defer) : figures.js, page.js et
   essaim.js utilisent l'objet global « Ascii » qu'il crée.
   ========================================================================== */
(function () {
  "use strict";

  var doc = document;
  var html = doc.documentElement;
  var reduit = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var css = getComputedStyle(html);
  function variable(nom, defaut) { return (css.getPropertyValue(nom) || "").trim() || defaut; }

  var Ascii = window.Ascii = {
    reduit: reduit,                                  // l'utilisateur demande moins d'animations
    essaim: html.classList.contains("essaim"),       // l'essaim va construire la page
    MONO: variable("--f-mono", "ui-monospace, Menlo, Consolas, monospace"),
    COULEURS: {
      nuit: variable("--nuit", "#04060c"),
      titre: variable("--titre", "#b4bcf2"),
      texte: variable("--texte", "#c4c9ea"),
      doux: variable("--doux", "#7f88b5"),
      pale: variable("--pale", "#454c75"),
      trait: variable("--trait", "#2f3860"),
      structure: variable("--structure", "#56609a"),
      menthe: variable("--menthe", "#8fd9c3")
    },
    // Les 4 agents : leur nom et leur couleur (indigo, menthe, puis deux tons
    // désaturés du même univers). Le numéro sert de « teinte » au champ et aux figures.
    AGENTS: [
      { nom: "docs",   couleur: "#b4bcf2" },
      { nom: "git",    couleur: "#8fd9c3" },
      { nom: "ascii",  couleur: "#c6b3f0" },
      { nom: "deploy", couleur: "#8ec8ec" }
    ]
  };

  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lisse(a, b, x) { var t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  Ascii.borne = borne;
  Ascii.lisse = lisse;

  /* ------------------------------------------------------------------
     1. La boucle unique
     Un abonné est une fonction (t, dt) : t = horodatage de l'image (ms),
     dt = temps écoulé depuis l'image précédente (s, plafonné à 50 ms).
     Elle renvoie false quand elle n'a plus besoin d'être appelée.
     « ordre » : plus petit = appelé en premier (l'essaim lit la page et
     déplace les agents AVANT que le champ et les figures ne dessinent).
     ------------------------------------------------------------------ */
  var abonnes = [];
  var idImage = 0, precedent = 0;

  function image(t) {
    idImage = 0;
    var dt = precedent ? Math.min(0.05, Math.max(0, (t - precedent) / 1000)) : 1 / 60;
    precedent = t;
    var liste = abonnes.slice();
    for (var i = 0; i < liste.length; i++) {
      var garder;
      try { garder = liste[i].fn(t, dt); }
      catch (err) {
        garder = false;
        // Un abonné en erreur est retiré, les autres continuent ; l'erreur reste visible en console.
        setTimeout(function () { throw err; });
      }
      if (garder === false) Ascii.arreter(liste[i].fn);
    }
    if (abonnes.length) { if (!idImage) idImage = requestAnimationFrame(image); }
    else precedent = 0;
  }

  Ascii.boucle = function (fn, ordre) {
    for (var i = 0; i < abonnes.length; i++) if (abonnes[i].fn === fn) return;
    abonnes.push({ fn: fn, ordre: ordre || 0 });
    abonnes.sort(function (a, b) { return a.ordre - b.ordre; });
    if (!idImage) idImage = requestAnimationFrame(image);
  };
  Ascii.arreter = function (fn) {
    for (var i = abonnes.length - 1; i >= 0; i--) if (abonnes[i].fn === fn) abonnes.splice(i, 1);
  };
  Ascii.abonnes = function () { return abonnes.length; };   // pour les tests

  /* ------------------------------------------------------------------
     2. L'atlas de glyphes
     Chaque caractère reçoit un numéro (idGlyphe), chaque couleur aussi
     (teinte). Une tuile = un caractère dans une couleur, dessinée une fois
     à la bonne résolution. Les blocs ░▒▓█ ne passent pas par l'atlas : ce
     sont des rectangles (nets, sans dépendre de la police de Windows).
     ------------------------------------------------------------------ */
  var NUM = {}, CARS = [];
  function idGlyphe(c) {
    var n = NUM[c];
    if (n === undefined) { n = NUM[c] = CARS.length; CARS.push(c); }
    return n;
  }
  var BLOCS = { "█": 1, "▓": 0.62, "▒": 0.38, "░": 0.17 };
  Ascii.idGlyphe = idGlyphe;
  Ascii.BLOCS = BLOCS;
  Ascii.caractere = function (g) { return CARS[g]; };

  var MAX_TEINTES = 32;

  function Atlas(taille, cw, lh, dpr) {
    this.dpr = dpr;
    this.tw = Math.ceil(cw * dpr) + 1;               // +1 : les traits ─ se touchent d'une case à l'autre
    this.th = Math.ceil(lh * dpr);
    this.cv = doc.createElement("canvas");
    this.cv.width = 1024; this.cv.height = 1024;
    this.ctx = this.cv.getContext("2d");
    this.police = (Math.round(taille * dpr * 100) / 100) + "px " + Ascii.MONO;
    this.colonnes = Math.max(1, Math.floor(1024 / this.tw));
    this.index = new Int32Array(512 * MAX_TEINTES).fill(-1);   // (glyphe, teinte) → n° de tuile
    this.sx = new Int16Array(4096);
    this.sy = new Int16Array(4096);
    this.n = 0;
    this.teintes = [];
  }
  // Numéro d'une couleur dans cet atlas (appelé à la préparation, jamais par case et par image)
  Atlas.prototype.teinte = function (couleur) {
    var i = this.teintes.indexOf(couleur);
    if (i < 0) { i = this.teintes.length; this.teintes.push(couleur); }
    return i;
  };
  // Numéro de la tuile (glyphe g, teinte te) ; elle est dessinée à la première demande
  Atlas.prototype.tuile = function (g, te) {
    var k = g * MAX_TEINTES + te, n = this.index[k];
    if (n >= 0) return n;
    n = this.n++;
    if (n >= 4096) { n = 0; }                        // atlas plein (n'arrive pas en pratique)
    var x = (n % this.colonnes) * this.tw, y = Math.floor(n / this.colonnes) * this.th;
    var c = this.ctx;
    c.clearRect(x, y, this.tw, this.th);
    // Le glyphe est coupé au bord de sa tuile : un accent (É, à) ou une descente (g, j) qui
    // dépasse ne doit pas déborder dans la tuile voisine (sinon de petites marques apparaissent
    // sous d'autres caractères).
    c.save();
    c.beginPath(); c.rect(x, y, this.tw, this.th); c.clip();
    c.fillStyle = this.teintes[te];
    c.font = this.police;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(CARS[g], x + this.tw / 2, y + this.th / 2 + this.dpr * 0.5);
    c.restore();
    this.sx[n] = x; this.sy[n] = y;
    this.index[k] = n;
    return n;
  };
  // Copie la tuile n à la position (dx, dy) en pixels de l'écran (déjà × dpr)
  Atlas.prototype.poser = function (ctx, n, dx, dy) {
    ctx.drawImage(this.cv, this.sx[n], this.sy[n], this.tw, this.th, dx, dy, this.tw, this.th);
  };

  // Un atlas par taille de police (les figures de même taille le partagent)
  var atlas = {};
  Ascii.Atlas = Atlas;                               // la classe (un atlas à soi : le champ du hero, le graphe)
  Ascii.atlas = function (taille, cw, lh, dpr) {
    var cle = taille + "|" + lh + "|" + dpr;
    return atlas[cle] || (atlas[cle] = new Atlas(taille, cw, lh, dpr));
  };

  // Largeur d'un caractère mono, en fraction de la taille de police (mesurée sur un canvas : aucune lecture de mise en page)
  var sondeCtx = doc.createElement("canvas").getContext("2d");
  Ascii.ratioMono = function (famille) {
    sondeCtx.font = "100px " + (famille || Ascii.MONO);
    return (sondeCtx.measureText("MMMMMMMMMM").width / 1000) || 0.6;
  };

  Ascii.dpr = function () { return Math.min(2, window.devicePixelRatio || 1); };

  /* ------------------------------------------------------------------
     3. Le champ du hero
     Tout le fond du hero est rempli de caractères. Chaque case reçoit une
     valeur (une somme de sinus qui dérivent lentement) ; là où cette
     valeur passe d'une « bande » à la suivante, une ligne de niveau est
     écrite avec le caractère qui suit sa direction : - \ | /. Entre les
     lignes, une trame de points très discrète.
     Rien ne suit le curseur (ni forme, ni rond, ni lentille) : chaque case
     a une ÉNERGIE. La souris en dépose le long de son trajet, et seulement
     quand elle bouge (un doigt : une petite salve au toucher). Les agents
     et les ondes de leur frappe en déposent aussi, dans leur couleur.
     Une case chargée change de glyphe et s'éclaire (menthe pour les plus
     proches du trajet), puis retombe en ~0,8 s : le trajet laisse un
     sillage qui s'éteint.
     Derrière le titre, le chapeau et le bouton, le champ reste sombre et
     calme (masque), réactions comprises.
     Coût : à chaque image, on calcule le caractère, la couleur et
     l'opacité de chaque case, mais on ne REDESSINE que les cases qui ont
     changé depuis l'image précédente (jamais tout l'écran).
     Mouvement réduit : une seule image, immobile, aucune réaction.
     ------------------------------------------------------------------ */
  var CHAOS = "#*+=%&$01<>{}[]/\\|~^?;";            // glyphes d'une case chargée
  var TRAITS = ["-", "\\", "|", "/"];                // orientation d'une ligne de niveau
  var BANDES = 3.2;                                  // nombre de lignes de niveau par unité de valeur
  var DECROIT = 0.33;                                // s : constante de temps de l'énergie (visible ~0,9 s)
  var NA = 32;                                       // niveaux d'opacité (une case ne change que si son niveau change)
  var INTRO = 1.0;                                   // s : balayage d'apparition, du haut vers le bas

  function Champ(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.hero = canvas.parentElement;
    this.agents = [];                                 // { x, y, teinte } en coordonnées de la page (donnés par essaim.js)
    this.precAgents = [];                             // position précédente de chaque agent (sillage)
    this.ondes = [];                                  // ondes de frappe { x, y, t0, teinte }
    this.ptr = { x: 0, y: 0, px: 0, py: 0, dedans: false, doigt: false };
    this.salves = [];                                 // touchers (écran tactile) à déposer à la prochaine image
    this.temps = reduit ? 31 : 6 + Math.random() * 30;   // instant de la dérive (s)
    this.intro = Ascii.essaim && !reduit ? 0 : 1;     // 0 → 1 : balayage d'apparition
    this.visible = true;
    this.pret = false;
    this.image = this.image.bind(this);

    var self = this;
    this.dimensionner();
    var lp = this.L, hp = this.H;
    if (window.ResizeObserver) new ResizeObserver(function () {
      var l = self.hero.clientWidth, h = self.hero.clientHeight;
      if (Math.abs(l - lp) < 1 && Math.abs(h - hp) < 1) return;
      lp = l; hp = h;
      self.dimensionner();
      if (reduit) self.dessiner(0);
    }).observe(this.hero);

    if (reduit) { this.dessiner(0); return; }        // une seule image, immobile

    var hero = this.hero, p = this.ptr;
    function position(e) { return { x: e.pageX - self.ox, y: e.pageY - self.oy }; }
    hero.addEventListener("pointermove", function (e) {
      var q = position(e);
      if (!p.dedans) { p.px = q.x; p.py = q.y; }     // pas de trait depuis l'ancienne position
      p.x = q.x; p.y = q.y; p.dedans = true; p.doigt = e.pointerType === "touch";
    }, { passive: true });
    hero.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch") return;
      var q = position(e);
      self.salves.push(q);
      p.x = p.px = q.x; p.y = p.py = q.y; p.dedans = true; p.doigt = true;
    }, { passive: true });
    function sortir() { p.dedans = false; }
    hero.addEventListener("pointerleave", sortir, { passive: true });
    hero.addEventListener("pointercancel", sortir, { passive: true });   // le doigt fait défiler la page

    // On ne dessine que si le hero est à l'écran et l'onglet visible
    new IntersectionObserver(function (e) { self.visible = e[0].isIntersecting; self.reveiller(); }).observe(hero);
    doc.addEventListener("visibilitychange", function () { self.reveiller(); });
    this.reveiller();
  }

  // Mesures, masque et atlas : au démarrage et au redimensionnement seulement
  Champ.prototype.dimensionner = function () {
    var hero = this.hero;
    var L = hero.clientWidth, H = hero.clientHeight;
    if (!L || !H) return;
    var r = hero.getBoundingClientRect();
    this.ox = r.left + window.scrollX; this.oy = r.top + window.scrollY;
    var dpr = this.dpr = Ascii.dpr();
    this.L = L; this.H = H;
    this.cv.width = Math.round(L * dpr);
    this.cv.height = Math.round(H * dpr);
    var taille = L < 640 ? 11 : 13;
    this.lh = Math.round(taille * 1.32);
    this.cw = Ascii.ratioMono() * taille;
    var cols = this.cols = Math.ceil(L / this.cw) + 1;
    var rows = this.rows = Math.ceil(H / this.lh) + 1;
    var n = cols * rows, i, c, rr;

    // Rectangle de chaque case, en pixels de l'écran (bords entiers : deux cases ne se recouvrent jamais)
    this.X0 = new Int32Array(cols); this.LC = new Int32Array(cols);
    for (c = 0; c < cols; c++) { this.X0[c] = Math.round(c * this.cw * dpr); this.LC[c] = Math.round((c + 1) * this.cw * dpr) - this.X0[c]; }
    this.Y0 = new Int32Array(rows); this.HL = new Int32Array(rows);
    for (rr = 0; rr < rows; rr++) { this.Y0[rr] = Math.round(rr * this.lh * dpr); this.HL[rr] = Math.round((rr + 1) * this.lh * dpr) - this.Y0[rr]; }

    this.V = new Float32Array((cols + 2) * (rows + 2));   // valeur du champ (avec une case de marge pour la pente)
    this.E = new Float32Array(n);                         // énergie de chaque case
    this.Te = new Uint8Array(n);                          // couleur de l'énergie (menthe, agent…)
    this.Gx = new Uint8Array(n);                          // glyphe d'une case chargée (n° dans CHAOS)
    this.code = new Int32Array(n);                        // ce qui est dessiné dans la case (0 = rien)
    this.ligneSin = new Float32Array(rows + 2); this.colCos = new Float32Array(cols + 2);
    this.tout = true;                                     // la prochaine image repart d'un écran propre

    // Masque : le champ s'efface en haut (sous la barre) et en bas (vers la section suivante),
    // et reste sombre derrière les textes du hero (titre, chapeau, bouton, lignes méta)
    var zones = [], plage = doc.createRange();
    hero.querySelectorAll("h1, .chapeau, .hero-action, .meta").forEach(function (el) {
      plage.selectNodeContents(el);
      var rs = plage.getClientRects();
      for (var k = 0; k < rs.length; k++) {
        if (rs[k].width < 2) continue;
        zones.push([rs[k].left - r.left - 14, rs[k].top - r.top - 10, rs[k].right - r.left + 14, rs[k].bottom - r.top + 10]);
      }
    });
    this.masque = new Float32Array(n);
    for (rr = 0; rr < rows; rr++) {
      var Y = rr * this.lh + this.lh / 2;
      var bords = lisse(24, 96, Y) * (1 - lisse(H - 150, H - 8, Y));
      for (c = 0; c < cols; c++) {
        var X = c * this.cw + this.cw / 2, d = 1e9;
        for (var z = 0; z < zones.length; z++) {
          var Z = zones[z];
          var dx = Math.max(Z[0] - X, 0, X - Z[2]), dy = Math.max(Z[1] - Y, 0, Y - Z[3]);
          var dd = dx * dx + dy * dy;
          if (dd < d) d = dd;
        }
        this.masque[rr * cols + c] = bords * (0.1 + 0.9 * lisse(0, 72, Math.sqrt(d)));
      }
    }

    // Atlas : tous les glyphes du champ, dans toutes ses couleurs, dessinés d'un coup maintenant
    // (créer une tuile entre deux drawImage obligerait le navigateur à recopier tout l'atlas)
    var A = this.atlas = new Atlas(taille, this.cw, this.lh, dpr), C = Ascii.COULEURS;
    this.palette = [C.titre, C.menthe, C.doux].concat(Ascii.AGENTS.map(function (a) { return a.couleur; }));
    var teintes = this.palette.map(function (coul) { return A.teinte(coul); });   // n° de couleur dans l'atlas
    this.Gtraits = TRAITS.map(idGlyphe);
    this.Gchaos = CHAOS.split("").map(idGlyphe);
    this.Gpoint = idGlyphe("·"); this.Gplus = idGlyphe("+"); this.Gdeux = idGlyphe(":");
    var glyphes = this.Gtraits.concat(this.Gchaos, [this.Gpoint, this.Gplus, this.Gdeux]);
    this.T = new Int32Array((Math.max.apply(null, glyphes) + 1) * 8);   // (glyphe, couleur) → n° de tuile
    for (i = 0; i < glyphes.length; i++) for (var te = 0; te < teintes.length; te++) this.T[glyphes[i] * 8 + te] = A.tuile(glyphes[i], teintes[te]);
    this.pret = true;
  };

  // API utilisée par essaim.js
  Champ.prototype.suivre = function (liste) { this.agents = liste; };
  Champ.prototype.onde = function (x, y, teinte) {
    if (reduit) return;
    if (this.ondes.length >= 3) this.ondes.shift();
    this.ondes.push({ x: x - this.ox, y: y - this.oy, t0: performance.now(), teinte: teinte || 0 });
  };

  Champ.prototype.reveiller = function () {
    if (reduit || !this.pret) return;
    if (this.visible && !doc.hidden) Ascii.boucle(this.image, 10);
    else Ascii.arreter(this.image);
  };

  // Dépose de l'énergie autour du point (x, y) (px CSS dans le hero) : rayon R, force k, couleur te.
  // Le contour est irrégulier (une case sur quatre est sautée, les autres reçoivent plus ou moins) :
  // aucune forme nette, seulement des caractères qui réagissent.
  Champ.prototype.deposer = function (x, y, k, R, te) {
    var cw = this.cw, lh = this.lh, cols = this.cols, E = this.E;
    var c0 = Math.max(0, Math.floor((x - R) / cw)), c1 = Math.min(cols - 1, Math.floor((x + R) / cw));
    var r0 = Math.max(0, Math.floor((y - R) / lh)), r1 = Math.min(this.rows - 1, Math.floor((y + R) / lh));
    for (var rr = r0; rr <= r1; rr++) {
      var dy = rr * lh + lh / 2 - y;
      for (var c = c0; c <= c1; c++) {
        var dx = c * cw + cw / 2 - x, d = Math.sqrt(dx * dx + dy * dy * 0.6) / R;   // un peu plus haut que large : 3 lignes
        if (d >= 1) continue;
        var bruit = Math.random();
        if (bruit < 0.22) continue;
        var n = rr * cols + c, e = k * (1 - d * d) * (0.55 + 0.45 * bruit);
        if (e > E[n]) {
          if (E[n] < 0.2 && e >= 0.2) this.Gx[n] = (Math.random() * CHAOS.length) | 0;     // la case change de glyphe
          E[n] = e; this.Te[n] = te;
        }
      }
    }
  };
  // Le long d'un trajet (de a à b) : un dépôt toutes les ~6 px, et quelques étincelles à côté
  Champ.prototype.trajet = function (ax, ay, bx, by, k, R, te) {
    var d = Math.hypot(bx - ax, by - ay), pas = Math.max(1, Math.ceil(d / 6));
    for (var s = 1; s <= pas; s++) {
      var u = s / pas, x = ax + (bx - ax) * u, y = ay + (by - ay) * u;
      this.deposer(x, y, k, R, te);
      if (Math.random() < 0.18) {
        var an = Math.random() * 6.2832, ray = R + Math.random() * 26;
        this.deposer(x + Math.cos(an) * ray, y + Math.sin(an) * ray * 0.7, k * 0.45, 5, te);
      }
    }
  };

  Champ.prototype.image = function (t, dt) {
    if (!this.visible || doc.hidden) return false;
    this.dessiner(dt);
    return true;
  };

  /* Une image du champ. dt = 0 : image figée (mouvement réduit). */
  Champ.prototype.dessiner = function (dt) {
    if (!this.pret) return;
    var ctx = this.ctx, A = this.atlas, cols = this.cols, rows = this.rows, cw = this.cw, lh = this.lh;
    var V = this.V, E = this.E, Te = this.Te, Gx = this.Gx, M = this.masque, CODE = this.code, W = cols + 2;
    var i, c, rr, n;

    // 1. Le temps de la dérive, l'apparition, la décroissance de l'énergie
    this.temps += dt;
    if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / INTRO);
    if (dt > 0) {
      var f = Math.exp(-dt / DECROIT), nn = E.length;
      for (i = 0; i < nn; i++) if (E[i] > 0) { E[i] *= f; if (E[i] < 0.02) E[i] = 0; }
    }

    // 2. L'énergie déposée cette image : souris (seulement si elle a bougé), doigt, agents, ondes
    var p = this.ptr;
    if (p.dedans && (p.x !== p.px || p.y !== p.py)) {
      var vitesse = Math.hypot(p.x - p.px, p.y - p.py) / Math.max(dt, 1 / 120);
      this.trajet(p.px, p.py, p.x, p.y, borne(0.6 + vitesse / 1400, 0.6, 1) * (p.doigt ? 0.8 : 1), 17, 1);
      p.px = p.x; p.py = p.y;
    }
    while (this.salves.length) {
      var s = this.salves.shift();
      this.deposer(s.x, s.y, 0.9, 20, 1);
      for (i = 0; i < 6; i++) { var a0 = Math.random() * 6.2832, r0 = 20 + Math.random() * 30; this.deposer(s.x + Math.cos(a0) * r0, s.y + Math.sin(a0) * r0 * 0.7, 0.5, 5, 1); }
    }
    for (i = 0; i < this.agents.length; i++) {
      var ag = this.agents[i], ax = ag.x - this.ox, ay = ag.y - this.oy, pr = this.precAgents[ag.teinte];
      if (ax > -40 && ay > -40 && ax < this.L + 40 && ay < this.H + 40) {
        if (pr && Math.abs(pr.x - ax) + Math.abs(pr.y - ay) < 400) this.trajet(pr.x, pr.y, ax, ay, 0.5, 9, 3 + (ag.teinte % 4));
      }
      this.precAgents[ag.teinte] = { x: ax, y: ay };
    }
    if (!this.agents.length) this.precAgents.length = 0;
    var maintenant = performance.now();
    for (var o = this.ondes.length - 1; o >= 0; o--) {
      var On = this.ondes[o], age = (maintenant - On.t0) / 900;
      if (age >= 1) { this.ondes.splice(o, 1); continue; }
      var rayon = 24 + age * 380, vie = (1 - age) * (1 - age), nb = Math.ceil(6.2832 * rayon / (cw * 1.6));
      for (var q = 0; q < nb; q++) {
        if (Math.random() < 0.55) continue;
        var an = q / nb * 6.2832, oc = Math.floor((On.x + rayon * Math.cos(an)) / cw), orr = Math.floor((On.y + 0.62 * rayon * Math.sin(an)) / lh);
        if (oc < 0 || orr < 0 || oc >= cols || orr >= rows) continue;
        n = orr * cols + oc;
        var eo = 0.3 * vie;
        if (eo > E[n]) {
          if (E[n] < 0.2 && eo >= 0.2) Gx[n] = (Math.random() * CHAOS.length) | 0;
          E[n] = eo; Te[n] = 3 + (On.teinte % 4);
        }
      }
    }

    // 3. La valeur du champ dans chaque case (les termes qui ne dépendent que de la ligne
    //    ou que de la colonne sont calculés une fois par ligne / par colonne)
    var T = this.temps, LS = this.ligneSin, CC = this.colCos;
    for (rr = -1; rr <= rows; rr++) LS[rr + 1] = 1.5 * Math.sin((rr * lh + lh / 2) * 0.0105 - T * 0.19);
    for (c = -1; c <= cols; c++) CC[c + 1] = 1.7 * Math.cos((c * cw + cw / 2) * 0.0047 + T * 0.13);
    var t1 = T * 0.30, t2 = T * 0.24, t3 = T * 0.11;
    for (rr = -1; rr <= rows; rr++) {
      var y = rr * lh + lh / 2, ls = LS[rr + 1], base = (rr + 1) * W + 1, sy = y * 0.0125 - t2;
      for (c = -1; c <= cols; c++) {
        var x = c * cw + cw / 2;
        V[base + c] = Math.sin(x * 0.0072 + t1 + ls) + Math.sin(sy + CC[c + 1]) + 0.5 * Math.sin((x + y) * 0.0053 + t3);
      }
    }

    // 4. Chaque case : quel glyphe, quelle couleur, quelle opacité ? Si rien n'a changé, on n'y touche pas.
    if (this.tout) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.cv.width, this.cv.height); CODE.fill(0); this.tout = false; }
    var front = this.intro >= 1 ? 1e9 : this.intro * (this.H + 3 * lh), rapport = cw / lh;
    var flicker = Math.min(1, dt * 11), img = A.cv, TT = this.T, Gtr = this.Gtraits, Gch = this.Gchaos;
    var X0 = this.X0, LC = this.LC, Y0 = this.Y0, HL = this.HL, sx = A.sx, sy2 = A.sy;
    ctx.globalAlpha = 1;
    for (rr = 0; rr < rows; rr++) {
      var cy = rr * lh + lh / 2, avant = front - cy, rang = (rr + 1) * W + 1;
      for (c = 0; c < cols; c++) {
        n = rr * cols + c;
        var m = M[n], g = -1, te = 0, al = 0;
        if (avant >= 0) {
          // la ligne de niveau (ou la trame de points)
          var v = V[rang + c], val = v * BANDES, fr = val - Math.floor(val), proche = (fr < 0.5 ? fr : 1 - fr) * 2;
          if (proche < 0.2) {
            var gx = V[rang + c + 1] - V[rang + c - 1], gy = (V[rang + c + W] - V[rang + c - W]) * rapport;
            var ax2 = Math.abs(gy), ay2 = Math.abs(gx);          // direction de la ligne = perpendiculaire à la pente
            g = Gtr[ay2 < ax2 * 0.41 ? 0 : ax2 < ay2 * 0.41 ? 2 : (gy * gx > 0 ? 3 : 1)];
            al = (0.1 + 0.28 * (1 - proche / 0.2)) * m;
          } else if ((c + rr * 3) % 5 === 0) { g = this.Gpoint; al = 0.07 * m; }
          // l'énergie : la case change de glyphe, s'éclaire, puis retombe
          var e = E[n];
          if (e > 0.05) {
            var ae;
            if (e > 0.45) {                                   // chargée : un glyphe qui change, dans la couleur reçue (menthe au plus près)
              if (Math.random() < flicker * e) Gx[n] = (Math.random() * CHAOS.length) | 0;
              g = Gch[Gx[n]]; te = Te[n]; ae = 0.3 + 0.7 * e;
            } else if (e > 0.18) {                            // elle retombe : même glyphe, en indigo, plus sombre
              g = Gch[Gx[n]]; te = Te[n] === 1 ? 0 : Te[n]; ae = 0.12 + 0.9 * e;
            } else {                                          // presque éteinte : son caractère d'origine, un peu plus clair
              if (g < 0) g = this.Gpoint; te = Te[n] === 1 ? 0 : Te[n]; ae = e * 1.5;
            }
            ae *= m > 0.32 ? m : 0.32;
            if (ae > al) al = ae;
          }
          // le front du balayage d'apparition : une bande de glyphes menthe qui se décode
          if (avant < 3 * lh) {
            var u = 1 - avant / (3 * lh);
            if (Math.random() < 0.6) g = Gch[(Math.random() * CHAOS.length) | 0];
            if (g >= 0) { te = 1; al = Math.max(al, 0.55 * u * (m > 0.4 ? m : 0.4)); }
          }
        }
        var aq = g < 0 ? 0 : Math.round((al > 1 ? 1 : al) * NA);
        var code = aq ? (g + 1) | (te << 12) | (aq << 16) : 0;
        if (code === CODE[n]) continue;
        CODE[n] = code;
        var X = X0[c], Y = Y0[rr], lc = LC[c], hl = HL[rr];
        ctx.clearRect(X, Y, lc, hl);
        if (!code) continue;
        var tu = TT[g * 8 + te];
        ctx.globalAlpha = aq / NA;
        ctx.drawImage(img, sx[tu], sy2[tu], lc, hl, X, Y, lc, hl);
      }
    }
    ctx.globalAlpha = 1;
  };

  /* ------------------------------------------------------------------
     4. L'enseigne : le nom écrit en caractères, généré depuis la police
     Le texte n'est écrit dans le <pre> qu'à la préparation (et si la
     largeur change), jamais à chaque image. La figure (figures.js) le
     dessine ensuite sur canvas, case par case.
     La préparation coûte cher (dessin du nom, lecture des pixels) et le
     pied de page est tout en bas : on ne la fait PAS au chargement, mais
     plus tard, dans des moments de calme du navigateur (requestIdleCallback),
     en deux temps : 1. le nom en caractères, 2. la figure relit le <pre>.
     Elle se fait plus tôt si le pied de page approche (défilement rapide),
     et tout de suite si un agent vient l'écrire.
     Dès le chargement, on calcule seulement la HAUTEUR du nom (mesure du
     texte, presque gratuite) et on la réserve : générer le nom plus tard ne
     fait jamais grandir la page (pas de saut, touche Fin comprise).
     pre.__version augmente à chaque nouveau texte : la figure sait ainsi
     si elle doit relire le <pre>.
     ------------------------------------------------------------------ */
  var RAMPE = " .:-=+*#%@";
  // Segoe UI avant Helvetica : sous Windows, « Helvetica » est remplacée par Arial
  function policeNom(px) { return "600 " + px + 'px "Helvetica Neue", "Segoe UI", Helvetica, Arial, sans-serif'; }
  function enseigne(pre) {
    var texte = pre.getAttribute("data-enseigne");
    var largeurPrec = 0, faite = false;

    // Géométrie du nom pour une largeur donnée (mesure du texte seulement : rapide)
    function geometrie(largeur) {
      var g = { largeur: largeur };
      g.taille = largeur >= 1100 ? 13 : 12;                      // des caractères de 12 à 13 px
      g.ratio = Ascii.ratioMono(getComputedStyle(pre).fontFamily);
      g.cols = Math.floor(largeur / (g.taille * g.ratio));
      g.lignes = g.cols >= 110 ? [texte] : texte.split(" ");
      // Rastérisation : 4 échantillons par colonne ; une ligne de texte = taille px de haut
      g.ECH = 4; g.ew = g.cols * g.ECH; g.eh = g.ECH / g.ratio;
      sondeCtx.font = policeNom(100);
      var plusLongue = 0, monte = 0, descend = 0;
      g.lignes.forEach(function (l) {
        var m = sondeCtx.measureText(l);
        plusLongue = Math.max(plusLongue, m.width);
        monte = Math.max(monte, m.actualBoundingBoxAscent || 80);
        descend = Math.max(descend, m.actualBoundingBoxDescent || 20);
      });
      var k = (g.ew * 0.985) / plusLongue;
      g.fs = 100 * k; g.monte = monte * k; g.descend = descend * k;
      g.interligne = g.fs * 1.04;
      g.rows = Math.ceil((g.monte + g.descend + g.interligne * (g.lignes.length - 1)) / g.eh) + 1;
      return g;
    }
    // Hauteur réservée dès maintenant (le texte généré aura au plus g.rows lignes)
    var g0 = pre.parentElement.clientWidth ? geometrie(pre.parentElement.clientWidth) : null;
    if (g0) pre.style.minHeight = g0.rows * g0.taille + "px";

    function generer() {
      var largeur = pre.parentElement.clientWidth;
      if (!largeur || Math.abs(largeur - largeurPrec) < 2) return false;
      largeurPrec = largeur;
      var g = g0 && g0.largeur === largeur ? g0 : geometrie(largeur);
      var taille = g.taille, cols = g.cols, ECH = g.ECH, eh = g.eh, rows = g.rows;
      var c = doc.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
      c.width = g.ew; c.height = Math.ceil(rows * eh);
      x.font = policeNom(g.fs);
      x.fillStyle = "#fff";
      x.textBaseline = "alphabetic";
      g.lignes.forEach(function (l, i) { x.fillText(l, 0, Math.round(eh * 0.5 + g.monte + i * g.interligne)); });

      var px = x.getImageData(0, 0, c.width, c.height).data, sortie = [];
      for (var r = 0; r < rows; r++) {
        var y0 = Math.floor(r * eh), y1 = Math.min(c.height, Math.floor((r + 1) * eh)), ligne = "";
        for (var col = 0; col < cols; col++) {
          var somme = 0, nb = 0;
          for (var yy = y0; yy < y1; yy++) for (var xx = col * ECH; xx < (col + 1) * ECH; xx++) { somme += px[(yy * c.width + xx) * 4 + 3]; nb++; }
          var couverture = nb ? somme / (nb * 255) : 0;
          ligne += couverture < 0.07 ? " " : RAMPE[Math.min(RAMPE.length - 1, 1 + Math.floor(couverture * (RAMPE.length - 1)))];
        }
        sortie.push(ligne.replace(/\s+$/, ""));
      }
      while (sortie.length && !sortie[0].trim()) sortie.shift();
      while (sortie.length && !sortie[sortie.length - 1].trim()) sortie.pop();
      pre.style.fontSize = taille + "px";
      pre.style.lineHeight = taille + "px";
      pre.style.minHeight = "";                  // la hauteur réservée n'est plus utile (le vrai texte est un peu plus court)
      pre.textContent = sortie.join("\n");
      pre.__version = (pre.__version || 0) + 1;
      return true;
    }

    // la figure qui dessine ce <pre> relit son texte (si elle ne l'a pas déjà fait)
    function relire() {
      var fig = pre.closest("[data-figure]");
      if (fig && fig.figure && fig.figure.versionLue !== pre.__version) fig.figure.relire();
    }
    // Génère le nom s'il ne l'est pas encore (appelée aussi par figures.js, juste avant qu'un agent écrive la figure)
    function preparer() {
      if (faite) return;
      faite = true;
      if (guet) guet.disconnect();
      clearTimeout(minuterie);
      generer();
      // ensuite seulement : on suit la largeur (une autre largeur = un autre nom en caractères)
      if (window.ResizeObserver) new ResizeObserver(function () { if (generer()) relire(); }).observe(pre.parentElement);
    }
    pre.__preparer = preparer;
    // Dans un moment de calme : d'abord le nom, puis (un autre moment de calme) la figure le relit
    function calme(fn) { if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 1000 }); else setTimeout(fn, 50); }
    function auCalme() { if (!faite) calme(function () { preparer(); calme(relire); }); }
    // 4 s après le chargement (on lit encore le haut de la page) ou quand le pied de page approche
    var minuterie = setTimeout(auCalme, 4000);
    var guet = window.IntersectionObserver ? new IntersectionObserver(function (e) {
      if (faite || !e[0].isIntersecting) return;
      if (e[0].boundingClientRect.top < window.innerHeight) { preparer(); relire(); }   // déjà à l'écran (saut en bas)
      else auCalme();
    }, { rootMargin: "0px 0px 100% 0px" }) : null;
    if (guet) guet.observe(pre.parentElement);
  }

  /* ------------------------------------------------------------------
     Démarrage
     ------------------------------------------------------------------ */
  doc.querySelectorAll("[data-enseigne]").forEach(enseigne);
  var toile = doc.querySelector("[data-champ]");
  if (toile && toile.getContext) {
    try { Ascii.champ = new Champ(toile); } catch (e) { Ascii.champ = null; }
  }
})();
