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
   3. Le champ topographique du hero : des courbes de niveau écrites avec
      - \ | / selon leur orientation (calculées une seule fois). Par-dessus,
      à chaque image, seulement ce qui bouge : la colline sous la souris,
      le sillage des agents, les ondes envoyées par chaque caractère tapé.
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
    c.fillStyle = this.teintes[te];
    c.font = this.police;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(CARS[g], x + this.tw / 2, y + this.th / 2 + this.dpr * 0.5);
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
     3. Le champ topographique du hero
     ------------------------------------------------------------------ */
  function Champ(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext("2d");
    this.hero = canvas.parentElement;
    this.agents = [];                                 // { x, y, teinte } en coordonnées de la page (donnés par essaim.js)
    this.traces = [[], [], [], []];                   // sillage : dernières positions de chaque agent
    this.ondes = [];                                  // ondes de frappe { x, y, t0, teinte }
    this.souris = { x: 0, y: 0, cx: 0, cy: 0, active: false, force: 0.75 };
    this.revele = Ascii.essaim && !reduit ? 0 : 1;    // balayage d'apparition (gauche → droite)
    this.temps = 0;
    this.visible = true;
    this.parite = 0;
    this.pret = false;
    this.image = this.image.bind(this);

    var self = this;
    this.dimensionner();
    var largeurPrec = this.L;
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (Math.abs(self.hero.clientWidth - largeurPrec) < 1 && Math.abs(self.hero.clientHeight - self.H) < 1) return;
      largeurPrec = self.hero.clientWidth;
      self.dimensionner();
      if (reduit) self.dessiner(0);
    }).observe(this.hero);

    if (reduit) { this.dessiner(0); return; }         // une seule image, immobile

    this.hero.addEventListener("pointermove", function (e) {
      if (e.pointerType && e.pointerType !== "mouse") return;
      self.souris.x = e.pageX - self.ox; self.souris.y = e.pageY - self.oy; self.souris.active = true;
      self.reveiller();
    }, { passive: true });
    this.hero.addEventListener("pointerleave", function () { self.souris.active = false; });

    // On ne dessine que si le hero est à l'écran et l'onglet visible
    new IntersectionObserver(function (e) { self.visible = e[0].isIntersecting; self.reveiller(); }).observe(this.hero);
    doc.addEventListener("visibilitychange", function () { self.reveiller(); });
    this.reveiller();
  }

  var GL = ["-", "\\", "|", "/", "·"];               // 4 orientations de courbe + un point de trame
  var TAILLE = 13, LH = 17, NIVEAUX = 3.1, RAYON = 170;

  // Relief : une somme de sinusoïdes (calculée une seule fois, à la préparation)
  function relief(X, Y) {
    var x = X / 240, y = Y / 240, T = 6;
    return Math.sin(x + T * 0.19 + Math.sin(y * 0.8 + T * 0.12) * 1.5) * 0.62 +
           Math.sin(y * 1.25 - T * 0.15 + Math.sin(x * 0.7 - T * 0.1) * 1.3) * 0.48 +
           Math.sin((x + y) * 0.55 + T * 0.07) * 0.35;
  }

  Champ.prototype.dimensionner = function () {
    var hero = this.hero;
    var L = hero.clientWidth, H = hero.clientHeight;
    if (!L || !H) return;
    var r = hero.getBoundingClientRect();
    this.ox = r.left + window.scrollX; this.oy = r.top + window.scrollY;
    this.dpr = Ascii.dpr();
    this.L = L; this.H = H;
    this.cv.width = Math.round(L * this.dpr);
    this.cv.height = Math.round(H * this.dpr);
    this.CW = Ascii.ratioMono() * TAILLE;
    this.cols = Math.ceil(L / this.CW) + 1;
    this.rows = Math.ceil(H / LH) + 1;
    var W = this.W = this.cols + 2, n = this.cols * this.rows;

    // Les zones de texte (lignes du titre, chapeau, bouton) : le champ y est plus discret
    var zones = [], plage = doc.createRange();
    hero.querySelectorAll("h1, .chapeau, .hero-action, .meta").forEach(function (el) {
      plage.selectNodeContents(el);
      var rs = plage.getClientRects();
      for (var i = 0; i < rs.length; i++) {
        if (rs[i].width < 2) continue;
        zones.push([rs[i].left - r.left - 12, rs[i].top - r.top - 8, rs[i].right - r.left + 12, rs[i].bottom - r.top + 8]);
      }
    });

    // Hauteurs du relief (avec une case de marge pour calculer la pente au bord)
    this.H0 = new Float32Array(W * (this.rows + 2));
    for (var rr = -1; rr <= this.rows; rr++) for (var c = -1; c <= this.cols; c++) {
      this.H0[(rr + 1) * W + c + 1] = relief(c * this.CW + this.CW / 2, rr * LH + LH / 2);
    }

    // Masque : présence du champ selon l'endroit (fondu en haut et en bas, plus discret sous le texte)
    this.masque = new Float32Array(n);
    for (rr = 0; rr < this.rows; rr++) {
      var Y = rr * LH + LH / 2;
      var bords = lisse(40, 130, Y) * (1 - lisse(H - 110, H - 10, Y));
      for (c = 0; c < this.cols; c++) {
        var X = c * this.CW + this.CW / 2, d = 1e9;
        for (var z = 0; z < zones.length; z++) {
          var Z = zones[z];
          var dx = Math.max(Z[0] - X, 0, X - Z[2]), dy = Math.max(Z[1] - Y, 0, Y - Z[3]);
          var dd = Math.sqrt(dx * dx + dy * dy);
          if (dd < d) d = dd;
        }
        this.masque[rr * this.cols + c] = bords * (0.42 + 0.58 * lisse(0, 90, d)) * (0.78 + 0.22 * lisse(0, 0.6, X / L));
      }
    }

    // Atlas : les 5 glyphes dans 6 teintes (courbe, maîtresse, menthe, + une par agent pour le sillage)
    this.atlas = new Atlas(TAILLE, this.CW, LH, this.dpr);
    var A = this.atlas, C = Ascii.COULEURS;
    this.T = { courbe: A.teinte(C.doux), maitresse: A.teinte(C.titre), menthe: A.teinte(C.menthe) };
    this.Tagent = Ascii.AGENTS.map(function (a) { return A.teinte(a.couleur); });
    this.G = GL.map(idGlyphe);
    this.Gplus = idGlyphe("+"); this.Gdeux = idGlyphe(":");
    // Toutes les tuiles du champ sont dessinées dans l'atlas maintenant, d'un coup (7 glyphes × 7 teintes) :
    // créer une tuile entre deux drawImage obligerait le navigateur à recopier tout l'atlas.
    var glyphes = this.G.concat([this.Gplus, this.Gdeux]);
    for (var gi = 0; gi < glyphes.length; gi++) for (var ti = 0; ti < A.teintes.length; ti++) A.tuile(glyphes[gi], ti);

    // Glyphes de base (sans colline) : calculés une fois, puis peints dans une couche cachée
    this.gBase = new Uint8Array(n);           // 0 = rien, sinon 1 + n° de glyphe
    this.aBase = new Float32Array(n);
    this.tBase = new Uint8Array(n);
    var S = new Float32Array(W * (this.rows + 2));
    for (var i = 0; i < S.length; i++) S[i] = this.H0[i] * NIVEAUX;
    for (rr = 0; rr < this.rows; rr++) for (c = 0; c < this.cols; c++) {
      var res = this.caseDe(S, W, rr, c, rr, c, 0);
      var k = rr * this.cols + c;
      if (!res) continue;
      this.gBase[k] = res.g + 1; this.aBase[k] = res.a * this.masque[k]; this.tBase[k] = res.t;
    }
    // La couche de base est peinte colonne par colonne, au rythme du balayage
    // d'apparition (quelques dizaines de cases par image au lieu de toutes d'un coup).
    this.couche = doc.createElement("canvas");
    this.couche.width = this.cv.width; this.couche.height = this.cv.height;
    this.cc = this.couche.getContext("2d");
    this.colonnesPeintes = 0;
    this.sales = [];
    this.zoneColline = [0, 0, 0, 0];         // rectangle de la colline dessinée en dernier
    this.toutRepeindre = true;               // la prochaine image repart d'un écran propre
    this.zoneH = new Float32Array(1);
    if (!this.souris.cx) { this.souris.cx = L * 0.74; this.souris.cy = H * 0.3; }
    this.pret = true;
  };

  // Peint dans la couche de base les colonnes qui ne le sont pas encore, jusqu'à « jusqua »
  Champ.prototype.peindreColonnes = function (jusqua) {
    var A = this.atlas, cc = this.cc, cols = this.cols;
    jusqua = Math.min(cols, jusqua);
    for (var c = this.colonnesPeintes; c < jusqua; c++) {
      var x = Math.round(c * this.CW * this.dpr);
      for (var rr = 0; rr < this.rows; rr++) {
        var k = rr * cols + c;
        if (!this.gBase[k] || this.aBase[k] < 0.015) continue;
        cc.globalAlpha = Math.min(1, this.aBase[k]);
        A.poser(cc, A.tuile(this.G[this.gBase[k] - 1], this.tBase[k]), x, Math.round(rr * LH * this.dpr));
      }
    }
    cc.globalAlpha = 1;
    if (jusqua > this.colonnesPeintes) this.colonnesPeintes = jusqua;
  };

  // Une case du champ : y a-t-il une courbe de niveau ? quel caractère, quelle teinte, quelle opacité ?
  // S = hauteurs × NIVEAUX (avec marge), colline = 0..1 (proximité de la colline)
  var res = { g: 0, a: 0, t: 0 };
  // (ri, ci) = position dans le tableau S ; (rr, c) = vraie ligne et colonne du champ
  Champ.prototype.caseDe = function (S, W, ri, ci, rr, c, colline) {
    var CW = this.CW, i = (ri + 1) * W + ci + 1, v = S[i], n = Math.round(v), ecart = Math.abs(v - n);
    var gx = (S[i + 1] - S[i - 1]) / (2 * CW), gy = (S[i + W] - S[i - W]) / (2 * LH);
    var ax = Math.abs(gx), ay = Math.abs(gy), g = Math.sqrt(gx * gx + gy * gy) + 1e-6;
    var dist = ecart / g, seuil = 0.55 * (ax / g * CW + ay / g * LH);
    if (dist < seuil) {
      // l'orientation de la courbe (perpendiculaire à la pente) choisit le caractère.
      // On compare les deux pentes (0,414 = tan 22,5°) au lieu de calculer un angle : c'est plus rapide.
      res.g = ax < 0.414 * ay ? 0 : ay < 0.414 * ax ? 2 : gx * gy < 0 ? 1 : 3;     // - | \ /
      var net = 1 - dist / seuil, maitresse = ((n % 4) + 4) % 4 === 0;
      if (colline > 0.3) { res.t = this.T.menthe; res.a = net * (0.32 + 0.6 * colline); }
      else { res.t = maitresse ? this.T.maitresse : this.T.courbe; res.a = net * (maitresse ? 0.56 : 0.34); }
      return res;
    }
    if (c % 6 === 0 && rr % 3 === 0) {
      res.g = 4; res.t = colline > 0.3 ? this.T.menthe : this.T.courbe; res.a = 0.12 + colline * 0.4;
      return res;
    }
    return null;
  };

  // API utilisée par essaim.js
  Champ.prototype.suivre = function (liste) { this.agents = liste; if (liste.length) this.reveiller(); };
  Champ.prototype.onde = function (x, y, teinte) {
    if (reduit) return;
    if (this.ondes.length >= 3) this.ondes.shift();
    this.ondes.push({ x: x - this.ox, y: y - this.oy, t0: performance.now(), teinte: teinte || 0 });
    this.reveiller();
  };

  Champ.prototype.reveiller = function () {
    if (reduit || !this.pret) return;
    if (this.visible && !doc.hidden) Ascii.boucle(this.image, 10);
    else Ascii.arreter(this.image);
  };

  Champ.prototype.image = function (t, dt) {
    if (!this.visible || doc.hidden) return false;
    this.temps += dt;
    var s = this.souris;
    // La colline suit la souris avec un ressort amorti ; sans souris, elle dérive lentement
    var cibleX, cibleY;
    if (s.active) { cibleX = s.x; cibleY = s.y; }
    else { cibleX = this.L * (0.72 + 0.14 * Math.sin(this.temps * 0.23)); cibleY = this.H * (0.3 + 0.12 * Math.sin(this.temps * 0.37 + 1.3)); }
    var k = 1 - Math.exp(-dt * 7);
    s.cx += (cibleX - s.cx) * k; s.cy += (cibleY - s.cy) * k;
    s.force += ((s.active ? 1 : 0.75) - s.force) * (1 - Math.exp(-dt * 2.5));
    if (this.revele < 1) this.revele = Math.min(1, this.revele + dt / 1.1);

    // Au repos (rien d'autre que la dérive lente), une image sur deux suffit.
    // Quand ça bouge (agents, ondes, souris), tout est dessiné à chaque image, sauf la colline
    // (la partie la plus coûteuse) qui n'est recalculée qu'une image sur deux.
    var calme = !s.active && !this.agents.length && !this.ondes.length && this.revele >= 1;
    this.parite ^= 1;
    if (calme && this.parite) return true;
    this.dessiner(calme || this.parite === 0);
    return true;
  };

  /* Dessin d'une image du champ. Pour rester léger même sans carte graphique,
     on ne repeint PAS tout l'écran : la couche de base reste affichée, et on
     répare seulement les endroits modifiés à l'image précédente (« zones
     sales »), avant d'y dessiner ce qui bouge cette fois-ci. */
  Champ.prototype.dessiner = function (avecColline) {
    if (avecColline === undefined) avecColline = true;
    var ctx = this.ctx, A = this.atlas, dpr = this.dpr, CW = this.CW, cols = this.cols, rows = this.rows;
    var front = this.revele >= 1 ? 1e9 : this.revele * (this.L + 240);
    var LW = this.cv.width, LHt = this.cv.height, tw = A.tw, th = A.th, sales = this.sales;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;

    // 0. La couche de base : tout repeindre (début, redimensionnement) ou ajouter les colonnes révélées
    if (this.toutRepeindre) {
      this.toutRepeindre = false;
      if (this.revele >= 1) this.peindreColonnes(cols);
      ctx.clearRect(0, 0, LW, LHt);
      ctx.drawImage(this.couche, 0, 0);
      sales.length = 0;
    } else if (this.colonnesPeintes < cols) {
      var avant = this.colonnesPeintes;
      this.peindreColonnes(Math.ceil(front / CW) + 1);
      if (this.colonnesPeintes > avant) {
        var x0 = Math.max(0, Math.round(avant * CW * dpr) - 2), x1 = Math.min(LW, Math.round(this.colonnesPeintes * CW * dpr) + tw);
        ctx.clearRect(x0, 0, x1 - x0, LHt);
        ctx.drawImage(this.couche, x0, 0, x1 - x0, LHt, x0, 0, x1 - x0, LHt);
      }
    }

    // 1. On répare ce qui avait été ajouté à l'image précédente (on remet la couche de base).
    //    Sans colline cette fois-ci, on ne touche pas à sa zone : elle reste affichée telle quelle.
    var zc = this.zoneColline, garder = [];
    for (var i = 0; i < sales.length; i += 4) {
      if (!avecColline && sales[i] < zc[0] + zc[2] && sales[i] + sales[i + 2] > zc[0] && sales[i + 1] < zc[1] + zc[3] && sales[i + 1] + sales[i + 3] > zc[1]) {
        garder.push(sales[i], sales[i + 1], sales[i + 2], sales[i + 3]);
        continue;
      }
      ctx.clearRect(sales[i], sales[i + 1], sales[i + 2], sales[i + 3]);
      ctx.drawImage(this.couche, sales[i], sales[i + 1], sales[i + 2], sales[i + 3], sales[i], sales[i + 1], sales[i + 2], sales[i + 3]);
    }
    sales.length = 0;
    for (i = 0; i < garder.length; i++) sales.push(garder[i]);
    // une case modifiée cette image : à réparer à la suivante
    function sale(x, y, w, h) {
      if (x < 0) { w += x; x = 0; } if (y < 0) { h += y; y = 0; }
      if (x + w > LW) w = LW - x; if (y + h > LHt) h = LHt - y;
      if (w > 0 && h > 0) sales.push(x, y, w, h);
    }

    // 2. La colline : on efface sa zone et on la redessine avec le relief soulevé
    var s = this.souris, R = RAYON, amp = 1.25 * s.force;
    var c0 = Math.max(0, Math.floor((s.cx - R) / CW)), c1 = Math.min(cols - 1, Math.ceil((s.cx + R) / CW));
    var r0 = Math.max(0, Math.floor((s.cy - R) / LH)), r1 = Math.min(rows - 1, Math.ceil((s.cy + R) / LH));
    if (avecColline && c1 >= c0 && r1 >= r0 && amp > 0.01) {
      var W = c1 - c0 + 3, Hh = r1 - r0 + 3, need = W * Hh;
      if (this.zoneH.length < need) { this.zoneH = new Float32Array(need); this.zoneK = new Float32Array(need); }
      var S = this.zoneH, K = this.zoneK, R2 = R * R, rr, c;
      for (rr = r0 - 1; rr <= r1 + 1; rr++) {
        var dy = rr * LH + LH / 2 - s.cy;
        for (c = c0 - 1; c <= c1 + 1; c++) {
          var dx = c * CW + CW / 2 - s.cx, d2 = dx * dx + dy * dy;
          var q = d2 < R2 ? 1 - d2 / R2 : 0, kk = q * q;        // bosse lisse, nulle au bord : aucun raccord visible
          var j = (rr - r0 + 1) * W + (c - c0 + 1);
          S[j] = (this.H0[(rr + 1) * this.W + c + 1] + amp * kk) * NIVEAUX;
          K[j] = kk * s.force;
        }
      }
      var zx = Math.round(c0 * CW * dpr), zy = Math.round(r0 * LH * dpr);
      var zw = Math.round((c1 + 1) * CW * dpr) + 2 - zx, zh = Math.round((r1 + 1) * LH * dpr) + 2 - zy;
      ctx.clearRect(zx, zy, zw, zh);
      sale(zx, zy, zw, zh);
      zc[0] = zx; zc[1] = zy; zc[2] = zw; zc[3] = zh;
      for (rr = r0; rr <= r1; rr++) for (c = c0; c <= c1; c++) {
        if (c * CW > front) break;
        var jj = (rr - r0 + 1) * W + (c - c0 + 1);
        if (K[jj] === 0 && K[jj - 1] === 0 && K[jj + 1] === 0 && K[jj - W] === 0 && K[jj + W] === 0) {
          // hors de la colline : la case de base, déjà calculée (pas besoin de refaire le calcul)
          var kb0 = rr * cols + c;
          if (this.gBase[kb0] && this.aBase[kb0] >= 0.015) {
            ctx.globalAlpha = Math.min(1, this.aBase[kb0]);
            A.poser(ctx, A.tuile(this.G[this.gBase[kb0] - 1], this.tBase[kb0]), Math.round(c * CW * dpr), Math.round(rr * LH * dpr));
          }
          continue;
        }
        var cas = this.caseDe(S, W, rr - r0, c - c0, rr, c, K[jj]);
        if (!cas) continue;
        var a = cas.a * Math.max(this.masque[rr * cols + c], K[jj] * 0.9);
        if (a < 0.015) continue;
        ctx.globalAlpha = a > 1 ? 1 : a;
        A.poser(ctx, A.tuile(this.G[cas.g], cas.t), Math.round(c * CW * dpr), Math.round(rr * LH * dpr));
      }
    }

    // 3. Les ondes de frappe : un anneau qui s'élargit et allume les courbes qu'il croise
    var maintenant = performance.now();
    for (var o = this.ondes.length - 1; o >= 0; o--) {
      var On = this.ondes[o], age = (maintenant - On.t0) / 650;
      if (age >= 1) { this.ondes.splice(o, 1); continue; }
      var rayon = 26 + age * 380, vie = (1 - age) * (1 - age);
      var nb = Math.ceil(2 * Math.PI * rayon / (CW * 2)), te = this.Tagent[On.teinte] || this.T.menthe;
      for (var p = 0; p < nb; p++) {
        var an = p / nb * 6.2832;
        var cx = Math.floor((On.x + rayon * Math.cos(an)) / CW), cy = Math.floor((On.y + 0.62 * rayon * Math.sin(an)) / LH);
        if (cx < 0 || cy < 0 || cx >= cols || cy >= rows || cx * CW > front) continue;
        var kb = cy * cols + cx, gb = this.gBase[kb];
        if (!gb || gb === 5 || this.aBase[kb] < 0.04) continue;
        var ox = Math.round(cx * CW * dpr), oy = Math.round(cy * LH * dpr);
        ctx.globalAlpha = Math.min(1, vie * (0.35 + 0.5 * this.masque[kb]) + 0.05);
        A.poser(ctx, A.tuile(this.G[gb - 1], te), ox, oy);
        sale(ox, oy, tw, th);
      }
    }

    // 4. Le sillage des agents : quelques signes de leur couleur qui s'éteignent
    for (var ia = 0; ia < 4; ia++) {
      var tr = this.traces[ia], ag = null;
      for (var b = 0; b < this.agents.length; b++) if (this.agents[b].teinte === ia) ag = this.agents[b];
      if (ag) {
        var ax = ag.x - this.ox, ay = ag.y - this.oy;
        var der = tr[tr.length - 1];
        if (!der || Math.abs(der.x - ax) + Math.abs(der.y - ay) > CW * 1.5) tr.push({ x: ax, y: ay, t: maintenant });
      }
      while (tr.length && (maintenant - tr[0].t > 520 || tr.length > 9)) tr.shift();
      for (var m = 0; m < tr.length; m++) {
        var P = tr[m], vieT = 1 - (maintenant - P.t) / 520;
        var tc = Math.floor(P.x / CW), trr = Math.floor(P.y / LH);
        if (tc < 0 || trr < 0 || tc >= cols || trr >= rows || vieT <= 0) continue;
        var kt = trr * cols + tc, px = Math.round(tc * CW * dpr), py = Math.round(trr * LH * dpr);
        ctx.clearRect(px, py, tw, th);
        ctx.globalAlpha = Math.min(1, vieT * 0.85 * (0.45 + 0.55 * this.masque[kt]));
        A.poser(ctx, A.tuile(vieT > 0.55 ? this.Gplus : vieT > 0.25 ? this.Gdeux : this.G[4], this.Tagent[ia]), px, py);
        sale(px, py, tw, th);
      }
    }

    // 5. Le front du balayage d'apparition : une bande de courbes en menthe
    if (this.revele < 1) {
      var cf0 = Math.max(0, Math.floor((front - 30) / CW)), cf1 = Math.min(cols - 1, Math.floor(front / CW));
      for (var rf = 0; rf < rows; rf++) for (var cfc = cf0; cfc <= cf1; cfc++) {
        var kf = rf * cols + cfc, gf = this.gBase[kf];
        if (!gf) continue;
        var fx = Math.round(cfc * CW * dpr), fy = Math.round(rf * LH * dpr);
        ctx.globalAlpha = Math.min(1, 0.25 + this.aBase[kf] * 1.4);
        A.poser(ctx, A.tuile(this.G[gf - 1], this.T.menthe), fx, fy);
        sale(fx, fy, tw, th);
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
