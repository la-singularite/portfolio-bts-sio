/* ==========================================================================
   figures.js — les illustrations ASCII, dessinées case par case sur canvas
   --------------------------------------------------------------------------
   Le dessin est écrit en clair dans le HTML, dans un <pre> (lisible sans
   JavaScript, avec un aria-label). Ce fichier le relit case par case et le
   redessine sur un <canvas> posé exactement par-dessus. Le <pre> reste dans
   la page (sélection, lecteurs d'écran) mais devient transparent ; son
   texte n'est JAMAIS réécrit pendant l'animation.

   Pourquoi un canvas ? Pour que l'essaim puisse écrire le dessin case par
   case (une plume qui suit les traits, un 2e agent qui tape les étiquettes,
   une encre de sa couleur qui sèche en 650 ms), puis le faire vivre
   (paquet de données, faisceau du radar, pouls, reflet) sans toucher au
   texte, et pour que l'alignement ne dépende pas de la police de Windows.

   Le texte d'une figure n'est jamais plus petit que 12 px : si le dessin
   est plus large que la colonne (téléphone), il défile horizontalement
   dans sa boîte, annoncée par « ← faire glisser la figure → ».

   Dans le HTML :
     <figure class="figure" data-figure data-piece="figure"
             data-flux="0,3 59,3"         ← chemin du paquet de données (col,ligne …)
             data-pouls="42,3"             ← cases qui pulsent
             data-radar="26,12,2.15"       ← centre (col, ligne) et étirement du radar
             data-reflet                   ← un reflet balaie le dessin de temps en temps
             data-ecriture="vague"         ← écrit en diagonale (sinon : plume + étiquettes)
             data-ecrivains="1"            ← un seul agent écrit
             data-grille="non"             ← pas de trame de points derrière
             data-cases="separees"         ← blocs ░ █ séparés (on les compte : 1 case = 1 chose)
             data-ton="nom">               ← couleur de base de toutes les cases
       <pre role="img" aria-label="…">…<b>accent menthe</b>…<i>indigo fort</i>…</pre>
       <figcaption>…</figcaption>
     </figure>
   Variante « dessin dans le texte » (les barres des compétences) : chaque
   élément [data-figure-src] de la figure est une ligne du dessin. Chaque
   compétence (<li>) est sa propre petite figure : un agent l'écrit quand
   CETTE ligne arrive à l'écran.

   Avec l'essaim, la plume n'écrit jamais sous le bas de l'écran : les cases
   plus bas sont mises de côté (reportees) et écrites quand on fait défiler.

   Exemple pour la page « Weecloz — Mettre l'application en production… »
   (le schéma de prod, avec le paquet de données qui circule) :
     <figure class="figure" data-figure data-piece="figure" data-flux="17,3 28,3 33,3 33,6 42,6 42,9 28,9">
<pre role="img" aria-label="Schéma de production de Weecloz : le Mac de développement déploie à la main sur un VPS Hetzner (Docker Compose : Next.js, worker BullMQ, Redis, PostgreSQL), qui sert app.weecloz.io."><i>mac · développement</i>          <i>vps hetzner · production</i>
┌────────────────┐           ┌──────────────────────────┐
│ agents de code │  déploie  │ docker compose           │
│ tests · git    ├──────────►│   ├─ next.js     web     │
└────────────────┘ à la main │   ├─ worker      bullmq  │
                             │   ├─ redis               │
                             │   └─ <i>postgresql</i>  données │
                             └────────────┬─────────────┘
                                          │
                            <b>app.weecloz.io</b> · 637 commits</pre>
       <figcaption><span>fig.</span> weecloz en production · mac → vps → postgresql</figcaption>
     </figure>
   ========================================================================== */
