/* ==========================================================================
   essaim.js — 4 agents ASCII construisent la page sous les yeux du jury
   --------------------------------------------------------------------------
   Principe (étudié sur mushrooms.agency, transposé en ASCII) :
   - Chaque élément marqué data-piece="…" est une PIÈCE. Elle est cachée au
     départ (la classe .essaim est posée dans le <head> : aucun flash).
   - Une pièce n'entre dans la FILE d'attente que lorsqu'elle est VRAIMENT à
     l'écran (20 % d'elle au-dessus des 12 % du bas de l'écran).
   - Ce qui s'écrit de haut en bas (titre, texte, figure) n'est jamais écrit
     sous le bas de l'écran : l'agent attend au bout de la ligne (ou la plume
     au bas de l'écran) qu'on fasse défiler, puis reprend. S'il attend plus
     de 1,5 s, la boucle s'endort jusqu'au prochain défilement.
   - Une GRANDE pièce qui apparaît d'un coup (bloc, filet, liste ou ligne de
     plus de 120 px de haut) attend d'être PRESQUE entière à l'écran : ce qui
     dépasse ne fait pas plus de 20 % d'elle ni plus de 12 % de l'écran (une
     ligne de tableau : dès 60 % visible). Si l'on s'arrête de défiler alors
     qu'elle n'est qu'en partie visible, un agent vient la construire 1,5 s
     plus tard : jamais de trou durable à l'écran.
   - Les longues listes et les tableaux sont découpés en lignes
     (data-piece="rang" ou une figure par ligne) : chaque ligne entre dans la
     file quand ELLE arrive à l'écran.
   - 4 AGENTS (agent:docs, agent:git, agent:ascii, agent:deploy) prennent
     les pièces une par une (110 ms d'écart) et les construisent :
       titre    → curseur « I », caret de sa couleur, le texte est tapé
                  caractère par caractère (rythme humain) ;
       texte    → paragraphe révélé ligne par ligne ;
       liste    → petite liste : toutes ses lignes balayées en parallèle ;
       rang     → UNE ligne de liste ou de tableau, balayée d'un trait ;
       balayage → filets : tracés d'un trait ;
                  (rang et balayage partent du bout le plus proche de
                  l'agent : de gauche à droite ou de droite à gauche,
                  comme une tête d'imprimante) ;
       bloc     → curseur « + », cadre de sélection ┌ ┐ └ ┘ qui grandit
                  avec son badge « L × H », puis la pièce apparaît ;
       cadre    → pareil, mais la pièce n'est jamais cachée (le CTA) ;
       figure   → cadre, puis le dessin est écrit case par case sur canvas
                  (une plume suit les traits, un 2e agent tape les étiquettes ;
                  data-ordre : l'ordre est donné par le dessin, data-duree : sa durée).
   - Une pièce qui attend plus de 5 s apparaît d'office (repli).
   - La frappe (titres, textes) garde toujours son rythme : même quand
     beaucoup de pièces attendent, elle n'est jamais accélérée.
   - Un clic, Échap ou Tab : tout s'affiche tout de suite.
   - On ne joue que sur transform, opacity et clip-path : le texte de la
     page n'est jamais modifié.
   - Une seule boucle (Ascii.boucle) : pas d'autre requestAnimationFrame.
     Dans chaque image : d'abord toutes les LECTURES (mesure d'une pièce
     confiée), ensuite toutes les ÉCRITURES (styles). Le défilement est lu
     dans l'événement « scroll », pas dans la boucle. Les rectangles des
     pièces sont gardés en cache (coordonnées de la page) et remesurés
     seulement quand la page change de taille.
   Adresse : ?essaim=ralenti (tout × 4, pour l'oral) · ?essaim=plein · ?essaim=court
   Sans JavaScript ou avec « réduire les animations » : rien de tout ça.
   ========================================================================== */
