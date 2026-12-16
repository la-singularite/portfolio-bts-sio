# Le « circuit imprimé » des compétences (section 03 de l'accueil).
# Les réalisations (puces) alimentent les six compétences du bloc 1 (la barrette au centre) :
# 1 piste = 1 réalisation qui prouve une compétence ; chaque ● d'une compétence est une réalisation,
# le ○ éteint attend la prochaine. Weecloz à gauche, la formation et la veille à droite.
# Ordre d'écriture (data-ordre, voir figures.js) :
#   agent 1 : la carte (tout autour), les puces une à une, l'emplacement libre, les intitulés ;
#   agent 0 : la barrette, puis chaque piste tirée de sa puce jusqu'à la compétence, une à une,
#             et le voyant de la compétence s'allume quand sa piste arrive.
import sys, html, itertools; sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from grille import Grille

# ----------------------------------------------------------------------------- les données (cahier des charges)
REALS = {   # id : (libellé sur la puce, slug, nom court, intitulé exact)
 'prod': (['production', 'vps · incidents'], 'weecloz-mise-en-production', 'Weecloz · production',
          "Mettre l'application en production sur un VPS et traiter ses incidents"),
 'pres': (['présence en ligne', 'site de la startup'], 'weecloz-presence-en-ligne', 'Weecloz · présence en ligne',
          'Faire évoluer le site et la présence en ligne de la startup'),
 'hack': (['hackathon', 'coaching en direct'], 'weecloz-hackathon-coaching-direct', 'Weecloz · hackathon',
          'Développer le coaching en direct pendant le hackathon'),
 'ap1': (['ap 1', 'agent product manager'], 'ap1-agent-product-manager', 'AP 1',
         'Agent product manager : suivre le développement du Mac depuis le VPS'),
 'wire': (['enquête wireshark', "analyse d'intrusion"], 'enquete-wireshark', 'Enquête Wireshark',
          "Analyser l'intrusion sur le poste qui parlait trop"),
 'ap2': (['ap 2', 'garde anti-injection'], 'ap2-assistant-garde-anti-injection', 'AP 2',
         'Assistant du site Weecloz avec garde anti-injection'),
 'veille': (['veille techno', "sécurité de l'ia"], 'veille-securite-ia', 'Veille technologique',
            "Sécuriser des applications d'IA en production"),
}
COMPS = [   # (id, n°, intitulé officiel, réalisations qui la prouvent)
 ('C', '01', 'Gérer le patrimoine informatique', ['prod', 'ap1', 'ap2']),
 ('D', '02', "Répondre aux incidents et aux demandes d'assistance et d'évolution", ['prod', 'wire']),
 ('E', '03', "Développer la présence en ligne de l'organisation", ['pres', 'ap2']),
 ('F', '04', 'Travailler en mode projet', ['hack', 'ap1']),
 ('G', '05', 'Mettre à disposition des utilisateurs un service informatique', ['prod', 'hack', 'ap2']),
 ('H', '06', 'Organiser son développement professionnel', ['veille']),
]

def couper(s, largeurs):
    """Coupe s en lignes ; largeurs = largeur max de la 1re ligne, puis des suivantes."""
    mots, lignes, cur = s.split(' '), [], ''
    for m in mots:
        w = largeurs[min(len(lignes), len(largeurs) - 1)]
        if len((cur + ' ' + m).strip()) > w: lignes.append(cur); cur = m
        else: cur = (cur + ' ' + m).strip()
    if cur: lignes.append(cur)
    return lignes

# ----------------------------------------------------------------------------- la carte
W, H = 126, 24
ST = 3                          # ligne du haut de la barrette
SX0, SX1 = 39, 86               # bords de la barrette
LX, RX = (3, 24), (99, 123)     # bords des puces, à gauche et à droite
g = Grille(W, H)
E0, E1 = 0, 1                   # les deux agents
o_ = lambda o, e, sens='': (o, e, sens)

slots = []
for i, (cid, num, nom, reals) in enumerate(COMPS):
    y = ST + 1 + i * 3
    lignes = couper(nom.lower(), [40, 31])
    assert len(lignes) <= 2, lignes
    slots.append(dict(id=cid, i=i, y=y, num=num, nom=nom, lignes=lignes, reals=reals))

PUCES = {'prod': ('g', 3), 'pres': ('g', 9), 'hack': ('g', 13),
         'ap1': ('d', 3), 'wire': ('d', 7), 'ap2': ('d', 11), 'veille': ('d', 18)}
