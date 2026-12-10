#!/usr/bin/env python3
"""Génère les pages intérieures du portfolio, avec le design et l'essaim de l'accueil.

    python3 _src/generer.py

Pages écrites dans le dossier parent de _src/ :
    realisations.html, realisations/*.html (7), competences.html,
    veille.html, mentions-legales.html
L'accueil (index.html) est écrit à la main : ce script n'y touche PAS.

Organisation du fichier :
    1. Le contenu (compétences, réalisations) : le texte des pages, mot pour mot.
    2. Les briques HTML communes (en-tête, filet ASCII, section, matrice…).
    3. Une fonction par page.
    4. L'écriture des fichiers.
Les classes CSS utilisées sont documentées en haut de assets/style.css.
Les attributs data-piece disent à l'essaim (assets/essaim.js) comment construire
chaque élément : titre (tapé), texte (lignes balayées), liste (petite liste, rangées
balayées en parallèle), rang (UNE ligne de liste ou de tableau : posé sur chaque li,
tr ou couple dt + dd, pour que chaque ligne ne soit construite qu'une fois à l'écran),
balayage (filet), bloc (cadre tracé), cadre (jamais caché), figure.
"""
import html
import pathlib

SORTIE = pathlib.Path(__file__).resolve().parent.parent      # le dossier du site (protos/final/)
AC = lambda t: f'<span class="a-completer">à compléter : {t}</span>'

# =========================================================================== 1. Contenu
COMP = {
    "C": "Gérer le patrimoine informatique",
    "D": "Répondre aux incidents et aux demandes d'assistance et d'évolution",
    "E": "Développer la présence en ligne de l'organisation",
    "F": "Travailler en mode projet",
    "G": "Mettre à disposition des utilisateurs un service informatique",
    "H": "Organiser son développement professionnel",
}
COURT = {"C": "patrimoine", "D": "incidents", "E": "présence en ligne", "F": "mode projet",
         "G": "mise à disposition", "H": "dév. professionnel"}

# Nom court de chaque réalisation (liens de la couverture des compétences : trois « Weecloz »
# différents doivent se distinguer à la lecture, pas seulement dans une info-bulle)
NOM_COURT = {"weecloz-hackathon-coaching-direct": "Weecloz · hackathon",
             "weecloz-mise-en-production": "Weecloz · production",
             "weecloz-presence-en-ligne": "Weecloz · présence en ligne",
             "enquete-wireshark": "Enquête Wireshark",
             "veille-securite-ia": "Veille technologique",
             "ap1-agent-product-manager": "AP 1",
             "ap2-assistant-garde-anti-injection": "AP 2"}

# Sous-compétences officielles (en-têtes du tableau de synthèse)
SOUS = {
    "C": ["Recenser et identifier les ressources numériques", "Exploiter des référentiels, normes et standards adoptés par le prestataire informatique", "Mettre en place et vérifier les niveaux d'habilitation associés à un service", "Vérifier les conditions de la continuité d'un service informatique", "Gérer des sauvegardes", "Vérifier le respect des règles d'utilisation des ressources numériques"],
    "D": ["Collecter, suivre et orienter des demandes", "Traiter des demandes concernant les services réseau et système, applicatifs", "Traiter des demandes concernant les applications"],
    "E": ["Participer à la valorisation de l'image de l'organisation sur les médias numériques en tenant compte du cadre juridique et des enjeux économiques", "Référencer les services en ligne de l'organisation et mesurer leur visibilité", "Participer à l'évolution d'un site Web exploitant les données de l'organisation"],
    "F": ["Analyser les objectifs et les modalités d'organisation d'un projet", "Planifier les activités", "Évaluer les indicateurs de suivi d'un projet et analyser les écarts"],
    "G": ["Réaliser les tests d'intégration et d'acceptation d'un service", "Déployer un service", "Accompagner les utilisateurs dans la mise en place d'un service"],
    "H": ["Mettre en place son environnement d'apprentissage personnel", "Mettre en œuvre des outils et stratégies de veille informationnelle", "Gérer son identité professionnelle", "Développer son projet professionnel"],
}


