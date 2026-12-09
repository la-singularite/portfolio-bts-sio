#!/usr/bin/env python3
# Casseur de mots de passe (secours) : teste chaque mot du dictionnaire contre chaque hash MD5.
# Accepte les deux formats : "identifiant:hash" (fichier fourni) ET "identifiant,hash" (fichier
# exfiltré depuis la capture). Ignore les lignes vides, les commentaires (#) et l'en-tête CSV.
# Usage : python3 casseur.py sauvegarde_comptes.txt dictionnaire.txt
import hashlib, sys

def est_hash_md5(x):
    x = x.strip().lower()
    return len(x) == 32 and all(c in "0123456789abcdef" for c in x)

hashes = {}
for ligne in open(sys.argv[1]):
    ligne = ligne.strip()
    if not ligne or ligne.startswith("#"):
        continue
    # séparateur : deux-points ou virgule
    sep = ":" if ":" in ligne else ("," if "," in ligne else None)
    if sep is None:
        continue
    user, h = ligne.split(sep, 1)
    h = h.strip().lower()
    if not est_hash_md5(h):   # saute l'en-tête "identifiant,hash_md5"
        continue
    hashes[user.strip()] = h

mots = [m.strip() for m in open(sys.argv[2]) if m.strip()]
trouves = 0
for user, h in hashes.items():
    for mot in mots:
        if hashlib.md5(mot.encode()).hexdigest() == h:
            print(f"[+] {user:12} -> {mot}")
            trouves += 1
            break
    else:
        print(f"[-] {user:12} -> (non trouvé dans le dictionnaire)")
print(f"\n{trouves}/{len(hashes)} comptes cassés.")
