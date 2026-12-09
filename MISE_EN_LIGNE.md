# Mettre le portfolio en ligne (GitHub Pages)

Le site est 100 % statique (HTML, CSS, JS, aucun outil de build). Rien n'est publié tant que tu ne fais pas ces étapes.

## 0. Avant de publier (checklist)
- [ ] Chercher `à compléter` dans tous les fichiers : il ne doit plus en rester (`grep -rl "a-completer" .`).
- [ ] Relire chaque page de réalisation : tu dois pouvoir défendre chaque phrase 3 minutes.
- [ ] Les preuves (`preuves/`) ne contiennent ni mot de passe réel, ni clé, ni adresse de serveur (déjà vérifié le 09/12/26 : l'IPv6 du VPS est masquée ; les identifiants du carnet Wireshark sont ceux, fictifs, du TP GSB).
- [ ] Le dépôt GitHub Pages sera **public** : ne jamais y mettre le code de Weecloz ni un fichier `.env`.

## 1. Tester en local
```bash
cd "/Users/zeilanihalilou/Documents/SIO 1/BTS blanc/Portfolio"
python3 -m http.server 8640
```
Ouvrir http://localhost:8640 (Ctrl+C pour arrêter).

## 2. Créer le dépôt et pousser
Sur github.com : **New repository** → nom `portfolio` → **Public** → sans README.
```bash
cd "/Users/zeilanihalilou/Documents/SIO 1/BTS blanc/Portfolio"
git init
git add .
git commit -m "Portfolio E5 : première version"
git branch -M main
git remote add origin https://github.com/TON-COMPTE/portfolio.git
git push -u origin main
```

## 3. Activer GitHub Pages
Dépôt → **Settings** → **Pages** → Source : *Deploy from a branch* → Branch : `main` / `(root)` → **Save**.
Après 1 à 2 minutes, l'adresse est : `https://TON-COMPTE.github.io/portfolio/`

## 4. Reporter l'adresse (même adresse partout, ne plus la changer)
- Cellule « Adresse URL du portfolio » de `E5_tableau_synthese.xlsx` (puis re-pousser le fichier).
- Page `competences.html`, ligne « Portfolio ».
- Ton profil LinkedIn (section Coordonnées ou Sélection).

## 5. Vérifier comme le jury
- Navigation privée, puis sur ton téléphone **en données mobiles** (pas en Wi-Fi).
- Cliquer chaque réalisation depuis l'accueil (≤ 2 clics) et chaque preuve.
- Télécharger le .xlsx depuis la page Compétences.
- Garder une copie du dossier `Portfolio/` sur clé USB le jour de l'oral.

## Alternative : Vercel
vercel.com → **Add New Project** → importer le dépôt GitHub → Framework : *Other* → **Deploy**. Penser alors à changer l'hébergeur dans `mentions-legales.html` (Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis).

## Accessibilité de l'animation
Le contenu est dans le HTML dès le départ. Sans JavaScript, ou si « Réduire les animations » est activé (macOS : Réglages → Accessibilité → Affichage), le site s'affiche directement, sans agents.