puces = {}
for pid, (cote, y) in PUCES.items():
    n = sum(1 for s in slots if pid in s['reals'])
    puces[pid] = dict(id=pid, cote=cote, y=y, n=n, h=max(n, 2) + 2, broches=[y + 1 + j for j in range(n)],
                      x0=(LX if cote == 'g' else RX)[0], x1=(LX if cote == 'g' else RX)[1])

# ----------------------------------------------------------------------------- le routage (pistes en Z, le moins de croisements)
def router():
    pistes = []
    for cote in ('g', 'd'):
        tr = []
        for pid, p in puces.items():
            if p['cote'] != cote: continue
            cibles = [s for s in slots if pid in s['reals']]
            for j, s in enumerate(cibles): tr.append(dict(id=pid, comp=s['i'], ys=p['broches'][j], s=s))
        for s in slots:
            a = sorted([t for t in tr if t['comp'] == s['i']], key=lambda t: t['ys'])
            if len(a) == 1: a[0]['yt'] = s['y'] if abs(a[0]['ys'] - s['y']) <= abs(a[0]['ys'] - (s['y'] + 1)) else s['y'] + 1
            else:
                for j, t in enumerate(a): t['yt'] = s['y'] + j
        xc = LX[1] + 1 if cote == 'g' else RX[0] - 1
        xs = SX0 - 1 if cote == 'g' else SX1 + 1
        droits = [t for t in tr if t['ys'] == t['yt']]; tordus = [t for t in tr if t['ys'] != t['yt']]
        n = len(tordus); sgn = 1 if cote == 'g' else -1
        cols = [round(xc + sgn * (3 + k * (abs(xs - xc) - 6) / max(1, n - 1))) for k in range(n)]
        def segs(t, x=None):
            if t['ys'] == t['yt']: return dict(h=[(t['ys'], xc, xs)], v=[])
            return dict(h=[(t['ys'], xc, x), (t['yt'], x, xs)], v=[(x, t['ys'], t['yt'])])
        def cout(perm):
            S = [segs(t, cols[perm[i]]) for i, t in enumerate(tordus)] + [segs(t) for t in droits]
            c = lg = 0
            for ia, a in enumerate(S):
                for v in a['v']:
                    lg += abs(v[2] - v[1])
                    for ib, b in enumerate(S):
                        if ia == ib: continue
                        for h in b['h']:
                            lo, hi = min(v[1], v[2]), max(v[1], v[2]); x0, x1 = min(h[1], h[2]), max(h[1], h[2])
                            if lo < h[0] < hi and x0 < v[0] < x1: c += 1          # un pont
                            elif h[0] in (lo, hi) and x0 <= v[0] <= x1: c += 50   # un coin posé sur une autre piste
            hs = [(ia, h) for ia, a in enumerate(S) for h in a['h']]
            for i1 in range(len(hs)):
                for i2 in range(i1 + 1, len(hs)):
                    (a1, h1), (a2, h2) = hs[i1], hs[i2]
                    if a1 == a2 or h1[0] != h2[0]: continue
                    if min(max(h1[1:]), max(h2[1:])) - max(min(h1[1:]), min(h2[1:])) >= -1: c += 50
            return c * 1000 + lg
        best = min(itertools.permutations(range(n)), key=cout) if n else ()
        for i, t in enumerate(tordus): t['x'] = cols[best[i]]
        for t in tr:
            t.update(cote=cote, xc=xc, xs=xs)
            pistes.append(t)
    return pistes

pistes = router()
# ordre de construction : les puces de gauche, puis celles de droite, chacune vers ses compétences dans l'ordre
ORDRE_PUCES = ['prod', 'pres', 'hack', 'ap1', 'wire', 'ap2', 'veille']
pistes.sort(key=lambda t: (ORDRE_PUCES.index(t['id']), t['comp']))

# ----------------------------------------------------------------------------- le dessin
# la carte : contour arrondi (agent 1, tout autour), trous de fixation, sérigraphie
for x in range(1, W - 1):
    g.put(0, x, '─', 's', ordre=o_(0, E1)); g.put(H - 1, x, '─', 's', ordre=o_(0.2, E1, 'gauche'))
for y in range(1, H - 1):
    g.put(y, W - 1, '│', 's', ordre=o_(0.1, E1)); g.put(y, 0, '│', 's', ordre=o_(0.3, E1, 'haut'))
