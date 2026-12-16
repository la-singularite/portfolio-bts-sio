# La frise du parcours (section 01 de l'accueil).
# - Horizontale (grand écran) : au repos, seulement l'axe (années), les points et les périodes.
#   Chaque texte est un calque (un <pre data-calque>, même grille) révélé au survol / focus /
#   toucher de son point ou de sa période, grâce à un bouton transparent (data-zone).
# - Verticale (tablette, téléphone, et sans JavaScript) : tous les textes visibles.
import sys, html; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from grille import Grille

# ----------------------------------------------------------------------------- les événements
# (nom, sorte, début (an, mois), fin, côté du texte, lignes du texte : [(texte, ton), …] par ligne, nom accessible)
# sorte : 'point', 'marque' (point marqué), 'periode', 'present' (période en cours, menthe), 'avenir'
EV = [
 ('sept22', 'point', (2022, 9), None, 'bas',
  [[('sept. 2022', 'i'), (' · je commence des études de science politique', None)]],
  'Septembre 2022 : je commence des études de science politique.'),
 ('dec22', 'point', (2022, 12), None, 'haut',
  [[('déc. 2022', 'i'), (' · je découvre chatgpt : coup de foudre', None)]],
  'Décembre 2022 : je découvre ChatGPT, coup de foudre.'),
 ('passion', 'periode', (2022, 12), (2023, 10), 'haut',
  [[('déc. 2022 → oct. 2023', 'i'), (" · pris de passion pour la tech, je m'informe sur le sujet", None)]],
  "De décembre 2022 à octobre 2023 : pris de passion pour la tech, je m'informe sur le sujet."),
 ('oct23', 'marque', (2023, 10), None, 'haut',
  [[('oct. 2023', 'i'), (" · j'arrête la science politique pour me lancer à fond dans l'ia", None)]],
  "Octobre 2023 : j'arrête la science politique pour me lancer à fond dans l'IA."),
 ('forme', 'periode', (2023, 10), (2025, 4), 'bas',
  [[('oct. 2023 → avr. 2025', 'i'), (' · je me forme, je lance plusieurs projets, aucun ne marche', None)]],
  "D'octobre 2023 à avril 2025 : je me forme, je lance plusieurs projets, aucun ne marche."),
 ('bar', 'periode', (2025, 4), (2026, 8), 'haut',
  [[('avr. 2025 → août 2026', 'i'), (' · je travaille dans un bar', None)],
   [('en parallèle de mes projets, toujours rien ne marche', None)]],
  "D'avril 2025 à août 2026 : je travaille dans un bar en parallèle de mes projets, toujours rien ne marche."),
 ('weecloz', 'point', (2026, 8), None, 'haut',
  [[('août 2026', 'i'), (' · je lance ', None), ('weecloz', 'i'), (' · 1er commit le 19/08/26', None)]],
  'Août 2026 : je lance Weecloz, premier commit le 19/08/26.'),
 ('bts', 'point', (2026, 9), None, 'bas',
  [[('sept. 2026', 'i'), (" · j'entre en ", None), ('bts sio slam', 'b'), (' à nexa digital school', None)]],
  "Septembre 2026 : j'entre en BTS SIO SLAM à Nexa Digital School."),
 ('nexa', 'present', (2026, 9), (2026, 12), 'bas',
  [[("sept. 2026 → aujourd'hui", 'b'), (' · formation en cours à nexa digital school', None)]],
  "De septembre 2026 à aujourd'hui : formation en cours à Nexa Digital School."),
 ('stage', 'avenir', (2027, 5), None, 'haut',
  [[('stage de 1re année', None), (' · 2027 · ', None), ('à venir', 'i')]],
  'En 2027, à venir : stage de première année.'),
]

W = 128
X0, Y = 2, 20
def X(an, mois=1): return X0 + round((an - 2022) * Y + (mois - 1) * Y / 12)

# lignes : textes du haut (0, 1), renvoi (2), périodes du haut (3), axe (4), périodes du bas (5), renvoi (6), textes du bas (7, 8)
R_H1, R_H2, R_RH, R_PH, R_AXE, R_PB, R_RB, R_B1, R_B2 = range(9)
H = 9
g = Grille(W, H)

