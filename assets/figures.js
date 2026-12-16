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
                                             (4e nombre facultatif : rayon en lignes, 12,4 par défaut)
             data-radar-etiquettes         ← les libellés des points (<span data-etiquette="nom">● nom</span>,
                                             dans le <pre>) n'apparaissent que quand le faisceau
                                             balaie leur point, un à la fois, ~1,8 s
             data-radar-etiquettes="sillage" ← beaucoup de points : chaque libellé vit sa vie (tapé,
                                             tenu 1,8 s, effacé), plusieurs restent visibles dans le
                                             sillage du faisceau ; les points clignotent dans leur
                                             couleur. Libellés en calques possibles : <pre data-calque
                                             data-etiquette="nom" data-point="col,ligne" hidden>
                                             (ils peuvent passer sur les anneaux, qu'ils effacent)
             data-pouls-decales            ← les cases qui pulsent ne pulsent pas toutes ensemble
             data-reflet                   ← un reflet balaie le dessin de temps en temps
             data-defile="centre"          ← trop large pour l'écran : la boîte commence au milieu
             data-survol                   ← libellés révélés au survol / focus / toucher (la frise) :
                                             chaque libellé est un <pre data-calque data-etiquette="nom"
                                             hidden> (même grille que le dessin, il peut en recouvrir
                                             d'autres : un seul est visible à la fois), et un
                                             <button data-etiquette="nom" data-zone="c0,l0,c1,l1"
                                             aria-label="texte"> transparent est posé sur son point ou sa
                                             période (zone en cases, bornes comprises ; 44 px au moins)
             data-traits="lignes"          ← les traits de boîte (─ │ ┌ ╭ ┄ ╪ …) sont tracés en lignes
                                             continues d'une case à l'autre (sans jours, sans police)
             data-pistes="a>b:x,y x,y;…"   ← circuit : pistes nommées « source>cible » (de la source vers la
                                             cible) ; les éléments [data-zone] de la figure (liens, boutons)
                                             portent data-cible="a" : au survol / focus, la cible, ses pistes et
                                             les cibles au bout s'allument, des paquets circulent ; au repos, un
                                             paquet parcourt les pistes l'une après l'autre
             data-ordre                    ← ordre d'écriture imposé par le dessin : <span data-o="3"
                                             data-e="1" data-sens="haut"> (o = rang, e = agent 0 ou 1,
                                             sens : lignes de haut en bas par défaut, « haut » = depuis
                                             le bas, « gauche » = de droite à gauche ;
                                             data-attente="k" : k pas vides avant ce groupe, une pause)
             data-ecriture="vague"         ← écrit en diagonale (sinon : plume + étiquettes)
             data-ecrivains="1"            ← un seul agent écrit
             data-grille="non"             ← pas de trame de points derrière
             data-cases="separees"         ← blocs ░ █ séparés (on les compte : 1 case = 1 chose)
             data-ton="nom">               ← couleur de base de toutes les cases
       <pre role="img" aria-label="…">…<b>accent menthe</b>…<i>indigo fort</i>…</pre>
       <figcaption>…</figcaption>
     </figure>
   Tons : <b> menthe, <i> indigo fort, <s> discret (décor : contour d'une carte…).
   Blocs : ░ ▒ ▓ █ sont dessinés en points (1 sur 4, damier, 3 sur 4, plein) ;
   ▁ ▂ ▃ ▄ ▅ ▆ ▇ sont des blocs pleins de 1/8 à 7/8 de haut, posés sur le bas
   de la case (histogrammes). Tous sont des rectangles : ils ne dépendent pas
   de la police (Windows compris).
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
  var TONS = { trait: C.structure, texte: C.doux, fort: C.titre, accent: C.menthe, point: C.structure, grille: "#161c36", nom: C.doux, discret: C.pale };
  var STRUCTURE = /[─│┌┐└┘├┤┬┴┼═║►◄▲▼●○░▒▓█▁▂▃▄▅▆▇╭╮╰╯┄┆╪◎▌]/;
  // Traits de boîte tracés en lignes (data-traits="lignes") : bras n, s, e, o ; r = coin arrondi ;
  // t = tirets ; p = pont (la verticale passe par-dessus l'horizontale, coupée de part et d'autre)
  var BOITE = {};
  [["─", "eo"], ["│", "ns"], ["┌", "es"], ["┐", "os"], ["└", "ne"], ["┘", "no"], ["├", "nse"], ["┤", "nso"], ["┬", "eos"],
   ["┴", "neo"], ["┼", "nseo"], ["╭", "esr"], ["╮", "osr"], ["╰", "ner"], ["╯", "nor"], ["┄", "eot"], ["┆", "nst"], ["╪", "nseop"]
  ].forEach(function (p) { var f = {}; p[1].split("").forEach(function (k) { f[k] = true; }); BOITE[p[0]] = f; });
  var LETTRE = /[0-9A-Za-zÀ-ÿ]/;
  // Blocs : dessinés en points (comme le caractère dans une police), pas en aplat transparent.
  // ░ = 1 point sur 4, ▒ = un damier, ▓ = 3 points sur 4, █ = plein.
  var NIVEAU = { "░": 1, "▒": 2, "▓": 3, "█": 4 };
  // Blocs pleins partiels (histogrammes) : la part de la hauteur de la case, depuis le bas
  var HAUT = { "▁": 1 / 8, "▂": 2 / 8, "▃": 3 / 8, "▄": 4 / 8, "▅": 5 / 8, "▆": 6 / 8, "▇": 7 / 8 };
  var TENUE = 1800, SORTIE = 350, FRAPPE = 24;        // ms : libellé de radar affiché, son effacement, un caractère tapé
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
    // sans data-figure-src : le <pre> du dessin, puis ses calques (libellés révélés au survol)
    this.sources = this.multi ? Array.prototype.slice.call(srcs)
      : [el.querySelector("pre:not([data-calque])")].concat(Array.prototype.slice.call(el.querySelectorAll("pre[data-calque]")));
    if (!this.sources[0]) throw new Error("figure sans <pre>");
    this.enseigne = !this.multi && this.sources[0].hasAttribute("data-enseigne");
    this.grille = el.getAttribute("data-grille") !== "non" && !this.multi;
    this.tonFixe = el.getAttribute("data-ton");
    this.vague = el.getAttribute("data-ecriture") === "vague";
    this.separees = el.getAttribute("data-cases") === "separees";
    this.flux = points(el.getAttribute("data-flux"));
    this.pouls = points(el.getAttribute("data-pouls"));
    this.radar = el.hasAttribute("data-radar") ? el.getAttribute("data-radar").split(",").map(Number) : null;
    this.rayonRadar = this.radar ? this.radar[3] || 12.4 : 0;
    this.etiquettes = !!this.radar && el.hasAttribute("data-radar-etiquettes");
    this.sillage = this.etiquettes && el.getAttribute("data-radar-etiquettes") === "sillage";
    this.vivants = {};                                // sillage : libellé (n° de groupe) → instant où il a été révélé
    this.decales = this.etiquettes || el.hasAttribute("data-pouls-decales");
    this.etiq = null; this.etiqSortante = null; this.phiPrec = null;
    this.survol = el.hasAttribute("data-survol");
    this.ordre = el.hasAttribute("data-ordre");
    this.cibles = Array.prototype.slice.call(el.querySelectorAll("[data-zone]"));
    this.epingle = null;
    this.lignes = el.getAttribute("data-traits") === "lignes";
    this.circuit = el.hasAttribute("data-pistes");
    this.actif = null; this.actifSortie = null;
    this.reflet = el.hasAttribute("data-reflet");
    // « vie » continue (paquet, pouls, radar) : une image à chaque passage de la boucle.
    // Le reflet seul ne demande des images que pendant son passage (2,4 s toutes les 9 s).
    this.vieContinue = !reduit && !!(this.flux.length || this.pouls.length || this.radar || this.circuit);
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

    if (this.cibles.length) this.brancherCibles();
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
    var groupes = this.groupes = [];                  // libellés des points du radar (data-etiquette)
    groupes.parNom = {};
    // même valeur de data-etiquette = même libellé (un libellé sur deux lignes : deux <span> de même nom)
    function groupe(n, grp) {
      if (!n.hasAttribute("data-etiquette")) return grp;
      var nomG = n.getAttribute("data-etiquette");
      var g2 = nomG && groupes.parNom[nomG] !== undefined ? groupes.parNom[nomG] : groupes.length;
      if (g2 === groupes.length) { groupes.push({ cases: [], point: -1, nom: nomG }); if (nomG) groupes.parNom[nomG] = g2; }
      return g2;
    }
    var ORD0 = { o: 0, e: 0, sens: "" };
    this.sources.forEach(function (src, s) {
      var col = 0, ligne = 0;
      var g0 = s > 0 ? groupe(src, -1) : -1;
      // calque de libellé d'un radar : son point est dans le dessin principal (data-point="col,ligne")
      if (g0 >= 0 && src.hasAttribute("data-point")) groupes[g0].pointXY = src.getAttribute("data-point").split(",").map(Number);
      (function parcourir(noeud, ton, grp, ord) {
        for (var n = noeud.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 3) {
            var txt = n.nodeValue;
            for (var i = 0; i < txt.length; i++) {
              var car = txt[i];
              if (car === "\n") { ligne++; col = 0; continue; }
              if (car !== " " && car !== " ") self.cellules.push({ s: s, c: col, r: ligne, car: car, ton: ton, ecrit: 0, encre: -1, grp: grp, o: ord.o, e: ord.e, sens: ord.sens, attente: ord.attente || 0 });
              col++;
              if (col > self.cols) self.cols = col;
            }
          } else if (n.nodeType === 1 && !n.classList.contains("sr")) {
            var ord2 = ord;
            if (n.hasAttribute("data-o")) ord2 = { o: parseFloat(n.getAttribute("data-o")) || 0, e: n.hasAttribute("data-e") ? +n.getAttribute("data-e") : ord.e, sens: n.getAttribute("data-sens") || "", attente: +n.getAttribute("data-attente") || 0 };
            parcourir(n, n.tagName === "B" ? "accent" : n.tagName === "I" ? "fort" : n.tagName === "S" ? "discret" : ton, groupe(n, grp), ord2);
          }
        }
      })(src, null, g0, ORD0);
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
      c.bloc = NIVEAU[c.car] || (HAUT[c.car] ? 4 : 0);
      c.haut = HAUT[c.car] || 1;
      // libellé d'un point du radar : caché, révélé par le faisceau (sauf mouvement réduit : toujours visible)
      // libellé révélé au survol (data-survol) : tout le calque est caché, renvoi compris (même en mouvement réduit)
      if (c.grp >= 0) {
        if (self.survol) { groupes[c.grp].cases.push(c.i); c.cachee = true; }
        else if (c.s > 0 && self.etiquettes) { groupes[c.grp].cases.push(c.i); c.cachee = !reduit; }   // calque de libellé du radar
        else if (c.texte) { groupes[c.grp].cases.push(c.i); c.cachee = self.etiquettes && !reduit; }
        else if (groupes[c.grp].point < 0) groupes[c.grp].point = c.i;
      }
      c.g = Ascii.idGlyphe(c.car);
      if (!c.ton) c.ton = self.tonFixe || (c.texte ? "texte" : c.car === "·" ? "point" : "trait");
    });
    this.preparerVie();
    if (this.survol) this.preparerSurvol();
    if (this.circuit) this.preparerPistes();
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
      for (var so = 0; so < this.sources.length; so++) this.orig.push({ x: 0, y: 0, h: lh });   // les calques : même grille
      this.L = Math.ceil(this.cols * ratio * taille + 2);
      this.H = Math.ceil(this.rows * lh) + 2;
      // Le <pre> réserve toute la hauteur du dessin. Sans cela, ses dernières lignes vides (la frise :
      // les lignes des textes du bas, qui ne sont que dans les calques) ne comptent pas (un saut de
      // ligne final ne crée pas de ligne), la boîte est plus basse que le canvas et coupe le bas.
      if (!this.enseigne) pre.style.minHeight = this.H + "px";
      if (this.boite) {
        // Le dessin tient-il dans sa boîte ? (marges intérieures égales à gauche et à droite)
        var place = this.boite.clientWidth - 2 * this.cvX;
        if (this.L > place && this.L - place <= 6) this.L = place;       // la marge des dernières tuiles : coupée
        var deborde = this.L > place + 1;
        if (deborde !== this.deborde) {
          this.deborde = deborde;
          el.classList.toggle("deborde", deborde);                         // affiche « ← faire glisser → »
          if (deborde) this.boite.tabIndex = 0; else this.boite.removeAttribute("tabindex");   // défilable au clavier
          // data-defile="centre" (le radar) : sur un écran étroit, on commence au milieu du dessin
          if (deborde && el.getAttribute("data-defile") === "centre") this.boite.scrollLeft = (this.boite.scrollWidth - this.boite.clientWidth) / 2;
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
      if (c.haut < 1) { var hp = Math.max(1, Math.round(c.bh * c.haut)); c.by += c.bh - hp; c.bh = hp; }   // ▁ … ▇ : posé sur le bas
      // rectangle à réparer quand la « vie » a peint cette case (limité au canvas)
      var sx = c.bloc ? c.bx : c.x, sy = c.bloc ? c.by : c.y;
      c.sx = Math.max(0, sx); c.sy = Math.max(0, sy);
      c.sw = Math.min(LW, sx + (c.bloc ? c.bw : A.tw)) - c.sx; c.sh = Math.min(LH, sy + (c.bloc ? c.bh : A.th)) - c.sy;
      if (self.lignes && BOITE[c.car]) {
        // trait de boîte : la case entière, bords entiers (deux cases voisines se touchent sans jour)
        c.tx0 = Math.round(x * dpr); c.tx1 = Math.round((x + self.cw) * dpr); c.ty0 = Math.round(y * dpr); c.ty1 = Math.round((y + hl) * dpr);
        c.sx = Math.max(0, c.tx0); c.sy = Math.max(0, c.ty0); c.sw = Math.min(LW, c.tx1) - c.sx; c.sh = Math.min(LH, c.ty1) - c.sy;
      }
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
    if (this.cibles.length) this.placerCibles();
  };

  /* ---------- Libellés révélés au survol (data-survol : la frise) ---------- */
  var REVELE = 260, EFFACE = 160;                     // ms : un libellé se trace / s'efface
  // Pour chaque libellé : son ancre (le point ou la période, cases du dessin dans sa zone)
  // et l'ordre dans lequel il se trace (le renvoi depuis l'ancre, puis le texte, ligne par ligne)
  Figure.prototype.preparerSurvol = function () {
    var self = this, cel = this.cellules;
    this.zones = {};
    this.cibles.forEach(function (b) { self.zones[b.getAttribute("data-etiquette")] = b.getAttribute("data-zone").split(",").map(Number); });
    this.groupes.forEach(function (G) {
      var z = self.zones[G.nom] || [0, 0, 0, 0], zc = (z[0] + z[2]) / 2, zr = (z[1] + z[3]) / 2;
      G.ancre = cel.filter(function (c) { return c.s === 0 && c.c >= z[0] - 0.01 && c.c <= z[2] + 0.01 && c.r >= z[1] - 0.01 && c.r <= z[3] + 0.01; }).map(function (c) { return c.i; });
      var traits = [], mots = [];
      G.cases.forEach(function (i) { (cel[i].texte ? mots : traits).push(i); });
      traits.sort(function (a, b) { return (Math.abs(cel[a].r - zr) + Math.abs(cel[a].c - zc) / 3) - (Math.abs(cel[b].r - zr) + Math.abs(cel[b].c - zc) / 3); });
      mots.sort(function (a, b) { return cel[a].r - cel[b].r || cel[a].c - cel[b].c; });
      G.ordre = traits.concat(mots);
    });
  };

  // Les boutons transparents posés sur les points et les périodes : survol, focus, toucher
  Figure.prototype.brancherCibles = function () {
    var self = this, el = this.el;
    this.cibles.forEach(function (b) {
      var nom = b.getAttribute("data-etiquette") || b.getAttribute("data-cible"), lien = b.tagName === "A";
      b.addEventListener("pointerenter", function (e) { if (e.pointerType !== "touch") self.montrer(nom); });
      b.addEventListener("pointerleave", function (e) {
        if (e.pointerType !== "touch" && doc.activeElement !== b && self.epingle !== nom) self.cacher(nom);
      });
      b.addEventListener("focus", function () { self.montrer(nom); });
      b.addEventListener("blur", function () { if (self.epingle !== nom) self.cacher(nom); });
      if (!lien) b.addEventListener("click", function () { self.epingle = nom; self.montrer(nom); });   // un toucher : le libellé reste (un lien, lui, s'ouvre)
      b.addEventListener("keydown", function (e) { if (e.key === "Escape") { self.epingle = null; self.cacher(); } });
    });
    // toucher ou clic ailleurs : le libellé épinglé s'en va
    doc.addEventListener("pointerdown", function (e) {
      if (self.epingle && !(e.target.closest && e.target.closest("[data-zone]") && el.contains(e.target))) { self.epingle = null; self.cacher(); }
    }, { passive: true });
  };
  // Position des boutons (px CSS dans la boîte du dessin), au moins 44 × 44 px ;
  // deux points trop proches (août et septembre 2026) se partagent l'espace entre eux ;
  // un point qui recouvre le bout d'une période passe devant elle (CSS : .cible-point)
  Figure.prototype.placerCibles = function () {
    var self = this, R = [];
    if (this.boite && this.cibles[0].parentNode.parentNode !== this.boite) this.boite.appendChild(this.cibles[0].parentNode);
    this.cibles.forEach(function (b) {
      var z = b.getAttribute("data-zone").split(",").map(Number);
      var x0 = self.cvX + z[0] * self.cw, x1 = self.cvX + (z[2] + 1) * self.cw, y0 = self.cvY + z[1] * self.lh, y1 = self.cvY + (z[3] + 1) * self.lh;
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.max(44, x1 - x0), h = Math.max(44, y1 - y0);
      R.push({ b: b, x0: cx - w / 2, x1: cx + w / 2, y0: cy - h / 2, y1: cy + h / 2, cx: cx, petit: z[0] === z[2] });
    });
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      var a = R[i], b = R[j];
      if (!a.petit || !b.petit || a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0) continue;
      var m = (a.cx + b.cx) / 2;
      if (a.cx < b.cx) { a.x1 = m; b.x0 = m; } else { b.x1 = m; a.x0 = m; }
    }
    R.forEach(function (q) {
      var st = q.b.style;
      st.left = q.x0.toFixed(1) + "px"; st.top = q.y0.toFixed(1) + "px";
      st.width = (q.x1 - q.x0).toFixed(1) + "px"; st.height = (q.y1 - q.y0).toFixed(1) + "px";
    });
  };
  // Montrer le libellé « nom » (un seul à la fois), le cacher
  Figure.prototype.montrer = function (nom) {
    if (this.circuit) {
      if (this.actif && this.actif.nom === nom) return;
      var t0 = performance.now();
      // d'une cible à l'autre : le fond reste estompé, seule la surbrillance change
      this.actif = { nom: nom, t0: this.actif || this.actifSortie ? t0 - 1000 : t0 };
      this.actifSortie = null;
      this.reveiller();
      return;
    }
    var g = this.groupes.parNom[nom], t = performance.now();
    if (g === undefined || (this.etiq && this.etiq.g === g)) return;
    if (this.etiq) this.etiqSortante = reduit ? null : { g: this.etiq.g, t0: t };
    this.etiq = { g: g, t0: t };
    this.reveiller();
  };
  Figure.prototype.cacher = function (nom) {
    if (this.circuit) {
      if (!this.actif || (nom !== undefined && this.actif.nom !== nom)) return;
      this.actifSortie = reduit ? null : { nom: this.actif.nom, t0: performance.now() };
      this.actif = null;
      this.toutRepeindre = true;
      this.reveiller();
      return;
    }
    if (!this.etiq || (nom !== undefined && this.groupes.parNom[nom] !== this.etiq.g)) return;
    this.etiqSortante = reduit ? null : { g: this.etiq.g, t0: performance.now() };
    this.etiq = null;
    this.reveiller();
  };
  // Une case de libellé : on efface d'abord ce qui est dessous (trame), puis on la pose
  Figure.prototype.poserEtiq = function (ctx, c, teinte, alpha, couleur) {
    if (alpha <= 0.01) return;
    ctx.clearRect(c.sx, c.sy, c.sw, c.sh);
    this.poserCase(ctx, c, teinte, alpha, couleur);
  };
  Figure.prototype.peindreSurvol = function (ctx, t) {
    var so = this.etiqSortante, e = this.etiq, i, G;
    if (so) {
      var u = (t - so.t0) / EFFACE;
      if (u >= 1) this.etiqSortante = null;
      else { G = this.groupes[so.g]; for (i = 0; i < G.ordre.length; i++) this.poserEtiq(ctx, this.cellules[G.ordre[i]], -1, 1 - u); }
    }
    if (!e) return;
    G = this.groupes[e.g];
    // le renvoi se trace depuis l'ancre, puis le texte se tape ; la tête d'écriture est menthe
    var v = reduit ? 1 : borne((t - e.t0) / REVELE, 0, 1), k = Math.ceil(sortieCubique(v) * G.ordre.length);
    for (i = 0; i < k; i++) {
      if (v < 1 && i >= k - 2) this.poserEtiq(ctx, this.cellules[G.ordre[i]], this.teintes.accent, 1, C.menthe);
      else this.poserEtiq(ctx, this.cellules[G.ordre[i]], -1, 1);
    }
    for (i = 0; i < G.ancre.length; i++) this.poserCase(ctx, this.cellules[G.ancre[i]], this.teintes.accent, 1, C.menthe);   // l'ancre s'allume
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
      // jamais une lettre de libellé caché (une coordonnée décalée la ferait pulser seule à l'écran)
      if (j !== undefined && !self.cellules[j].cachee) self.casesPouls.push(j);
    });
    // Reflet : les cases rangées par colonne (on ne regarde que la bande éclairée)
    this.parColonne = [];
    if (this.reflet) this.cellules.forEach(function (c) { if (!c.cachee) (self.parColonne[c.c] = self.parColonne[c.c] || []).push(c.i); });
  };

  Figure.prototype.preparerRadar = function () {
    var cx = this.radar[0], cy = this.radar[1], k = this.radar[2] || 2;
    function polaire(o) { o.angle = Math.atan2(cy - o.r, (o.c - cx) / k); o.rayon = Math.hypot((o.c - cx) / k, cy - o.r); }
    this.cellules.forEach(polaire);
    this.trame.forEach(polaire);
    var cel = this.cellules;
    var self = this;
    this.couvert = {};                                // cases recouvertes par un calque de libellé (le faisceau n'y passe pas)
    cel.forEach(function (c) { if (c.s > 0) self.couvert[c.r * 4096 + c.c] = true; });
    // libellé en calque : les bandes à effacer sous lui (ligne par ligne, une case de marge de chaque côté),
    // pour qu'aucun point d'anneau ne reste entre ses mots ou entre le point et le libellé
    var tw = this.atlas.tw, th = this.atlas.th, cwp = Math.round(this.cw * this.dpr), LW = this.cv.width;
    this.groupes.forEach(function (g) {
      var lignes = {};
      g.cases.forEach(function (i) {
        var c = cel[i];
        if (c.s === 0) return;
        var b = lignes[c.r] || (lignes[c.r] = [Infinity, -Infinity, c.y]);
        b[0] = Math.min(b[0], c.x); b[1] = Math.max(b[1], c.x);
      });
      g.bandes = [];
      for (var r in lignes) {
        var b = lignes[r], x0 = Math.max(0, b[0] - cwp), x1 = Math.min(LW, b[1] + tw + cwp);
        g.bandes.push([x0, Math.max(0, b[2]), x1 - x0, th]);
      }
    });
    this.groupes.forEach(function (g) {
      if (g.pointXY) { var jp = self.index.get(self.cle(0, g.pointXY[0], g.pointXY[1])); g.point = jp === undefined ? -1 : jp; }
      g.angle = g.point >= 0 ? cel[g.point].angle : null;
      g.cases.sort(function (a, b) { return cel[a].r - cel[b].r || cel[a].c - cel[b].c; });   // ordre de frappe
    });
  };

  // Le faisceau du radar : une ligne de points menthe, du centre vers le bord (angle phi)
  Figure.prototype.faisceau = function (ctx, phi, force) {
    var A = this.atlas, rcx = this.radar[0], rcy = this.radar[1], rk = this.radar[2] || 2, R = this.rayonRadar, ta = this.teintes.accent;
    for (var rr = 0.8; rr < R; rr += 0.5) {
      var bc = Math.round(rcx + Math.cos(phi) * rr * rk), br = Math.round(rcy - Math.sin(phi) * rr);
      if (br < 0 || br >= rcy || this.index.has(this.cle(0, bc, br)) || (this.couvert && this.couvert[br * 4096 + bc] && (reduit || !this.sillage))) continue;
      var fx = Math.round(bc * this.cw * this.dpr), fy = Math.round(br * this.lh * this.dpr);
      ctx.globalAlpha = force * (1 - rr / (R + 1.6));
      A.poser(ctx, A.tuile(this.gPoint, ta), fx, fy);
      if (ctx === this.ctx) this.salir(fx, fy);
    }
    ctx.globalAlpha = 1;
  };

  /* Les libellés du radar : quand le faisceau passe sur un point, son libellé est tapé (24 ms par
     caractère), reste ~1,8 s, puis s'efface. Un seul à la fois : un nouveau chasse le précédent. */
  Figure.prototype.peindreEtiquettes = function (ctx, t, phi) {
    if (this.sillage) { this.peindreSillage(ctx, t, phi); return; }
    var G = this.groupes, prec = this.phiPrec, i, g;
    this.phiPrec = phi;
    if (prec !== null && prec !== phi) for (g = 0; g < G.length; g++) {
      var a = G[g].angle;
      if (a === null || (prec - a) * (phi - a) > 0) continue;
      if (this.etiq && this.etiq.g === g && t - this.etiq.t0 < TENUE) continue;   // déjà affiché (aller-retour du faisceau)
      if (this.etiq && this.etiq.g !== g) this.etiqSortante = { g: this.etiq.g, t0: t, depart: this.alphaEtiq(t, this.etiq) };
      this.etiq = { g: g, t0: t };
    }
    var e = this.etiq;
    if (e) {
      var age = t - e.t0, al = this.alphaEtiq(t, e);
      if (al <= 0) this.etiq = null;
      else {
        var cases = G[e.g].cases, tapes = Math.min(cases.length, Math.floor(age / FRAPPE) + 1);
        for (i = 0; i < tapes; i++) {
          var c = this.cellules[cases[i]];
          if (i === tapes - 1 && tapes < cases.length) this.poserCase(ctx, c, this.teintes.accent, 1, C.menthe);   // la tête de frappe
          else this.poserCase(ctx, c, -1, al);
        }
        if (G[e.g].point >= 0 && age < 600) this.poserCase(ctx, this.cellules[G[e.g].point], this.teintes.accent, 1 - age / 600, C.menthe);
      }
    }
    var so = this.etiqSortante;
    if (so) {
      var u = (t - so.t0) / 200;
      if (u >= 1) this.etiqSortante = null;
      else for (i = 0; i < G[so.g].cases.length; i++) this.poserCase(ctx, this.cellules[G[so.g].cases[i]], -1, so.depart * (1 - u));
    }
  };
  /* ---------- Circuit (data-pistes) : pistes nommées, cibles qui s'allument au survol ---------- */
  var ALLUME = 160;                                   // ms : la surbrillance arrive / repart
  Figure.prototype.preparerPistes = function () {
    var self = this, cel = this.cellules;
    this.pistesC = []; this.zonesC = {}; this.setsC = {};
    (this.el.getAttribute("data-pistes") || "").split(";").forEach(function (def) {
      def = def.trim();
      if (!def) return;
      var k = def.indexOf(":"), nom = def.slice(0, k), pts = points(def.slice(k + 1)), bouts = nom.split(">");
      var cases = [], vus = {};
      pts.forEach(function (p, i) {
        var a = pts[Math.max(0, i - 1)], dx = p[0] - a[0], dy = p[1] - a[1], pas = Math.max(Math.abs(dx), Math.abs(dy));
        for (var s = i === 0 ? 0 : 1; s <= pas; s++) {
          var j = self.index.get(self.cle(0, a[0] + (pas ? Math.round(dx * s / pas) : 0), a[1] + (pas ? Math.round(dy * s / pas) : 0)));
          if (j !== undefined && !vus[j]) { vus[j] = 1; cases.push(j); }
        }
      });
      // la plume tire la piste de sa source à sa cible : rang le long du chemin, pour les cases de cette piste
      var compte = {};
      cases.forEach(function (j) { compte[cel[j].o] = (compte[cel[j].o] || 0) + 1; });
      var oP = +Object.keys(compte).sort(function (a, b) { return compte[b] - compte[a]; })[0];
      cases.forEach(function (j, n) { if (cel[j].o === oP && cel[j].pk === undefined) cel[j].pk = n; });
      self.pistesC.push({ nom: nom, a: bouts[0], b: bouts[1], cases: cases });
    });
    this.cibles.forEach(function (b) {
      var nom = b.getAttribute("data-cible");
      if (!nom) return;
      var z = b.getAttribute("data-zone").split(",").map(Number);
      self.zonesC[nom] = cel.filter(function (c) { return c.s === 0 && c.c >= z[0] && c.c <= z[2] && c.r >= z[1] && c.r <= z[3]; }).map(function (c) { return c.i; });
    });
  };
  // Ce qui s'allume quand « nom » est survolé : sa zone, ses pistes, les zones au bout de ses pistes
  Figure.prototype.ensemble = function (nom) {
    if (this.setsC[nom]) return this.setsC[nom];
    var self = this, vus = {}, cases = [], pistes = [];
    function ajouter(l) { (l || []).forEach(function (j) { if (!vus[j]) { vus[j] = 1; cases.push(j); } }); }
    ajouter(this.zonesC[nom]);
    this.pistesC.forEach(function (p) {
      if (p.a !== nom && p.b !== nom) return;
      pistes.push(p); ajouter(p.cases); ajouter(self.zonesC[p.a === nom ? p.b : p.a]);
    });
    return (this.setsC[nom] = { cases: cases, pistes: pistes });
  };
  // Opacité du dessin : 1 au repos, ~0,38 quand une cible est survolée (fondu de 160 ms, aucun en mouvement réduit)
  Figure.prototype.estompe = function (t) {
    if (this.actif) return 1 - 0.62 * (reduit ? 1 : borne((t - this.actif.t0) / ALLUME, 0, 1));
    if (this.actifSortie) {
      var v = (t - this.actifSortie.t0) / ALLUME;
      if (v >= 1) { this.actifSortie = null; return 1; }
      return 1 - 0.62 * (1 - v);
    }
    return 1;
  };
  Figure.prototype.peindreCircuit = function (ctx, t, sansVie) {
    var A = this.actif || this.actifSortie, i;
    if (!A) return;
    var E = this.ensemble(A.nom), ta = this.teintes.accent;
    var al = this.actif ? (reduit ? 1 : borne((t - A.t0) / ALLUME, 0, 1)) : 1 - borne((t - A.t0) / ALLUME, 0, 1);
    for (i = 0; i < E.cases.length; i++) this.poserCase(ctx, this.cellules[E.cases[i]], ta, al, C.menthe);
    if (reduit || sansVie || !this.actif) return;
    // des paquets circulent, de la source vers la cible, sur chaque piste allumée (14 cases par seconde)
    for (i = 0; i < E.pistes.length; i++) {
      var L = E.pistes[i].cases;
      for (var p = ((t / 1000) * 14) % 9; p < L.length - 1; p += 9) this.paquet(ctx, this.cellules[L[Math.floor(p)]], al);
    }
  };
  // Un paquet de données : un petit carré menthe au centre de la case
  Figure.prototype.paquet = function (ctx, c, alpha) {
    if (!c) return;
    var d = this.dpr, s = Math.max(2, Math.round(Math.min(this.cw, this.lh) * 0.42 * d));
    var x = Math.round(c.x + (this.cw * d - s) / 2), y = Math.round(c.y + (this.lh * d - s) / 2);
    ctx.globalAlpha = alpha; ctx.fillStyle = C.menthe; ctx.fillRect(x, y, s, s); ctx.globalAlpha = 1;
    if (x >= 0 && y >= 0) this.sales.push(x, y, s, s);
  };
  // Un trait de boîte tracé en lignes (data-traits="lignes"), dans la couleur coul
  Figure.prototype.trait = function (ctx, c, coul) {
    var f = BOITE[c.car], d = this.dpr, ep = Math.max(1, Math.round(d));
    var X0 = c.tx0, X1 = c.tx1, Y0 = c.ty0, Y1 = c.ty1;
    var mx = Math.round((X0 + X1) / 2 - ep / 2), my = Math.round((Y0 + Y1) / 2 - ep / 2);
    ctx.fillStyle = coul;
    if (f.t) {                                         // tirets ┄ ┆
      if (f.e) { var L = X1 - X0; ctx.fillRect(X0 + Math.round(L * 0.1), my, Math.round(L * 0.3), ep); ctx.fillRect(X0 + Math.round(L * 0.6), my, Math.round(L * 0.3), ep); }
      else { var Hc = Y1 - Y0; for (var q = 0; q < 3; q++) ctx.fillRect(mx, Y0 + Math.round(Hc * (0.06 + q * 0.333)), ep, Math.round(Hc * 0.2)); }
      return;
    }
    if (f.r) {                                         // coin arrondi ╭ ╮ ╰ ╯
      var rr = Math.min(X1 - X0, Y1 - Y0) * 0.5, cx = mx + ep / 2, cy = my + ep / 2, hx = f.e ? 1 : -1, vy = f.s ? 1 : -1;
      if (hx > 0) ctx.fillRect(Math.round(cx + rr), my, X1 - Math.round(cx + rr), ep); else ctx.fillRect(X0, my, Math.round(cx - rr) - X0, ep);
      if (vy > 0) ctx.fillRect(mx, Math.round(cy + rr), ep, Y1 - Math.round(cy + rr)); else ctx.fillRect(mx, Y0, ep, Math.round(cy - rr) - Y0);
      ctx.strokeStyle = coul; ctx.lineWidth = ep; ctx.beginPath();
      ctx.arc(cx + hx * rr, cy + vy * rr, rr, hx > 0 ? (vy > 0 ? Math.PI : Math.PI / 2) : (vy > 0 ? -Math.PI / 2 : 0), hx > 0 ? (vy > 0 ? Math.PI * 1.5 : Math.PI) : (vy > 0 ? 0 : Math.PI / 2));
      ctx.stroke();
      return;
    }
    var pont = f.p ? Math.round(3 * d) : 0, autre = f.e || f.n || f.s;
    if (f.o) ctx.fillRect(X0, my, mx + (autre ? ep : 0) - X0 - pont, ep);
    if (f.e) ctx.fillRect(mx + pont, my, X1 - mx - pont, ep);
    if (f.n) ctx.fillRect(mx, Y0, ep, my - Y0 + ep);
    if (f.s) ctx.fillRect(mx, my, ep, Y1 - my);
  };
  /* Mode « sillage » : chaque libellé a sa propre vie. Quand le faisceau passe sur son point, il est
     tapé (24 ms par caractère), tenu 1,8 s, puis s'efface en 350 ms ; plusieurs restent visibles en
     même temps, derrière le faisceau. Repassé avant la fin : il reste tenu, sans être retapé. */
  Figure.prototype.peindreSillage = function (ctx, t, phi) {
    var G = this.groupes, prec = this.phiPrec, V = this.vivants, g, i;
    this.phiPrec = phi;
    if (prec !== null && prec !== phi) for (g = 0; g < G.length; g++) {
      var a = G[g].angle;
      if (a === null || (prec - a) * (phi - a) > 0) continue;
      var tape = G[g].cases.length * FRAPPE, v = V[g];
      if (v === undefined || t - v > tape + TENUE + SORTIE) V[g] = t;
      else if (t - v > tape) V[g] = t - tape;
    }
    for (var cle in V) {
      g = +cle;
      var Gg = G[g], age = t - V[cle], n = Gg.cases.length, tapeG = n * FRAPPE;
      if (age > tapeG + TENUE + SORTIE) { delete V[cle]; continue; }
      var al = age < tapeG + TENUE ? 1 : 1 - (age - tapeG - TENUE) / SORTIE;
      var k = Math.min(n, Math.floor(age / FRAPPE) + 1), self = this;
      if (Gg.bandes) Gg.bandes.forEach(function (b) { ctx.clearRect(b[0], b[1], b[2], b[3]); self.sales.push(b[0], b[1], b[2], b[3]); });
      if (Gg.point >= 0 && Gg.bandes && Gg.bandes.length) this.poserCase(ctx, this.cellules[Gg.point], -1, 1);   // la marge a pu rogner le point
      for (i = 0; i < k; i++) {
        // chaque case est effacée puis reposée : rien ne reste collé à l'écran quand le libellé s'en va
        if (i === k - 1 && k < n) this.poserEtiq(ctx, this.cellules[Gg.cases[i]], this.teintes.accent, 1, C.menthe);   // la tête de frappe
        else this.poserEtiq(ctx, this.cellules[Gg.cases[i]], -1, al);
      }
      if (Gg.point >= 0 && age < 600) this.poserEtiq(ctx, this.cellules[Gg.point], this.teintes.accent, 1 - age / 600, C.menthe);
    }
  };
  Figure.prototype.alphaEtiq = function (t, e) {
    var age = t - e.t0;
    return age < TENUE ? 1 : Math.max(0, 1 - (age - TENUE) / SORTIE);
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
    var calques = this.etiquettes && !this.multi, self = this;
    for (i = 0; i < this.cellules.length; i++) {
      var ci = this.cellules[i];
      if (ci.ecrit < 0 || ci.cachee || (calques && ci.s > 0)) continue;
      this.poserCase(cc, ci, -1, 1);
    }
    if (calques) {
      // libellés en calque visibles (mouvement réduit) : ils effacent l'anneau dessous, puis se posent
      var cel = this.cellules;
      this.groupes.forEach(function (g) {
        if (!g.bandes || !g.cases.length || cel[g.cases[0]].cachee || cel[g.cases[0]].ecrit < 0) return;
        g.bandes.forEach(function (b) { cc.clearRect(b[0], b[1], b[2], b[3]); });
        if (g.point >= 0) self.poserCase(cc, cel[g.point], -1, 1);       // la marge a pu rogner le point : on le repose
      });
      for (i = 0; i < cel.length; i++) if (cel[i].s > 0 && cel[i].ecrit >= 0 && !cel[i].cachee) this.poserCase(cc, cel[i], -1, 1);
    }
    // mouvement réduit : le faisceau du radar est figé (tous les libellés sont visibles)
    if (reduit && this.etiquettes) this.faisceau(cc, Math.PI * 0.62, 0.85);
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
      if (this.lignes && BOITE[c.car]) this.trait(ctx, c, couleur || this.atlas.teintes[teinte < 0 ? c.teinte : teinte]);
      else this.atlas.poser(ctx, this.atlas.tuile(c.g, teinte < 0 ? c.teinte : teinte), c.x, c.y);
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
    if (this.ordre) {
      // ordre imposé par le dessin (data-o / data-e / data-sens) : ce que chaque agent écrit, et dans quel ordre
      var cmp = function (a, b) {
        var A = cel[a], B = cel[b];
        if (A.o !== B.o) return A.o - B.o;
        if (A.pk !== undefined && B.pk !== undefined) return A.pk - B.pk;    // une piste : de sa source à sa cible
        if (A.sens === "haut") return B.r - A.r || A.c - B.c;
        if (A.sens === "gauche") return B.c - A.c || A.r - B.r;
        return A.r - B.r || A.c - B.c;
      };
      var parAgent = [[], []];
      ordre.forEach(function (i) { if (!cel[i].cachee) parAgent[cel[i].e ? 1 : 0].push(i); });
      parAgent[0].sort(cmp); parAgent[1].sort(cmp);
      this.listes = n > 1 && parAgent[0].length && parAgent[1].length ? parAgent : [parAgent[0].concat(parAgent[1]).sort(cmp)];
      // data-attente="k" sur un groupe : k pas vides avant lui (la plume s'arrête, puis tire la piste suivante)
      this.listes = this.listes.map(function (l) {
        var out = [], oPrec = null;
        l.forEach(function (i) {
          if (cel[i].o !== oPrec) { for (var k = 0; k < cel[i].attente; k++) out.push(-1); oPrec = cel[i].o; }
          out.push(i);
        });
        return out;
      });
    } else if (this.vague) {
      ordre.sort(function (a, b) { return (cel[a].c + cel[a].r * 2.4) - (cel[b].c + cel[b].r * 2.4); });
      this.listes = [ordre];
    } else {
      ordre.sort(function (a, b) { return cel[a].s - cel[b].s || cel[a].r - cel[b].r || cel[a].c - cel[b].c; });
      var vu = new Uint8Array(cel.length), traits = [], texte = [];
      ordre.forEach(function (d) {
        if (cel[d].cachee) return;                    // libellé du radar : révélé par le faisceau, pas écrit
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
    if (!c.cachee) this.poserCase(this.cc, c, -1, 1);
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
    if (this.survol && !reduit && ((this.etiq && t - this.etiq.t0 < REVELE + 40) || this.etiqSortante)) return true;
    if (this.ecriture) return false;                  // écriture suspendue, encre sèche : rien ne bouge
    if (this.vieContinue) return true;
    // reflet seul : des images seulement pendant son passage (+ une image pour l'effacer)
    return this.vie && this.refletAge(t) < REFLET_DUREE + 50;
  };
  Figure.prototype.reveiller = function () {
    var t = performance.now();
    // pièce terminée par l'essaim alors que la figure était cachée (display:none, ex. la frise
    // horizontale sur téléphone) : elle n'attend plus d'agent, on la peint quand elle apparaît
    if (this.attente && this.el.getAttribute("data-etat") === "fait") this.attente = false;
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
    var estompe = this.circuit ? this.estompe(t) : 1;
    if (estompe < 1) {
      // circuit survolé : tout le dessin s'estompe, la cible et ses pistes seront posées par-dessus
      ctx.clearRect(0, 0, this.cv.width, this.cv.height);
      ctx.globalAlpha = estompe; ctx.drawImage(this.couche, 0, 0); ctx.globalAlpha = 1;
      sales.length = 0;
      this.toutRepeindre = true;                      // l'image suivante repart aussi d'un écran propre
    } else if (!this.toutRepeindre && !this.frais.length && sales.length <= 4 * MAX_SALES) {
      for (i = 0; i < sales.length; i += 4) {
        ctx.clearRect(sales[i], sales[i + 1], sales[i + 2], sales[i + 3]);
        ctx.drawImage(this.couche, sales[i], sales[i + 1], sales[i + 2], sales[i + 3], sales[i], sales[i + 1], sales[i + 2], sales[i + 3]);
      }
    } else {
      ctx.clearRect(0, 0, this.cv.width, this.cv.height);
      ctx.drawImage(this.couche, 0, 0);
    }
    if (estompe >= 1) { sales.length = 0; this.toutRepeindre = false; }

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

    // 3 bis. Le libellé survolé (frise), même pendant l'écriture et en mouvement réduit
    if (this.survol) this.peindreSurvol(ctx, t);
    // 3 ter. Le circuit survolé : la cible, ses pistes, les cibles au bout (et des paquets)
    if (this.circuit) this.peindreCircuit(ctx, t, sansVie);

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
    // circuit au repos : un paquet parcourt les pistes l'une après l'autre (1,6 s chacune)
    if (this.circuit && !this.actif && !this.actifSortie && this.pistesC.length) {
      var Pk = this.pistesC[Math.floor(T / 1.6) % this.pistesC.length], uk = (T % 1.6) / 1.6;
      this.paquet(ctx, this.cellules[Pk.cases[Math.floor(uk * (Pk.cases.length - 1))]], 1);
    }
    // cases qui pulsent
    for (i = 0; i < this.casesPouls.length; i++) {
      if (this.sillage) this.poserEtiq(ctx, this.cellules[this.casesPouls[i]], -1, 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(T * 2.6 + i * 2.1)));   // clignote dans sa couleur
      else this.poserCase(ctx, this.cellules[this.casesPouls[i]], ta, 0.55 + 0.45 * Math.sin(T * 3.2 + (this.decales ? i * 2.1 : 0)), C.menthe);
    }
    // radar : un faisceau qui balaie le demi-cercle en va-et-vient, avec une traînée
    if (this.radar) {
      // (avec libellés : un peu plus lent, pour qu'un libellé ait le temps d'être lu avant le suivant)
      var om = this.sillage ? 0.36 : this.etiquettes ? 0.42 : 0.55;
      var phi = Math.PI / 2 + (Math.PI / 2 + 0.12) * Math.sin(T * om), sens = Math.cos(T * om) >= 0 ? 1 : -1;
      var Rmax = this.rayonRadar + 0.2;
      for (i = 0; i < this.cellules.length; i++) {
        c = this.cellules[i];
        if (c.rayon > Rmax || c.cachee) continue;
        var delta = (phi - c.angle) * sens;
        if (delta >= -0.04 && delta < 0.9) this.poserCase(ctx, c, ta, Math.exp(-Math.max(0, delta) * 4.2) * (c.texte ? 0.7 : 1), C.menthe);
      }
      for (i = 0; i < this.trame.length; i++) {
        var q = this.trame[i];
        if (q.rayon > Rmax) continue;
        var dq = (phi - q.angle) * sens;
        if (dq >= -0.04 && dq < 0.9) {
          ctx.globalAlpha = 0.75 * Math.exp(-Math.max(0, dq) * 4.2);
          A.poser(ctx, A.tuile(this.gPoint, ta), q.x, q.y);
          this.salir(q.x, q.y);
        }
      }
      // le faisceau lui-même : une ligne de points menthe
      this.faisceau(ctx, phi, 0.65);
      if (this.etiquettes) this.peindreEtiquettes(ctx, t, phi);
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
