# La feuille de route du projet professionnel (section 05 de l'accueil).
# Le BTS (vous êtes ici) → Weecloz, une entreprise solide → reprendre des entreprises → les
# transformer grâce à l'IA. Les tronçons « en travaux » (░) portent ce qu'il me manque.
# Un paquet circule sur la route (data-flux), le point « vous êtes ici » pulse.
import sys; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from grille import Grille

W = 128
g = Grille(W, 7)
R_ACC, R_T1, R_T2, R_ROUTE, R_TIGE, R_L1, R_L2 = range(7)
# la route
x = g.put(R_ROUTE, 2, '●', 'b')
TRAVAUX = [('lire le code', 'ligne à ligne'), ('bases de données', 'relationnelles'), ('sécurité et', 'cryptographie')]
x = g.put(R_ROUTE, x, '═══')
debuts = []
for k, (l1, l2) in enumerate(TRAVAUX):
    debuts.append(x)
    x = g.put(R_ROUTE, x, '░' * 18, 'i')            # les tronçons en travaux
    g.put(R_T1, debuts[-1] + 1, l1); g.put(R_T2, debuts[-1] + 1, l2)
    x = g.put(R_ROUTE, x, '════' if k < 2 else '═')
fin_travaux = x - 2
x = g.put(R_ROUTE, x, '►')
WEECLOZ = x; x = g.put(R_ROUTE, x, '●', 'i')
def pointilles(m, suivante):
    # « ● - - - ►○ » : un tiret sur deux entre deux étapes (l'écart entre elles est pair)
    assert (suivante - m) % 2 == 0, (m, suivante)
    for p in range(m + 2, suivante - 1, 2): g.put(R_ROUTE, p, '-')
    g.put(R_ROUTE, suivante - 1, '►'); g.put(R_ROUTE, suivante, '○')
REPRENDRE, TRANSFORMER = 94, 112
pointilles(WEECLOZ, REPRENDRE)
pointilles(REPRENDRE, TRANSFORMER)
# l'accolade au-dessus des travaux
d, f = debuts[0], fin_travaux
titre = "─ en travaux : ce qu'il me manque "
g.put(R_ACC, d, '┌' + titre + '─' * (f - d - 1 - len(titre)) + '┐')
g.put(R_ACC, d + 3, "en travaux : ce qu'il me manque", force=True)
# les étapes, sous la route
ETAPES = [(2, 'bts sio · les bases', 'vous êtes ici', 'b'), (WEECLOZ, 'weecloz, une', 'entreprise solide', None),
          (REPRENDRE, 'reprendre des', 'entreprises', None), (TRANSFORMER, 'les transformer', "grâce à l'ia", None)]
for c, l1, l2, tag2 in ETAPES:
    g.put(R_TIGE, c, '│')
    g.put(R_L1, c, l1, 'i'); g.put(R_L2, c, l2, tag2)
FLUX = f'2,{R_ROUTE} {TRANSFORMER},{R_ROUTE}'
POULS = f'2,{R_ROUTE}'

# ---------- variante verticale (tablette, téléphone)
gv = Grille(40, 20)
L = [('●', 'b', [('bts sio · les bases', 'i')]), ('║', None, [('vous êtes ici', 'b')]),
     ('░', None, [("en travaux : ce qu'il me manque", None)]),
     ('░', None, [('· lire le code ligne à ligne', None)]), ('░', None, [('· bases de données relationnelles', None)]),
     ('░', None, [('· sécurité et cryptographie', None)]), ('║', None, []), ('▼', None, []),
     ('●', 'i', [('weecloz, une entreprise solide', 'i')]), ('¦', None, []),
     ('○', None, [('reprendre des entreprises', 'i')]), ('¦', None, []),
     ('○', None, [("les transformer grâce à l'ia", 'i')])]
for r, (gl, tg, txt) in enumerate(L):
    gv.put(r, 1, gl, tg)
    x = 4
    for t, tag in txt: x = gv.put(r, x, t, tag)
gv.rogner()
FLUX_V = f'1,0 1,{gv.h - 1}'
POULS_V = '1,0'
if __name__ == '__main__':
    print(g.texte()); print(FLUX, POULS); print(gv.texte()); print(FLUX_V)