(function () {
  "use strict";

  /* ==========================================================================
     RÉGLAGES — tout le rythme de l'essaim se règle ici.
     Durées en millisecondes (ms), vitesses en pixels par seconde (px/s).
     Pour juger à l'œil : ouvrir la page dans un onglet au premier plan,
     changer une valeur, recharger. ?essaim=ralenti multiplie tout par 4.
     ========================================================================== */
  var R = {
    // --- 1. Quand une pièce est-elle confiée à un agent ? -------------------
    seuilVisible: 0.2,             // part de la pièce qui doit être à l'écran (20 %)
    margeBas: "0px 0px -12% 0px",  // les 12 % du bas de l'écran ne comptent pas (jamais d'avance)
    bande: 0.12,                   // la même bande du bas : ce qui n'est visible que là passe après le reste
    grande: 120,                   // px : au-delà, un bloc, un filet, une liste ou une ligne est une GRANDE pièce
    toleranceGrande: 0.2,          // … qui attend d'être presque entière : au plus 20 % d'elle hors de l'écran
                                   //     (et au plus « bande » = 12 % de la hauteur de l'écran)
    partRang: 0.6,                 // une grande ligne (balayée d'un trait horizontal) : dès 60 % visible
    partGrande: 0.85,              // pièce plus haute que l'écran : dès qu'elle en occupe 85 %
    arretDefilement: 350,          // ms sans défiler : ce qui est visible (≥ visibleMin) entre dans la file
    visibleMin: 48,                // px d'une pièce qui doivent être à l'écran à l'arrêt du défilement
    attenteVue: 1500,              // ms à l'arrêt : une grande pièce en partie visible est construite quand même
    depart: 400,                   // ms avant le départ de l'essaim (le champ ASCII du hero apparaît d'abord)
    departSansChamp: 250,          // ms : pareil sur les pages intérieures (pas de champ à montrer d'abord)
    decalage: 110,                 // ms entre deux pièces confiées
    attenteMax: 5000,              // ms : une pièce qui attend plus longtemps apparaît d'office (repli)
    sommeil: 1500,                 // ms : un agent qui attend qu'on défile depuis 1,5 s → la boucle s'endort

    // --- 2. Vol des agents --------------------------------------------------
    vitesse: 1200,                 // px/s : vitesse de croisière
    acceleration: 5000,            // px/s² : départ (pleine vitesse en ~0,25 s)
    freinage: 3000,                // px/s² : freinage doux (commence ~240 px avant la cible)
    volMax: 1600,                  // ms : au-delà, l'agent commence son travail quand même
    vitesseTrainee: 620,           // px/s : au-delà, deux « fantômes » suivent l'agent
    sortie: 450,                   // ms sans travail avant de quitter l'écran

    // --- 3. Cadres de sélection (blocs, CTA, figures) -----------------------
    traceMin: 450, traceMax: 600,  // ms : tracé du cadre (petit bloc → grand bloc)
    apparition: 420,               // ms : fondu + flou qui se dissipe à la fin du tracé

    // --- 4. Frappe et balayage du texte -------------------------------------
    msCar: { H1: 45, H2: 35, autre: 22 },          // ms par caractère tapé (h1, h2, petits titres)
    plafond: { H1: 2600, H2: 2000, autre: 1400 },  // ms : durée maximale d'un titre (titres longs ; 2,6 s : retour de l'étudiant)
    msLigne: 260, plafondTexte: 2200, texteMin: 420, // paragraphes : ms par ligne, maximum, minimum
    rangDuree: 420, rangDecalage: 110,             // petites listes : une ligne balayée en 420 ms, 110 ms d'écart
    dureeRang: 480,                // ms : une ligne de liste ou de tableau (pièce « rang »)
    vitesseBalayage: 1.6,          // px/ms : vitesse du trait des filets
    balayageMin: 360, balayageMax: 800,            // ms : durée d'un filet (court → pleine largeur)
    onde: 220,                     // ms entre deux ondes envoyées dans le champ du hero pendant la frappe

    // --- 5. Figures ASCII (frise, radar, barres, nom du pied de page) -------
    figTrait: 9, figTexte: 22, figSeul: 12,        // ms par case : plume, étiquettes, agent seul
    figMin: 1500, figMax: 2500,    // ms : durée d'écriture d'une figure
    figCase: 110,                  // ms par case au moins pour une petite figure (une barre de 7 cases : 0,77 s)
    figVague: 2200,                // ms : le nom du pied de page, écrit en vague
    compteur: 1400,                // ms : défilement des chiffres 637, 2, 32
    // Figure déjà à l'écran au chargement : elle part avec les titres (rang 1),
    // et si elle est confiée dans la 1re seconde et demie, son cadre et son
    // écriture sont plus courts (le premier écran reste vers 2,5–3 s). Ensuite,
    // en défilant, les figures gardent le rythme normal (1,5–2,5 s).
    premierRang: 1, premierFenetre: 1500, premierTrace: 450, premierFigMax: 1500,

    // --- 6. Facteurs d'ensemble ---------------------------------------------
    pressionMin: 0.85,             // trop de pièces pour 4 agents : cadres, lignes et figures × 0,85 au plus fort
                                   // (la frappe des titres et des textes, elle, n'est JAMAIS accélérée)
    court: 0.6,                    // visite suivante (mode court) : durées × 0,6
    ralenti: 4,                    // ?essaim=ralenti : durées × 4 (démonstration à l'oral)
    marge: 28                      // px : marge du masque (clip-path) autour du texte
  };
  /* ========================================================================== */

  var doc = document, html = doc.documentElement;
  var Ascii = window.Ascii;
  if (!html.classList.contains("essaim")) return;                 // animations non souhaitées
  if (!Ascii || !Ascii.boucle) { html.classList.remove("essaim"); return; }
  html.classList.add("essaim-pret");                              // désactive le filet de sécurité CSS

  var GLYPHE = { vol: "►", croix: "+", ibeam: "I" };
  var EASE = "cubic-bezier(.23, 1, .32, 1)";

  // Les 4 agents (couleurs dans ascii.js) et le type de pièce que chacun préfère
  var ROLES = ["titre", "texte", "figure", "bloc"];        // docs, git, ascii, deploy
  var ROLE_DU_TYPE = { titre: "titre", texte: "texte", liste: "texte", rang: "texte", figure: "figure", bloc: "bloc", cadre: "bloc", balayage: "bloc" };
  // Types qui peuvent faire une GRANDE pièce (voir R.grande) et types balayés d'un trait.
  // Une figure n'en fait pas partie : elle est écrite rangée après rangée et sa plume attend au bas
  // de l'écran (comme un texte), elle peut donc commencer dès qu'elle entre à l'écran.
  var PEUT_ETRE_GRANDE = { bloc: true, liste: true, balayage: true, rang: true };
  var BALAYE = { balayage: true, rang: true };

  /* Mode court : en revenant d'une autre page du site, l'essaim ne construit
     que le premier écran, et plus vite. Un rechargement rejoue tout. */
  var court = false;
  try {
    var entree = performance.getEntriesByType("navigation")[0];
    var recharge = entree && entree.type === "reload";
    var interne = doc.referrer && new URL(doc.referrer).origin === location.origin;
    court = !recharge && !!interne && sessionStorage.getItem("essaim-vu") === "1";
  } catch (e) { /* stockage indisponible : mode normal */ }
  var q = location.search;
  if (/[?&]essaim=plein/.test(q)) court = false;
  if (/[?&]essaim=court/.test(q)) court = true;
  var ralenti = /[?&]essaim=ralenti/.test(q);
  var F = ralenti ? R.ralenti : court ? R.court : 1;     // facteur sur toutes les durées

  /* ------------------------------------------------------------------
     2. Outils
     ------------------------------------------------------------------ */
  var borne = Ascii.borne;
  function sortieCubique(u) { return 1 - Math.pow(1 - u, 3); }
  function entreeSortie(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  // Balayage d'une ligne : départ et arrivée en douceur, vitesse régulière au milieu (comme l'œil qui lit)
  function douce(u) { return 0.5 - 0.5 * Math.cos(Math.PI * u); }
  function px(v) { return v.toFixed(1) + "px"; }
  function creer(tag, classe, parent) {
    var el = doc.createElement(tag);
    if (classe) el.className = classe;
    if (parent) parent.appendChild(el);
    return el;
  }
  function retirer(el) { if (el && el.parentNode) el.parentNode.removeChild(el); }
  // La vue (défilement et taille de l'écran). Elle n'est PAS relue à chaque image : on la lit
  // quand la page défile (événement « scroll ») ou change de taille (« resize »). Ces événements
  // arrivent avant que le navigateur ne fasse avancer les animations de l'image : la page est
  // encore « propre », la lecture ne force aucun recalcul. La largeur (clientWidth) n'est lue
  // qu'au redimensionnement de la page (ResizeObserver).
  var vue = { x: 0, y: 0, l: 0, h: 0 };
  function lireVue() { vue.x = window.scrollX; vue.y = window.scrollY; vue.h = window.innerHeight; }
  function lireLargeur() { vue.l = html.clientWidth; }
  function dansVue(x, y, marge) { return x > vue.x - marge && x < vue.x + vue.l + marge && y > vue.y - marge && y < vue.y + vue.h + marge; }
  // Hauteur (px) de la pièce actuellement à l'écran, d'après son rectangle en cache
  function partVisible(p) { return p.r ? Math.min(p.r.y + p.r.h, vue.y + vue.h) - Math.max(p.r.y, vue.y) : 0; }
  function pieceVisible(p) { return partVisible(p) > 0; }
  // Même chose sans la bande du bas de l'écran (les 12 % qui ne comptent pas)
  function partHaute(p) { return p.r ? Math.min(p.r.y + p.r.h, vue.y + vue.h * (1 - R.bande)) - Math.max(p.r.y, vue.y) : 0; }
  // Grande pièce : bloc, filet, liste ou ligne de plus de R.grande px de haut
  function grande(p) { return !!(PEUT_ETRE_GRANDE[p.type] && p.r && p.r.h > R.grande); }
  // Une grande pièce apparaît d'un coup : on attend qu'elle soit PRESQUE entière à l'écran.
  // vis = hauteur visible, h = hauteur de la pièce, hEcran = hauteur de l'écran (px).
  // - une ligne (balayée d'un trait horizontal) : dès 60 % visible ;
  // - sinon, ce qui dépasse ne fait pas plus de 20 % de la pièce ni plus de 12 % de l'écran ;
  // - une pièce plus haute que l'écran : dès qu'elle en occupe 85 %.
  function presqueEntiere(vis, h, hEcran, type) {
    if (vis <= 0) return false;
    if (type === "rang") return vis >= R.partRang * h - 2;
    var cache = h - vis;
    return (cache <= Math.max(2, R.toleranceGrande * h) && cache <= R.bande * hEcran) || vis >= R.partGrande * hEcran - 2;
  }
  function grandeVisible(p) { return presqueEntiere(partVisible(p), p.r.h, vue.h, p.type); }
  // Au moins 48 px à l'écran (ou la moitié d'une petite pièce)
  function montre(p) { return partVisible(p) >= Math.min(R.visibleMin, p.r.h * 0.5); }
  // « Assez » visible pour être construite à l'arrêt du défilement. Un texte ou une figure s'écrit de
  // haut en bas (l'agent attend au bas de l'écran) : 48 px à l'écran suffisent. Une grande pièce
  // qui apparaît d'un coup doit être presque entière à l'écran (voir presqueEntiere).
  function assezVisible(p) { return grande(p) ? grandeVisible(p) : montre(p); }
  // Compte pour « écran construit » : toute pièce qui montre au moins 48 px hors de la bande du bas.
  // Une grande pièce en partie visible compte aussi : tant qu'elle est vide, l'écran n'est pas construit.
  function comptePourEcran(p) { return partHaute(p) >= Math.min(R.visibleMin, p.r.h * 0.5); }
  // Point juste hors de l'écran, sur le bord le plus proche de (x, y)
  function bordProche(x, y, dehors) {
    var dg = x - vue.x, dd = vue.x + vue.l - x, dh = y - vue.y, db = vue.y + vue.h - y;
    var m = Math.min(dg, dd, dh, db);
    x = borne(x, vue.x - dehors, vue.x + vue.l + dehors);
    y = borne(y, vue.y - dehors, vue.y + vue.h + dehors);
    if (m === dg) return { x: vue.x - dehors, y: y };
    if (m === dd) return { x: vue.x + vue.l + dehors, y: y };
    if (m === dh) return { x: x, y: vue.y - dehors };
    return { x: x, y: vue.y + vue.h + dehors };
  }
  function rectPage(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + vue.x, y: r.top + vue.y, l: r.width, h: r.height };
  }

  /* ------------------------------------------------------------------
     3. État
     ------------------------------------------------------------------ */
  var pieces = [], file = [], agents = [], aRetirer = [], compteurs = [], journal = [];
  var nbFaites = 0, nbConstruites = 0, nbOffice = 0;
  var fini = false, saute = false, detruit = false, enBoucle = false;
  var endormi = false, tSommeil = 0;                              // boucle endormie : un agent attend qu'on défile
  var debut = performance.now(), premierEcran = 0, maintenant = debut, derniereImage = debut, dernierDefilement = -1e9;
  var champ = Ascii.champ || null;
  // première pièce confiée après R.depart (le champ du hero apparaît d'abord ; pas de champ : départ plus tôt)
  var prochaineSortie = debut + (champ ? R.depart : R.departSansChamp) * F;
  var statut = doc.querySelector("[data-statut]");
  var statutTexte = statut && statut.querySelector("[data-statut-texte]");
  lireVue(); lireLargeur();

  // Le calque : posé sur toute la page (et non fixé à l'écran) pour que cadres
  // et agents défilent exactement avec le contenu. pointer-events:none + contain:strict.
  var calque = creer("div", "essaim-calque", doc.body);
  calque.setAttribute("aria-hidden", "true");

  /* ------------------------------------------------------------------
     4. Les pièces
     ------------------------------------------------------------------ */
  function etiquette(el) {
    if (el.closest("h1")) return "h1";
    if (el.hasAttribute("data-figure")) return "fig";
    if (el.classList.contains("regle")) return "hr";
    if (el.parentElement && el.parentElement.tagName === "DL") return "dt";   // un couple dt + dd
    return el.tagName.toLowerCase();
  }
  doc.querySelectorAll("[data-piece]").forEach(function (el) {
    if (el.parentElement && el.parentElement.closest("[data-piece]")) { el.setAttribute("data-etat", "fait"); return; }
    var type = el.getAttribute("data-piece");
    var p = { el: el, type: type, index: pieces.length, etat: "attente", entree: 0, role: ROLE_DU_TYPE[type] || "bloc",
              priorite: el.hasAttribute("data-priorite") ? (parseFloat(el.getAttribute("data-priorite")) || 0) : null, r: null, zones: null, zonesCours: null, figure: el.figure || null, tag: etiquette(el),
              io: null, bas: false, enPause: false, pauseDepuis: 0, vue: 0 };
    el.__piece = p;
    pieces.push(p);
  });

  // Mesure de toutes les pièces (lecture seule ; au démarrage et au redimensionnement)
  function mesurerTout() {
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      p.cachee = p.el.getClientRects().length === 0;
      p.r = rectPage(p.el);
    }
  }
  mesurerTout();

  function finaliser(p, office) {
    if (p.etat === "fait") return;
    p.etat = "fait";
    p.enPause = false;
    if (p.io) p.io.unobserve(p.el);
    p.el.style.clipPath = "";
    if (p.type === "liste") for (var i = 0; i < p.el.children.length; i++) p.el.children[i].style.clipPath = "";
    if (office && p.figure) p.figure.toutEcrire();
    p.el.setAttribute("data-etat", "fait");
    p.zonesCours = null;
    nbFaites++;
    if (nbFaites >= pieces.length) terminer();
  }
  function apparaitre(p, f) {                          // fin d'un tracé : fondu + flou qui se dissipe
    finaliser(p);
    p.el.animate([{ opacity: 0, filter: "blur(5px)" }, { opacity: 1, filter: "blur(0px)" }],
      { duration: R.apparition * Math.max(0.6, f), easing: EASE });
    lancerCompteurs(p);
  }
  function fondu(p) {                                  // apparition d'office (repli ou pièce sortie de l'écran)
    if (p.etat !== "fait") nbOffice++;
    finaliser(p, true);
    p.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: EASE });
    lancerCompteurs(p);
  }

  /* ------------------------------------------------------------------
     5. Les agents : un glyphe ASCII (► en vol, + en tracé, I en frappe),
        deux « fantômes » pour la traînée, une étiquette et un caret.
     ------------------------------------------------------------------ */
  Ascii.AGENTS.forEach(function (def, i) {
    var el = creer("div", "agent cache", calque);
    el.style.setProperty("--c", def.couleur);
    var f1 = creer("span", "agent-fantome", el), f2 = creer("span", "agent-fantome", el);
    f1.textContent = f2.textContent = GLYPHE.vol;
    var g = creer("span", "agent-glyphe", el);
    var nom = creer("span", "agent-nom", el);
    nom.appendChild(doc.createTextNode("agent:" + def.nom));
    var tag = creer("small", "", nom);
    var caret = creer("div", "caret", calque);
    caret.style.setProperty("--c", def.couleur);
    var x = vue.x - 60, y = vue.y + vue.h / 2;
    agents.push({
      i: i, nom: def.nom, role: ROLES[i], couleur: def.couleur,
      el: el, glyphe: g, fantomes: [f1, f2], etiquette: nom, tagEl: tag, caret: caret,
      x: x, y: y, cx: x, cy: y, vx: 0, vy: 0, v: 0, cap: 0,
      mode: "vol", modeAffiche: "", colle: false, tache: null, libreDepuis: debut, dehors: true,
      histo: [], fantomesVus: false, caretVu: false,
      tag: "", tagAffiche: null, largeurNom: 0, pose: 0, poseAffichee: -1, terne: false, terneAffiche: null
    });
  });

  /* ------------------------------------------------------------------
     6. La file : une pièce y entre quand elle est VRAIMENT à l'écran
        - en défilant : un IntersectionObserver (seuil 20 %, sans les
          12 % du bas de l'écran) ;
        - une GRANDE pièce a son propre observateur : elle n'entre que
          lorsqu'elle est presque entière à l'écran (voir presqueEntiere) ;
        - à l'arrêt du défilement (et au chargement) : tout ce qui montre
          au moins 48 px à l'écran, pour ne rien laisser caché en bas
          (avec la même règle pour les grandes pièces) ;
        - une grande pièce qui reste en partie visible 1,5 s à l'arrêt
          entre quand même dans la file (jamais de trou durable).
     ------------------------------------------------------------------ */
  function mettreEnFile(p, t) {
    if (p.etat !== "attente" || p.cachee) return false;
    p.etat = "file"; p.entree = t; p.vue = 0;
    file.push(p);
    // Premier écran (au chargement, ou juste après le saut vers une ancre) : une figure part avec
    // les titres (sinon elle finirait bien après le reste)
    if (t - debut < R.premierFenetre && p.type === "figure" && p.priorite === null && !p.bas) p.priorite = R.premierRang;
    return true;
  }
  // Une pièce en file qui quitte l'écran avant qu'un agent ne la prenne retourne en attente :
  // elle sera construite quand elle reviendra à l'écran (personne ne la verrait se construire maintenant)
  function remettre(p) {
    var i = file.indexOf(p);
    if (i >= 0) file.splice(i, 1);
    p.etat = "attente"; p.bas = false; p.vue = 0;
  }

  function surEntree(entrees) {
    var t = performance.now(), ajout = false, hauteurEcran = window.innerHeight;
    entrees.forEach(function (e) {
      var p = e.target.__piece;
      if (!p) return;
      var dedans = p.io === ioGrande
        ? e.isIntersecting && presqueEntiere(e.intersectionRect.height, e.boundingClientRect.height, e.rootBounds ? e.rootBounds.height : hauteurEcran, p.type)
        : e.isIntersecting && e.intersectionRatio >= R.seuilVisible - 0.001;
      if (dedans) { p.bas = false; if (mettreEnFile(p, t)) ajout = true; return; }
      // en file mais sortie de l'écran avant qu'un agent ne la prenne : elle retourne en attente
      var r = e.boundingClientRect;
      if (p.etat === "file" && (r.bottom <= 0 || r.top >= hauteurEcran)) remettre(p);
    });
    if (ajout) relancer();
  }
  var io = new IntersectionObserver(surEntree, { rootMargin: R.margeBas, threshold: [0, R.seuilVisible] });
  // Pour les grandes pièces : tout l'écran, et un seuil tous les 5 % (on sait quand la pièce est entière)
  var seuils = [];
  for (var s = 0; s <= 20; s++) seuils.push(s / 20);
  var ioGrande = new IntersectionObserver(surEntree, { threshold: seuils });
  // Chaque pièce est suivie par l'observateur qui correspond à sa taille
  function observer(p) {
    var voulu = grande(p) ? ioGrande : io;
    if (p.io === voulu) return;
    if (p.io) p.io.unobserve(p.el);
    p.io = voulu;
    voulu.observe(p.el);
  }

  // Au chargement et à l'arrêt du défilement : ce qui est assez visible (même dans les 12 % du bas) entre dans la file.
  // Une pièce qui n'est visible que dans la bande du bas passe après les autres (p.bas).
  // Une grande pièce seulement en partie visible est « vue » (p.vue = l'heure) : si elle l'est encore
  // R.attenteVue ms plus tard, à l'arrêt, elle entre dans la file (une minuterie revient la vérifier).
  var minuterieArret = 0, minuterieVue = 0;
  function verifierEcran() {
    if (detruit) return 0;
    clearTimeout(minuterieVue);
    lireVue();
    var t = performance.now(), n = 0, prochaine = Infinity;
    var defile = t - dernierDefilement < R.arretDefilement - 20;     // on défile encore : l'arrêt décidera
    // Bas de la page atteint (touche Fin, saut) : ce qu'on a sauté plus haut apparaît d'office
    // (personne ne le verrait se construire là-haut), pour que l'animation de fin puisse se jouer
    var enBas = vue.y + vue.h >= html.scrollHeight - 4;
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p.etat !== "attente" || p.cachee || !p.r) continue;
      if (enBas && p.r.y + p.r.h <= vue.y) { fondu(p); continue; }
      if (assezVisible(p)) {
        p.bas = !comptePourEcran(p);
        if (mettreEnFile(p, t)) n++;
      } else if (montre(p)) {
        // grande pièce en partie visible : on lui laisse le temps d'entrer, puis un agent vient quand même
        if (!p.vue) p.vue = t;
        if (t - p.vue >= R.attenteVue && !defile) { p.bas = !comptePourEcran(p); if (mettreEnFile(p, t)) n++; }
        else if (!defile) prochaine = Math.min(prochaine, p.vue + R.attenteVue);
      } else p.vue = 0;
    }
    if (prochaine < Infinity) minuterieVue = setTimeout(verifierEcran, Math.max(30, prochaine - t + 10));
    if (n) relancer();
    return n;
  }
  window.addEventListener("scroll", function () {
    lireVue();
    dernierDefilement = performance.now();
    if (endormi) relancer();                     // un agent attendait qu'on défile : il reprend
    clearTimeout(minuterieArret);
    minuterieArret = setTimeout(verifierEcran, R.arretDefilement);
  }, { passive: true });
  window.addEventListener("resize", lireVue, { passive: true });

  pieces.forEach(function (p) {
    if (p.cachee) { finaliser(p); return; }                              // pièce non affichée (ex. mobile)
    if (court && !pieceVisible(p)) { finaliser(p, true); return; }       // mode court : seulement l'écran
    observer(p);
  });
  // Premier écran : tout ce qui est visible au chargement entre dans la file tout de suite
  // (une figure déjà à l'écran part avec les titres : voir mettreEnFile)
  verifierEcran();

  // Rang dans la file (plus petit = d'abord) : data-priorite="N" si présent, sinon les titres (1) avant le reste (2).
  // Ce qui n'est visible que dans la bande du bas de l'écran passe après tout le reste (+10).
  function rang(p) {
    var r = p.priorite !== null ? p.priorite : p.type === "titre" ? 1 : 2;
    return p.bas ? r + 10 : r;
  }

  // Trop de pièces à l'écran pour les agents libres : les cadres, lignes et figures accélèrent un peu
  // (jusqu'à × pressionMin = 0,85). La frappe n'est jamais accélérée (voir lancer).
  function pression(libres) {
    var enAttente = 0;
    for (var i = 0; i < file.length; i++) if (file[i].type !== "cadre") enAttente++;
    return borne(1 - 0.05 * Math.max(0, enAttente - libres), R.pressionMin, 1);
  }

  // Distance qu'un agent devra parcourir ; un agent sorti revient par le bord le plus proche
  function trajet(a, x, y) {
    if (a.dehors || !dansVue(a.x, a.y, 80)) return 40 + Math.max(0, Math.min(x - vue.x, vue.x + vue.l - x, y - vue.y, vue.y + vue.h - y));
    return Math.hypot(a.x - x, a.y - y);
  }

  // Meilleure paire (pièce, agent) parmi les premières pièces VISIBLES de la file :
  // trajet court, bonus si c'est le métier de l'agent, et l'ordre de la file compte.
  function distribuer(t) {
    if (!file.length || t < prochaineSortie) return;
    var libres = agents.filter(function (a) { return !a.tache; });
    if (!libres.length) return;
    file.sort(function (a, b) { return rang(a) - rang(b) || a.index - b.index; });
    var choix = null, meilleur = Infinity, rangMin = Infinity, vus = 0;
    for (var i = 0; i < file.length && vus < 4; i++) {
      var p = file[i];
      if (!pieceVisible(p)) continue;                       // jamais une pièce hors de l'écran
      if (rangMin === Infinity) rangMin = rang(p);
      if (rang(p) > rangMin) break;                         // le rang passe avant la distance et le métier
      for (var j = 0; j < libres.length; j++) {
        var a = libres[j];
        var d = trajet(a, p.r.x, p.r.y);
        if (BALAYE[p.type]) d = Math.min(d, trajet(a, p.r.x + p.r.l, p.r.y));   // un trait peut partir des deux bouts
        var score = d - (a.role === p.role ? 420 : 0) + vus * 160;
        if (score < meilleur) { meilleur = score; choix = [p, a]; }
      }
      vus++;
    }
    if (!choix) return;
    file.splice(file.indexOf(choix[0]), 1);
    lancer(choix[1], choix[0], t, pression(libres.length));
    prochaineSortie = t + R.decalage * F;
  }

  /* ------------------------------------------------------------------
     7. Mesures du texte (lectures, au moment où l'agent prend la pièce)
     ------------------------------------------------------------------ */
  function ajouterALigne(lignes, h, b, g, d) {
    for (var j = 0; j < lignes.length; j++) {
      var L = lignes[j];
      if (Math.min(b, L.b) - Math.max(h, L.h) > Math.min(b - h, L.b - L.h) * 0.5) {
        L.h = Math.min(L.h, h); L.b = Math.max(L.b, b); L.g = Math.min(L.g, g); L.d = Math.max(L.d, d);
        return j;
      }
    }
    lignes.push({ h: h, b: b, g: g, d: d });
    return lignes.length - 1;
  }
  function frontieres(T) {
    T.lignes.sort(function (a, b) { return a.h - b.h; });
    T.frontieres = [];
    for (var i = 0; i < T.lignes.length - 1; i++) T.frontieres.push((T.lignes[i].b + T.lignes[i + 1].h) / 2);
  }
  function noeudsTexte(el) {
    var liste = [], w = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      if (!n.data.trim()) continue;
      if (n.parentElement && n.parentElement.closest(".sr")) continue;   // texte réservé aux lecteurs d'écran
      liste.push(n);
    }
    return liste;
  }
  // Paragraphe : ses lignes (un Range par nœud de texte → getClientRects)
  function mesurerLignes(T, base) {
    var plage = doc.createRange();
    T.lignes = [];
    noeudsTexte(T.piece.el).forEach(function (n) {
      plage.selectNodeContents(n);
      var rs = plage.getClientRects();
      for (var i = 0; i < rs.length; i++) {
        if (rs[i].width < 1) continue;
        ajouterALigne(T.lignes, rs[i].top - base.top, rs[i].bottom - base.top, rs[i].left - base.left, rs[i].right - base.left);
      }
    });
    if (!T.lignes.length) T.lignes.push({ h: 0, b: base.height, g: 0, d: base.width });
    frontieres(T);
  }
  // Titre : la position de CHAQUE caractère, et un rythme de frappe humain
  function mesurerCaracteres(T, base) {
    var plage = doc.createRange();
    T.cars = []; T.lignes = [];
    noeudsTexte(T.piece.el).forEach(function (n) {
      for (var i = 0; i < n.data.length; i++) {
        plage.setStart(n, i); plage.setEnd(n, i + 1);
        var rs = plage.getClientRects();
        if (!rs.length) continue;
        var r = rs[0];
        if (r.width === 0 && r.height === 0) continue;
        T.cars.push({ g: r.left - base.left, d: r.right - base.left, h: r.top - base.top, b: r.bottom - base.top, car: n.data[i] });
      }
    });
    T.cars.forEach(function (c) { ajouterALigne(T.lignes, c.h, c.b, c.g, c.d); });
    if (!T.lignes.length) T.lignes.push({ h: 0, b: base.height, g: 0, d: base.width });
    frontieres(T);
    // ligne de chaque caractère : celle dont le centre est le plus proche (les grands titres ont un interlignage serré)
    T.cars.forEach(function (c) {
      var milieu = (c.h + c.b) / 2, dmin = Infinity;
      c.ligne = 0;
      for (var j = 0; j < T.lignes.length; j++) {
        var d = Math.abs(milieu - (T.lignes[j].h + T.lignes[j].b) / 2);
        if (d < dmin) { dmin = d; c.ligne = j; }
      }
    });
    // rythme : un peu irrégulier, plus lent sur les espaces et la ponctuation (tiré une fois ici)
    var total = 0;
    T.cumul = T.cars.map(function (c) {
      total += c.car === " " || c.car === " " ? 1.5 : /[,.;:]/.test(c.car) ? 2.4 : 0.7 + Math.random() * 0.6;
      return total;
    });
    for (var k = 0; k < T.cumul.length; k++) T.cumul[k] /= total || 1;
    T.k = 0;
  }
  // Liste : le rectangle de chaque ligne (enfant direct)
  function mesurerRangs(T, base) {
    T.rangs = [];
    var enfants = T.piece.el.children;
    for (var i = 0; i < enfants.length; i++) {
      var r = enfants[i].getBoundingClientRect();
      if (!r.width) continue;
      T.rangs.push({ el: enfants[i], x: r.left - base.left, y: r.top - base.top, l: r.width, h: r.height, fait: false, x0: -1 });
    }
  }

  // Zone révélée : les lignes avant la ligne « i », plus la ligne « i » jusqu'à x (coordonnées locales)
  function zoneRevelee(T, i, x) {
    var M = R.marge, L = T.r.l + M, n = T.lignes.length;
    var haut = i === 0 ? -M : T.frontieres[i - 1];
    var bas = i >= n - 1 ? T.r.h + M : T.frontieres[i];
    var pts = i === 0
      ? [[-M, -M], [x, -M], [x, bas], [-M, bas]]
      : [[-M, -M], [L, -M], [L, haut], [x, haut], [x, bas], [-M, bas]];
    return "polygon(" + pts.map(function (q) { return px(q[0]) + " " + px(q[1]); }).join(",") + ")";
  }
  // Zone révélée d'un trait (filet, ligne de tableau) : de la gauche jusqu'à x (sens 1), ou de x jusqu'à la droite (sens -1)
  function zoneTrait(T, x) {
    var M = R.marge, g = T.sens > 0 ? -M : x, d = T.sens > 0 ? x : T.r.l + M, b = T.r.h + M;
    return "polygon(" + px(g) + " " + px(-M) + "," + px(d) + " " + px(-M) + "," + px(d) + " " + px(b) + "," + px(g) + " " + px(b) + ")";
  }

  /* ------------------------------------------------------------------
     8. Cadres de sélection, repères, caret
     ------------------------------------------------------------------ */
  var cadresOuverts = [];                                    // cadres en cours de tracé
  var CAR_MONO = 7.25;                                       // px : largeur d'un caractère mono 12 px (étiquettes, badges)
  function ouvrirCadre(r, couleur, avecGuides) {
    var el = creer("div", "cadre", calque);
    el.style.setProperty("--c", couleur);
    el.style.transform = "translate(" + px(r.x) + "," + px(r.y) + ")";
    var c = { el: el, r: r, guides: [], texte: "" };
    c.haut = creer("i", "bord bh", el); c.bas = creer("i", "bord bh", el);
    c.gauche = creer("i", "bord bv", el); c.droite = creer("i", "bord bv", el);
    c.haut.style.width = c.bas.style.width = px(r.l);
    c.gauche.style.height = c.droite.style.height = px(r.h);
    c.coins = ["┌", "┐", "└", "┘"].map(function (g) { var b = creer("b", "coin", el); b.textContent = g; return b; });
    c.badge = creer("span", "badge", el);
    cadresOuverts.push(c);                                   // son badge et ses coordonnées : les étiquettes d'agents les évitent
    if (avecGuides) {
      // repères pleine largeur / pleine hauteur, comme les « smart guides » d'un outil de design
      var gh = creer("div", "guide h", calque), gv = creer("div", "guide v", calque), co = creer("div", "guide-coord", calque);
      [gh, gv, co].forEach(function (g) { g.style.setProperty("--c", couleur); });
      gh.style.transform = "translateY(" + px(r.y) + ")";
      gv.style.height = px(r.h + 960);
      gv.style.transform = "translate(" + px(r.x) + "," + px(r.y - 480) + ")";
      co.textContent = "x " + Math.round(r.x) + "  y " + Math.round(r.y);
      co.style.transform = "translate(" + px(r.x + 6) + "," + px(r.y - 17) + ")";
      c.guides = [gh, gv, co];
      c.zoneCoord = { x: r.x + 6, y: r.y - 17, l: co.textContent.length * CAR_MONO, h: 12 };
    }
    majCadre(c, 0);
    return c;
  }
  // e = avancement de 0 à 1 : le cadre grandit depuis le coin haut-gauche
  function majCadre(c, e) {
    var l = c.r.l * e, h = c.r.h * e, s = e.toFixed(4);
    c.haut.style.transform = "scaleX(" + s + ")";
    c.bas.style.transform = "translateY(" + px(h) + ") scaleX(" + s + ")";
    c.gauche.style.transform = "scaleY(" + s + ")";
    c.droite.style.transform = "translateX(" + px(l) + ") scaleY(" + s + ")";
    var coins = [[0, 0], [l, 0], [0, h], [l, h]];
    for (var i = 0; i < 4; i++) c.coins[i].style.transform = "translate(" + px(coins[i][0]) + "," + px(coins[i][1]) + ") translate(-50%,-50%)";
    var t = Math.round(l) + " × " + Math.round(h);
    if (t !== c.texte) { c.texte = t; c.badge.textContent = t; }
    c.badge.style.transform = "translate(" + px(Math.max(0, l - 4)) + "," + px(h + 9) + ") translateX(-100%)";
    // rectangle du badge (coordonnées de la page) : une étiquette d'agent ne doit pas le recouvrir
    var lb = t.length * CAR_MONO + 12;
    c.zoneBadge = { x: c.r.x + Math.max(0, l - 4) - lb, y: c.r.y + h + 9, l: lb, h: 18 };
  }
  function fermerCadre(c, t) {
    if (!c) return;
    var k = cadresOuverts.indexOf(c);
    if (k >= 0) cadresOuverts.splice(k, 1);
    c.el.classList.add("fin");
    c.guides.forEach(function (g) { g.classList.add("fin"); });
    aRetirer.push({ els: [c.el].concat(c.guides), quand: t + 260 });
  }

  function placerCaret(a, x, y, h) {
    if (!a.caretVu) { a.caret.classList.add("on"); a.caretVu = true; }
    a.caret.style.transform = "translate(" + px(x) + "," + px(y) + ") scaleY(" + (Math.max(8, h) / 100).toFixed(3) + ")";
  }
  function cacherCaret(a, clignoter) {
    if (!a.caretVu) return;
    a.caret.classList.remove("on");
    a.caretVu = false;
    if (clignoter) {
      // deux clignements puis disparition (paliers : pas d'interpolation)
      a.caret.animate([
        { opacity: 1, offset: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.25 }, { opacity: 0, offset: 0.5 },
        { opacity: 1, offset: 0.5 }, { opacity: 1, offset: 0.75 }, { opacity: 0, offset: 0.75 }, { opacity: 0, offset: 1 }
      ], { duration: 700 });
    }
  }

  /* ------------------------------------------------------------------
     9. Une tâche : aller → travail
     ------------------------------------------------------------------ */
  function lancer(a, p, t, f) {
    p.etat = "cours";
    if (p.io) p.io.unobserve(p.el);
    if (t - p.entree > 2500) f = Math.min(f, R.pressionMin); // elle a déjà longtemps attendu : on se presse un peu
    // … mais un titre ou un texte est toujours tapé à son rythme (retour de l'étudiant : « trop vite »)
    if (p.type === "titre" || p.type === "texte") f = 1;
    var base = p.el.getBoundingClientRect();                  // rectangle mis en cache à l'assignation
    p.r = { x: base.left + vue.x, y: base.top + vue.y, l: base.width, h: base.height };
    // journal (pour les tests) : quelle part de la pièce était à l'écran quand on l'a confiée ?
    journal.push({ t: Math.round(t - debut), piece: p.index, agent: a.nom, vu: Math.round(Math.max(0, Math.min(base.bottom, vue.h) - Math.max(base.top, 0))) });
    var T = { piece: p, agent: a, r: p.r, phase: "aller", debut: t, f: f * F, onde: 0 };

    // point où l'agent commence à travailler
    if (p.type === "titre") {
      mesurerCaracteres(T, base);
      var c0 = T.cars[0] || { g: 0, h: 0, b: T.r.h };
      T.ax = T.r.x + c0.g; T.ay = T.r.y + (c0.h + c0.b) / 2;
      p.zones = T.lignes.map(function (L) { return { x: T.r.x + L.g, y: T.r.y + L.h, l: L.d - L.g, h: L.b - L.h }; });
    } else if (p.type === "texte") {
      mesurerLignes(T, base);
      T.ax = T.r.x + T.lignes[0].g; T.ay = T.r.y + (T.lignes[0].h + T.lignes[0].b) / 2;
      p.zones = T.lignes.map(function (L) { return { x: T.r.x + L.g, y: T.r.y + L.h, l: L.d - L.g, h: L.b - L.h }; });
    } else if (p.type === "liste") {
      mesurerRangs(T, base);
      T.ax = T.r.x; T.ay = T.r.y + (T.rangs[0] ? T.rangs[0].h / 2 : 0);
      p.zones = T.rangs.map(function (g) { return { x: T.r.x + g.x, y: T.r.y + g.y, l: g.l, h: g.h }; });
    } else if (BALAYE[p.type]) {
      // le trait part du bout le plus proche de l'agent (aller-retour, comme une tête d'imprimante)
      T.ay = T.r.y + T.r.h / 2;
      T.sens = trajet(a, T.r.x + T.r.l, T.ay) < trajet(a, T.r.x, T.ay) ? -1 : 1;
      T.ax = T.sens > 0 ? T.r.x : T.r.x + T.r.l;
    } else {
      T.ax = T.r.x; T.ay = T.r.y;
    }

    if (a.dehors || !dansVue(a.x, a.y, 80)) entrer(a, T.ax, T.ay);
    a.mode = "vol"; a.colle = false; a.tag = p.tag;
    a.tache = T;
  }

  // Un agent sorti de l'écran y revient par le bord le plus proche de sa cible, déjà lancé vers elle
  function entrer(a, x, y) {
    var b = bordProche(x, y, 24);
    a.x = a.cx = b.x; a.y = a.cy = b.y;
    a.histo.length = 0;
    a.cap = Math.atan2(y - a.y, x - a.x);
    var elan = 0.45 * R.vitesse / F;
    a.vx = Math.cos(a.cap) * elan; a.vy = Math.sin(a.cap) * elan;
    a.dehors = false;
    a.el.classList.remove("cache");
  }

  function commencer(a, T, t) {
    var p = T.piece, f = T.f;
    a.x = a.cx = T.ax; a.y = a.cy = T.ay;
    a.colle = true;
    T.debutTravail = t;
    switch (p.type) {
      case "bloc": case "cadre": case "figure":
        T.phase = "trace";
        a.mode = "croix";
        var aire = T.r.l * T.r.h;
        // une figure confiée dans la 1re seconde et demie : cadre plus court (premier écran)
        var traceMax = p.type === "figure" && t - debut < R.premierFenetre ? R.premierTrace : R.traceMax;
        T.duree = (R.traceMin + (traceMax - R.traceMin) * borne(aire / 250000, 0, 1)) * f;
        T.cadre = ouvrirCadre(T.r, a.couleur, T.r.l > 420 || T.r.h > 220);
        break;
      case "titre":
        T.phase = "frappe"; a.mode = "ibeam";
        var niveau = p.tag === "h1" ? "H1" : p.el.tagName === "H2" ? "H2" : "autre";
        T.duree = Math.min(T.cars.length * R.msCar[niveau], R.plafond[niveau]) * f;
        montrer(p, zoneRevelee(T, 0, -R.marge));
        break;
      case "texte":
        T.phase = "lignes"; a.mode = "ibeam";
        var total = borne(R.msLigne * T.lignes.length, R.texteMin, R.plafondTexte);
        T.dLigne = total / T.lignes.length * f;
        T.duree = T.dLigne * T.lignes.length;
        montrer(p, zoneRevelee(T, 0, -R.marge));
        break;
      case "liste":
        T.phase = "liste"; a.mode = "croix";
        T.dRang = R.rangDuree * f; T.ecart = R.rangDecalage * f;
        T.duree = T.dRang + T.ecart * Math.max(0, T.rangs.length - 1);
        T.rangs.forEach(function (g) { g.el.style.clipPath = "polygon(-24px -8px, -24px -8px, -24px calc(100% + 8px), -24px calc(100% + 8px))"; });
        p.el.setAttribute("data-etat", "cours");
        break;
      default:                                               // balayage ou rang : un seul trait
        T.phase = "balayage"; a.mode = "croix";
        T.duree = (p.type === "rang" ? R.dureeRang : borne(T.r.l / R.vitesseBalayage, R.balayageMin, R.balayageMax)) * f;
        montrer(p, zoneTrait(T, T.sens > 0 ? -R.marge : T.r.l + R.marge));
    }
  }
  // Rend la pièce visible mais entièrement masquée par le clip-path (d'abord le masque, puis la visibilité)
  function montrer(p, clip) { p.el.style.clipPath = clip; p.el.setAttribute("data-etat", "cours"); }

  function libererAgent(a, t, clignoter) {
    cacherCaret(a, clignoter);
    a.tache = null; a.colle = false; a.mode = "vol"; a.tag = "";
    a.libreDepuis = t;
  }

  // Interrompt proprement une tâche (redimensionnement, pièce sortie de l'écran, saut) : la pièce s'affiche
  function interrompre(a, t) {
    var T = a.tache;
    if (!T) return;
    fermerCadre(T.cadre, t); T.cadre = null;
    (T.ecrivains ? T.ecrivains.map(function (w) { return w.agent; }) : [a]).forEach(function (ag) { libererAgent(ag, t, false); });
    finaliser(T.piece, true);
  }

  /* Jamais de texte tapé SOUS le bas de l'écran. Un paragraphe (ou un titre) commencé en haut
     peut descendre plus bas que l'écran : quand la ligne suivante n'y est pas, l'agent ATTEND au
     bout de la ligne précédente (son horloge est retenue). Dès qu'on fait défiler et que la ligne
     entre à l'écran, il reprend. Ainsi on le voit toujours écrire, jamais « en avance ». */
  function sousLeBas(yPage) { return yPage > vue.y + vue.h - 2; }
  function retenir(T, t) {
    var p = T.piece, ecoule = t - T.debutTravail, limite = -1;
    if (T.phase === "lignes") {
      var li = Math.min(T.lignes.length - 1, Math.floor(ecoule / T.dLigne));
      if (li > 0 && sousLeBas(T.r.y + T.lignes[li].b)) limite = li * T.dLigne - 0.5;   // fin de la ligne d'avant
    } else if (T.phase === "frappe") {
      // on regarde aussi le PROCHAIN caractère, même s'il n'est pas encore son tour : s'il est sur une
      // ligne sous l'écran, l'horloge reste au bout du caractère précédent (attente stable, sans à-coups)
      var u0 = ecoule / T.duree;
      for (var j = T.k; j < T.cars.length; j++) {
        var c = T.cars[j];
        if (c.ligne > 0 && sousLeBas(T.r.y + T.lignes[c.ligne].b)) { limite = (j > 0 ? T.cumul[j - 1] : 0) * T.duree; break; }
        if (T.cumul[j] > u0 + 1e-9) break;                  // les suivants : pas encore leur tour
      }
    }
    marquerPause(p, limite >= 0, t);
    if (p.enPause) T.debutTravail = t - limite;
  }
  // La pièce attend-elle qu'on fasse défiler ? (et depuis quand : voir R.sommeil)
  function marquerPause(p, pause, t) {
    if (pause && !p.enPause) p.pauseDepuis = t;
    p.enPause = pause;
  }

  function avancer(a, t) {
    var T = a.tache, p = T.piece;

    if (T.phase === "aller") {
      a.cx = T.ax; a.cy = T.ay;
      if (Math.hypot(a.x - T.ax, a.y - T.ay) < 10 || t - T.debut > R.volMax * F) commencer(a, T, t);
      else return;
    }

    if (T.phase === "lignes" || T.phase === "frappe") retenir(T, t);
    var u = T.duree > 0 ? borne((t - T.debutTravail) / T.duree, 0, 1) : 1;
    var x, li, L, hl;

    switch (T.phase) {
      case "trace": {
        var e = sortieCubique(u);
        majCadre(T.cadre, e);
        a.cx = T.r.x + T.r.l * e; a.cy = T.r.y + T.r.h * e;
        p.zonesCours = p.type === "cadre" ? [T.r] : null;
        if (u >= 1) {
          fermerCadre(T.cadre, t); T.cadre = null;
          if (p.type === "figure" && p.figure) commencerFigure(a, T, t);
          else {
            nbConstruites++;
            if (p.type === "cadre") finaliser(p); else apparaitre(p, T.f);
            libererAgent(a, t, false);
          }
        }
        break;
      }

      case "frappe": {
        while (T.k < T.cars.length && T.cumul[T.k] <= u + 1e-9) T.k++;
        var c = T.k > 0 ? T.cars[T.k - 1] : null;
        li = c ? c.ligne : 0;
        x = c ? c.d : (T.cars[0] ? T.cars[0].g : 0);
        L = T.lignes[li] || { h: 0, b: T.r.h };
        hl = L.b - L.h;
        p.el.style.clipPath = zoneRevelee(T, li, x);
        placerCaret(a, T.r.x + x + 1, T.r.y + L.h + hl * 0.1, hl * 0.8);
        a.cx = T.r.x + x + 10; a.cy = T.r.y + L.b - hl * 0.12;
        p.zonesCours = zonesFrappe(T, li, x);
        // chaque caractère tapé dans le hero envoie une onde dans le champ ASCII
        if (champ && p.el.closest(".hero") && T.k > 0 && t - T.onde > R.onde) { T.onde = t; champ.onde(T.r.x + x, T.r.y + (L.h + L.b) / 2, a.i); }
        if (u >= 1) { nbConstruites++; finaliser(p); libererAgent(a, t, true); }
        break;
      }

      case "lignes": {
        var ecoule = t - T.debutTravail;
        li = Math.min(T.lignes.length - 1, Math.floor(ecoule / T.dLigne));
        var v = u >= 1 ? 1 : douce(borne((ecoule - li * T.dLigne) / T.dLigne, 0, 1));
        L = T.lignes[li];
        x = L.g + (L.d - L.g) * v;
        p.el.style.clipPath = zoneRevelee(T, li, x);
        placerCaret(a, T.r.x + x + 1, T.r.y + L.h, L.b - L.h);
        a.cx = T.r.x + x + 10; a.cy = T.r.y + L.b - (L.b - L.h) * 0.12;
        p.zonesCours = zonesFrappe(T, li, x);
        if (champ && p.el.closest(".hero") && t - T.onde > R.onde) { T.onde = t; champ.onde(T.r.x + x, T.r.y + (L.h + L.b) / 2, a.i); }
        if (u >= 1) { nbConstruites++; finaliser(p); libererAgent(a, t, true); }
        break;
      }

      case "liste": {
        var e2 = t - T.debutTravail, dernier = null, zc = [];
        for (var j = 0; j < T.rangs.length; j++) {
          var g = T.rangs[j];
          if (g.fait) { zc.push({ x: T.r.x + g.x, y: T.r.y + g.y, l: g.l, h: g.h }); continue; }
          var ur = borne((e2 - j * T.ecart) / T.dRang, 0, 1);
          if (ur <= 0) continue;
          var xr = g.l * douce(ur);
          if (ur >= 1) { g.fait = true; g.el.style.clipPath = ""; }
          else if (Math.abs(xr - g.x0) > 0.4) {
            g.x0 = xr;
            g.el.style.clipPath = "polygon(-24px -8px, " + px(xr) + " -8px, " + px(xr) + " calc(100% + 8px), -24px calc(100% + 8px))";
          }
          zc.push({ x: T.r.x + g.x, y: T.r.y + g.y, l: xr, h: g.h });
          dernier = { g: g, x: xr };
        }
        if (dernier) {
          placerCaret(a, T.r.x + dernier.g.x + dernier.x, T.r.y + dernier.g.y + 4, dernier.g.h - 8);
          a.cx = T.r.x + dernier.g.x + dernier.x + 4; a.cy = T.r.y + dernier.g.y + dernier.g.h / 2;
        }
        p.zonesCours = zc;
        if (u >= 1) { nbConstruites++; finaliser(p); libererAgent(a, t, false); }
        break;
      }

      case "balayage": {
        // x = position du trait (local) ; sens -1 : il part de la droite
        x = T.r.l * (T.sens > 0 ? douce(u) : 1 - douce(u));
        p.el.style.clipPath = zoneTrait(T, x);
        placerCaret(a, T.r.x + x, T.r.y - 4, T.r.h + 8);
        a.cx = T.r.x + x; a.cy = T.r.y + T.r.h / 2;
        p.zonesCours = [T.sens > 0 ? { x: T.r.x, y: T.r.y, l: x, h: T.r.h } : { x: T.r.x + x, y: T.r.y, l: T.r.l - x, h: T.r.h }];
        if (u >= 1) { nbConstruites++; finaliser(p); libererAgent(a, t, false); }
        break;
      }

      case "ecriture": avancerFigure(a, T, t); break;
    }
  }

  // Zones déjà visibles d'un texte en cours de frappe (pour ne pas y poser d'étiquette)
  function zonesFrappe(T, li, x) {
    var z = [];
    if (li > 0) z.push({ x: T.r.x, y: T.r.y, l: T.r.l, h: T.frontieres[li - 1] });
    var L = T.lignes[li];
    if (L) z.push({ x: T.r.x + L.g, y: T.r.y + L.h, l: Math.max(0, x - L.g), h: L.b - L.h });
    return z;
  }

  /* ---------- Figures : la plume suit les traits, un 2e agent tape les étiquettes ---------- */
  function commencerFigure(a, T, t) {
    var p = T.piece, fig = p.figure;
    p.el.setAttribute("data-etat", "cours");
    fig.preparer();                                          // la figure apparaît vide (trame seule)
    p.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 * F, easing: EASE });
    var aide = null;
    if (p.el.getAttribute("data-ecrivains") !== "1") {
      var libres = agents.filter(function (b) { return !b.tache && b !== a; });
      libres.sort(function (u, v) { return trajet(u, a.x, a.y) - trajet(v, a.x, a.y); });
      aide = libres[0] || null;
    }
    var n = fig.plan(aide ? 2 : 1);
    if (n.length < 2) aide = null;
    var ecrivains = aide ? [a, aide] : [a];
    // confiée dans la 1re seconde et demie (premier écran) : écriture plafonnée plus bas
    var figMax = T.debut - debut < R.premierFenetre ? R.premierFigMax : R.figMax;
    // data-duree (ms) : une figure qui raconte sa construction (le graphique des résultats : l'axe,
    // puis les barres une à une) fixe elle-même sa durée d'écriture, au rythme normal (× T.f comme le reste)
    var imposee = parseFloat(p.el.getAttribute("data-duree")) || 0;
    T.ecrivains = ecrivains.map(function (ag, i) {
      var parCase = n.length > 1 ? (i === 0 ? R.figTrait : R.figTexte) : R.figSeul;
      // une petite figure (une barre de 7 cases) n'a pas besoin de 1,5 s : au moins R.figCase par case
      var duree = (imposee || (fig.vague ? R.figVague : borne(n[i] * parCase, Math.min(R.figMin, n[i] * R.figCase), figMax))) * T.f;
      // pas = ms par case (pour les cases reprises plus tard, quand elles entrent à l'écran)
      return { agent: ag, n: n[i], duree: duree, pas: duree / Math.max(1, n[i]), credit: 0, tPrec: t };
    });
    if (aide) {
      if (aide.dehors || !dansVue(aide.x, aide.y, 80)) entrer(aide, a.x, a.y);
      aide.tache = T; aide.mode = "ibeam"; aide.colle = false; aide.tag = "fig";
    }
    a.mode = "croix";
    T.phase = "ecriture";
    T.debutEcriture = t;
  }

  /* Jamais de case écrite SOUS le bas de l'écran (même règle que pour les textes) : la plume saute
     les cases qui sont plus bas et les met de côté. Dès qu'on fait défiler et qu'elles entrent à
     l'écran, elle les écrit, au même rythme. Si tout ce qui reste est sous l'écran, l'agent attend
     là où il s'est arrêté (au bas de l'écran). */
  function avancerFigure(a, T, t) {
    var fig = T.piece.figure, actifs = 0, enAttente = 0;
    if (!fig.listes) { interrompre(a, t); return; }          // dessin relu entre-temps (largeur changée) : tout s'affiche
    // bas de l'écran, dans le repère de la figure : une rangée est écrite dès que les 3/4 sont à l'écran
    var yMax = vue.y + vue.h - T.r.y - fig.lh / 4;
    for (var i = 0; i < T.ecrivains.length; i++) {
      var w = T.ecrivains[i], u = borne((t - T.debutEcriture) / w.duree, 0, 1), attend = false;
      fig.ecrireJusqua(i, Math.round(entreeSortie(u) * w.n), w.agent.i, t, yMax);
      if (fig.reportees[i].length) {
        if (fig.premiereReportee(i) <= yMax) {
          // des cases mises de côté sont entrées à l'écran : on les écrit au rythme de la plume
          w.credit = Math.min(4, w.credit + (t - w.tPrec) / w.pas);
          var nb = Math.floor(w.credit);
          if (nb > 0) w.credit -= fig.reprendre(i, nb, w.agent.i, t, yMax);
        } else { w.credit = 0; attend = u >= 1; }           // passe finie, le reste est sous l'écran : on attend
      }
      w.tPrec = t;
      var tete = fig.tete(i);
      if (tete) {
        w.agent.cx = T.r.x + tete.x + 7; w.agent.cy = T.r.y + tete.y + 8;
        // l'aide vole d'abord jusqu'à sa première étiquette, puis suit sa plume
        if (!w.agent.colle && Math.hypot(w.agent.x - w.agent.cx, w.agent.y - w.agent.cy) < 24) w.agent.colle = true;
      }
      if (u < 1 || (fig.reportees[i].length && !attend)) actifs++;
      else if (fig.reportees[i].length) enAttente++;
    }
    T.piece.zonesCours = [T.r];
    // tous les écrivains qui n'ont pas fini attendent qu'on défile : la figure n'a plus besoin d'images
    var pause = !actifs && enAttente > 0;
    if (pause && T.ecrivains.length > 1) {
      // Une seule plume attend au bas de l'écran : l'aide est libérée pour aller construire ailleurs.
      // Ses cases mises de côté passent à l'agent principal, qui les écrira au rythme le plus lent des deux.
      for (var j = 1; j < T.ecrivains.length; j++) {
        fig.reportees[0] = fig.reportees[0].concat(fig.reportees[j]);
        fig.reportees[j] = [];
        T.ecrivains[0].pas = Math.max(T.ecrivains[0].pas, T.ecrivains[j].pas);
        libererAgent(T.ecrivains[j].agent, t, false);
      }
      T.ecrivains.length = 1;
    }
    marquerPause(T.piece, pause, t);
    fig.suspendre(pause);
    if (actifs || enAttente) return;
    fig.finirEcriture();
    nbConstruites++;
    finaliser(T.piece);
    T.ecrivains.forEach(function (w) { libererAgent(w.agent, t, false); });
  }

  /* ------------------------------------------------------------------
     10. Compteurs (637, 2, 32) : ils défilent quand leur bloc apparaît
     ------------------------------------------------------------------ */
  function lancerCompteurs(p) {
    p.el.querySelectorAll("[data-compte]").forEach(function (e) {
      compteurs.push({ el: e, cible: parseInt(e.getAttribute("data-compte"), 10), t0: -1, duree: R.compteur * F, ecrit: "" });
    });
    if (compteurs.length) relancer();
  }
  function majCompteurs(t) {
    for (var i = compteurs.length - 1; i >= 0; i--) {
      var c = compteurs[i];
      if (c.t0 < 0) c.t0 = t;
      var k = borne((t - c.t0) / c.duree, 0, 1);
      var v = String(k >= 1 ? c.cible : Math.round(c.cible * (1 - Math.pow(2, -10 * k))));
      if (v !== c.ecrit) { c.ecrit = v; c.el.textContent = v; }
      if (k >= 1) compteurs.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------------
     11. Repos : tourner autour d'un agent qui travaille, puis sortir de
         l'écran peu après la fin du travail (R.sortie).
     ------------------------------------------------------------------ */
  function auRepos(a, t, i) {
    if (a.dehors) return;
    if (fini || (!file.length && t - a.libreDepuis > R.sortie * F)) {
      var s = bordProche(a.x, a.y, 90);                     // recalculé à chaque image (si l'on défile)
      a.cx = s.x; a.cy = s.y;
      if (!dansVue(a.x, a.y, 30)) { a.dehors = true; a.vx = a.vy = a.v = 0; a.el.classList.add("cache"); }
      return;
    }
    var chef = null;
    for (var j = 0; j < agents.length; j++) {
      var b = agents[j];
      if (b.tache && b.tache.phase !== "aller" && !b.dehors) { chef = b; break; }
    }
    if (chef) {
      var ang = t / 1000 * 1.4 + i * Math.PI / 2;
      a.cx = chef.x + Math.cos(ang) * (70 + i * 10);
      a.cy = chef.y + Math.sin(ang) * (44 + i * 6);
    }
  }

  // Les agents libres s'écartent les uns des autres
  function repousser() {
    for (var i = 0; i < agents.length; i++) for (var j = i + 1; j < agents.length; j++) {
      var a = agents[i], b = agents[j];
      if (a.dehors || b.dehors || (a.colle && b.colle)) continue;
      var dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 46) {
        var pousse = (46 - d) * 0.5;
        if (!a.colle) { a.cx += dx / d * pousse; a.cy += dy / d * pousse; }
        if (!b.colle) { b.cx -= dx / d * pousse; b.cy -= dy / d * pousse; }
      }
    }
  }

  /* Physique du vol : l'agent ACCÉLÈRE jusqu'à sa vitesse de croisière, puis
     FREINE en douceur à l'approche de sa cible (sa vitesse est plafonnée à
     √(2 × freinage × distance) : la vitesse d'un mobile qui s'arrête pile).
     En mode ralenti, les vitesses sont divisées par F et les accélérations par F². */
  function bouger(a, dt) {
    if (a.dehors) return;
    if (a.colle) { a.x = a.cx; a.y = a.cy; a.vx = a.vy = 0; a.v = 0; return; }
    var dx = a.cx - a.x, dy = a.cy - a.y, d = Math.hypot(dx, dy);
    var vMax = R.vitesse / F, acc = R.acceleration / (F * F), frein = R.freinage / (F * F);
    // 1. vitesse voulue : vers la cible, plafonnée, et plus faible quand on approche
    var voulue = Math.min(vMax, Math.sqrt(2 * frein * d));
    var wx = d > 0.01 ? dx / d * voulue : 0, wy = d > 0.01 ? dy / d * voulue : 0;
    // 2. la vitesse réelle rejoint la vitesse voulue sans dépasser l'accélération permise
    var ex = wx - a.vx, ey = wy - a.vy, e = Math.hypot(ex, ey), max = acc * dt;
    if (e > max) { ex *= max / e; ey *= max / e; }
    a.vx += ex; a.vy += ey;
    a.v = Math.hypot(a.vx, a.vy);
    // 3. on avance ; si le pas dépasse la distance restante, on se pose sur la cible
    if (a.v * dt >= d) { a.x = a.cx; a.y = a.cy; a.vx = a.vy = 0; a.v = 0; }
    else { a.x += a.vx * dt; a.y += a.vy * dt; }
    if (a.v > 40) {                                          // le glyphe ► s'oriente dans le sens du vol
      var diff = Math.atan2(a.vy, a.vx) - a.cap;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      a.cap += diff * Math.min(1, dt * 14);
    }
  }

  /* ------------------------------------------------------------------
     12. Étiquettes : elles ne masquent JAMAIS un texte déjà lisible.
         On essaie 6 positions autour du glyphe ; si toutes recouvrent un
         texte visible, l'étiquette passe à 40 % d'opacité.
     ------------------------------------------------------------------ */
  var POSES = [[14, -9], [12, 12], [12, -30], [-14, -9], [-12, 12], [-12, -30]];
  var HAUT_NOM = 18;                                         // étiquette : police mono 12 px + 2 × 3 px de marge
  function zonesVisibles() {
    var z = [], bas = vue.y + vue.h + 60, haut = vue.y - 60;
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (!p.r || p.r.y > bas || p.r.y + p.r.h < haut) continue;
      var liste = p.etat === "fait" || p.type === "cadre" ? (p.zones || [p.r]) : p.zonesCours;
      if (liste) for (var j = 0; j < liste.length; j++) z.push(liste[j]);
    }
    // le badge « L × H » et les coordonnées des cadres en cours de tracé
    for (i = 0; i < cadresOuverts.length; i++) {
      if (cadresOuverts[i].zoneBadge) z.push(cadresOuverts[i].zoneBadge);
      if (cadresOuverts[i].zoneCoord) z.push(cadresOuverts[i].zoneCoord);
    }
    return z;
  }
  function libre(a, k, zones) {
    var P = POSES[k], w = a.largeurNom, x = P[0] >= 0 ? a.x + P[0] : a.x + P[0] - w, y = a.y + P[1];
    if (x < vue.x + 4 || x + w > vue.x + vue.l - 4) return false;          // jamais coupée par le bord de l'écran
    for (var i = 0; i < zones.length; i++) {
      var z = zones[i];
      if (x < z.x + z.l && x + w > z.x && y < z.y + z.h && y + HAUT_NOM > z.y) return false;
    }
    return true;
  }
  function placerEtiquette(a, zones) {
    var choix = libre(a, a.pose, zones) ? a.pose : -1;
    for (var k = 0; choix < 0 && k < POSES.length; k++) if (libre(a, k, zones)) choix = k;
    a.terne = choix < 0;
    if (choix >= 0) a.pose = choix;
    // l'étiquette posée devient une zone occupée : celle de l'agent suivant ira ailleurs
    var P = POSES[a.pose], w = a.largeurNom;
    zones.push({ x: P[0] >= 0 ? a.x + P[0] : a.x + P[0] - w, y: a.y + P[1], l: w, h: HAUT_NOM });
  }

  function rendreAgent(a, zones) {
    if (a.dehors) return;
    a.el.style.transform = "translate3d(" + px(a.x) + "," + px(a.y) + ",0)";
    if (a.modeAffiche !== a.mode) { a.glyphe.textContent = GLYPHE[a.mode]; a.modeAffiche = a.mode; }
    if (a.tagAffiche !== a.tag) {
      a.tagAffiche = a.tag;
      a.tagEl.textContent = a.tag ? " " + a.tag : "";
      a.largeurNom = (6 + a.nom.length + (a.tag ? a.tag.length + 1 : 0)) * CAR_MONO + 12;
    }
    var rot = a.mode === "vol" ? " rotate(" + a.cap.toFixed(3) + "rad)" : "";
    a.glyphe.style.transform = "translate(-50%,-50%)" + rot;

    placerEtiquette(a, zones);
    if (a.pose !== a.poseAffichee) {
      a.poseAffichee = a.pose;
      var P = POSES[a.pose];
      a.etiquette.style.transform = "translate(" + (P[0] >= 0 ? P[0] + "px" : "calc(" + P[0] + "px - 100%)") + "," + P[1] + "px)";
    }
    if (a.terne !== a.terneAffiche) { a.terneAffiche = a.terne; a.etiquette.classList.toggle("terne", a.terne); }

    // traînée : deux fantômes aux positions d'il y a 3 et 6 images
    a.histo.push(a.x, a.y);
    if (a.histo.length > 14) a.histo.splice(0, 2);
    var rapide = a.mode === "vol" && a.v > R.vitesseTrainee / F;
    if (rapide && a.histo.length >= 14) {
      for (var j = 0; j < 2; j++) {
        var idx = a.histo.length - 2 * (j === 0 ? 4 : 7), f = a.fantomes[j];
        f.style.opacity = j === 0 ? "0.4" : "0.16";
        f.style.transform = "translate(" + px(a.histo[idx] - a.x) + "," + px(a.histo[idx + 1] - a.y) + ") translate(-50%,-50%)" + rot;
      }
      a.fantomesVus = true;
    } else if (a.fantomesVus) {
      a.fantomes[0].style.opacity = a.fantomes[1].style.opacity = "0";
      a.fantomesVus = false;
    }
  }

  /* ------------------------------------------------------------------
     13. Statut affiché dans la barre : il suit la présence RÉELLE des agents
     ------------------------------------------------------------------ */
  var statutAffiche = "";
  function majStatut() {
    if (!statut) return;
    var n = 0;
    agents.forEach(function (a) { if (a.tache || !a.dehors) n++; });
    var attente = n ? attendentTous(maintenant) : 0;
    var etat, texte;
    if (saute) { etat = "fini"; texte = "tout est affiché"; }
    else if (fini && !n) { etat = "fini"; texte = "page construite"; }
    else if (attente) { etat = "attente"; texte = attente > 1 ? attente + " agents attendent le défilement" : "1 agent attend le défilement"; }
    else if (n) { etat = "travail"; texte = n + (n > 1 ? " agents au travail" : " agent au travail"); }
    // des pièces attendent (ou une grande pièce en partie visible va être prise) : les agents arrivent
    else if (file.length || !premierEcran || !ecranConstruit()) { etat = "travail"; texte = "4 agents en route"; }
    else { etat = "ecran"; texte = "écran construit"; }
    if (texte === statutAffiche) return;
    statutAffiche = texte;
    statut.setAttribute("data-etat", etat);
    if (statutTexte) statutTexte.textContent = texte;
  }

  // Tout ce qui montre au moins 48 px hors de la bande du bas est-il construit ? Une pièce qui
  // n'apparaît que dans les 12 % du bas n'empêche pas « écran construit ». Un texte ou une figure
  // dont l'agent attend qu'on défile (la suite est sous l'écran) non plus : ce qui est à l'écran est écrit.
  // Une grande pièce en partie visible, elle, compte : tant qu'elle est vide, l'écran n'est pas construit.
  function ecranConstruit() {
    for (var i = 0; i < pieces.length; i++) { var p = pieces[i]; if (p.etat !== "fait" && !p.enPause && !p.cachee && p.r && comptePourEcran(p)) return false; }
    return true;
  }

  // Combien d'agents attendent qu'on fasse défiler (texte ou figure retenus au bas de l'écran) depuis
  // au moins R.sommeil ms ? 0 si un autre agent est encore à l'écran (au travail, ou en train de sortir).
  function attendentTous(t) {
    var n = 0;
    for (var i = 0; i < agents.length; i++) {
      var a = agents[i];
      if (!a.tache) { if (!a.dehors) return 0; continue; }
      var p = a.tache.piece;
      if (!p.enPause || t - p.pauseDepuis < R.sommeil * F) return 0;
      n++;
    }
    return n;
  }
  // Réveil après un sommeil de d ms : les horloges des tâches en cours sont décalées d'autant,
  // l'agent reprend exactement là où il s'était arrêté.
  function decaler(d) {
    agents.forEach(function (a) {
      var T = a.tache;
      if (!T || T.agent !== a) return;
      T.debut += d;
      if (T.debutTravail) T.debutTravail += d;
      if (T.debutEcriture) T.debutEcriture += d;
      if (T.ecrivains) T.ecrivains.forEach(function (w) { w.tPrec += d; });
    });
  }

  /* ------------------------------------------------------------------
     14. La boucle : abonnée à la boucle unique d'ascii.js
     ------------------------------------------------------------------ */
  function image(t, dt) {
    if (detruit) return false;
    derniereImage = performance.now();
    maintenant = t;
    if (endormi) { endormi = false; decaler(t - tSommeil); }    // réveillée par un défilement
    try {
      // --- 1. LECTURES : la vue est déjà connue (événements scroll / resize) ; la distribution
      //        mesure la pièce prise (une seule fois, à l'assignation)
      distribuer(t);

      // --- 2. ÉCRITURES
      for (var i = file.length - 1; i >= 0; i--) {
        var p = file[i];
        // délai dépassé : elle apparaît d'office ; sortie de l'écran avant d'être prise : retour en attente
        if (t - p.entree > R.attenteMax * F) fondu(file.splice(i, 1)[0]);
        else if (!pieceVisible(p)) remettre(p);
      }
      // une pièce en construction qui a quitté l'écran est finie d'un coup : l'agent revient vers l'écran
      for (i = 0; i < agents.length; i++) {
        var T = agents[i].tache;
        if (T && T.agent === agents[i] && !pieceVisible(T.piece)) interrompre(agents[i], t);
      }
      // travail ou repos, puis mouvement
      for (i = 0; i < agents.length; i++) {
        var a = agents[i];
        if (a.tache) { if (a.tache.agent === a) avancer(a, t); }
        else auRepos(a, t, i);
      }
      repousser();
      var zones = zonesVisibles();
      for (i = 0; i < agents.length; i++) { bouger(agents[i], dt); rendreAgent(agents[i], zones); }
      majCompteurs(t);

      // ménage : éléments dont le fondu est terminé
      for (i = aRetirer.length - 1; i >= 0; i--) {
        if (t >= aRetirer[i].quand) { aRetirer[i].els.forEach(retirer); aRetirer.splice(i, 1); }
      }

      // le champ du hero suit les agents
      if (champ) {
        var presents = [];
        agents.forEach(function (b) { if (!b.dehors) presents.push({ x: b.x, y: b.y, teinte: b.i }); });
        champ.suivre(presents);
      }

      // premier écran construit ?
      if (!premierEcran && t - debut > 150 && ecranConstruit()) {
        premierEcran = t - debut;
        try { sessionStorage.setItem("essaim-vu", "1"); } catch (e) { /* rien */ }
      }
      majStatut();

      // fin, ou mise en veille en attendant le défilement
      var tousDehors = agents.every(function (b) { return b.dehors && !b.tache; });
      if (tousDehors && !aRetirer.length && !file.length && !compteurs.length) {
        if (fini) { detruire(); return false; }
        enBoucle = false;
        if (champ) champ.suivre([]);
        return false;
      }
      // Les seuls agents restés à l'écran attendent qu'on défile depuis R.sommeil : la boucle s'endort
      // (plus aucune image) ; le prochain défilement la relance (écouteur « scroll »), là où elle en était.
      if (!file.length && !compteurs.length && !aRetirer.length && attendentTous(t)) {
        endormi = true; tSommeil = t; enBoucle = false;
        return false;
      }
      return true;
    } catch (err) {
      if (window.console) console.error(err);
      toutFinir();
      return false;
    }
  }

  function relancer() {
    if (enBoucle || detruit) return;
    enBoucle = true;
    derniereImage = performance.now();
    Ascii.boucle(image, 0);
  }

  /* ------------------------------------------------------------------
     15. Fin, saut, destruction
     ------------------------------------------------------------------ */
  function terminer() {
    if (fini) return;
    fini = true;
    var stats = doc.querySelector("[data-stats]");
    if (stats) {
      // On ne dit « en direct » que si (presque) toutes les pièces ont vraiment été construites
      // par les agents ; sinon on donne le vrai compte (défilement rapide, touche Fin…).
      var total = 0;
      pieces.forEach(function (p) { if (!p.cachee) total++; });
      var chrono = " · premier écran en " + ((premierEcran || maintenant - debut) / 1000).toFixed(1).replace(".", ",") + " s";
      var texte = saute ? "construction passée : tout est affiché · " + total + " pièces"
        : nbConstruites >= total - 1 ? "page construite en direct · 4 agents · " + total + " pièces" + chrono
        : "4 agents · " + nbConstruites + " pièces construites sous vos yeux · " + total + " au total" + chrono;
      stats.textContent = texte;
      if (!saute) {
        // la ligne est « tapée » (clip-path par paliers), puis le nom reçoit un reflet
        stats.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
          { duration: texte.length * R.msCar.autre * F, easing: "steps(" + texte.length + ", end)" });
        (Ascii.figures || []).forEach(function (f) { if (f.reflet) f.declencherReflet(); });
      }
    }
    relancer();                                               // les agents sortent de l'écran
  }

  // Clic, Échap ou Tab : tout s'affiche immédiatement, agents effacés en moins de 200 ms
  function toutFinir() {
    if (detruit || saute) return;
    saute = true;
    file.length = 0;
    agents.forEach(function (a) { interrompre(a, maintenant); });
    pieces.forEach(function (p) { finaliser(p, true); });
    compteurs.forEach(function (c) { c.el.textContent = String(c.cible); });
    compteurs.length = 0;
    terminer();
    majStatut();
    calque.classList.add("fondu");
    setTimeout(detruire, 150);
  }

  function detruire() {
    if (detruit) return;
    detruit = true;
    io.disconnect();
    ioGrande.disconnect();
    clearTimeout(minuterieArret);
    if (ro) ro.disconnect();
    window.removeEventListener("click", surClic, true);
    window.removeEventListener("keydown", surTouche, true);
    Ascii.arreter(image);
    retirer(calque);
    if (champ) champ.suivre([]);
    statutAffiche = "";
    majStatut();
    html.classList.add("essaim-fini");
  }

  function surClic() { toutFinir(); }
  function surTouche(e) { if (e.key === "Escape" || e.key === "Tab") toutFinir(); }
  window.addEventListener("click", surClic, true);
  window.addEventListener("keydown", surTouche, true);

  // Redimensionnement (ou <details> ouvert) : on remesure ; une pièce en cours qui a bougé est terminée
  var largeurPrec = vue.l;
  var ro = window.ResizeObserver ? new ResizeObserver(function () {
    if (detruit) return;
    lireVue(); lireLargeur();
    var largeur = vue.l, changeLargeur = Math.abs(largeur - largeurPrec) >= 2;
    largeurPrec = largeur;
    var avant = pieces.map(function (p) { return p.r ? p.r.x + "," + p.r.y : ""; });
    mesurerTout();
    agents.forEach(function (a) {
      var T = a.tache;
      if (!T || T.agent !== a) return;
      var p = T.piece, k = pieces.indexOf(p);
      if (changeLargeur || avant[k] !== p.r.x + "," + p.r.y) interrompre(a, maintenant);
    });
    if (changeLargeur) pieces.forEach(function (p) { p.zones = null; });
    // une pièce qui a grandi (ou rapetissé) change peut-être d'observateur (grande pièce ou non)
    pieces.forEach(function (p) { if (p.etat === "attente" && p.io && !p.cachee) observer(p); });
    // une pièce devenue visible (passage en grand écran) ou cachée (passage en mobile)
    pieces.forEach(function (p) { if (p.cachee && p.etat !== "fait") { var i = file.indexOf(p); if (i >= 0) file.splice(i, 1); finaliser(p); } });
    if (endormi) relancer();                         // une tâche interrompue : ses agents doivent sortir
  }) : null;
  if (ro) ro.observe(doc.body);

  /* ------------------------------------------------------------------
     Filet de sécurité : si le navigateur ne dessine aucune image pendant
     3 s alors que la page est visible, on affiche tout. Rien ne reste caché.
     ------------------------------------------------------------------ */
  function surveiller() {
    if (detruit) return;
    if (enBoucle && !doc.hidden && performance.now() - derniereImage > 3000) { toutFinir(); return; }
    setTimeout(surveiller, 1000);
  }
  doc.addEventListener("visibilitychange", function () { derniereImage = performance.now(); });

  if (nbFaites >= pieces.length) terminer();
  relancer();
  setTimeout(surveiller, 1000);
  // Pour les tests et la démonstration (console) : état de l'essaim et journal des pièces confiées
  window.__essaim = {
    reglages: R, pieces: pieces, agents: agents, file: file, journal: journal,
    stats: function () { return { premierEcran: Math.round(premierEcran), faites: nbFaites, construites: nbConstruites, office: nbOffice, total: pieces.length, fini: fini, detruit: detruit, endormi: endormi, enBoucle: enBoucle }; }
  };
})();