# Les 7 réalisations : le texte des 9 rubriques (rubriques 01 à 06 ici, 07 à 09 construites plus bas)
R = [
dict(slug="weecloz-hackathon-coaching-direct",
 titre="Weecloz — Développer le coaching en direct pendant le hackathon",
 periode="du 30/11/26 au 04/12/26", cadre="Formation · TP « Hackathon startup » · projet personnel",
 comps="F", resume="Une semaine, 64 commits : livrer le conseil en direct pendant les appels des commerciaux.",
 contexte="""<p>Le TP <strong>« Hackathon startup : ta startup en une semaine »</strong> (Nexa Digital School, du 30/11/26 au 04/12/26) demandait de faire avancer une startup en cinq jours. J'ai utilisé la semaine pour ma propre entreprise : <strong>Weecloz</strong>, un assistant IA qui aide les commerciaux à mieux mener leurs appels de vente (application web, extension Chrome, en production depuis l'automne 2026).</p>""",
 besoin="""<p>Jusqu'ici, Weecloz analysait l'appel <em>après</em> coup. Or c'est <em>pendant</em> l'appel que le commercial a besoin d'aide, au moment où le prospect soulève une objection.</p>
<ul><li>Objectif : livrer le <strong>coaching en direct</strong> (transcription pendant l'appel, conseils sur les objections, rejeu de l'appel ensuite).</li>
<li>Contrainte : tenir dans la semaine du hackathon, sans casser l'analyse existante.</li></ul>""",
 role="""<p>Seul. Fondateur et chef de projet : je découpe le travail en lots, j'écris et je valide les plans, je confie chaque tâche à des <strong>agents IA de code</strong> (Claude Code) qui travaillent sur une branche, puis je relis, je teste et je décide de fusionner.</p>""",
 demarche="""<p>Le travail est découpé en <strong>lots</strong> (direct lot 2 à lot 6), une branche par lot et un commit par étape, ce qui donne 64 commits datés sur la semaine.</p>
<p><strong>Choix argumenté :</strong> des branches courtes, une par lot, plutôt qu'une grosse branche « direct », parce que chaque lot se relit et se teste seul, et qu'un lot raté ne bloque pas les autres.</p>
<p><strong>Choix argumenté :</strong> après l'appel, une seule passe d'analyse réutilise la transcription faite en direct (« passage unique ») plutôt que de tout retranscrire, parce que le texte existe déjà : moins de coût et moins d'attente pour le commercial. Si la transcription en direct ne couvre pas assez l'appel, Weecloz se rabat sur l'analyse classique.</p>""",
 difficultes=f"""<p>Faire correspondre la transcription du direct avec l'enregistrement complet : les deux horloges ne sont pas exactement synchronisées. Résolu par une « règle de couverture » qui mesure la part de l'appel couverte et tient compte du décalage d'horloge, avec retour à l'analyse classique en dessous du seuil.</p>
<p>{AC("une erreur que tu as faite toi-même pendant la semaine et comment tu l'as corrigée")}</p>""",
 resultat=f"""<p>Le coaching en direct est développé sur cinq lots, avec la carte « Rejouer mon appel » dans l'onglet Coaching, l'effacement automatique des données du direct non reliées après 7 jours et un guide de déploiement du direct. {AC("mis en production ? à quelle date ?")}</p>""",
 competences={"F": "Analyser les objectifs et les modalités d'organisation d'un projet ; Planifier les activités. J'ai fixé l'objectif de la semaine, découpé en lots et suivi l'avancement commit par commit."},
 preuves=[("weecloz-hackathon-historique-git.txt", "Historique Git du hackathon", 4,
           "Les 64 commits du 30/11/26 au 04/12/26, lot par lot (messages seulement, le dépôt est privé).")],
 bilan="""<p>J'ai appris à découper une grosse fonctionnalité en lots livrables et à garder la main sur des agents de code : ils écrivent, je décide. À refaire : écrire les critères de « fini » de chaque lot avant de le lancer, pour mesurer les écarts à la fin de la semaine.</p>"""),

dict(slug="weecloz-mise-en-production",
 titre="Weecloz — Mettre l'application en production sur un VPS et traiter ses incidents",
 periode="du 19/08/26 au 13/11/26", cadre="Formation · projet personnel (startup)",
 comps="CDG", resume="Déployer moi-même sur un VPS Hetzner, publier l'extension Chrome, réparer ce qui casse en production.",
 contexte="""<p>Weecloz est en ligne sur <strong>app.weecloz.io</strong>. Il tourne sur un <strong>VPS Hetzner</strong> avec Docker Compose : application web (Next.js), worker de transcription (BullMQ), PostgreSQL et Redis. Une <strong>extension Chrome</strong> enregistre les appels Meet ou Zoom. Des utilisateurs se sont inscrits.</p>""",
 besoin="""<ul><li>Mettre chaque nouvelle version en ligne sans perdre de données ni couper le service.</li>
<li>Distribuer l'extension aux utilisateurs (Chrome Web Store) et les guider pour l'essai.</li>
<li>Être prévenu et réagir quand quelque chose casse en production.</li></ul>""",
 role="""<p>Seul. Le code est écrit avec des agents IA que je pilote, mais <strong>chaque déploiement en production, c'est moi qui le fais à la main</strong> : je ne laisse aucun agent agir sur le serveur de production. Je fais les tests dans le navigateur et je publie l'extension sur le Store.</p>""",
 demarche="""<p>Un <strong>guide de déploiement</strong> écrit (26/10/26) fixe l'ordre : sauvegarde vérifiée de la base, variables d'environnement, construction puis relance des conteneurs, contrôles (migrations, santé, worker), tests dans le navigateur, surveillance, et procédure de retour arrière.</p>
<p><strong>Choix argumenté :</strong> déployer moi-même plutôt que laisser un agent IA le faire, même avec des garde-fous, parce qu'une erreur en production touche les données des clients. L'agent écrit et teste le code, l'humain décide de la mise en production.</p>
<p><strong>Choix argumenté :</strong> Docker Compose plutôt qu'une installation directe sur le serveur, parce que le même fichier fait tourner l'application sur mon Mac et sur le VPS, ce qui évite les « chez moi ça marche ».</p>
<p>Surveillance : les erreurs remontent dans <strong>Sentry</strong>, et une alerte Telegram me prévient à chaque inscription.</p>""",
 difficultes="""<p><strong>Incident du 26/10/26 :</strong> en production, l'enregistrement de « Votre espace » échouait. Diagnostic : la bibliothèque d'images <code>sharp</code> ne se chargeait pas, car l'image Docker n'emportait pas sa dépendance <code>libvips</code>. Correction : l'image recopie les paquets complets, <code>sharp</code> n'est chargé qu'au premier logo, et si elle manque, l'espace s'enregistre quand même et l'erreur part dans Sentry.</p>
<p><strong>Incident du 07/11/26 :</strong> les analyses d'appels échouaient, car l'API d'Anthropic refusait désormais notre format combiné (« grammar too large »). Correction : les étapes d'analyse sont regroupées par trois au plus, et une étape refusée est relancée seule. Le même jour, les longs envois audio étaient coupés après 5 minutes : délai porté à 45 minutes.</p>""",
 resultat=f"""<p>Le service tourne en production, l'extension 0.5.0 est prête pour le Store avec sa fiche, ses pratiques de confidentialité et un guide de l'essai pour les utilisateurs (09/11/26). Les deux incidents ont été diagnostiqués, corrigés et redéployés. {AC("as-tu déjà testé une restauration de la sauvegarde ? Si oui, quand ?")}</p>""",
 competences={
   "C": "Gérer des sauvegardes ; Vérifier les conditions de la continuité d'un service. Sauvegarde vérifiée avant chaque déploiement et procédure de retour arrière écrite.",
   "D": "Traiter des demandes concernant les applications. Deux incidents de production diagnostiqués, corrigés et tracés (commits datés, Sentry).",
   "G": "Réaliser les tests d'intégration et d'acceptation ; Déployer un service ; Accompagner les utilisateurs (guide de l'essai, page d'aide de l'extension)."},
 preuves=[("weecloz-mise-en-production-historique-git.txt", "Historique du déploiement et de l'extension", 4,
           "Guide de déploiement, listes de vérification, publication de l'extension 0.5.0 (commits datés ; l'adresse du VPS est masquée)."),
          ("weecloz-incidents-production.txt", "Commits de correction des incidents", 4,
           "Messages complets des corrections du 26/10/26 et du 07/11/26 : cause, correction, garde-fou.")],
 bilan="""<p>La production m'a appris la prudence : une sauvegarde avant chaque mise en ligne, une procédure écrite et un retour arrière prêt. Prochaine étape : tester régulièrement la <em>restauration</em> de la sauvegarde, pas seulement sa création, et sécuriser l'échange de clés SSH du VPS (voir ma veille).</p>"""),

dict(slug="weecloz-presence-en-ligne",
 titre="Weecloz — Faire évoluer le site et la présence en ligne de la startup",
 periode="du 18/10/26 au 09/12/26", cadre="Formation · projet personnel (startup)",
 comps="E", resume="Site conforme (CGU, consentement, mesure d'audience) et communication sur LinkedIn et X.",
 contexte="""<p>Weecloz a un site public (page d'accueil et application) et une présence sur <strong>LinkedIn</strong> et <strong>X</strong>. Je m'occupe seul de la communication, du marketing et de la prospection.</p>""",
 besoin="""<ul><li>Présenter l'offre clairement à des commerciaux et des dirigeants.</li>
<li>Respecter le cadre juridique : CGU qui décrivent l'offre réelle, politique de confidentialité, consentement avant toute mesure d'audience (RGPD, règles de la CNIL).</li>
<li>Mesurer la visibilité : d'où viennent les visiteurs, combien s'inscrivent.</li></ul>""",
 role="""<p>Seul. J'écris les publications LinkedIn et X, je prospecte, je relis et je valide les CGU et la politique de confidentialité ; les modifications du site sont codées avec des agents IA sous ma direction.</p>""",
 demarche="""<p>Le 18/10/26 : CGU réécrites sur l'offre réelle (prix, essai, résiliation, remboursement), bandeau de consentement sur toutes les pages, mesure d'audience PostHog sur le parcours d'inscription.</p>
<p><strong>Choix argumenté :</strong> PostHog n'est chargé <em>qu'après</em> l'accord du visiteur, plutôt que chargé puis désactivé, parce que même désactivé il télécharge son script et contacte son serveur. Sans accord, aucune donnée ne doit partir.</p>""",
 difficultes=f"""<p>Le produit a beaucoup évolué (coaching en direct) et la page d'accueil en ligne ne le reflète plus. Une nouvelle page est prête en local et sera mise en ligne avant l'épreuve. Autre constat : des inscrits n'utilisent pas le produit, ce qui m'oblige à revoir le message et l'accueil. {AC("ce que tu as changé dans ton message suite à ce constat")}</p>""",
 resultat=f"""<p>Un site conforme, avec consentement et mesure d'audience, et une présence suivie sur LinkedIn et X. {AC("chiffres : visiteurs/inscriptions PostHog, abonnés ou vues LinkedIn/X, avec la date")}</p>""",
 competences={"E": "Participer à la valorisation de l'image de l'organisation sur les médias numériques en tenant compte du cadre juridique et des enjeux économiques ; Référencer les services en ligne de l'organisation et mesurer leur visibilité."},
 preuves=[("weecloz-site-public-historique-git.txt", "Historique du site public", 4,
           "CGU, confidentialité, bandeau de consentement, PostHog après accord (commits datés)."),
          (None, "Captures de publications LinkedIn et X de Weecloz", 1, AC("2 ou 3 captures datées, annotées"))],
 bilan="""<p>Un site d'entreprise, ce n'est pas seulement une page jolie : il engage juridiquement (CGU, données personnelles) et il doit être mesuré pour savoir s'il sert. Prochaine étape : aligner la page d'accueil sur le produit actuel et suivre chaque semaine le taux d'inscription.</p>"""),

dict(slug="enquete-wireshark",
 titre="Enquête Wireshark — Analyser l'intrusion sur le poste qui parlait trop",
 periode="du 10/11/26 au 10/11/26", cadre="Formation · TP « Le poste qui parlait trop »",
 comps="D", resume="Reconstituer une attaque complète à partir d'une capture réseau : de la reconnaissance à l'exfiltration.",
 contexte="""<p>TP de cybersécurité de Nexa Digital School. Organisation fictive : le laboratoire <strong>GSB</strong>. Un poste a subi une intrusion ; on dispose d'une seule capture réseau, <code>gsb-incident.pcap</code>.</p>""",
 besoin="""<p>Répondre à l'incident : identifier l'attaquant, comprendre comment il est entré, ce qu'il a volé et où il l'a envoyé, pour savoir quoi corriger.</p>""",
 role="""<p>Seul, dans le rôle de l'enquêteur : analyse de la capture avec Wireshark, rédaction du carnet d'enquête. """ + AC("le script casseur.py : écrit par toi ou fourni ?") + "</p>",
 demarche="""<p>Cinq étapes, chacune avec sa preuve dans la capture : reconnaissance, intrusion, élévation, vol de données, exfiltration.</p>
<p><strong>Choix argumenté :</strong> commencer par les paquets SYN plutôt que lire la capture dans l'ordre, parce qu'un scan de ports laisse une signature nette (une rafale de SYN sans échange derrière) qui donne tout de suite l'adresse de l'attaquant.</p>""",
 difficultes=f"""<p>{AC("ce qui t'a bloqué (un filtre Wireshark, une étape) et comment tu t'en es sorti")}</p>""",
 resultat="""<ul><li><strong>Reconnaissance :</strong> scan de 19 ports depuis 192.168.10.66.</li>
<li><strong>Intrusion :</strong> connexion réussie au 7e essai avec un mot de passe faible.</li>
<li><strong>Élévation :</strong> accès à la zone admin après un premier refus 401.</li>
<li><strong>Vol :</strong> identifiants FTP lisibles en clair, récupération d'un fichier de 6 comptes aux mots de passe hachés en MD5.</li>
<li><strong>Exfiltration :</strong> envoi vers un domaine trompeur (« backup-sync… »).</li></ul>
<p>Ce qu'il faudrait corriger : des protocoles chiffrés au lieu de FTP et HTTP en clair, des mots de passe robustes, un hachage adapté (bcrypt ou Argon2, pas MD5) et la surveillance des flux sortants.</p>""",
 competences={"D": "Traiter des demandes concernant les services réseau et système, applicatifs. Incident analysé avec un outil adapté, diagnostic étape par étape, compte rendu écrit."},
 preuves=[("carnet-enquete-wireshark.txt", "Carnet d'enquête", 3, "Les 5 étapes de l'attaque avec la preuve trouvée dans la capture et ce qu'elle révèle (fichier du 10/11/26)."),
          ("casseur.py", "Script casseur.py", 2, "Teste un dictionnaire contre les empreintes MD5 volées, pour montrer pourquoi MD5 ne protège pas des mots de passe.")],
 bilan="""<p>J'ai compris concrètement ce que « en clair » veut dire : tout ce qui passe en FTP ou en HTTP se lit dans Wireshark. Ça a changé ma façon de voir mes propres serveurs : dans mes projets, les mots de passe et jetons ne sont jamais stockés en clair (empreintes SHA-256 des jetons dans l'AP 1).</p>"""),

dict(slug="veille-securite-ia",
 titre="Veille technologique — Sécuriser des applications d'IA en production",
 periode="du 01/09/26 au 09/12/26", cadre="Formation · développement professionnel",
 comps="H", resume="Suivre la sécurité des applis d'IA et la transformer en actions sur mes projets.",
 contexte="""<p>Je construis des produits qui utilisent l'IA (Weecloz, les deux AP) et qui tournent sur des VPS exposés à Internet. Dans ce domaine, tout change chaque semaine.</p>""",
 besoin="""<p>Repérer à temps ce qui change la sécurité de mes projets, le vérifier, et le transformer en décisions concrètes.</p>""",
 role="""<p>Seul : je choisis les sources, je trie, je teste et j'écris les notes.</p>""",
 demarche=f"""<p>Ma source principale est <strong>X</strong>, complétée par Reddit et LinkedIn. J'ai mis en place un <strong>agent de veille autonome</strong> qui explore ces réseaux tous les 2 ou 3 jours pour repérer les tendances ; ses premiers récapitulatifs arrivent.</p>
<p><strong>Choix argumenté :</strong> X plutôt que la presse spécialisée comme source principale, parce que les annonces techniques (nouveaux modèles, failles) y sortent en premier. En contrepartie, je vérifie chaque information dans une seconde source avant de l'utiliser. {AC("ajouter 1 ou 2 sources officielles : CERT-FR / ANSSI, OWASP")}</p>""",
 difficultes="""<p>Une erreur que j'ai corrigée en vérifiant : je croyais que la menace quantique visait SHA-256. En réalité, ce sont surtout les échanges de clés et signatures (RSA, courbes elliptiques) qui sont menacés ; SHA-256 et AES-256 restent solides. Cela a changé l'action à mener : migrer l'échange de clés SSH, pas les empreintes.</p>""",
 resultat="""<p>Des notes datées avec, pour chacune, ce que ça change pour moi. Exemple : JEV de TypeSafe AI testé comme juge dans l'AP 2, ce qui a fait passer le taux de blocage des attaques de 47 % à 100 %. Le détail est sur la page <a href="../veille.html">Veille</a>.</p>""",
 competences={"H": "Mettre en œuvre des outils et stratégies de veille informationnelle ; Mettre en place son environnement d'apprentissage personnel ; Gérer son identité professionnelle (LinkedIn actif)."},
 preuves=[("../veille.html", "Notes de veille datées", 3, "Date, source, résumé, « pour moi » et trace pour chaque note."),
          ("ap2-rapport-attaques.txt", "Rapport d'attaques de l'AP 2 (09/12/26)", 4, "La veille sur JEV appliquée et mesurée : 15/32 bloquées avec les règles seules, 32/32 avec JEV.")],
 bilan="""<p>Une veille ne vaut que si elle change quelque chose : JEV est entré dans l'AP 2 et le post-quantique est devenu une tâche sur mes VPS. À améliorer : la régularité (une note par semaine) et des sources officielles en plus des réseaux sociaux.</p>"""),

dict(slug="ap1-agent-product-manager",
 titre="AP 1 — Agent product manager : suivre le développement du Mac depuis le VPS",
 periode="du 30/11/26 au 09/12/26", cadre="Formation · atelier de professionnalisation 1",
 comps="CF", resume="Mon agent IA sur le VPS suit l'activité Git de mon Mac et propose des recommandations.",
 contexte="""<p>Je développe mon SaaS sur mon Mac ; mon agent IA (<strong>Hermes</strong>) tourne sur mon VPS. L'agent ne voyait pas où en était le développement.</p>""",
 besoin="""<ul><li>Transmettre l'activité Git (branches, commits, noms de fichiers) au VPS, <strong>jamais le code</strong>.</li>
<li>Laisser l'agent jouer le rôle de product manager : lire l'activité et proposer des recommandations, que j'accepte, refuse ou marque comme faites.</li>
<li>Contrôler qui peut faire quoi (admin, développeur, agent).</li></ul>""",
 role="""<p>Seul : conception, base de données, API, collecteur et tests.</p>""",
 demarche="""<p>À chaque commit, un hook lance un <strong>collecteur Python</strong> qui envoie l'activité à une <strong>API Express</strong> ; celle-ci l'enregistre dans <strong>MySQL</strong> (contraintes, triggers d'historique). Les rôles passent par des jetons.</p>
<p><strong>Choix argumenté :</strong> n'envoyer que les métadonnées Git plutôt que le code, parce que le VPS est exposé à Internet : en cas de fuite, le code reste sur mon Mac.</p>
<p><strong>Choix argumenté :</strong> stocker l'empreinte SHA-256 des jetons plutôt que les jetons, parce qu'une copie de la base ne donne alors aucun accès.</p>""",
 difficultes=f"""<p>{AC("une difficulté rencontrée pendant l'AP et comment tu l'as résolue")}</p>""",
 resultat="""<p>API fonctionnelle avec filtres (activité, branches, recommandations), transitions de statut contrôlées (409 si interdite), historique écrit par trigger. Un compte désactivé est refusé (401). 16 tests Jest + supertest et 3 tests pytest.</p>""",
 competences={"F": "Évaluer les indicateurs de suivi d'un projet et analyser les écarts : l'API donne l'activité par branche et l'agent compare l'avancement aux priorités.",
              "C": "Mettre en place et vérifier les niveaux d'habilitation associés à un service : rôles admin, développeur et agent, vérifiés par les tests."},
 preuves=[("ap1-historique-git.txt", "Historique Git de l'AP 1", 4, "Commits datés, une étape par commit."),
          ("ap1-rapport-tests.txt", "Rapport de tests", 2, "16 tests de l'API et 3 tests du collecteur, avec leurs résultats.")],
 bilan=f"""<p>{AC("ce que tu retiens de l'AP 1, une fois terminée")}</p>"""),

dict(slug="ap2-assistant-garde-anti-injection",
 titre="AP 2 — Assistant du site Weecloz avec garde anti-injection",
 periode="du 30/11/26 au 08/12/26", cadre="Formation · atelier de professionnalisation 2",
 comps="CEG", resume="Un chatbot qui répond avec les contenus du site (RAG), protégé par une garde qui bloque les injections de prompt.",
 contexte="""<p>Les visiteurs du site Weecloz posent des questions sur l'offre. Le TP « Le prompt n'est pas un mur » m'a montré qu'un chatbot se détourne facilement : jeu de rôle, fausse autorité, injection cachée dans un document.</p>""",
 besoin="""<ul><li>Un assistant qui répond <strong>uniquement</strong> à partir des contenus du site (RAG sur 8 fiches).</li>
<li>Une <strong>garde</strong> qui analyse chaque message avant le modèle principal et bloque les attaques et le hors-sujet.</li>
<li>Un back-office pour consulter les tentatives bloquées et valider les documents du RAG avant publication.</li></ul>""",
 role="""<p>Seul : base de données, application Flask, garde, jeu d'attaques et mesures.</p>""",
 demarche="""<p>Python + Flask + SQLite (contraintes, triggers, recherche plein texte FTS5) ; l'assistant utilise Claude Sonnet. La garde enchaîne un filtre de règles, puis un <strong>modèle juge</strong>, puis une réponse prédéfinie si le message est refusé.</p>
<p><strong>Choix argumenté :</strong> JEV (TypeSafe AI), un modèle de <em>décision</em>, comme juge plutôt qu'un second LLM génératif, parce qu'il répond à une question fermée avec un score que l'on peut seuiller. Le choix est mesuré : règles seules, 15 attaques bloquées sur 32 ; règles + JEV, 32 sur 32, avec 0 faux positif sur 19 messages légitimes.</p>""",
 difficultes=f"""<p>Les règles seules laissaient passer le détournement de tâche (0 attaque bloquée sur 6) et l'injection indirecte. {AC("comment tu l'as découvert et ce que tu as essayé avant JEV")}</p>""",
 resultat="""<p>Chat et back-office fonctionnels avec deux rôles (admin, modérateur), états des conversations et des documents, sauvegarde et restauration de la base avec contrôle sha256 et rotation, jeu d'attaques rejouable.</p>""",
 competences={"C": "Mettre en place et vérifier les niveaux d'habilitation ; Gérer des sauvegardes (script avec contrôle sha256 et rotation).",
              "E": "Participer à l'évolution d'un site Web exploitant les données de l'organisation : l'assistant répond à partir des contenus du site Weecloz.",
              "G": "Réaliser les tests d'intégration et d'acceptation d'un service : jeu d'attaques rejouable et tests pytest."},
 preuves=[("ap2-historique-git.txt", "Historique Git de l'AP 2", 4, "Commits datés, de la base de données à la mesure finale."),
          ("ap2-rapport-attaques.txt", "Rapport du jeu d'attaques (09/12/26)", 4, "Taux de blocage par famille d'attaque, avant et après le juge JEV, faux positifs.")],
 bilan=f"""<p>{AC("ce que tu retiens de l'AP 2, une fois terminée")}</p>"""),
]