# --- l'axe, les années au milieu de l'axe (« ┼ 2023 ─ »)
FIN = X(2027)
g.put(R_AXE, X0, '├' + '─' * (FIN - X0 - 1) + '┼')
for an in range(2023, 2027): g.c[R_AXE][X(an)] = '┼'
for an in range(2022, 2028): g.put(R_AXE, X(an) + 1, f' {an} ', force=True)
# l'avenir en pointillés
x = FIN + 7
while x < W - 2:
    g.put(R_AXE, x, '-'); x += 2

zones, calques, cibles = {}, [], []
FLUX_FIN = None
for nom, sorte, deb, fin, cote, lignes, accessible in EV:
    a = X(*deb)
    if sorte in ('periode', 'present'):
        b = X(*fin)
        # la période se tient entre ses deux bornes (un point posé sur une borne garde sa colonne)
        a1, b1 = a + 1, b - 1
        r = R_PH if cote == 'haut' else R_PB
        tag = 'b' if sorte == 'present' else None
        rempli = '█' if sorte == 'present' else '░' if cote == 'haut' else '▒'
        g.put(r, a1, '├' + rempli * (b1 - a1 - 1) + '┤', tag)
        zones[nom] = (a1, r, b1, r)
        ancre_c = a1 if sorte == 'periode' else (a1 + b1) // 2
        ancre_r = r
        if sorte == 'present': FLUX_FIN = b1
    else:
        if sorte == 'avenir':
            # sur les pointillés (colonnes paires depuis FIN + 7)
            if (a - (FIN + 7)) % 2: a += 1
            g.put(R_AXE, a, '○', force=True)
        elif sorte == 'marque':
            g.put(R_AXE, a, '●', 'i', force=True)
            g.put(R_PH, a, '║'); g.put(R_PB, a, '║')        # un trait plus fort : le tournant
        else:
            tag = 'b' if nom == 'bts' else 'i' if nom == 'weecloz' else None
            g.put(R_AXE, a, '●', tag, force=True)
        zones[nom] = (a, R_PH if sorte == 'marque' else R_AXE, a, R_PB if sorte == 'marque' else R_AXE)
        ancre_c, ancre_r = a, (R_PH if cote == 'haut' and sorte == 'marque' else R_PB if sorte == 'marque' else R_AXE)
    calques.append((nom, cote, ancre_c, ancre_r, lignes))
    cibles.append((nom, sorte, accessible))

# --- les calques : un renvoi depuis l'ancre, puis le texte (vers la droite s'il tient, sinon vers la gauche)
def longueur(l): return sum(len(t) for t, _ in l)
CALQUES = {}
for nom, cote, ac, ar, lignes in calques:
    cg = Grille(W, H)
    lmax = max(longueur(l) for l in lignes)
    droite = ac + 3 + lmax <= W - 1
    if cote == 'haut':
        r_txt = [R_H2] if len(lignes) == 1 else [R_H1, R_H2]
        r_renvoi = R_H2
        tige = range(r_renvoi + 1, ar)
    else:
        r_txt = [R_B1] if len(lignes) == 1 else [R_B1, R_B2]
        r_renvoi = R_B1
        tige = range(ar + 1, r_renvoi)
    for r in tige:
        if g.c[r][ac] != ' ': raise ValueError(f'{nom}: la tige passe sur {g.c[r][ac]!r} (l{r} c{ac})')
        cg.put(r, ac, '│')
    coin = ('┌' if droite else '┐') if cote == 'haut' else ('└' if droite else '┘')
    for k, (r, l) in enumerate(zip(r_txt, lignes)):
        n = longueur(l)
        if droite:
            x = ac + 3
            if r == r_renvoi: cg.put(r, ac, coin + '─')
        else:
            x = ac - 2 - n
            if r == r_renvoi: cg.put(r, ac - 1, '─' + coin)
        for t, tag in l:
            x = cg.put(r, x, t, tag)
    # un calque ne recouvre jamais le dessin
    for r in range(H):
        for c in range(W):
            if cg.c[r][c] != ' ' and g.c[r][c] != ' ':
                raise ValueError(f'{nom}: le calque recouvre le dessin (l{r} c{c} {g.c[r][c]!r})')
    CALQUES[nom] = cg

# hauteur utile : jusqu'à la dernière ligne occupée par le dessin ou par un calque
haut = max([r for r in range(H) if ''.join(g.c[r]).strip()] +
           [r for cg in CALQUES.values() for r in range(H) if ''.join(cg.c[r]).strip()]) + 1
for grille_ in [g] + list(CALQUES.values()):
    while grille_.h > haut:
        for t in (grille_.c, grille_.t, grille_.g, grille_.a): t.pop()
        grille_.h -= 1
