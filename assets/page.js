/* ==========================================================================
   page.js — la barre de navigation (commune à toutes les pages)
   1. Elle prend un fond flouté dès qu'on a défilé (jamais avant).
   2. Elle affiche la section en cours (« 02 réalisations »), avec un bref
      brouillage ASCII de 260 ms quand elle change.
   Tout passe par la boucle unique (Ascii.boucle) : aucun autre
   requestAnimationFrame. Les positions des sections sont mesurées au
   démarrage et quand la page change de taille, jamais à chaque image.
   Le défilement est LU dans l'événement « scroll » (avant que le
   navigateur ne fasse avancer les animations : la page est encore
   « propre », la lecture ne coûte rien). Les ÉCRITURES (classe, texte)
   attendent la boucle, à l'ordre 1, après l'essaim (ordre 0) : aucune
   écriture ne force le navigateur à recalculer la page avant une lecture.
   ========================================================================== */
(function () {
  "use strict";

  var Ascii = window.Ascii, doc = document;
  var nav = doc.querySelector(".nav");
  if (!nav || !Ascii) return;
  var reduit = Ascii.reduit;

  /* 1. Fond de la barre (une simple classe, posée seulement quand l'état change) */
  var defile = null;
  function majFond() {
    var d = window.scrollY > 8;
    if (d !== defile) { defile = d; nav.classList.toggle("est-defile", d); }
  }

  /* 2. Section en cours */
  var num = nav.querySelector("[data-ou-num]");
  var nom = nav.querySelector("[data-ou-nom]");
  var sections = Array.prototype.slice.call(doc.querySelectorAll("[data-section]"));
  var hauts = [], hauteurPage = 0;
  var SIGNES = "#%&*+=-/\\<>_";
  var courante = sections.length ? sections[0].getAttribute("data-section") : "";
  var brouille = null;                                // { final, debut } pendant le brouillage

  // Lecture des positions (au démarrage et au redimensionnement seulement)
  function mesurer() {
    hauts = sections.map(function (s) {
      var repere = s.querySelector(".regle") || s;    // on se repère sur le filet ASCII de la section
      return repere.getBoundingClientRect().top + window.scrollY;
    });
    hauteurPage = doc.documentElement.scrollHeight;
  }

  function choisir() {
    var milieu = window.scrollY + window.innerHeight * 0.5, valeur = courante, i;
    if (!sections.length) return valeur;
    valeur = sections[0].getAttribute("data-section");
    for (i = 0; i < sections.length; i++) if (hauts[i] < milieu) valeur = sections[i].getAttribute("data-section");
    // tout en bas de la page, la dernière section (le pied de page) est la section en cours
    if (window.innerHeight + window.scrollY >= hauteurPage - 4) valeur = sections[sections.length - 1].getAttribute("data-section");
    return valeur;
  }

  // LECTURES (événement scroll, redimensionnement) : que faut-il changer dans la barre ?
  var aEcrire = null;
  function lire() {
    var d = window.scrollY > 8;
    var v = num && nom ? choisir() : courante;
    if (d !== defile || v !== courante) { aEcrire = { d: d, v: v }; Ascii.boucle(ecrire, 1); }
  }
  // Abonné ponctuel de la boucle (ordre 1, après l'essaim) : les ÉCRITURES décidées par lire()
  function ecrire() {
    var e = aEcrire;
    aEcrire = null;
    if (!e) return false;
    if (e.d !== defile) { defile = e.d; nav.classList.toggle("est-defile", e.d); }
    if (e.v !== courante && num && nom) {
      courante = e.v;
      var i = e.v.indexOf(" ");
      num.textContent = e.v.slice(0, i);
      if (reduit) nom.textContent = e.v.slice(i + 1);
      else { brouille = { final: e.v.slice(i + 1), debut: -1 }; Ascii.boucle(brouiller, 5); }
    }
    return false;
  }

  // Le brouillage : les lettres se « décodent » de gauche à droite en 260 ms
  function brouiller(t) {
    if (!brouille) return false;
    if (brouille.debut < 0) brouille.debut = t;
    var f = brouille.final, p = Math.min(1, (t - brouille.debut) / 260), n = Math.floor(p * f.length), s = f.slice(0, n);
    for (var i = n; i < f.length; i++) s += f[i] === " " ? " " : SIGNES[(Math.random() * SIGNES.length) | 0];
    nom.textContent = s;
    if (p >= 1) { brouille = null; return false; }
    return true;
  }

  window.addEventListener("scroll", lire, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(function () { mesurer(); lire(); }).observe(doc.body);
  doc.addEventListener("toggle", function () { mesurer(); }, true);   // un <details> ouvert décale la suite
  mesurer();
  majFond();
  if (num && nom && sections.length) {
    var depart = choisir();
    if (depart !== courante) { courante = depart; var k = depart.indexOf(" "); num.textContent = depart.slice(0, k); nom.textContent = depart.slice(k + 1); }
  }
})();