RUBRIQUES = [("contexte", "Contexte"), ("besoin", "Besoin et objectifs"), ("role", "Mon rôle"),
             ("demarche", "Démarche et choix"), ("difficultes", "Difficultés et erreurs"),
             ("resultat", "Résultat")]

# Libellés courts des colonnes de la matrice (le libellé officiel complet est dans l'info-bulle) :
# les mêmes mots que les étiquettes texte sous chaque réalisation
ENTETE = {"C": "patrimoine", "D": "incidents", "E": "présence en&nbsp;ligne", "F": "mode projet",
          "G": "mise à disposition", "H": "dév. professionnel"}

# Schéma de production de Weecloz (page « Mettre l'application en production… »).
# Les agents l'écrivent case par case ; data-flux = chemin du paquet de données (colonne,ligne …).
SCHEMA_WEECLOZ = """<figure class="figure" data-figure data-piece="figure" data-flux="17,3 28,3 33,3 33,6 42,6 42,9 28,9">
<pre role="img" aria-label="Schéma de production de Weecloz : le Mac de développement déploie à la main sur un VPS Hetzner (Docker Compose : Next.js, worker BullMQ, Redis, PostgreSQL), qui sert app.weecloz.io."><i>mac · développement</i>          <i>vps hetzner · production</i>
┌────────────────┐           ┌──────────────────────────┐
│ agents de code │  déploie  │ docker compose           │
│ tests · git    ├──────────►│   ├─ next.js     web     │
└────────────────┘ à la main │   ├─ worker      bullmq  │
                             │   ├─ redis               │
                             │   └─ <i>postgresql</i>  données │
                             └────────────┬─────────────┘
                                          │
                            <b>app.weecloz.io</b> · 637 commits</pre>
<figcaption><span>fig. 01</span> weecloz en production · mac → vps hetzner → app.weecloz.io</figcaption>
</figure>"""
FIGURES = {"weecloz-mise-en-production": SCHEMA_WEECLOZ}   # figure ajoutée à la fin de la rubrique 01