FLUX = f'{X0},{R_AXE} {FLUX_FIN},{R_AXE}'
POULS = f'{X(2026, 9)},{R_AXE}'

def html_horizontale(aria, legende):
    pres = ''.join(f'\n<pre data-calque data-etiquette="{nom}" hidden>{CALQUES[nom].html()}</pre>' for nom, _, _ in cibles)
    boutons = '\n'.join(
        f'        <button type="button" class="figure-cible {"cible-periode" if sorte in ("periode", "present") else "cible-point"}" '
        f'data-etiquette="{nom}" data-zone="{",".join(map(str, zones[nom]))}" aria-label="{html.escape(acc, quote=True)}"></button>'
        for nom, sorte, acc in cibles)
    return (f'<figure class="figure frise" data-figure data-piece="figure" data-taille-max="16" data-survol '
            f'data-flux="{FLUX}" data-pouls="{POULS}">\n'
            f'<pre role="img" aria-label="{html.escape(aria, quote=True)}">{g.html()}</pre>{pres}\n'
            f'      <div class="figure-cibles">\n{boutons}\n      </div>\n'
            f'      <figcaption><span>fig. 01</span> {legende}</figcaption>\n    </figure>')

# ======================= variante verticale (tablette, téléphone, sans JavaScript) =======================
WV = 44
gv = Grille(WV, 60)
AX = 5
lignes_v = []
def ev(glyphe, txts, tag_g=None):
    lignes_v.append(('', glyphe, tag_g, txts))
def axe(marge='', glyphe='│', tag=None): lignes_v.append((marge, glyphe, tag, []))
# txts : liste de lignes, chaque ligne = [(texte, ton), …]
axe('2022', '┬')
ev('●', [[('sept. 2022', 'i'), (' · je commence des', None)], [('études de science politique', None)]])
ev('●', [[('déc. 2022', 'i'), (' · je découvre chatgpt :', None)], [('coup de foudre', None)]])
ev('░', [[('déc. 2022 → oct. 2023', 'i')], [('pris de passion pour la tech,', None)], [("je m'informe sur le sujet", None)]])
axe('2023', '░')
ev('●', [[('oct. 2023', 'i'), (" · j'arrête la science", None)], [('politique pour me lancer à fond', None)], [("dans l'ia", None)]], 'i')
ev('▒', [[('oct. 2023 → avr. 2025', 'i')], [('je me forme, je lance plusieurs', None)], [('projets, aucun ne marche', None)]])
axe('2024', '▒')
axe('', '▒')
axe('2025', '▒')
ev('░', [[('avr. 2025 → août 2026', 'i')], [('je travaille dans un bar en', None)], [('parallèle de mes projets,', None)], [('toujours rien ne marche', None)]])
axe('2026', '░')
ev('●', [[('août 2026', 'i'), (' · je lance ', None), ('weecloz', 'i')], [('1er commit le 19/08/26', None)]], 'i')
ev('●', [[('sept. 2026', 'i'), (" · j'entre en ", None), ('bts sio slam', 'b')], [('à nexa digital school', None)]], 'b')
ev('█', [[("sept. 2026 → aujourd'hui", 'b')], [('formation en cours à', None)], [('nexa digital school', None)]], 'b')
axe('2027', '┼')
axe('', '¦')
ev('○', [[('stage de 1re année · 2027', None)], [('à venir', 'i')]])
r = 0
POULS_V = ''
BANDES = '░▒█'
for marge, gl, tg, txts in lignes_v:
    if marge: gv.put(r, 0, marge)
    if not txts:
        gv.put(r, AX, gl, tg); r += 1; continue
    gv.put(r, AX, gl, tg)
    if gl == '●' and tg == 'b': POULS_V = f'{AX},{r}'
    for k, ligne in enumerate(txts):
        if k == 0:
            if gl not in BANDES: gv.put(r, AX + 1, '─')
        else:
            gv.put(r, AX, gl if gl in BANDES else '│', tg if gl in BANDES else None)
        x = AX + 3
        for t, tag in ligne: x = gv.put(r, x, t, tag)
        r += 1
gv.rogner()
FLUX_V = f'{AX},0 {AX},{gv.h - 3}'

if __name__ == '__main__':
    print(g.texte())
    for nom in CALQUES: print('---', nom); print(CALQUES[nom].texte())
    print(FLUX, POULS)
    print(gv.texte()); print(FLUX_V, POULS_V, max(len(l) for l in gv.texte().split('\n')))
