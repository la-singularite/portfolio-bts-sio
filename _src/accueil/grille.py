# Petite grille de caractères pour composer les figures ASCII de l'accueil.
# Chaque case : un caractère, un ton (<b> menthe, <i> indigo fort), un groupe (libellé du radar,
# data-etiquette) et un ordre d'écriture facultatif (data-o, data-e, data-sens, data-attente : voir figures.js).
import html

class Grille:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.c = [[' '] * w for _ in range(h)]
        self.t = [[None] * w for _ in range(h)]   # 'b', 'i' ou None
        self.g = [[-1] * w for _ in range(h)]     # groupe (libellé) ou -1
        self.a = [[None] * w for _ in range(h)]   # ordre d'écriture : (o, e, sens) ou None

    def put(self, r, c, txt, tag=None, grp=-1, force=False, ordre=None):
        for k, ch in enumerate(txt):
            x = c + k
            if not (0 <= x < self.w and 0 <= r < self.h):
                raise ValueError(f'hors grille: {txt!r} r={r} c={x}')
            if ch == ' ' and not force:
                if grp != -1: self.g[r][x] = grp
                continue
            old = self.c[r][x]
            if old != ' ' and old != ch and not force:
                raise ValueError(f'collision r={r} c={x}: {old!r} <- {ch!r} ({txt!r})')
            self.c[r][x] = ch; self.t[r][x] = tag; self.g[r][x] = grp
            if ordre is not None: self.a[r][x] = ordre
        return c + len(txt)

    def ordonner(self, r, c0, c1, ordre):
        """Donne l'ordre d'écriture `ordre` = (o, e, sens) aux cases non vides de la ligne r, colonnes c0..c1."""
        for x in range(c0, c1 + 1):
            if self.c[r][x] != ' ': self.a[r][x] = ordre

    def rogner(self):
        while self.h and not ''.join(self.c[self.h - 1]).strip():
            for t in (self.c, self.t, self.g, self.a): t.pop()
            self.h -= 1

    def get(self, r, c): return self.c[r][c]

    def texte(self):
        return '\n'.join(''.join(l).rstrip() for l in self.c)

    def html(self):
        def ouvrir(k):
            g, a = k
            at = ''
            if g != -1: at += f' data-etiquette="{g}"'
            if a is not None:
                o, e, sens = a[:3]; attente = a[3] if len(a) > 3 else 0
                at += f' data-o="{o:g}"' + (f' data-e="{e}"' if e else '') + (f' data-sens="{sens}"' if sens else '') + (f' data-attente="{attente}"' if attente else '')
            return f'<span{at}>'
        VIDE = (-1, None)
        out = []
        for r in range(self.h):
            line = ''.join(self.c[r]).rstrip()
            cur_k, cur_t, s = VIDE, None, ''
            for x in range(len(line)):
                ch = self.c[r][x]
                k = (self.g[r][x], self.a[r][x])
                if ch == ' ' and k == VIDE: k = cur_k          # une espace ne coupe pas un groupe
                if k != cur_k:
                    if cur_t: s += f'</{cur_t}>'; cur_t = None
                    if cur_k != VIDE: s += '</span>'
                    if k != VIDE: s += ouvrir(k)
                    cur_k = k
                t = self.t[r][x] if ch != ' ' else cur_t
                if ch != ' ' and t != cur_t:
                    if cur_t: s += f'</{cur_t}>'
                    if t: s += f'<{t}>'
                    cur_t = t
                s += html.escape(ch, quote=False)
            if cur_t: s += f'</{cur_t}>'
            if cur_k != VIDE: s += '</span>'
            out.append(s)
        # Le navigateur ignore un saut de ligne placé juste après <pre> : on en met toujours un,
        # pour qu'une première ligne vide (la frise, dont les textes sont cachés) soit bien gardée.
        return '\n' + '\n'.join(out)