(function () {
  "use strict";

  var Ascii = window.Ascii;
  if (!Ascii) return;
  var doc = document, reduit = Ascii.reduit, C = Ascii.COULEURS, borne = Ascii.borne;

  // Couleur de base de chaque sorte de case.
  // « trait » = cadres, flèches, axes, renvois └─, cases vides ░ : ils portent le sens de la
  // figure, donc au moins 3:1 sur le fond (--structure #56609a : 3,4:1). La trame de points,
  // simple décor, reste très sombre (« grille »).
  var TONS = { trait: C.structure, texte: C.doux, fort: C.titre, accent: C.menthe, point: C.structure, grille: "#161c36", nom: C.doux };
  var STRUCTURE = /[─│┌┐└┘├┤┬┴┼═║►◄▲▼●○░▒▓█]/;
  var LETTRE = /[0-9A-Za-zÀ-ÿ]/;
  // Blocs : dessinés en points (comme le caractère dans une police), pas en aplat transparent.
  // ░ = 1 point sur 4, ▒ = un damier, ▓ = 3 points sur 4, █ = plein.
  var NIVEAU = { "░": 1, "▒": 2, "▓": 3, "█": 4 };
  var SECHAGE = 650;                                  // ms : l'encre de l'agent sèche
  var TETE = 60;                                      // ms : la « tête d'écriture » (un pavé de couleur)
  var REFLET_PERIODE = 9000, REFLET_DUREE = 2400;     // ms : un reflet de 2,4 s toutes les 9 s
  var TAILLE_MIN = 12;                                // px : jamais de texte de figure plus petit
  var MAX_SALES = 90;                                 // au-delà, on recopie toute la couche (plus simple)

  function sortieCubique(u) { return 1 - Math.pow(1 - u, 3); }
  function points(attr) {
    if (!attr) return [];
    return attr.trim().split(/\s+/).map(function (p) { return p.split(",").map(Number); });
  }

  function Figure(el) {
    this.el = el;
    var srcs = el.querySelectorAll("[data-figure-src]");
    this.multi = srcs.length > 0;
    this.sources = this.multi ? Array.prototype.slice.call(srcs) : [el.querySelector("pre")];
    if (!this.sources[0]) throw new Error("figure sans <pre>");
    this.enseigne = !this.multi && this.sources[0].hasAttribute("data-enseigne");
    this.grille = el.getAttribute("data-grille") !== "non" && !this.multi;
    this.tonFixe = el.getAttribute("data-ton");
    this.vague = el.getAttribute("data-ecriture") === "vague";
    this.separees = el.getAttribute("data-cases") === "separees";
    this.flux = points(el.getAttribute("data-flux"));
    this.pouls = points(el.getAttribute("data-pouls"));
    this.radar = el.hasAttribute("data-radar") ? el.getAttribute("data-radar").split(",").map(Number) : null;
    this.reflet = el.hasAttribute("data-reflet");
    // « vie » continue (paquet, pouls, radar) : une image à chaque passage de la boucle.
    // Le reflet seul ne demande des images que pendant son passage (2,4 s toutes les 9 s).
    this.vieContinue = !reduit && !!(this.flux.length || this.pouls.length || this.radar);
    this.vie = this.vieContinue || (!reduit && this.reflet);
    this.refletDebut = 0;
    this.minuterie = 0;

    // Le dessin est posé dans une boîte qui peut défiler horizontalement (téléphone)
    if (!this.multi && !this.enseigne) {
      var pre = this.sources[0];
      this.aide = doc.createElement("p");
      this.aide.className = "figure-aide";
      this.aide.setAttribute("aria-hidden", "true");
      this.aide.textContent = "← faire glisser la figure →";
      this.boite = doc.createElement("div");
      this.boite.className = "figure-defile";
      pre.parentNode.insertBefore(this.aide, pre);
      pre.parentNode.insertBefore(this.boite, pre);
      this.boite.appendChild(pre);
    }
    this.deborde = false;

    this.cv = doc.createElement("canvas");
    this.cv.className = "figure-toile";
    this.cv.setAttribute("aria-hidden", "true");
    var parent = this.boite || el;
    parent.insertBefore(this.cv, parent.firstChild);
    this.ctx = this.cv.getContext("2d");
    this.couche = doc.createElement("canvas");        // couche fixe : trame + cases déjà sèches
    this.cc = this.couche.getContext("2d");

    this.ecriture = false;
    this.frais = [];                                  // cases à l'encre encore fraîche
    this.sales = [];                                  // cases peintes par la « vie » à l'image précédente
    this.toutRepeindre = true;
    this.visible = false;
    // Avec l'essaim, la figure attend (cachée) qu'un agent vienne l'écrire : rien à peindre ni à animer d'ici là
    this.attente = !!Ascii.essaim && el.hasAttribute("data-piece");
    this.dessiner = this.dessiner.bind(this);

    this.lire();
    this.mesurer();
    this.aJour = false;
    el.classList.add("vivante");
    // Sans essaim (mouvement réduit), la figure est peinte tout de suite, une fois, immobile.
    if (!this.attente) this.peindre(performance.now(), true);

    var self = this, largeurPrec = el.clientWidth;
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (Math.abs(el.clientWidth - largeurPrec) < 1) return;
      largeurPrec = el.clientWidth;
      // on remesure à l'image suivante (pas dans le rappel : changer la police relancerait l'observateur)
      Ascii.boucle(function () { self.mesurer(); self.aJour = false; self.reveiller(); return false; }, 30);
    }).observe(el);
    new IntersectionObserver(function (e) { self.visible = e[0].isIntersecting; self.reveiller(); }).observe(el);
  }

  /* ---------- Lecture du dessin : chaque case non vide devient une cellule ---------- */
  Figure.prototype.lire = function () {
    var self = this;
    this.cellules = [];
    this.cols = 0; this.rows = 0;
    this.listes = null; this.reportees = null; this.derniere = null;   // plan d'écriture à refaire
    this.versionLue = this.sources[0].__version;     // texte généré (enseigne) : quelle version a-t-on lue ?
    this.sources.forEach(function (src, s) {
      var col = 0, ligne = 0;
      (function parcourir(noeud, ton) {
        for (var n = noeud.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 3) {
            var txt = n.nodeValue;
            for (var i = 0; i < txt.length; i++) {
              var car = txt[i];
              if (car === "\n") { ligne++; col = 0; continue; }
              if (car !== " " && car !== " ") self.cellules.push({ s: s, c: col, r: ligne, car: car, ton: ton, ecrit: 0, encre: -1 });
              col++;
              if (col > self.cols) self.cols = col;
            }
          } else if (n.nodeType === 1 && !n.classList.contains("sr")) {
            parcourir(n, n.tagName === "B" ? "accent" : n.tagName === "I" ? "fort" : ton);
          }
        }
      })(src, null);
      if (ligne + 1 > self.rows) self.rows = ligne + 1;
    });
    // Index (source, ligne, colonne) → cellule, pour trouver les voisines
    this.index = new Map();
    this.cellules.forEach(function (c, i) { c.i = i; self.index.set(self.cle(c.s, c.c, c.r), i); });
    // Structure (traits, cadres) ou texte (étiquettes) ? Et couleur de base.
    this.cellules.forEach(function (c) {
      var lettre = LETTRE.test(c.car);
      var voisinLettre = [-1, 1].some(function (d) {
        var j = self.index.get(self.cle(c.s, c.c + d, c.r));
        return j !== undefined && LETTRE.test(self.cellules[j].car);
      });
      c.texte = lettre || (!STRUCTURE.test(c.car) && voisinLettre);
      c.bloc = NIVEAU[c.car] || 0;
      c.g = Ascii.idGlyphe(c.car);
      if (!c.ton) c.ton = self.tonFixe || (c.texte ? "texte" : c.car === "·" ? "point" : "trait");
    });
    this.preparerVie();
  };

  Figure.prototype.cle = function (s, c, r) { return (s * 4096 + r) * 4096 + c; };

  // Après un changement du texte du <pre> (l'enseigne du pied de page)
  Figure.prototype.relire = function () {
    this.lire(); this.mesurer(); this.aJour = false; this.reveiller();
  };

  /* ---------- Mesures (au démarrage et au redimensionnement seulement) ---------- */
  Figure.prototype.mesurer = function () {
    var el = this.el, src0 = this.sources[0];
    var famille = getComputedStyle(src0).fontFamily;
    var ratio = Ascii.ratioMono(famille);
    var taille, lh, self = this;
    this.dpr = Ascii.dpr();
    this.orig = [];

    if (this.multi) {
      // Plusieurs lignes (les barres) : la police vient du CSS, chaque ligne a sa position
      taille = parseFloat(getComputedStyle(src0).fontSize) || 15;
      var base = el.getBoundingClientRect();
      this.sources.forEach(function (src) {
        var r = src.getBoundingClientRect();
        self.orig.push({ x: r.left - base.left, y: r.top - base.top, h: r.height });
      });
      lh = this.orig[0].h || taille * 1.3;
      this.L = el.clientWidth; this.H = el.clientHeight;
      this.cvX = 0; this.cvY = 0;
      this.ox = 0; this.oy = 0;
    } else {
      var pre = src0;
      if (this.enseigne) {
        taille = parseFloat(pre.style.fontSize) || 12;
        lh = parseFloat(pre.style.lineHeight) || taille;
      } else {
        // La taille de police s'adapte pour que le dessin tienne dans la largeur (12 à 13,5 px).
        // Jamais sous 12 px : sur un téléphone, la figure défile plutôt dans sa boîte.
        var max = parseFloat(el.getAttribute("data-taille-max")) || 13.5;
        taille = Math.floor(borne(el.clientWidth / (this.cols * ratio), TAILLE_MIN, max) * 4) / 4;
        lh = Math.round(taille * 1.36 * 100) / 100;
        pre.style.fontSize = taille + "px";
        pre.style.lineHeight = lh + "px";
      }
      this.cvX = pre.offsetLeft; this.cvY = pre.offsetTop;
      this.orig.push({ x: 0, y: 0, h: lh });
      this.L = Math.ceil(this.cols * ratio * taille + 2);
      this.H = Math.ceil(this.rows * lh) + 2;
      if (this.boite) {
        // Le dessin tient-il dans sa boîte ? (marges intérieures égales à gauche et à droite)
        var place = this.boite.clientWidth - 2 * this.cvX;
        if (this.L > place && this.L - place <= 6) this.L = place;       // la marge des dernières tuiles : coupée
        var deborde = this.L > place + 1;
        if (deborde !== this.deborde) {
          this.deborde = deborde;
          el.classList.toggle("deborde", deborde);                         // affiche « ← faire glisser → »
          if (deborde) this.boite.tabIndex = 0; else this.boite.removeAttribute("tabindex");   // défilable au clavier
        }
      }
      // Position du dessin dans la figure, pour les agents (la boîte a peut-être déjà défilé)
      var rf = el.getBoundingClientRect(), rp = pre.getBoundingClientRect();
      this.ox = rp.left - rf.left + (this.boite ? this.boite.scrollLeft : 0);
      this.oy = rp.top - rf.top;
    }
    this.taille = taille; this.lh = lh; this.cw = ratio * taille;
    var dpr = this.dpr;
    this.cv.width = this.couche.width = Math.max(1, Math.round(this.L * dpr));
    this.cv.height = this.couche.height = Math.max(1, Math.round(this.H * dpr));
    this.cv.style.width = this.L + "px";
    this.cv.style.height = this.H + "px";
    this.cv.style.left = this.cvX + "px";
    this.cv.style.top = this.cvY + "px";
    this.toutRepeindre = true;                        // un canvas redimensionné est vide
    this.sales.length = 0;

    // Atlas partagé et numéros de teintes (une fois ici, jamais par case et par image)
    var A = this.atlas = Ascii.atlas(taille, this.cw, lh, dpr);
    this.chaud = false;                               // tuiles pas encore préparées (voir prechauffer)
    this.motifs = {};                                 // motifs de points des blocs ░ ▒ ▓ (selon le dpr)
    this.teintes = {};
    for (var t in TONS) this.teintes[t] = A.teinte(TONS[t]);
    this.teintesAgents = Ascii.AGENTS.map(function (a) { return A.teinte(a.couleur); });
    this.couleursAgents = Ascii.AGENTS.map(function (a) { return a.couleur; });

    // Position de chaque case : en pixels de l'écran (dessin) et en px CSS dans la figure (agents)
    var ecart = this.separees ? Math.max(1, Math.round(2 * dpr)) : 0;   // espace entre deux blocs séparés
    var LW = this.cv.width, LH = this.cv.height;
    this.cellules.forEach(function (c) {
      var o = self.orig[c.s], hl = self.multi ? o.h : lh;
      var x = o.x + c.c * self.cw, y = o.y + c.r * hl;
      c.lx = self.ox + x + self.cw / 2; c.ly = self.oy + y + hl / 2;
      c.x = Math.round(x * dpr); c.y = Math.round((y + (hl - lh) / 2) * dpr);
      // un bloc : un rectangle aligné sur les pixels de l'écran (les points du motif restent nets)
      c.bx = Math.round(x * dpr); c.by = Math.round((y + hl * 0.14) * dpr);
      c.bw = Math.round((x + self.cw) * dpr) - c.bx - ecart; c.bh = Math.round(hl * 0.72 * dpr);
      // rectangle à réparer quand la « vie » a peint cette case (limité au canvas)
      var sx = c.bloc ? c.bx : c.x, sy = c.bloc ? c.by : c.y;
      c.sx = Math.max(0, sx); c.sy = Math.max(0, sy);
      c.sw = Math.min(LW, sx + (c.bloc ? c.bw : A.tw)) - c.sx; c.sh = Math.min(LH, sy + (c.bloc ? c.bh : A.th)) - c.sy;
      c.teinte = self.teintes[c.ton];
      c.couleur = TONS[c.ton];
    });
    // Trame de points : une case vide sur deux (seulement là où le dessin n'écrira rien)
    this.trame = [];
    if (this.grille) {
      var gp = Ascii.idGlyphe("·");
      var self2 = this;
      var texteA = function (c, r) { var j = self2.index.get(self2.cle(0, c, r)); return j !== undefined && self2.cellules[j].texte; };
      for (var r = 0; r < this.rows; r++) for (var c = r % 2; c < this.cols; c += 2) {
        if (this.index.has(this.cle(0, c, r))) continue;
        if (texteA(c - 1, r) || texteA(c + 1, r)) continue;     // pas de point entre deux mots d'une étiquette
        this.trame.push({ c: c, r: r, x: Math.round(c * this.cw * dpr), y: Math.round(r * lh * dpr), g: gp });
      }
    }
    this.gPoint = Ascii.idGlyphe("·");
    if (this.radar) this.preparerRadar();
  };

  /* ---------- Préparation de la « vie » (une fois) ---------- */
  Figure.prototype.preparerVie = function () {
    var self = this;
    this.casesFlux = [];
    this.longueurFlux = 0;
    var vus = {};
    this.flux.forEach(function (p, i) {
      if (i === 0) return;
      var a = self.flux[i - 1], dx = p[0] - a[0], dy = p[1] - a[1], pas = Math.max(Math.abs(dx), Math.abs(dy));
      for (var s = 0; s <= pas; s++) {
        var cc = Math.round(a[0] + dx * s / pas), rr = Math.round(a[1] + dy * s / pas);
        var j = self.index.get(self.cle(0, cc, rr));
        if (j !== undefined && !vus[j]) { vus[j] = true; self.casesFlux.push({ i: j, pos: self.longueurFlux + s }); }
      }
      self.longueurFlux += pas;
    });
    this.casesPouls = [];
    this.pouls.forEach(function (p) {
      var j = self.index.get(self.cle(0, p[0], p[1]));
      if (j !== undefined) self.casesPouls.push(j);
    });
    // Reflet : les cases rangées par colonne (on ne regarde que la bande éclairée)
    this.parColonne = [];
    if (this.reflet) this.cellules.forEach(function (c) { (self.parColonne[c.c] = self.parColonne[c.c] || []).push(c.i); });
  };

  Figure.prototype.preparerRadar = function () {
    var cx = this.radar[0], cy = this.radar[1], k = this.radar[2] || 2;
    function polaire(o) { o.angle = Math.atan2(cy - o.r, (o.c - cx) / k); o.rayon = Math.hypot((o.c - cx) / k, cy - o.r); }
    this.cellules.forEach(polaire);
    this.trame.forEach(polaire);
  };

  /* ---------- Couche fixe ---------- */
  Figure.prototype.reconstruire = function () {
    var cc = this.cc, A = this.atlas;
    this.aJour = true;
    this.toutRepeindre = true;
    cc.setTransform(1, 0, 0, 1, 0, 0);
    cc.clearRect(0, 0, this.couche.width, this.couche.height);
    cc.globalAlpha = 1;
    var tg = this.teintes.grille;
    for (var i = 0; i < this.trame.length; i++) A.poser(cc, A.tuile(this.trame[i].g, tg), this.trame[i].x, this.trame[i].y);
    for (i = 0; i < this.cellules.length; i++) if (this.cellules[i].ecrit >= 0) this.poserCase(cc, this.cellules[i], -1, 1);
  };

  // Motif de points d'un bloc (░ ▒ ▓) dans une couleur : préparé une fois (prechauffer), puis réutilisé
  Figure.prototype.motif = function (couleur, niveau) {
    var m = this.motifs[couleur] || (this.motifs[couleur] = []);
    if (!m[niveau]) {
      var p = Math.max(1, Math.round(this.dpr)), cv = doc.createElement("canvas"), x = cv.getContext("2d");
      cv.width = cv.height = 2 * p;
      x.fillStyle = couleur;
      x.fillRect(0, 0, p, p);                         // ░ : un point sur quatre
      if (niveau >= 2) x.fillRect(p, p, p, p);        // ▒ : un damier
      if (niveau >= 3) x.fillRect(p, 0, p, p);        // ▓ : trois points sur quatre
      m[niveau] = this.ctx.createPattern(cv, "repeat");
    }
    return m[niveau];
  };

  /* Toutes les tuiles dont la figure aura besoin sont dessinées dans l'atlas D'UN COUP, avant la
     première image. Sinon, une tuile créée entre deux drawImage obligerait le navigateur à recopier
     tout l'atlas (1024 × 1024 px) à chaque fois : c'est ce qui rendait les premières images lentes. */
  Figure.prototype.prechauffer = function () {
    var A = this.atlas, vus = {}, niveaux = {}, encres = this.teintesAgents.concat([this.teintes.accent, this.teintes.fort]);
    for (var i = 0; i < this.cellules.length; i++) {
      var c = this.cellules[i];
      if (c.bloc) { niveaux[c.bloc] = true; continue; }   // les blocs ░▒▓█ sont des rectangles, pas des tuiles
      A.tuile(c.g, c.teinte);
      if (!vus[c.g]) { vus[c.g] = true; for (var k = 0; k < encres.length; k++) A.tuile(c.g, encres[k]); }
    }
    A.tuile(this.gPoint, this.teintes.grille);
    A.tuile(this.gPoint, this.teintes.accent);
    // les motifs de points de toutes les couleurs qu'un bloc peut prendre (base, encres, vie)
    var couleurs = this.couleursAgents.concat([C.menthe, C.titre]);
    for (var t in TONS) couleurs.push(TONS[t]);
    for (var n = 1; n < 4; n++) if (niveaux[n]) for (var j = 0; j < couleurs.length; j++) this.motif(couleurs[j], n);
    this.chaud = true;
  };

  // Dessine une case. teinte = -1 → sa couleur de base ; couleur = chaîne déjà prête (pour les blocs).
  // Sur le canvas visible, la case est notée « sale » : elle sera réparée à l'image suivante.
  Figure.prototype.poserCase = function (ctx, c, teinte, alpha, couleur) {
    if (alpha <= 0.01) return;
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    if (c.bloc) {
      var coul = couleur || c.couleur;
      ctx.fillStyle = c.bloc === 4 ? coul : this.motif(coul, c.bloc);
      ctx.fillRect(c.bx, c.by, c.bw, c.bh);
    } else {
      this.atlas.poser(ctx, this.atlas.tuile(c.g, teinte < 0 ? c.teinte : teinte), c.x, c.y);
    }
    ctx.globalAlpha = 1;
    if (ctx === this.ctx && c.sw > 0 && c.sh > 0) this.sales.push(c.sx, c.sy, c.sw, c.sh);
  };
  // Une tuile posée directement (trame, faisceau du radar) : notée « sale » elle aussi
  Figure.prototype.salir = function (x, y) {
    var A = this.atlas, w = Math.min(this.cv.width - x, A.tw), h = Math.min(this.cv.height - y, A.th);
    if (x >= 0 && y >= 0 && w > 0 && h > 0) this.sales.push(x, y, w, h);
  };

  /* ---------- API utilisée par essaim.js ---------- */
  // Tout effacer : seule la trame de points reste (la figure apparaît « vide »)
  Figure.prototype.preparer = function () {
    // l'enseigne du pied de page est générée tard (ascii.js) : on s'assure qu'elle existe, et qu'on
    // a lu son dernier texte, avant de l'écrire
    var src = this.sources[0];
    if (src.__preparer) src.__preparer();
    if (this.versionLue !== src.__version) { this.lire(); this.mesurer(); }
    this.attente = false;
    this.suspendue = false;
    this.cellules.forEach(function (c) { c.ecrit = -1; c.encre = -1; });
    this.frais.length = 0;
    this.ecriture = true;
    this.aJour = false;
    this.reveiller();
  };

  // Ordre d'écriture, réparti entre n agents.
  // - Traits : on les suit comme une plume (parcours en largeur des cases voisines) :
  //   un cadre se dessine depuis son coin, une flèche part de sa boîte.
  // - Étiquettes : ligne par ligne, de gauche à droite, comme une frappe.
  // - « vague » : en diagonale, d'un bord à l'autre.
  Figure.prototype.plan = function (n) {
    var self = this, cel = this.cellules;
    var ordre = cel.map(function (c, i) { return i; });
    if (this.vague) {
      ordre.sort(function (a, b) { return (cel[a].c + cel[a].r * 2.4) - (cel[b].c + cel[b].r * 2.4); });
      this.listes = [ordre];
    } else {
      ordre.sort(function (a, b) { return cel[a].s - cel[b].s || cel[a].r - cel[b].r || cel[a].c - cel[b].c; });
      var vu = new Uint8Array(cel.length), traits = [], texte = [];
      ordre.forEach(function (d) {
        if (cel[d].texte) { texte.push(d); return; }
        if (vu[d]) return;
        var file = [d], tete = 0; vu[d] = 1;
        while (tete < file.length) {
          var i = file[tete++], c = cel[i];
          traits.push(i);
          for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
            var j = self.index.get(self.cle(c.s, c.c + dc, c.r + dr));
            if (j !== undefined && !vu[j] && !cel[j].texte) { vu[j] = 1; file.push(j); }
          }
        }
      });
      this.listes = n > 1 && traits.length && texte.length ? [traits, texte] : [traits.concat(texte)];
    }
    this.progres = this.listes.map(function () { return 0; });
    this.reportees = this.listes.map(function () { return []; });   // cases mises de côté (sous l'écran)
    this.derniere = this.listes.map(function () { return -1; });     // dernière case écrite par chaque agent
    return this.listes.map(function (l) { return l.length; });
  };

  // L'agent n° « ecrivain » a écrit ses k premières cases, avec l'encre de l'agent « agent ».
  // yMax (px CSS, depuis le haut de la figure) = le bas de l'écran : une case plus bas n'est pas
  // écrite maintenant (personne ne la verrait), elle est mise de côté (voir reprendre).
  Figure.prototype.ecrireJusqua = function (ecrivain, k, agent, t, yMax) {
    var liste = this.listes && this.listes[ecrivain];
    if (!liste) return;                               // dessin relu entre-temps (changement de largeur)
    k = Math.min(k, liste.length);
    if (!this.chaud) this.prechauffer();
    if (!this.aJour) this.reconstruire();
    for (var n = this.progres[ecrivain]; n < k; n++) {
      var c = this.cellules[liste[n]];
      if (!c || c.ecrit >= 0) continue;
      if (yMax !== undefined && c.ly > yMax) this.reportees[ecrivain].push(c);
      else this.encrer(ecrivain, c, agent, t);
    }
    if (k > this.progres[ecrivain]) this.progres[ecrivain] = k;
  };
  // Une case écrite : encre fraîche de l'agent, et sa couleur de base va dans la couche, une fois pour toutes
  Figure.prototype.encrer = function (ecrivain, c, agent, t) {
    c.ecrit = t; c.encre = agent; this.frais.push(c);
    this.poserCase(this.cc, c, -1, 1);
    this.derniere[ecrivain] = c.i;
  };
  // Écrit (dans l'ordre) au plus « max » cases mises de côté qui sont maintenant au-dessus de yMax.
  // Renvoie le nombre de cases écrites.
  Figure.prototype.reprendre = function (ecrivain, max, agent, t, yMax) {
    var r = this.reportees[ecrivain], n = 0, i = 0;
    while (i < r.length && n < max) {
      if (r[i].ecrit >= 0) { r.splice(i, 1); continue; }          // déjà écrite (tout affiché d'un coup)
      if (r[i].ly <= yMax) { this.encrer(ecrivain, r.splice(i, 1)[0], agent, t); n++; }
      else i++;
    }
    return n;
  };
  // La plus haute des cases mises de côté (px CSS depuis le haut de la figure), Infinity s'il n'y en a pas
  Figure.prototype.premiereReportee = function (ecrivain) {
    var r = this.reportees[ecrivain], y = Infinity;
    for (var i = 0; i < r.length; i++) if (r[i].ly < y) y = r[i].ly;
    return y;
  };

  // Où se trouve la plume de l'agent (px CSS, par rapport au coin de la figure) : sa dernière case écrite
  Figure.prototype.tete = function (ecrivain) {
    var liste = this.listes && this.listes[ecrivain];
    if (!liste || !liste.length) return null;
    var i = this.derniere ? this.derniere[ecrivain] : -1;
    var c = this.cellules[i >= 0 ? i : liste[0]];
    return c ? { x: c.lx, y: c.ly } : null;
  };

  // L'agent attend qu'on fasse défiler (tout ce qui reste à écrire est sous l'écran) : une fois
  // l'encre sèche, la figure n'a plus besoin d'images ; elle reprend dès qu'il écrit de nouveau.
  Figure.prototype.suspendre = function (oui) {
    if (this.suspendue === oui) return;
    this.suspendue = oui;
    this.reveiller();
  };

  Figure.prototype.finirEcriture = function () { this.ecriture = false; this.suspendue = false; this.reveiller(); };

  // Tout afficher d'un coup (saut, repli) : on peint tout de suite, même hors de l'écran,
  // pour qu'aucune figure ne reste vide (impression, capture, retour rapide en arrière).
  Figure.prototype.toutEcrire = function () {
    this.attente = false;
    this.suspendue = false;
    this.cellules.forEach(function (c) { c.ecrit = 0; });
    this.frais.length = 0;
    this.ecriture = false;
    this.aJour = false;
    this.peindre(performance.now(), true);
    this.reveiller();
  };

  // Le reflet de fin : l'essaim le déclenche quand la page est construite
  Figure.prototype.declencherReflet = function () {
    this.refletDebut = performance.now() - 200;
    this.reveiller();
  };

  /* ---------- Animation ---------- */
  // Depuis combien de temps (ms) le reflet en cours a-t-il commencé ? (cycle de 9 s)
  Figure.prototype.refletAge = function (t) {
    return ((t - this.refletDebut) % REFLET_PERIODE + REFLET_PERIODE) % REFLET_PERIODE;
  };
  Figure.prototype.aBesoin = function (t) {
    if (this.attente || !this.visible || doc.hidden) return false;
    if ((this.ecriture && !this.suspendue) || this.frais.length > 0) return true;
    if (this.ecriture) return false;                  // écriture suspendue, encre sèche : rien ne bouge
    if (this.vieContinue) return true;
    // reflet seul : des images seulement pendant son passage (+ une image pour l'effacer)
    return this.vie && this.refletAge(t) < REFLET_DUREE + 50;
  };
  Figure.prototype.reveiller = function () {
    var t = performance.now();
    clearTimeout(this.minuterie);
    if (this.aBesoin(t)) { Ascii.boucle(this.dessiner, 20); return; }
    Ascii.arreter(this.dessiner);
    // hors écran ou en attente : rien à peindre maintenant (ce sera fait quand la figure redeviendra visible)
    if (this.visible && !this.attente) this.peindre(t, true);
    this.programmer(t);
  };
  // Entre deux passages du reflet, aucune image : un minuteur réveille la figure au passage suivant
  Figure.prototype.programmer = function (t) {
    clearTimeout(this.minuterie);
    if (!this.reflet || this.vieContinue || reduit || this.attente || !this.visible || doc.hidden) return;
    var self = this;
    this.minuterie = setTimeout(function () { self.reveiller(); }, REFLET_PERIODE - this.refletAge(t) + 5);
  };

  Figure.prototype.dessiner = function (t) {
    if (!this.aBesoin(t)) { this.peindre(t, true); this.programmer(t); return false; }
    this.peindre(t);
    return true;
  };

  // Une image : couche fixe + cases fraîches + vie. « sansVie » = image figée.
  Figure.prototype.peindre = function (t, sansVie) {
    var ctx = this.ctx, A = this.atlas, sales = this.sales, i, c;
    if (!this.chaud) this.prechauffer();
    if (!this.aJour) this.reconstruire();
    // 1. L'encre a séché : la case n'est plus « fraîche » (sa couleur de base est déjà dans la couche)
    for (i = this.frais.length - 1; i >= 0; i--) {
      c = this.frais[i];
      if (c.ecrit < 0) { this.frais.splice(i, 1); continue; }
      if (t - c.ecrit >= SECHAGE) { c.ecrit = 0; this.frais.splice(i, 1); }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    // 2. Le fond = la couche fixe. Quand seule la « vie » bouge (paquet, pouls, reflet), on ne
    //    répare que les cases qu'elle a peintes à l'image précédente (comme les « zones sales »
    //    du champ du hero) au lieu de recopier toute la couche.
    if (!this.toutRepeindre && !this.frais.length && sales.length <= 4 * MAX_SALES) {
      for (i = 0; i < sales.length; i += 4) {
        ctx.clearRect(sales[i], sales[i + 1], sales[i + 2], sales[i + 3]);
        ctx.drawImage(this.couche, sales[i], sales[i + 1], sales[i + 2], sales[i + 3], sales[i], sales[i + 1], sales[i + 2], sales[i + 3]);
      }
    } else {
      ctx.clearRect(0, 0, this.cv.width, this.cv.height);
      ctx.drawImage(this.couche, 0, 0);
    }
    sales.length = 0;
    this.toutRepeindre = false;

    // 3. Les cases fraîches : l'encre de l'agent, posée sur la couleur de base, s'efface en 650 ms
    for (i = 0; i < this.frais.length; i++) {
      c = this.frais[i];
      var age = t - c.ecrit, k = sortieCubique(borne(age / SECHAGE, 0, 1));
      if (c.encre >= 0) {
        this.poserCase(ctx, c, this.teintesAgents[c.encre], 1 - k, this.couleursAgents[c.encre]);
        if (age < TETE) {
          ctx.globalAlpha = 0.7 * (1 - age / TETE);
          ctx.fillStyle = this.couleursAgents[c.encre];
          ctx.fillRect(c.x, c.y + this.lh * this.dpr * 0.18, this.cw * this.dpr - 1, this.lh * this.dpr * 0.64);
          ctx.globalAlpha = 1;
        }
      }
    }

    // 4. La vie (seulement une fois le dessin écrit)
    if (sansVie || !this.vie || this.ecriture) return;
    var T = t / 1000, ta = this.teintes.accent, e;
    // paquet de données qui parcourt le chemin data-flux (16 cases par seconde)
    if (this.casesFlux.length) {
      var pos = (T * 16) % (this.longueurFlux + 14);
      for (i = 0; i < this.casesFlux.length; i++) {
        var d = pos - this.casesFlux[i].pos;
        e = d >= 0 && d < 9 ? (1 - d / 9) * (1 - d / 9) : d < 0 && d > -1.5 ? 1 + d / 1.5 : 0;
        if (e > 0.02) this.poserCase(ctx, this.cellules[this.casesFlux[i].i], ta, e, C.menthe);
      }
    }
    // cases qui pulsent
    for (i = 0; i < this.casesPouls.length; i++) this.poserCase(ctx, this.cellules[this.casesPouls[i]], ta, 0.55 + 0.45 * Math.sin(T * 3.2), C.menthe);
    // radar : un faisceau qui balaie le demi-cercle en va-et-vient, avec une traînée
    if (this.radar) {
      var phi = Math.PI / 2 + (Math.PI / 2 + 0.12) * Math.sin(T * 0.55), sens = Math.cos(T * 0.55) >= 0 ? 1 : -1;
      for (i = 0; i < this.cellules.length; i++) {
        c = this.cellules[i];
        if (c.rayon > 12.6) continue;
        var delta = (phi - c.angle) * sens;
        if (delta >= -0.04 && delta < 0.9) this.poserCase(ctx, c, ta, Math.exp(-Math.max(0, delta) * 4.2) * (c.texte ? 0.7 : 1), C.menthe);
      }
      for (i = 0; i < this.trame.length; i++) {
        var q = this.trame[i];
        if (q.rayon > 12.6) continue;
        var dq = (phi - q.angle) * sens;
        if (dq >= -0.04 && dq < 0.9) {
          ctx.globalAlpha = 0.75 * Math.exp(-Math.max(0, dq) * 4.2);
          A.poser(ctx, A.tuile(this.gPoint, ta), q.x, q.y);
          this.salir(q.x, q.y);
        }
      }
      // le faisceau lui-même : une ligne de points menthe
      var rcx = this.radar[0], rcy = this.radar[1], rk = this.radar[2] || 2;
      for (var rr = 0.8; rr < 12.4; rr += 0.5) {
        var bc = Math.round(rcx + Math.cos(phi) * rr * rk), br = Math.round(rcy - Math.sin(phi) * rr);
        if (br < 0 || br >= rcy || this.index.has(this.cle(0, bc, br))) continue;
        var fx = Math.round(bc * this.cw * this.dpr), fy = Math.round(br * this.lh * this.dpr);
        ctx.globalAlpha = 0.65 * (1 - rr / 14);
        A.poser(ctx, A.tuile(this.gPoint, ta), fx, fy);
        this.salir(fx, fy);
      }
      ctx.globalAlpha = 1;
    }
    // reflet : une bande claire traverse le dessin (toutes les 9 s, ou à la fin de la construction)
    if (this.reflet) {
      var u = this.refletAge(t) / REFLET_DUREE;
      if (u < 1) {
        var largeur = Math.max(3, this.cols * 0.035), x = (-0.1 + 1.2 * u) * this.cols, tf = this.teintes.fort;
        for (var col = Math.max(0, Math.floor(x - 2.5 * largeur)); col <= Math.min(this.cols - 1, Math.ceil(x + 2.5 * largeur)); col++) {
          var liste = this.parColonne[col];
          if (!liste) continue;
          var ec = Math.exp(-((col - x) / largeur) * ((col - x) / largeur)) * 0.95;
          for (var j = 0; j < liste.length; j++) this.poserCase(ctx, this.cellules[liste[j]], tf, ec, C.titre);
        }
      }
    }
  };

  /* ---------- Démarrage : toutes les figures de la page ---------- */
  Ascii.Figure = Figure;
  Ascii.figures = [];
  doc.querySelectorAll("[data-figure]").forEach(function (el) {
    try { el.figure = new Figure(el); Ascii.figures.push(el.figure); }
    catch (e) { el.classList.remove("vivante"); /* le <pre> reste affiché tel quel */ }
  });
  // Retour sur l'onglet : les figures visibles reprennent leur vie
  doc.addEventListener("visibilitychange", function () { if (!doc.hidden) Ascii.figures.forEach(function (f) { f.reveiller(); }); });
})();
