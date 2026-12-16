# Générateurs des figures ASCII de l'accueil : python3 _src/accueil/injecter.py
# Compose les sections de l'accueil à partir de sections.html et des figures générées (frise, résultats,
# circuit des compétences, radar, feuille de route), puis les remet dans index.html, chacune à sa place.
# SECTIONS dit lesquelles sont réécrites (toutes, de 01 à 05).
import sys, html, pathlib
sys.dont_write_bytecode = True
ICI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
import frise, resultats, radar, route, circuit
INDEX = ICI.parent.parent / 'index.html'

def att(s): return html.escape(s, quote=True)

# ---------------------------------------------------------------- textes pour les lecteurs d'écran
EVENEMENTS = [acc for _, _, _, _, _, _, acc in frise.EV]
ARIA_FRISE = 'Frise de 2022 à 2027. ' + ' '.join(EVENEMENTS)
LISTE_FRISE = '\n'.join(f'      <li>{html.escape(e, quote=False)}</li>' for e in EVENEMENTS)
ARIA_RES = ("Résultats. Weecloz, dépôt git : 1 181 commits du 19/08/26 au 13/12/26, en 46 jours actifs. "
  "Commits par semaine de 2026, de la semaine 34 à la semaine 50 : 4, 0, 1, 19, 0, 72, 32, 4, 119, 280, 48, 2, 99, 27, 155, 93, 226. "
  "Weecloz en production : app.weecloz.io en ligne, sur un VPS Hetzner ; 2 incidents de production résolus. "
  "Extension Chrome 0.5.0 : en ligne sur le Chrome Web Store. Hermes, agent autonome : déployé sur un VPS. "
  "LinkedIn : 174 802 impressions sur les 90 derniers jours (au 16/12/26).")
ARIA_ROUTE = ("Feuille de route. Aujourd'hui, vous êtes ici : le BTS SIO, pour apprendre les bases. En travaux, ce qu'il me manque : "
  "lire et comprendre le code ligne à ligne, les bases de données relationnelles, la sécurité et la cryptographie. "
  "Ensuite : faire de Weecloz une entreprise solide, puis reprendre des entreprises et les transformer grâce à l'IA.")

def figure(classe, attrs, pre_html, aria, legende=None):
    leg = f'\n      <figcaption>{legende}</figcaption>' if legende else ''
    return (f'<figure class="figure {classe}" data-figure data-piece="figure" {attrs}>\n'
            f'<pre role="img" aria-label="{att(aria)}">{pre_html}</pre>{leg}\n    </figure>')

F_FRISE = frise.html_horizontale(ARIA_FRISE, 'frise · 2022 → 2027')
F_FRISE_V = figure('frise-v', f'data-flux="{frise.FLUX_V}" data-pouls="{frise.POULS_V}"',
                   frise.gv.html(), ARIA_FRISE, '<span>fig. 01</span> frise · 2022 → 2027')
# le panneau des résultats : ordre d'écriture imposé, 3,6 s au rythme normal (l'axe, puis les barres une à une)
F_RES = figure('resultats', f'data-taille-max="16" data-grille="non" data-ordre data-duree="3600" data-flux="{resultats.FLUX}" '
               f'data-pouls="{" ".join(resultats.POULS)}" data-pouls-decales data-reflet', resultats.g.html(), ARIA_RES)
F_CIRCUIT = circuit.html_circuit('<span>fig. 02</span> circuit · 1 piste = 1 réalisation qui alimente une compétence · ○ la prochaine')
F_CIRCUIT_V = circuit.html_circuit_v('<span>fig. 02</span> circuit · 1 piste = 1 réalisation qui alimente une compétence · ○ la prochaine')
# le radar : les 16 sujets de la page veille (libellés révélés par le faisceau, en sillage)
F_RADAR = radar.html_radar('<span>fig. 03</span> radar de veille · 16/12/26 · anneaux = statut · secteurs = axes 01 à 05')
LISTE_RADAR = '\n'.join(f'      <li>{html.escape(t, quote=False)}</li>' for t in radar.LISTE)
F_ROUTE = figure('route', f'data-taille-max="16" data-grille="non" data-flux="{route.FLUX}" data-pouls="{route.POULS}"',
                 route.g.html(), ARIA_ROUTE, '<span>fig. 04</span> feuille de route · après le bts')
F_ROUTE_V = figure('route-v', f'data-grille="non" data-flux="{route.FLUX_V}" data-pouls="{route.POULS_V}"',
                   route.gv.html(), ARIA_ROUTE, '<span>fig. 04</span> feuille de route · après le bts')

sec = (ICI / 'sections.html').read_text()
sec = sec.replace('LISTE_FRISE', LISTE_FRISE)
sec = sec.replace('LISTE_RADAR', LISTE_RADAR)
sec = sec.replace('<figure id="fig-frise"></figure>', F_FRISE + '\n    <!-- la même frise, verticale, tous ses textes visibles : tablette, téléphone, et sans JavaScript -->\n    ' + F_FRISE_V)
sec = sec.replace('<figure id="fig-resultats"></figure>', F_RES)
sec = sec.replace('<figure id="fig-radar"></figure>', F_RADAR)
sec = sec.replace('<figure id="fig-circuit"></figure>', F_CIRCUIT + '\n    <!-- le même circuit, en arbre : tablette et téléphone -->\n    ' + F_CIRCUIT_V)
sec = sec.replace('<figure id="fig-route"></figure>', F_ROUTE + '\n    <!-- la même feuille de route, verticale : tablette et téléphone -->\n    ' + F_ROUTE_V)

# ---------------------------------------------------------------- remise en place, section par section
REPERES = ['<!-- ============ 01 · ', '<!-- ============ 02 · ', '<!-- ============ 03 · ',
           '<!-- ============ 04 · ', '<!-- ============ 05 · ', '</main>']
def morceau(texte, num):
    """La section n° num (1 à 5) : de son repère au repère suivant."""
    a = texte.index(REPERES[num - 1]); b = texte.index(REPERES[num])
    return a, b
s = INDEX.read_text()
SECTIONS = (1, 2, 3, 4, 5)
for num in sorted(SECTIONS, reverse=True):   # de la fin vers le début : les positions restent justes
    a, b = morceau(s, num)
    na = sec.index(REPERES[num - 1])
    nb = min([sec.index(r) for r in REPERES[num:] if r in sec[na + 1:]] + [len(sec)])
    nouveau = sec[na:nb].rstrip() + '\n\n'
    if num == 5: nouveau = nouveau.rstrip() + '\n'
    s = s[:a] + nouveau + s[b:]
INDEX.write_text(s)
print('index.html : sections ' + ', '.join(f'{n:02d}' for n in SECTIONS) + ' écrites')
