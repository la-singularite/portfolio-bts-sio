# Le radar de veille de l'accueil (section 04) : les 16 sujets de la page veille, même langage que son
# grand radar (anneaux par statut, secteurs par axe), en 128 colonnes.
# Les données viennent de _src/generer.py (SUJETS_VEILLE, AXES_VEILLE, STATUTS : lues, jamais modifiées).
# Chaque libellé est un calque (<pre data-calque data-etiquette data-point hidden>) : il peut passer sur
# un anneau (qu'il efface quand il est visible) ; figures.js le révèle quand le faisceau balaie son point
# (data-radar-etiquettes="sillage" : plusieurs à la fois, chacun tapé, tenu ~1,8 s, effacé).
# Aucun libellé ne chevauche un autre libellé, un point ou un texte du dessin : en mouvement réduit,
# tous sont visibles en même temps.
import sys, math, html, pathlib
sys.dont_write_bytecode = True
ICI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ICI)); sys.path.insert(0, str(ICI.parent))
from grille import Grille
import generer as G

W, CX, CY, K = 128, 63, 17, 3.2
ANNEAUX = [4.6, 8.2, 11.8, 15.0]            # rayon extérieur : adopté, à tester, à suivre, écarté (rangées)
ANNEAUX_VEILLE = [7.5, 12, 16.2, 20]        # ceux du grand radar de la page veille (pour reporter les positions)
H = CY + 2
ORDRE = G.ORDRE_STATUT
GLYPHE = {cle: gl for cle, _, _, gl in G.STATUTS}
ANNEAU = {cle: an for cle, _, an, _ in G.STATUTS}
g = Grille(W, H)
pris = [[False] * W for _ in range(H)]      # cases de libellé (et leur marge) déjà prises

def case(rr, deg):
    a = math.radians(deg)
    return round(CY - rr * math.sin(a)), round(CX + rr * K * math.cos(a))

# ---------- les secteurs (un par axe, de gauche à droite, largeur selon le nombre de sujets + 1)
nb = [sum(1 for s in G.SUJETS_VEILLE if s['axe'] == ax['num']) for ax in G.AXES_VEILLE]
total, bornes, haut = sum(n + 1 for n in nb), [], 180.0
for n in nb:
    bornes.append((haut - 180.0 * (n + 1) / total, haut)); haut = bornes[-1][0]

# ---------- le nom de chaque secteur, juste hors du bord ; l'axe et le nom des anneaux dessous
for ax, (bas, ht) in zip(G.AXES_VEILLE, bornes):
    m = (bas + ht) / 2
    r, c = case(ANNEAUX[-1] + 1.4, m)
    txt = f"{ax['num']:02d} {ax['court']}"
    c0 = c - len(txt) if m > 100 else c + 1 if m < 80 else c - len(txt) // 2
    g.put(r, c0, f"{ax['num']:02d}", 'i'); g.put(r, c0 + 3, ax['court'])
x0, x1 = round(CX - ANNEAUX[-1] * K), round(CX + ANNEAUX[-1] * K)
g.put(CY, x0, '┴' + '─' * (x1 - x0 - 1) + '┴')
g.c[CY][CX] = '┴'
prec = 0
for R, st in zip(ANNEAUX, ORDRE):
    nom = ANNEAU[st]
    for signe in (1, -1):
        g.c[CY][round(CX + signe * R * K)] = '┴'
        g.put(CY + 1, round(CX + signe * (prec + R) / 2 * K - len(nom) / 2), nom)
    prec = R

# ---------- les points et leurs libellés (calques)
def cases_libelle(r, c, nom, cote):
    return [(r, x) for x in (range(c + 2, c + 2 + len(nom)) if cote == 'd' else range(c - 1 - len(nom), c - 1))]
def libre_libelle(cs):
    for (r, x) in cs:
        if not (0 <= r < CY and 1 <= x < W - 1): return False
        if pris[r][x] or g.c[r][x] not in (' ',): return False
    return True