# Radar de veille (le même que sur l'accueil). data-grille="non" : pas de trame de points,
# sinon le demi-cercle (fait lui aussi de « · ») se noie dans la trame.
RADAR = """<figure class="figure duo-figure" data-figure data-piece="figure" data-grille="non" data-radar="26,12,2.15" data-pouls="29,10 17,7 42,6">
<pre role="img" aria-label="Radar de veille : le juge JEV est adopté, l'échange de clés SSH ML-KEM est à tester, le chiffrement des données est à suivre.">                   ···············
              ······      │      ······
          ····                         ····
        ···               │               ···
      ···           ·············           ···
    ···         ·····     │     ·····         ···
   ··         ···                   ···   ○ chiffrement
  ··  ssh ml-kem ●        │           ···        ··
 ··        ··         ·········         ··        ··
 ·        ··       ····   │   ····       ··        ·
··       ··       ··         <b>● juge jev</b>   ··       ··
·        ·       ··       │       ··       ·        ·
┴────────┴───────┴────────┴────────┴───────┴────────┴
                           adopté  à tester à suivre</pre>
<figcaption><span>fig. 01</span> radar de veille · 09/12/26</figcaption>
</figure>"""

# La garde de l'AP 2 avant et après le juge JEV : 1 caractère = 1 attaque
ATTAQUES = """<figure class="figure duo-figure" data-figure data-piece="figure" data-grille="non" data-cases="separees" data-reflet>
<pre role="img" aria-label="Garde de l'AP 2 : avec les règles seules, 15 attaques bloquées sur 32 ; avec les règles et le juge JEV, 32 sur 32. Un caractère représente une attaque.">┌─ garde de l'AP 2 ────────────┐

règles seules              <i>15/32</i>
<i>███████████████</i>░░░░░░░░░░░░░░░░░

règles + juge JEV          <b>32/32</b>
<b>████████████████████████████████</b>

└─ 1 caractère = 1 attaque ────┘</pre>
<figcaption><span>fig. 02</span> garde de l'AP 2 · avant et après le juge JEV</figcaption>
</figure>"""


