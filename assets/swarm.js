/* « Swarm d'agents » : quand un bloc [data-build] arrive à l'écran, des agents ASCII
   étiquetés volent jusqu'à lui, tracent son cadre (avec ses dimensions), le texte se
   « décrypte », puis ils repartent.
   - Sans JavaScript, ou avec « réduire les animations », tout est affiché normalement :
     le contenu est dans le HTML dès le départ, ce script ne fait que le mettre en scène. */
(function () {
  var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduit || !("IntersectionObserver" in window) || !Element.prototype.animate) return;

  document.documentElement.classList.add("anime");

  var ROLES = ["agent:git", "agent:sql", "agent:test", "agent:deploy", "agent:veille",
               "agent:docs", "agent:ticket", "agent:design", "agent:sécu", "agent:pm"];
  var SIGNES = "#%&*+=<>/\\|_-:.01";

  var calque = document.createElement("div");
  calque.className = "swarm-calque";
  calque.setAttribute("aria-hidden", "true");
  document.body.appendChild(calque);

  function hasard(min, max) { return min + Math.random() * (max - min); }
  function pause(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  // Un agent = une flèche ASCII + son étiquette, posé en coordonnées de la page.
  function creerAgent(i) {
    var a = document.createElement("span");
    a.className = "agent" + (i % 3 === 1 ? " indigo" : "");
    a.innerHTML = '<span class="fleche">&gt;</span><span class="nom-agent">' +
      ROLES[Math.floor(Math.random() * ROLES.length)] + "</span>";
    calque.appendChild(a);
    return a;
  }

  // Point de départ hors du bloc : un bord de l'écran visible, au hasard.
  function depart() {
    var w = document.documentElement.clientWidth, h = window.innerHeight, y0 = window.scrollY;
    var cote = Math.floor(Math.random() * 4);
    if (cote === 0) return [hasard(0, w), y0 - 40];
    if (cote === 1) return [w + 20, y0 + hasard(0, h)];
    if (cote === 2) return [hasard(0, w), y0 + h + 20];
    return [-160, y0 + hasard(0, h)];
  }

  function voler(agent, de, vers, duree) {
    return agent.animate(
      [{ transform: "translate(" + de[0] + "px," + de[1] + "px)" },
       { transform: "translate(" + vers[0] + "px," + vers[1] + "px)" }],
      { duration: duree, easing: "cubic-bezier(.2,.75,.25,1)", fill: "forwards" }
    ).finished;
  }

  // Le texte d'un titre se « décrypte » caractère par caractère.
  function decrypter(el) {
    var final = el.textContent;
    if (!final.trim()) return;
    el.setAttribute("aria-label", final);
    var debut = performance.now(), duree = Math.min(900, 250 + final.length * 18);
    (function image(t) {
      var p = Math.min(1, (t - debut) / duree), n = Math.floor(p * final.length), s = "";
      for (var i = 0; i < final.length; i++) {
        var c = final[i];
        s += (i < n || c === " ") ? c : SIGNES[Math.floor(Math.random() * SIGNES.length)];
      }
      el.textContent = s;
      if (p < 1) requestAnimationFrame(image); else { el.textContent = final; el.removeAttribute("aria-label"); }
    })(debut);
  }

  async function construire(bloc) {
    var r = bloc.getBoundingClientRect();
    var x = r.left + window.scrollX, y = r.top + window.scrollY, w = r.width, h = r.height;
    var nb = parseInt(bloc.getAttribute("data-agents") || "3", 10);

    // Badge de dimensions, comme une sélection dans un outil de design.
    var cote = document.createElement("span");
    cote.className = "cote";
    cote.setAttribute("aria-hidden", "true");
    cote.textContent = Math.round(w) + " × " + Math.round(h);
    bloc.appendChild(cote);

    // Coins visés : haut-gauche, haut-droit, bas-gauche, bas-droit, puis milieux.
    var cibles = [[x, y], [x + w - 10, y], [x, y + Math.min(h, window.innerHeight * .8)],
                  [x + w - 10, y + Math.min(h, window.innerHeight * .8)], [x + w / 2, y]];
    var agents = [], vols = [];
    for (var i = 0; i < nb; i++) {
      var ag = creerAgent(i), d = depart();
      ag._pos = cibles[i % cibles.length];
      agents.push(ag);
      vols.push(pause(i * 90).then(voler.bind(null, ag, d, ag._pos, hasard(650, 900))));
    }
    await Promise.all(vols);

    bloc.classList.add("trace");                  // le cadre se dessine
    if (agents[0]) voler(agents[0], agents[0]._pos, [x + w - 10, y + Math.min(h, window.innerHeight * .8)], 550);
    await pause(560);

    bloc.classList.add("construit");              // le contenu apparaît
    bloc.querySelectorAll("h1, h2, h3, .carte-titre").forEach(decrypter);
    await pause(350);

    agents.forEach(function (ag, i) {             // les agents repartent
      voler(ag, ag._pos, depart(), hasard(700, 1000)).then(function () { ag.remove(); });
    });
    setTimeout(function () { cote.remove(); }, 1500);
  }

  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (!e.isIntersecting) return;
      obs.unobserve(e.target);
      construire(e.target).catch(function () { e.target.classList.add("trace", "construit"); });
    });
  }, { threshold: 0, rootMargin: "0px 0px -15% 0px" }); // dès que le haut du bloc dépasse 85 % de l'écran

  document.querySelectorAll("[data-build]").forEach(function (b) { obs.observe(b); });

  // Filet de sécurité : un bloc très haut (plus haut que l'écran) est construit dès qu'il entre.
  window.addEventListener("load", function () {
    document.querySelectorAll("[data-build]").forEach(function (b) {
      if (b.getBoundingClientRect().height > window.innerHeight * 4) { obs.unobserve(b); b.classList.add("trace", "construit"); }
    });
  });

  // Champ ASCII de l'accueil : des caractères qui ondulent doucement autour de la souris.
  var champ = document.querySelector(".champ");
  if (champ) {
    var cols = 0, lignes = 0, souris = [0.7, 0.4], RAMPE = "  ..:-=+*#";
    function dimensions() {
      var m = document.createElement("span"); m.textContent = "M"; champ.appendChild(m);
      var cw = m.getBoundingClientRect().width || 7.8, ch = m.getBoundingClientRect().height || 12.8;
      m.remove();
      cols = Math.ceil(champ.clientWidth / cw); lignes = Math.ceil(champ.clientHeight / ch);
    }
    dimensions(); window.addEventListener("resize", dimensions);
    window.addEventListener("pointermove", function (e) {
      souris = [e.clientX / window.innerWidth, e.clientY / window.innerHeight];
    });
    var dernier = 0;
    (function boucle(t) {
      if (t - dernier > 70 && champ.getBoundingClientRect().bottom > 0) {
        dernier = t;
        var s = "", k = t / 1400;
        for (var j = 0; j < lignes; j++) {
          for (var i = 0; i < cols; i++) {
            var u = i / cols, v = j / lignes;
            var dx = u - souris[0], dy = (v - souris[1]) * 0.6;
            var d = Math.sqrt(dx * dx + dy * dy);
            var val = Math.sin(u * 9 + k) * Math.cos(v * 7 - k * .8) * .5 + .5;
            val = val * .55 + Math.max(0, .45 - d) * 1.4 * (Math.sin(d * 40 - k * 4) * .5 + .5);
            s += RAMPE[Math.max(0, Math.min(RAMPE.length - 1, Math.floor(val * RAMPE.length)))];
          }
          s += "\n";
        }
        champ.textContent = s;
      }
      requestAnimationFrame(boucle);
    })(0);
  }
})();