POINTS, CALQUES = [], []
# Position de départ de chaque sujet (angle en degrés, rayon dans le grand radar de l'ancienne page
# veille, côté du libellé). Elles vivaient dans generer.py ; la page veille n'a plus de radar, elles
# sont donc rangées ici. Un sujet ajouté dans generer.py sans position ici arrête le script.
POSITIONS = {
    "haiku": (165, 4.0, "g"), "jev": (142, 5.4, "g"), "deepseek": (128, 3.0, "g"),
    "abliterated": (150, 9.6, "g"), "astra": (166, 14.0, "g"), "subq": (134, 14.2, "g"),
    "strix": (101, 4.4, "d"), "ssh": (110, 9.6, "g"), "chiffrement": (113, 14.0, "g"),
    "attaques": (86, 14.0, "g"), "skills": (64, 5.0, "d"), "skydive": (64, 18.0, "d"),
    "aiact": (45, 14.0, "d"), "architectures": (31, 14.4, "d"), "neurones": (18, 13.6, "d"),
    "robots": (7, 15.0, "d"),
}
for s in G.SUJETS_VEILLE:
    if s['cle'] not in POSITIONS: raise SystemExit(f"radar.py : pas de position pour le sujet « {s['cle']} »")
    deg0, rr0, cote0 = POSITIONS[s['cle']]
    i = ORDRE.index(s['statut'])
    rin_v, rout_v = (ANNEAUX_VEILLE[i - 1] if i else 0), ANNEAUX_VEILLE[i]
    rin, rout = (ANNEAUX[i - 1] if i else 0), ANNEAUX[i]
    rr0 = rin + (rr0 - rin_v) / (rout_v - rin_v) * (rout - rin)          # même place relative dans l'anneau
    bas, ht = bornes[s['axe'] - 1]
    nom = s['court']
    choix = None
    for dd in (0, 3, -3, 6, -6, 9, -9, 12, -12):
        for dr in (0, 0.5, -0.5, 1, -1):
            for cote in (cote0, 'g' if cote0 == 'd' else 'd'):
                deg, rr = deg0 + dd, rr0 + dr
                if not (bas + 2 <= deg <= ht - 2 and rin + 0.5 <= rr <= rout - 0.5): continue
                r, c = case(rr, deg)
                if r >= CY or g.c[r][c] != ' ' or pris[r][c]: continue
                cs = cases_libelle(r, c, nom, cote)
                if libre_libelle(cs): choix = (r, c, cote, cs); break
            if choix: break
        if choix: break
    if not choix: raise ValueError(f"radar : pas de place pour le libellé de {s['cle']}")
    r, c, cote, cs = choix
    tag = {'adopte': 'b', 'tester': 'i'}.get(s['statut'])
    g.put(r, c, GLYPHE[s['statut']], tag)
    pris[r][c] = True
    for (rr_, x) in cs:                       # le libellé et une case de marge de chaque côté
        for xx in (x - 1, x, x + 1):
            if 0 <= xx < W: pris[rr_][xx] = True
    cg = Grille(W, H)
    cg.put(r, cs[0][1], nom, 'i' if s['statut'] in ('adopte', 'tester') else None)
    CALQUES.append((s['cle'], (c, r), cg))
    POINTS.append(f'{c},{r}')

# ---------- les anneaux (points), là où le dessin est libre (ils peuvent passer sous un libellé)
for R in ANNEAUX:
    a, pas = 0.0, 0.2 / R
    while a <= math.pi + 1e-9:
        r, c = round(CY - R * math.sin(a)), round(CX + R * K * math.cos(a))
        if r < CY and g.c[r][c] == ' ': g.put(r, c, '·')
        a += pas
# ---------- les limites des secteurs, discrètes (/ à droite, | au milieu, \ à gauche)
for bas, _ in bornes[:-1]:
    sb, cb = math.sin(math.radians(bas)), math.cos(math.radians(bas))
    trait = '|' if abs(bas - 90) < 8 else '\\' if bas > 90 else '/'
    for r in range(CY - 1, -1, -1):
        rr = (CY - r) / sb
        if rr > ANNEAUX[-1] + 0.3: break
        c = round(CX + rr * K * cb)
        if rr >= 2.0 and g.c[r][c] == ' ': g.put(r, c, trait, 's')

RADAR = f'{CX},{CY},{K},{ANNEAUX[-1] + 0.4}'
POULS = ' '.join(POINTS)

# ---------- textes pour les lecteurs d'écran
AXE = {ax['num']: ax['nom'] for ax in G.AXES_VEILLE}
def nom_lu(s): return s['nom'].replace('« ', '').replace(' »', '')
LISTE = [f"{nom_lu(s)}{' (' + s['qui'] + ')' if s['qui'] else ''} : {G.STATUT[s['statut']][0]}, axe « {AXE[s['axe']]} »."
         for s in G.SUJETS_VEILLE]
ARIA = (f"Radar de veille : {len(G.SUJETS_VEILLE)} sujets, en anneaux selon leur statut (adopté au centre, puis à tester, "
        f"à suivre, écarté) et en secteurs selon leur axe. "
        + ' '.join(f"{G.STATUT[st][0].capitalize()} : " + ', '.join(nom_lu(s) for s in G.SUJETS_VEILLE if s['statut'] == st) + '.'
                   for st in ORDRE if any(s['statut'] == st for s in G.SUJETS_VEILLE)))

def html_radar(legende):
    calques = ''.join(f'\n<pre data-calque data-etiquette="{cle}" data-point="{p[0]},{p[1]}" hidden>{cg.html()}</pre>'
                      for cle, p, cg in CALQUES)
    return (f'<figure class="figure radar" data-figure data-piece="figure" data-taille-max="16" data-grille="non" '
            f'data-radar="{RADAR}" data-radar-etiquettes="sillage" data-defile="centre" data-pouls="{POULS}">\n'
            f'<pre role="img" aria-label="{html.escape(ARIA, quote=True)}">{g.html()}</pre>{calques}\n'
            f'      <figcaption>{legende}</figcaption>\n    </figure>')

if __name__ == '__main__':
    t = [list(l) for l in g.texte().split('\n')]
    for cle, p, cg in CALQUES:                  # aperçu : tous les libellés posés sur le dessin
        for r in range(H):
            for x in range(W):
                if cg.c[r][x] != ' ':
                    while len(t[r]) <= x: t[r].append(' ')
                    t[r][x] = cg.c[r][x]
    print('\n'.join(''.join(l) for l in t)); print(RADAR, POULS)