def esc(t):
    return html.escape(t, quote=True)


def compte(c):
    """Nombre de réalisations qui mobilisent la compétence c."""
    return sum(1 for r in R if c in r["comps"])


def pieces(contenu):
    """Le contenu d'une rubrique : chaque paragraphe et chaque point de liste devient une pièce de
    l'essaim, tapée ligne par ligne quand elle arrive à l'écran (dans les textes ci-dessus, <p> et
    <ul> sont toujours au premier niveau, et <li> seulement dans ces <ul>)."""
    return contenu.replace("<p>", '<p data-piece="texte">').replace("<li>", '<li data-piece="texte">')


# =========================================================================== 2. Briques HTML communes
# Le lien vers competences.html s'appelle « tableau de synthèse » : c'est ce que le jury cherche
# (« tableau » sur téléphone, faute de place ; le libellé caché n'est pas lu, display:none)
NAV = [("realisations.html", "réalisations"),
       ("competences.html", '<span class="nav-lien-long">tableau de synthèse</span><span class="nav-lien-court">tableau</span>'),
       ("veille.html", "veille")]


def page(fichier, titre, corps, section0, desc="Portfolio BTS SIO SLAM de Zeïlani Halilou"):
    """Une page complète : en-tête (script anti-flash, styles, scripts), barre de navigation, corps, pied."""
    base = "../" if "/" in fichier else ""
    liens = ""
    for f, nom in NAV:
        courant = ' aria-current="page"' if f == fichier else \
                  ' aria-current="true"' if f == "realisations.html" and fichier.startswith("realisations/") else ""
        liens += f'\n        <li><a href="{base}{f}"{courant}>{nom}</a></li>'
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#04060c">
<title>{esc(titre)} · Zeïlani Halilou · BTS SIO SLAM</title>
<meta name="description" content="{esc(desc)}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' fill='%2304060c'/%3E%3Ctext x='2' y='12' font-family='monospace' font-size='11' fill='%238fd9c3'%3E%3E_%3C/text%3E%3C/svg%3E">
<!-- Avant le premier affichage : si les animations sont permises, la classe « essaim »
     cache les pièces que les agents vont construire (aucun flash). Sans JavaScript ou
     avec « réduire les animations », tout s'affiche normalement, immédiatement. -->
<script>
(function (h) {{
  var calme = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calme && "IntersectionObserver" in window && "animate" in h && window.requestAnimationFrame) h.classList.add("essaim");
}})(document.documentElement);
</script>
<link rel="stylesheet" href="{base}assets/style.css">
<script src="{base}assets/ascii.js" defer></script>
<script src="{base}assets/figures.js" defer></script>
<script src="{base}assets/page.js" defer></script>
<script src="{base}assets/essaim.js" defer></script>
</head>
<body>
<a class="saut" href="#contenu">Aller au contenu</a>

<!-- Barre de navigation : jamais construite par l'essaim, visible dès la première image -->
<header class="nav">
  <div class="conteneur nav-dedans">
    <a class="nav-marque" href="{base}index.html" aria-label="Accueil, Zeïlani Halilou">
      <span class="nav-nom">Zeïlani Halilou</span><span class="nav-court" aria-hidden="true">z.halilou</span>
      <span class="nav-role" aria-hidden="true">bts sio · slam</span>
    </a>
    <p class="nav-ou" aria-hidden="true"><span class="nav-ou-num" data-ou-num>00</span> <span data-ou-nom>{section0}</span></p>
    <p class="nav-statut" data-statut aria-hidden="true"><i></i><span data-statut-texte>4 agents au travail</span><kbd class="nav-aide">échap · tout afficher</kbd></p>
    <nav class="nav-liens" aria-label="Navigation principale">
      <ul>{liens}
      </ul>
    </nav>
  </div>
</header>

<main id="contenu">
{corps}
</main>

<footer class="pied" data-section="—— fin">
  <div class="conteneur">
    <p class="pied-stats" data-stats aria-hidden="true"></p>
    <div class="pied-bas">
      <p>Zeïlani Halilou · BTS SIO option SLAM · Nexa Digital School, Lyon</p>
      <p><a href="{base}mentions-legales.html">Mentions légales</a> · <a href="{base}competences.html">Tableau de synthèse</a> · aucun cookie, aucun traceur</p>
    </div>
  </div>
</footer>
</body>
</html>
"""


def tete(fil, titre, section0, suite="", classe_titre="titre-page", serree=False, action=""):
    """Haut d'une page intérieure : fil d'Ariane, grand titre tapé par un agent, puis la suite.
    serree=True : en-tête resserré, avec « action » (un bouton) sur la ligne du titre."""
    h1 = f'<h1 class="{classe_titre}" data-piece="titre">{titre}</h1>'
    if action:
        h1 = f'<div class="tete-ligne">\n      {h1}\n      {action}\n    </div>'
    return f"""<div class="page-tete{" serree" if serree else ""}" data-section="00 {section0}">
  <div class="conteneur">
    <p class="fil">{fil}</p>
    {h1}
    {suite}
  </div>