g.put(0, 0, '╭', 's', ordre=o_(0, E1)); g.put(0, W - 1, '╮', 's', ordre=o_(0, E1))
g.put(H - 1, W - 1, '╯', 's', ordre=o_(0.2, E1, 'gauche')); g.put(H - 1, 0, '╰', 's', ordre=o_(0.2, E1, 'gauche'))
for (x, y) in [(2, 1), (W - 3, 1), (2, H - 2), (W - 3, H - 2)]: g.put(y, x, '◎', 's', ordre=o_(0.4, E1))
def serigraphie(r, x, txt, o):
    g.put(r, x, ' ' + txt + ' ', None, force=True, ordre=o)
serigraphie(0, LX[0], 'weecloz · ma startup', o_(0, E1))
serigraphie(0, (SX0 + SX1) // 2 - 11, 'compétences · bloc 1', o_(0, E1))
serigraphie(0, RX[1] - 19, 'formation · veille', o_(0, E1))
serigraphie(H - 1, W - 29, 'bts sio slam · 1re année', o_(0.2, E1, 'gauche'))

# la barrette des compétences (agent 0, d'abord)
OB = o_(1, E0)
g.put(ST, SX0, '┌' + '─' * (SX1 - SX0 - 1) + '┐', ordre=OB)
arrivees = {(t['cote'], t['yt']) for t in pistes}
for s in slots:
    for r in (s['y'], s['y'] + 1):
        g.put(r, SX0, '┤' if ('g', r) in arrivees else '│', ordre=OB)
        g.put(r, SX1, '├' if ('d', r) in arrivees else '│', ordre=OB)
    yb, dernier = s['y'] + 2, s['i'] == len(slots) - 1
    g.put(yb, SX0, '└' if dernier else '├', ordre=OB); g.put(yb, SX1, '┘' if dernier else '┤', ordre=OB)
    # les séparations en pointillés : l'agent 1, avec les intitulés (l'agent 0 garde son temps pour les pistes)
    for x in range(SX0 + 1, SX1): g.put(yb, x, '─' if dernier else '┄', None if dernier else 's', ordre=OB if dernier else o_(4.9, E1))
# les intitulés des compétences (agent 1, tapés), les voyants (agent 0, avec les pistes)
for s in slots:
    oi = o_(5 + s['i'] * 0.1, E1)
    g.put(s['y'], SX0 + 2, s['num'], 'i', ordre=oi)
    for j, l in enumerate(s['lignes']): g.put(s['y'] + j, SX0 + 6, l, 'i' if j == 0 else 'i', ordre=oi)
    n = len(s['reals']); s['xl'] = SX1 - 2 - (n + 1) * 2 + 1
    g.put(s['y'] + 1, s['xl'] + n * 2, '○', None, ordre=o_(40, E0))          # la prochaine

# les puces (agent 1, une à une) et leur libellé
for k, pid in enumerate(ORDRE_PUCES):
    p = puces[pid]; x0, x1, y, h = p['x0'], p['x1'], p['y'], p['h']; op = o_(2 + k * 0.1, E1)
    g.put(y, x0, '┌' + '─' * (x1 - x0 - 1) + '┐', ordre=op)
    g.put(y + h - 1, x0, '└' + '─' * (x1 - x0 - 1) + '┘', ordre=op)
    for r in range(y + 1, y + h - 1):
        broche = r in p['broches']
        g.put(r, x0, '┤' if p['cote'] == 'd' and broche else '│', ordre=op)
        g.put(r, x1, '├' if p['cote'] == 'g' and broche else '│', ordre=op)
    l1, l2 = REALS[pid][0]
    g.put(y + 1, x0 + 2, l1, 'i', ordre=o_(2 + k * 0.1 + 0.05, E1)); g.put(y + 2, x0 + 2, l2, None, ordre=o_(2 + k * 0.1 + 0.05, E1))

# l'emplacement libre : la prochaine réalisation (stage de 1re année, 2027), pointillés et curseur
ex0, ex1, ey, eh = LX[0], LX[1], 18, 4; ol = o_(3, E1)
g.put(ey, ex0, '┌' + '┄' * (ex1 - ex0 - 1) + '┐', ordre=ol); g.put(ey + eh - 1, ex0, '└' + '┄' * (ex1 - ex0 - 1) + '┘', ordre=ol)
for r in range(ey + 1, ey + eh - 1): g.put(r, ex0, '┆', ordre=ol); g.put(r, ex1, '┆', ordre=ol)
g.put(ey + 1, ex0 + 2, 'emplacement libre', None, ordre=ol); g.put(ey + 2, ex0 + 2, 'stage · 2027', None, ordre=ol)
CURSEUR = (ex0 + 15, ey + 2); g.put(CURSEUR[1], CURSEUR[0], '▌', 'b', ordre=ol)
for x in range(ex1 + 2, ex1 + 8, 2): g.put(ey + 1, x, '┄', 's', ordre=ol)

# les pistes (agent 0, une à une) : horizontales puis verticales ; un pont ╪ quand une verticale passe sur une horizontale
def chemin(t):
    sx = 1 if t['cote'] == 'g' else -1; ch = []
    if t['ys'] == t['yt']:
        x = t['xc']
        while x != t['xs'] + sx: ch.append((x, t['ys'], '─')); x += sx
        return ch
    dy = 1 if t['yt'] > t['ys'] else -1; x = t['xc']
    while x != t['x']: ch.append((x, t['ys'], '─')); x += sx
    if t['cote'] == 'g': c1, c2 = ('╮', '╰') if dy > 0 else ('╯', '╭')
    else: c1, c2 = ('╭', '╯') if dy > 0 else ('╰', '╮')
    ch.append((t['x'], t['ys'], c1))
    y = t['ys'] + dy
    while y != t['yt']: ch.append((t['x'], y, '│')); y += dy
    ch.append((t['x'], t['yt'], c2))
    x = t['x'] + sx
    while x != t['xs'] + sx: ch.append((x, t['yt'], '─')); x += sx
    return ch
for k, t in enumerate(pistes):
    t['o'] = 10 + k; t['chemin'] = chemin(t)
    # une pause de la plume avant chaque piste (plus longue avant la 1re : les puces se posent d'abord)
    t['attente'] = 90 if k == 0 else 22
for t in pistes:                           # les horizontales d'abord
    for (x, y, ch) in t['chemin']:
        if ch == '─' and g.c[y][x] == ' ': g.put(y, x, '─', ordre=(t['o'], E0, '', t['attente']))
for t in pistes:                           # puis coins et verticales (pont sur une horizontale)
    for (x, y, ch) in t['chemin']:
        if ch == '─': continue
        if ch == '│' and g.c[y][x] == '─':
            o_h = g.a[y][x][0]
            g.put(y, x, '╪', force=True, ordre=g.a[y][x] if o_h <= t['o'] else (t['o'], E0, '', t['attente']))
        else: g.put(y, x, ch, ordre=(t['o'], E0, '', t['attente']))
# le plot de soudure (bout de la piste, côté barrette) et le voyant de la compétence, dès que la piste arrive
for t in pistes:
    s = slots[t['comp']]; j = s['reals'].index(t['id'])
    g.put(t['yt'], t['xs'], '●', 'i', force=True, ordre=o_(t['o'] + 0.5, E0))
    g.put(s['y'] + 1, s['xl'] + j * 2, '●', 'i', ordre=o_(t['o'] + 0.5, E0))

for rr in range(H):
    for cc in range(W):
        if g.c[rr][cc] != ' ' and g.a[rr][cc] is None: raise ValueError(f'case sans ordre : l{rr} c{cc} {g.c[rr][cc]!r}')

# ----------------------------------------------------------------------------- ce que le site lit
# pistes : « puce>compétence:x,y x,y … » (de la puce vers la compétence ; sert aux paquets et à l'ordre de la plume)
def sommets(t):
    if t['ys'] == t['yt']: return [(t['xc'], t['ys']), (t['xs'], t['ys'])]
    return [(t['xc'], t['ys']), (t['x'], t['ys']), (t['x'], t['yt']), (t['xs'], t['yt'])]
PISTES = ';'.join(f"{t['id']}>{slots[t['comp']]['id']}:" + ' '.join(f'{x},{y}' for x, y in sommets(t)) for t in pistes)
POULS = f'{CURSEUR[0]},{CURSEUR[1]}'

def liste(noms):
    return noms[0] if len(noms) == 1 else ', '.join(noms[:-1]) + ' et ' + noms[-1]
CIBLES = []   # (id, sorte, zone, href, nom accessible)
for pid in ORDRE_PUCES:
    p = puces[pid]; court, intitule = REALS[pid][2], REALS[pid][3]
    prouve = [s['nom'][0].lower() + s['nom'][1:] for s in slots if pid in s['reals']]
    CIBLES.append((pid, 'puce', (p['x0'], p['y'], p['x1'], p['y'] + p['h'] - 1), f"realisations.html#{REALS[pid][1]}",
                   f"{court} : {intitule}. Prouve : {liste(prouve)}."))
for s in slots:
    noms = [REALS[r][2] for r in s['reals']]
    n = len(noms)
    CIBLES.append((s['id'], 'comp', (SX0 - 1, s['y'], SX1 + 1, s['y'] + 1), None,
                   f"{s['nom']} : prouvée par {n} réalisation{'s' if n > 1 else ''}, {liste(noms)}."))
ARIA = ('Circuit des compétences du bloc 1. Chaque piste relie une réalisation à une compétence qu’elle prouve. '
        + ' '.join(f"{s['nom']} : {liste([REALS[r][2] for r in s['reals']])}." for s in slots)
        + ' Un emplacement reste libre pour la prochaine réalisation : le stage de 1re année, en 2027.')

def html_circuit(legende):
    cibles = '\n'.join(
        (f'        <a class="figure-cible cible-puce" href="{href}" data-cible="{cid}" data-zone="{",".join(map(str, z))}" '
         f'aria-label="{html.escape(nom, quote=True)}"></a>') if sorte == 'puce' else
        (f'        <button type="button" class="figure-cible cible-comp" data-cible="{cid}" data-zone="{",".join(map(str, z))}" '
         f'aria-label="{html.escape(nom, quote=True)}"></button>')
        for cid, sorte, z, href, nom in CIBLES)
    return (f'<figure class="figure circuit" data-figure data-piece="figure" data-taille-max="16" data-grille="non" '
            f'data-traits="lignes" data-ordre data-duree="6500" data-pistes="{PISTES}" data-pouls="{POULS}">\n'
            f'<pre role="img" aria-label="{html.escape(ARIA, quote=True)}">{g.html()}</pre>\n'
            f'      <div class="figure-cibles">\n{cibles}\n      </div>\n'
            f'      <figcaption>{legende}</figcaption>\n    </figure>')

# ----------------------------------------------------------------------------- variante verticale (tablette, téléphone)
WV = 42
gv = Grille(WV, 80)
COURT_V = {'prod': 'weecloz · production', 'pres': 'weecloz · présence en ligne', 'hack': 'weecloz · hackathon',
           'ap1': 'ap 1 · agent product manager', 'wire': 'enquête wireshark', 'ap2': 'ap 2 · garde anti-injection',
           'veille': "veille techno · sécurité de l'ia"}
CIBLES_V = []
r = 0
for s in slots:
    lignes = couper(s['nom'].lower(), [WV - 4])
    gv.put(r, 0, s['num'], 'i')
    for j, l in enumerate(lignes): gv.put(r + j, 4, l, 'i')
    r += len(lignes)
    n = len(s['reals'])
    for j in range(n): gv.put(r, 4 + j * 2, '●', 'i')
    gv.put(r, 4 + n * 2, '○'); r += 1
    for j, pid in enumerate(s['reals']):
        dernier = j == n - 1
        gv.put(r, 4, ('└' if dernier else '├') + '──● ')
        gv.put(r, 9, COURT_V[pid])
        CIBLES_V.append((pid, (4, r, 9 + len(COURT_V[pid]) - 1, r), f"realisations.html#{REALS[pid][1]}",
                         f"{REALS[pid][2]} : {REALS[pid][3]} (prouve : {s['nom'][0].lower() + s['nom'][1:]})."))
        r += 1
    r += 1
gv.put(r, 0, '··'); gv.put(r, 4, '○ la prochaine : stage · 2027'); gv.put(r, 34, '▌', 'b')
CURSEUR_V = (34, r)
gv.rogner()

def html_circuit_v(legende):
    cibles = '\n'.join(f'        <a class="figure-cible cible-puce" href="{href}" data-cible="{pid}" data-zone="{",".join(map(str, z))}" '
                       f'aria-label="{html.escape(nom, quote=True)}"></a>' for pid, z, href, nom in CIBLES_V)
    return (f'<figure class="figure circuit-v" data-figure data-piece="figure" data-grille="non" data-traits="lignes" '
            f'data-pouls="{CURSEUR_V[0]},{CURSEUR_V[1]}">\n'
            f'<pre role="img" aria-label="{html.escape(ARIA, quote=True)}">{gv.html()}</pre>\n'
            f'      <div class="figure-cibles">\n{cibles}\n      </div>\n'
            f'      <figcaption>{legende}</figcaption>\n    </figure>')

if __name__ == '__main__':
    print(g.texte()); print(PISTES); print(gv.texte())
