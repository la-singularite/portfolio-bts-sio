# Le panneau « résultats » (section 02 de l'accueil) : un seul panneau ASCII, façon console.
# L'ordre d'écriture est imposé (data-ordre, voir figures.js) pour que l'on VOIE les agents le construire :
#   agent 0 : le titre du graphique, l'axe, les semaines, puis chaque barre monte depuis la base, l'une
#             après l'autre, et sa valeur est tapée au-dessus ;
#   agent 1 : le cadre (tracé tout autour), le 1 181 (chiffre par chiffre), puis la colonne de droite,
#             ligne par ligne, pointillés de gauche à droite.
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from grille import Grille

W = 128
H = 23
g = Grille(W, H)
A0, A1 = 0, 1                  # les deux agents

LED = {
 '0': ['###','#.#','#.#','#.#','###'], '1': ['.#.','##.','.#.','.#.','###'], '2': ['###','..#','###','#..','###'],
 '3': ['###','..#','###','..#','###'], '4': ['#.#','#.#','###','..#','..#'], '5': ['###','#..','###','..#','###'],
 '6': ['###','#..','###','#.#','###'], '7': ['###','..#','..#','..#','..#'], '8': ['###','#.#','###','#.#','###'],
 '9': ['###','#.#','###','..#','###'], '/': ['..#','..#','.#.','#..','#..'],
}
def led(r, c, txt, tag, o):
    """Grands chiffres façon LED (pixels de 2 caractères, pixels éteints en ░). Un chiffre = un rang d'écriture."""
    x = c; k = 0
    for ch in txt:
        if ch == ' ': x += 3; continue
        for i, ligne in enumerate(LED[ch]):
            for j, p in enumerate(ligne):
                g.put(r + i, x + 2 * j, '██' if p == '#' else '░░', tag if p == '#' else None, ordre=(o + k * 0.1, A1, ''))
        x += 8; k += 1
    return x - 2

# ---------- le cadre (agent 1 : tout autour, puis le filet du milieu) ----------
DIV = 76
g.put(0, 0, '┌' + '─' * (W - 2) + '┐', ordre=(0, A1, ''))
g.put(H - 1, 0, '└' + '─' * (W - 2) + '┘', ordre=(2, A1, 'gauche'))
for r in range(1, H - 1):
    g.put(r, W - 1, '│', ordre=(1, A1, ''))
    g.put(r, 0, '│', ordre=(3, A1, 'haut'))
for c in range(16, W - 1, 16):                     # repères tous les 16 caractères (comme une règle)
    if abs(c - DIV) > 6: g.c[0][c] = '┬'; g.c[H - 1][c] = '┴'
for r in range(4, H - 1, 4):
    g.c[r][0] = '├'; g.c[r][W - 1] = '┤'
g.put(0, 2, '[ résultats ]', 'i', force=True, ordre=(0, A1, ''))
for r in range(1, H - 1): g.put(r, DIV, '│', force=True, ordre=(4, A1, ''))
g.c[0][DIV] = '┬'; g.c[H - 1][DIV] = '┴'

# ---------- 01 weecloz · dépôt git ----------
g.put(2, 3, '01', 'i', ordre=(5, A1, '')); g.put(2, 6, 'weecloz · dépôt git', ordre=(5, A1, ''))
g.put(2, DIV - 3 - len('19/08 → 13/12/26'), '19/08 → 13/12/26', ordre=(5, A1, ''))
x = led(4, 3, '1 181', 'i', 6)
g.put(5, x + 4, 'commits', 'i', ordre=(7, A1, ''))
g.put(6, x + 4, 'en 46 jours actifs', ordre=(7, A1, ''))

S = [(34,4),(35,0),(36,1),(37,19),(38,0),(39,72),(40,32),(41,4),(42,119),(43,280),(44,48),(45,2),(46,99),(47,27),(48,155),(49,93),(50,226)]
HB = 8; MAXV = 280
BAS = 20                                   # ligne de l'axe de l'histogramme
X0 = 6
PART = ' ▁▂▃▄▅▆▇'
g.put(10, X0 - 2, 'commits par semaine · 2026', ordre=(10, A0, ''))
g.put(BAS, X0 - 2, '└' + '─' * (4 * len(S) + 1), ordre=(11, A0, ''))
for k, (sem, v) in enumerate(S):
    g.put(BAS + 1, X0 + 4 * k + 1, str(sem), ordre=(12, A0, ''))
for k, (sem, v) in enumerate(S):
    x0 = X0 + 4 * k
    h8 = round(v / MAXV * HB * 8)
    if v > 0 and h8 == 0: h8 = 1
    plein, reste = divmod(h8, 8)
    barre = (20 + k, A0, 'haut')           # la barre monte depuis la base, case par case
    for i in range(plein): g.put(BAS - 1 - i, x0, '███', ordre=barre)
    if reste: g.put(BAS - 1 - plein, x0, PART[reste] * 3, ordre=barre)
    haut = BAS - 1 - plein - (1 if reste else 0)
    lab = str(v)
    g.put(haut, x0 + 3 - len(lab), lab, 'i' if v >= 150 else None, ordre=(20 + k + 0.5, A0, ''))   # puis sa valeur

# ---------- 02 … 05 : la colonne de droite (agent 1, ligne par ligne) ----------
C2 = DIV + 3; FIN = W - 3
rang = [30]
def o(): rang[0] += 1; return (rang[0], A1, '')
def titre(r, num, txt):
    ordre = o()
    g.put(r, C2, num, 'i', ordre=ordre); g.put(r, C2 + 3, txt, ordre=ordre)
def ligne(r, gauche, droite, tag_d=None, tag_g=None, point=False):
    ordre = o()
    g.put(r, C2 + 2, gauche, tag_g, ordre=ordre)
    d = FIN - len(droite) + 1
    if point: d -= 2
    x = C2 + 2 + len(gauche) + 1
    while x < d - 1: g.put(r, x, '·', ordre=ordre); x += 1
    if point: g.put(r, d, '●', 'b', ordre=ordre)
    g.put(r, d + (2 if point else 0), droite, tag_d, ordre=ordre)
titre(2, '02', 'weecloz · en production')
ligne(4, 'app.weecloz.io', 'en ligne', 'b', 'i', point=True)
ligne(5, 'en production sur', 'vps hetzner')
ligne(6, 'incidents de prod', '2 résolus', 'i')
titre(9, '03', 'extension chrome 0.5.0')
ligne(11, '→ chrome web store', 'en ligne', 'b', point=True)
titre(14, '04', 'hermes · agent autonome')
ligne(16, 'vps', 'déployé', 'b', point=True)
titre(19, '05', 'linkedin')
ligne(21, 'impressions · 90 j', '174 802', 'i')

# toutes les cases ont un ordre d'écriture
for rr in range(H):
    for cc in range(W):
        if g.c[rr][cc] != ' ' and g.a[rr][cc] is None:
            raise ValueError(f'case sans ordre : l{rr} c{cc} {g.c[rr][cc]!r}')

FLUX = f'16,0 {W-1},0 {W-1},{H-1}'
POULS = []
for rr in range(H):
    for cc in range(W):
        if g.c[rr][cc] == '●': POULS.append(f'{cc},{rr}')
if __name__ == '__main__':
    print(g.texte()); print(FLUX, ' '.join(POULS))