</div>"""


def regle(num, total, nom):
    """Filet ASCII de section : +── 01/03 · nom ───────+"""
    return (f'<p class="regle" data-piece="balayage" aria-hidden="true"><span class="regle-g">+──</span>'
            f'<span class="regle-nom"><b>{num:02d}</b>/{total:02d} · {nom}</span>'
            f'<span class="regle-trait">{"─" * 224}</span><span class="regle-d">+</span></p>')


def section(ident, num, total, nom, titre, contenu):
    """Une section de page intérieure : filet ASCII, titre moyen (tapé), contenu."""
    h2 = f'\n    <h2 id="t-{ident}" data-piece="titre">{titre}</h2>' if titre else ""
    etiquette = f'aria-labelledby="t-{ident}"' if titre else f'aria-label="{esc(nom)}"'
    return f"""<section class="section bloc-page" id="{ident}" data-section="{num:02d} {nom}" {etiquette}>
  <div class="conteneur">
    {regle(num, total, nom)}{h2}
    {contenu}
  </div>
</section>"""


def matrice(base=""):
    """La matrice réalisations × compétences (le même composant que sur l'accueil)."""
    entete = "".join(f'\n    <span class="m-c" title="{esc(COMP[c])}">{ENTETE[c]}</span>' for c in COMP)
    lignes = ""
    for n, r in enumerate(R, 1):
        projet, intitule = r["titre"].split(" — ", 1)
        cases = "".join('<span class="m-c oui" aria-hidden="true">X</span>' if c in r["comps"]
                        else '<span class="m-c" aria-hidden="true">·</span>' for c in COMP)
        lignes += f"""
    <li class="m-ligne" data-piece="rang">
      <span class="m-num" aria-hidden="true">{n:02d}</span>
      <a class="m-titre" href="{base}realisations/{r["slug"]}.html"><span class="m-projet">{esc(projet)}<span class="sr"> — </span></span><span class="m-intitule">{esc(intitule)}</span></a>
      {cases}
      <span class="m-go" aria-hidden="true">→</span>
      <span class="m-tags"><span class="sr">Compétences : </span>{" · ".join(COURT[c] for c in r["comps"])}</span>
    </li>"""
    totaux = "".join(f'<span class="m-c">{compte(c)}</span>' for c in COMP)
    return f"""<div class="matrice">
  <div class="m-entete" data-piece="balayage" aria-hidden="true">
    <span class="m-num">n°</span>
    <span class="m-titre">réalisation · <span class="menthe">X</span> = preuve</span>{entete}
    <span class="m-go"></span>
  </div>
  <ol class="m-liste">{lignes}
  </ol>
  <div class="m-total" data-piece="balayage" aria-hidden="true">
    <span class="m-num">Σ</span>
    <span class="m-titre">réalisations par compétence</span>
    {totaux}
    <span class="m-go"></span>
  </div>
</div>"""


def barres(base=""):
    """Couverture : une barre ASCII par compétence (1 case = 1 réalisation), écrite par un agent
    case par case, et les réalisations qui la mobilisent."""
    lignes = ""
    for n, (c, nom) in enumerate(COMP.items(), 1):
        k = compte(c)
        liens = ", ".join(f'<a href="{base}realisations/{r["slug"]}.html" title="{esc(r["titre"])}">{NOM_COURT[r["slug"]]}</a>'
                          for r in R if c in r["comps"])
        lignes += f"""
  <li class="figure" data-figure data-piece="figure" data-ecrivains="1" data-grille="non" data-cases="separees"><span class="comp-num" aria-hidden="true">{n:02d}</span><span class="comp-nom"><strong>{nom}</strong> : <span class="comp-reals">{liens}</span></span><span class="barre" data-figure-src aria-hidden="true"><i>{"█" * k}</i>{"░" * (len(R) - k)}</span><span class="comp-n"><span class="sr">mobilisée dans </span>{k}<span class="comp-sur" aria-hidden="true">/{len(R)}</span><span class="sr"> réalisation{"s" if k > 1 else ""} sur {len(R)}</span></span></li>"""
    # Chaque ligne est une petite figure (une pièce) : un agent l'écrit quand CETTE ligne arrive à l'écran
    return f'<ol class="comp">{lignes}\n</ol>'


# =========================================================================== 3. Les pages
def page_realisations():
    fiches = ""
    for n, r in enumerate(R, 1):
        fiches += f"""
  <li class="fiche" data-piece="rang">
    <span class="fiche-num" aria-hidden="true">{n:02d}</span>
    <p class="fiche-meta">{r["periode"]} · {r["cadre"].split(" · ")[0].lower()}</p>
    <div class="fiche-corps">
      <a class="fiche-titre" href="realisations/{r["slug"]}.html">{esc(r["titre"])}</a>
      <p class="fiche-resume">{esc(r["resume"])}</p>
    </div>
    <p class="fiche-tags"><span class="sr">Compétences : </span>{" · ".join(COURT[c] for c in r["comps"])}</p>
    <span class="fiche-go" aria-hidden="true">→</span>
  </li>"""
    intro = """<p class="paragraphe" data-piece="texte">Sept réalisations, toutes menées en cours de formation (pas encore de stage). Chacune a sa page avec les neuf rubriques et ses preuves. Les intitulés sont identiques à ceux du <a href="competences.html">tableau de synthèse</a>.</p>"""
    corps = tete('<a href="index.html">accueil</a> / réalisations', "Réalisations", "réalisations", intro + "\n    " + matrice())
    corps += "\n" + section("formation", 1, 2, "en formation", "Réalisations en cours de formation",
                            f'<ol class="fiches">{fiches}\n</ol>')
    corps += "\n" + section("milieu-pro", 2, 2, "en milieu pro", "Réalisations en milieu professionnel",
                            '<p class="paragraphe" data-piece="texte">Stage de 1re année à venir : les réalisations en milieu professionnel seront ajoutées ici.</p>')
    return page("realisations.html", "Réalisations", corps, "réalisations")


RUBRIQUES_FIN = [("competences", "Compétences mobilisées"), ("preuves", "Productions et preuves"), ("bilan", "Bilan")]


def rubrique(n, cle, titre, contenu):
    """Une des 9 rubriques : numéro mono (avec le filet), titre tapé, texte balayé ligne par ligne.
    data-priorite="1" : le filet et le numéro passent avec les titres, avant les paragraphes."""
    return f"""<section class="rubrique" id="{cle}" data-section="{n:02d} {titre.lower()}" aria-labelledby="t-{cle}">
  <p class="rubrique-num" data-piece="balayage" data-priorite="1" aria-hidden="true">{n:02d}</p>
  <div class="rubrique-corps lecture">
    <h2 id="t-{cle}" data-piece="titre">{titre}</h2>
    {contenu}
  </div>
</section>"""


def page_realisation(i, r):
    b = "../"
    # rubriques 01 à 06 : les textes de la réalisation
    textes = {k: pieces(r[k]) for k, _ in RUBRIQUES}
    textes["contexte"] += FIGURES.get(r["slug"], "")
    # 07 : compétences mobilisées (un <div> par couple compétence + justification : une pièce chacun)
    textes["competences"] = '<dl class="mobilisees">' + "".join(
        f'<div data-piece="rang"><dt>{COMP[c]}</dt><dd>{esc(r["competences"][c])}</dd></div>' for c in r["comps"]) + "</dl>"
    # 08 : preuves (liens vers ../preuves/…), une pièce par preuve
    pv = ""
    for f, nom, niv, d in r["preuves"]:
        lien = f'<a class="preuve-nom" href="{f if f.startswith("..") else b + "preuves/" + f}">{nom}</a>' if f else f'<span class="preuve-nom">{nom}</span>'
        pv += f'<li data-piece="rang">{lien}<span class="preuve-niveau">niveau {niv}</span><p>{d}</p></li>'
    textes["preuves"] = (f'<ul class="preuves">{pv}</ul>'
                         '<p class="meta" data-piece="texte">Niveaux : 1 capture · 2 production · 3 production annotée · 4 trace datée.</p>')
    # 09 : bilan
    textes["bilan"] = pieces(r["bilan"])
    rubriques = "\n".join(rubrique(n, k, t, textes[k]) for n, (k, t) in enumerate(RUBRIQUES + RUBRIQUES_FIN, 1))

    # précédent / suivant
    prev = R[i - 1] if i > 0 else None
    suiv = R[i + 1] if i < len(R) - 1 else None
    pager = '<nav class="pager" aria-label="Autres réalisations" data-piece="liste">'
    pager += f'<a href="{prev["slug"]}.html"><span>← réalisation précédente</span>{esc(prev["titre"])}</a>' if prev else "<span></span>"
    pager += f'<a href="{suiv["slug"]}.html"><span>réalisation suivante →</span>{esc(suiv["titre"])}</a>' if suiv else "<span></span>"
    pager += "</nav>"

    n = len(r["preuves"])
    # « cadre » : l'encart n'est jamais caché (le jury lit l'essentiel tout de suite), un agent vient l'encadrer
    encart = f"""<aside class="encart" aria-labelledby="t-enbref" data-piece="cadre" data-priorite="3">
    <h2 id="t-enbref">En bref</h2>
    <dl>
      <dt>période</dt><dd>{r["periode"]}</dd>
      <dt>cadre</dt><dd>{r["cadre"]}</dd>
      <dt>compétences</dt><dd><ul class="encart-liste">{"".join(f"<li>{COMP[c]}</li>" for c in r["comps"])}</ul></dd>
      <dt>preuves</dt><dd><a href="#preuves">{n} document{"s" if n > 1 else ""}, rubrique 08</a></dd>
    </dl>
    <a class="lien" href="../competences.html"><span class="lien-signe" aria-hidden="true">→</span>tableau de synthèse</a>
  </aside>"""

    meta = f'<p class="meta-ligne" data-piece="texte"><b>{r["periode"]}</b> · {r["cadre"]}</p>'
    fil = f'<a href="../realisations.html">réalisations</a> / {r["cadre"].split(" · ")[0].lower()}'
    corps = tete(fil, esc(r["titre"]), "réalisation", meta, "titre-page titre-long")
    corps += f"""
<div class="conteneur page-corps">
  {encart}
  <article class="page-article">
{rubriques}
{pager}
  </article>
</div>"""
    return page(f"realisations/{r['slug']}.html", r["titre"], corps, "réalisation", desc=r["resume"])


def page_competences():
    # En-tête du tableau sur deux lignes :
    # 1. les 6 intitulés seuls (th scope="col" : c'est ce qu'un lecteur d'écran relit avant chaque
    #    case) ; en grand écran, cette ligne reste collée sous la barre de navigation ;
    # 2. les sous-compétences du modèle officiel (td), repliées par défaut (case « afficher »).
    titres = "".join(f'<th scope="col"><span class="th-comp">{v}</span></th>' for v in COMP.values())
    sous = "".join('<td><ul class="sous">' + "".join(f"<li>{x}</li>" for x in SOUS[k]) + "</ul></td>" for k in COMP)
    rangs = ""
    for r in R:
        cases = "".join('<td class="x"><span aria-hidden="true">X</span><span class="sr">oui</span></td>' if c in r["comps"]
                        else '<td class="vide"><span aria-hidden="true">·</span><span class="sr">non</span></td>' for c in COMP)
        docs = "; ".join(p[1] for p in r["preuves"])
        rangs += f'\n<tr data-piece="rang"><th scope="row"><a href="realisations/{r["slug"]}.html">{esc(r["titre"])}</a><span class="docs">{esc(docs)}</span></th><td class="periode">{r["periode"]}</td>{cases}</tr>'
    vide = '<tr data-piece="rang"><td colspan="8" class="aucune"><span class="groupe-nom">Aucune pour l\'instant.</span></td></tr>'
    # Chaque ligne du tableau est une pièce : un agent la construit quand ELLE arrive à l'écran
    tableau = f"""<input type="checkbox" id="voir-sous" class="bascule-case">
<label for="voir-sous" class="bascule" data-piece="texte">afficher les sous-compétences (modèle officiel)</label>
<p class="defile-aide" aria-hidden="true">← faire glisser le tableau →</p>
<div class="defile-x" role="region" aria-label="Tableau de synthèse, défilable horizontalement" tabindex="0">
<table class="synthese"><caption class="sr">Tableau de synthèse des réalisations professionnelles, épreuve E5</caption>
<thead>
<tr class="ligne-titres" data-piece="rang"><th scope="col" class="th-real">Compétences mises en œuvre<br>Réalisations professionnelles<br><small>(intitulé et liste des documents et productions associés)</small></th><th scope="col" class="th-periode">Période<br><small>(du JJ/MM/AA au JJ/MM/AA)</small></th>{titres}</tr>
<tr class="sous-ligne" data-piece="rang"><td></td><td></td>{sous}</tr>
</thead>
<tbody><tr class="groupe" data-piece="rang"><th colspan="8" scope="rowgroup"><span class="groupe-nom">Réalisations en cours de formation</span></th></tr>{rangs}</tbody>
<tbody><tr class="groupe" data-piece="rang"><th colspan="8" scope="rowgroup"><span class="groupe-nom">Réalisations en milieu professionnel en cours de première année</span></th></tr>{vide}</tbody>
<tbody><tr class="groupe" data-piece="rang"><th colspan="8" scope="rowgroup"><span class="groupe-nom">Réalisations en milieu professionnel en cours de seconde année</span></th></tr>{vide}</tbody>
</table>
</div>
<p class="meta tableau-note" data-piece="texte">Une croix uniquement quand je peux la défendre avec une preuve. Cliquez sur un intitulé pour ouvrir la réalisation.</p>
<section class="candidat" aria-labelledby="t-candidat">
  <h2 id="t-candidat" data-piece="titre">Candidat</h2>
  <dl class="identite" data-piece="liste">
    <div><dt>Nom et prénom</dt><dd>HALILOU Zeïlani</dd></div>
    <div><dt>N° candidat</dt><dd>—</dd></div>
    <div><dt>Centre de formation</dt><dd>Nexa Digital School, Lyon</dd></div>
    <div><dt>Option</dt><dd>SLAM</dd></div>
    <div><dt>Portfolio</dt><dd><a href="https://portfolio.la-singularite.fr">portfolio.la-singularite.fr</a></dd></div>
  </dl>
</section>"""
    # Le bouton du fichier officiel est sur la ligne du titre ; le bloc Candidat passe sous le tableau
    bouton = '<a class="bouton" data-piece="cadre" href="E5_tableau_synthese.xlsx" download><span class="lien-signe" aria-hidden="true">↓</span>télécharger le fichier officiel (.xlsx)</a>'
    corps = tete('<a href="index.html">accueil</a> / tableau de synthèse', "Tableau de synthèse", "tableau de synthèse", serree=True, action=bouton)
    corps += "\n" + section("tableau", 1, 2, "tableau officiel", "", tableau)
    corps += "\n" + section("couverture", 2, 2, "couverture", "Couverture des compétences",
                            barres() + '\n<p class="meta comp-meta" data-piece="texte">nombre de réalisations qui mobilisent chaque compétence · 1 case = 1 réalisation</p>')
    return page("competences.html", "Tableau de synthèse", corps, "tableau de synthèse")


def page_veille():
    sujet = f"""<div class="duo">
      <div class="duo-texte">
        <p class="paragraphe" data-piece="texte"><strong>Sécuriser des applications d'IA en production.</strong> Mes projets (Weecloz, les deux AP) utilisent des modèles d'IA et tournent sur des serveurs exposés à Internet. Je suis ce qui change leur sécurité : modèles juges contre l'injection de prompt, cryptographie post-quantique, chiffrement des données des utilisateurs.</p>
      </div>
      {RADAR}
    </div>"""
    sources = f"""<div class="lecture">
      <ul><li data-piece="texte"><strong>X</strong> : source principale, les annonces techniques y sortent en premier.</li><li data-piece="texte"><strong>Reddit</strong> et <strong>LinkedIn</strong> : retours d'expérience et tendances.</li><li data-piece="texte"><strong>Agent de veille autonome</strong> : explore ces réseaux tous les 2 ou 3 jours et prépare un récapitulatif (premiers récapitulatifs en cours).</li><li data-piece="texte">{AC("1 ou 2 sources officielles : CERT-FR / ANSSI, OWASP")}</li></ul>
      <p data-piece="texte">Méthode : collecter, vérifier dans une seconde source, résumer avec mes mots, puis décider ce que ça change pour mes projets.</p>
    </div>"""
    # Une note datée : un titre (h3, la date) et un <div> par couple dt + dd (une pièce chacun)
    def note(date, couples):
        lignes = "".join(f'\n          <div data-piece="rang"><dt>{dt}</dt>{dd}</div>' for dt, dd in couples)
        return f'<article class="note-veille"><h3 class="note-date" data-piece="titre">{date}</h3><dl>{lignes}</dl></article>'
    notes = f"""<div class="duo haut">
      <div class="duo-texte">
        {note("09/12/26", [
            ("source", "<dd>TypeSafe AI, présentation de JEV</dd>"),
            ("sujet", "<dd>Un modèle de décision comme juge anti-injection</dd>"),
            ("résumé", "<dd>JEV est un modèle de <em>décision</em>, pas un LLM génératif : il répond à une question fermée avec un score que l'on peut seuiller.</dd>"),
            ("pour moi", '<dd class="pourmoi">Je l\'ai testé comme juge dans l\'AP 2 : 15 attaques bloquées sur 32 avec mes règles seules, 32 sur 32 avec JEV, sans faux positif.</dd>'),
            ("trace", '<dd><a href="preuves/ap2-rapport-attaques.txt">rapport d\'attaques du 09/12/26</a> · commit AP 2 du 09/12/26</dd>')])}
        {note(AC("date"), [
            ("source", f"<dd>X, fil sur le « quantum break » {AC('lien du post + 2e source')}</dd>"),
            ("sujet", "<dd>Cryptographie post-quantique pour mes serveurs</dd>"),
            ("résumé", "<dd>Un ordinateur quantique suffisant casserait RSA et les courbes elliptiques (échanges de clés, signatures). SHA-256 et AES-256 restent solides. Risque actuel : du trafic enregistré aujourd'hui et déchiffré plus tard.</dd>"),
            ("pour moi", '<dd class="pourmoi">Vérifier que mes deux VPS proposent l\'échange de clés SSH hybride <code>mlkem768x25519-sha256</code> (<code>ssh -Q kex</code>) et l\'imposer ; à terme, chiffrer les données des utilisateurs de Weecloz pour que même moi je ne puisse pas les lire.</dd>'),
            ("trace", f"<dd>{AC('capture de la commande sur le VPS')}</dd>")])}
      </div>
      {ATTAQUES}
    </div>"""
    synthese = """<div class="lecture">
      <p class="meta" data-piece="texte">Synthèse au 09/12/26</p><p data-piece="texte">La sécurité des applis d'IA se joue à deux niveaux. Côté modèle, filtrer ce qui entre (garde, juge) est indispensable, et un juge spécialisé fait mieux que des règles écrites à la main. Côté serveur, la menace post-quantique concerne l'échange de clés : c'est une configuration à changer dès maintenant, pas un problème lointain.</p>
      <p data-piece="texte">Réalisations modifiées par cette veille : <a href="realisations/ap2-assistant-garde-anti-injection.html">AP 2</a> (juge JEV) et <a href="realisations/weecloz-mise-en-production.html">mise en production de Weecloz</a> (SSH du VPS).</p>
    </div>"""
    corps = tete('<a href="index.html">accueil</a> / veille', "Veille technologique", "veille")
    corps += "\n" + section("sujet", 1, 4, "sujet", "Sujet", sujet)
    corps += "\n" + section("sources", 2, 4, "sources et outils", "Sources et outils", sources)
    corps += "\n" + section("notes", 3, 4, "notes datées", "Notes datées (la plus récente en haut)", notes)
    corps += "\n" + section("synthese", 4, 4, "synthèse", "Synthèse", synthese)
    return page("veille.html", "Veille technologique", corps, "veille")


def page_mentions():
    infos = """<div class="lecture">
      <h3 data-piece="titre">Éditeur</h3><p data-piece="texte">Zeïlani Halilou, étudiant en BTS SIO, Nexa Digital School (Lyon). Contact : <a href="https://www.linkedin.com/in/zeilani/">LinkedIn</a>. Site personnel à but pédagogique (portfolio de l'épreuve E5).</p>
      <h3 data-piece="titre">Hébergeur</h3><p data-piece="texte">Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com). Code source public sur GitHub.</p>
      <h3 data-piece="titre">Données personnelles</h3><p data-piece="texte">Ce site ne dépose aucun cookie, n'utilise aucune mesure d'audience, aucun formulaire, aucune police ni aucun script venant d'un tiers. Aucune donnée personnelle des visiteurs n'est collectée par l'éditeur.</p>
      <h3 data-piece="titre">Contenus</h3><p data-piece="texte">Les textes sont de l'auteur. Weecloz est une marque de La Singularité. Les données des TP (laboratoire GSB, adresses, comptes) sont fictives. Les exports Git ne contiennent que des messages de commit, sans code ; les adresses de serveurs sont masquées.</p>
    </div>"""
    corps = tete('<a href="index.html">accueil</a> / mentions légales', "Mentions légales", "mentions légales")
    corps += "\n" + section("informations", 1, 1, "informations", "Informations", infos)
    return page("mentions-legales.html", "Mentions légales", corps, "mentions légales")


# =========================================================================== 4. Écriture
if __name__ == "__main__":
    (SORTIE / "realisations").mkdir(exist_ok=True)
    pages = {"realisations.html": page_realisations(), "competences.html": page_competences(),
             "veille.html": page_veille(), "mentions-legales.html": page_mentions()}
    for i, r in enumerate(R):
        pages[f"realisations/{r['slug']}.html"] = page_realisation(i, r)
    for nom, contenu in pages.items():
        (SORTIE / nom).write_text(contenu, encoding="utf-8")
    print("ok :", len(pages), "pages écrites dans", SORTIE, "(index.html n'est pas touché)")
