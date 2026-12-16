#!/usr/bin/env python3
"""Génère les pages intérieures du portfolio, avec le design et l'essaim de l'accueil.

    python3 _src/generer.py

Pages écrites dans le dossier parent de _src/ :
    realisations.html, realisations/*.html (7), competences.html,
    veille.html, mentions-legales.html,
    preuves/*.html : chaque fichier brut de preuves/ (.txt, .py) mis en forme, lu et transformé
    à chaque génération (jamais recopié à la main) ; le fichier brut reste à côté.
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
import datetime
import html
import json
import pathlib
import re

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
 comps="FG", resume="Une semaine, 64 commits : livrer le conseil en direct pendant les appels des commerciaux.",
 contexte="""<p>Le TP <strong>« Hackathon startup : ta startup en une semaine »</strong> (Nexa Digital School, du 30/11/26 au 04/12/26) demandait de faire avancer une startup en cinq jours. J'ai utilisé la semaine pour ma propre entreprise : <strong>Weecloz</strong>, un assistant IA qui aide les commerciaux à mieux mener leurs appels de vente (application web, extension Chrome, en production depuis l'automne 2026).</p>""",
 besoin="""<p>Jusqu'ici, Weecloz analysait l'appel <em>après</em> coup. Or c'est <em>pendant</em> l'appel que le commercial a besoin d'aide, au moment où le prospect soulève une objection.</p>
<ul><li>Objectif : livrer le <strong>coaching en direct</strong> (transcription pendant l'appel, conseils sur les objections, rejeu de l'appel ensuite).</li>
<li>Contrainte : tenir dans la semaine du hackathon, sans casser l'analyse existante.</li></ul>""",
 role="""<p>Seul. Fondateur et chef de projet : je découpe le travail en lots, j'écris et je valide les plans, je confie chaque tâche à des <strong>agents IA de code</strong> (Claude Code) qui travaillent sur une branche, puis je relis, je teste et je décide de fusionner.</p>""",
 demarche="""<p>Le travail est découpé en <strong>lots</strong> (direct lot 2 à lot 6), une branche par lot et un commit par étape, ce qui donne 64 commits datés sur la semaine.</p>
<p><strong>Choix argumenté :</strong> des branches courtes, une par lot, plutôt qu'une grosse branche « direct », parce que chaque lot se relit et se teste seul, et qu'un lot raté ne bloque pas les autres.</p>
<p><strong>Choix argumenté :</strong> après l'appel, une seule passe d'analyse réutilise la transcription faite en direct (« passage unique ») plutôt que de tout retranscrire, parce que le texte existe déjà : moins de coût et moins d'attente pour le commercial. Si la transcription en direct ne couvre pas assez l'appel, Weecloz se rabat sur l'analyse classique.</p>""",
 difficultes=f"""<p>Faire correspondre la transcription du direct avec l'enregistrement complet : les deux horloges ne sont pas exactement synchronisées. Résolu par une « règle de couverture » qui mesure la part de l'appel couverte et tient compte du décalage d'horloge, avec retour à l'analyse classique en dessous du seuil.</p>
<p>Mon erreur : j'ai passé trop de temps sur les tests. J'ai voulu affiner une architecture qui marchait déjà bien sur des enregistrements de test, au lieu de développer l'extension et de tester en conditions réelles : je perfectionnais des résultats sur des valeurs biaisées. La leçon : se concentrer sur ce que l'utilisateur va vraiment utiliser (l'extension) et tester en direct.</p>""",
 resultat=f"""<p>Le coaching en direct est développé sur cinq lots, avec la carte « Rejouer mon appel » dans l'onglet Coaching, l'effacement automatique des données du direct non reliées après 7 jours et un guide de déploiement du direct. Le coaching en direct est en production depuis le 16/12/26.</p>""",
 competences={"F": "Analyser les objectifs et les modalités d'organisation d'un projet ; Planifier les activités. J'ai fixé l'objectif de la semaine, découpé en lots et suivi l'avancement commit par commit.",
              "G": "Déployer un service : le coaching en direct est en production depuis le 16/12/26, en ligne pour les utilisateurs de Weecloz, avec son guide de déploiement."},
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
 resultat=f"""<p>Le service tourne en production, l'extension 0.5.0 est prête pour le Store avec sa fiche, ses pratiques de confidentialité et un guide de l'essai pour les utilisateurs (09/11/26). Les deux incidents ont été diagnostiqués, corrigés et redéployés. Je n'ai pas encore testé de restauration de la sauvegarde : c'est mon prochain gros chantier. Je vais mettre en place des sauvegardes externes, inspirées du TP « Sauvegarde et restauration », pour pouvoir récupérer les données en cas de problème.</p>""",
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
 difficultes=f"""<p>Le produit a beaucoup évolué (coaching en direct) et la page d'accueil en ligne ne le reflète plus. Une nouvelle page est prête en local et sera mise en ligne avant l'épreuve. Autre constat : des inscrits n'utilisent pas le produit, ce qui m'oblige à revoir le message et l'accueil. J'ai donc changé ce que je mets en avant : avant le développement du direct, c'était surtout le coaching après l'appel ; maintenant, c'est l'assistance en direct pendant l'appel, la fonction principale et la plus virale.</p>""",
 resultat=f"""<p>Un site conforme, avec consentement et mesure d'audience, et une présence suivie sur LinkedIn et X. Sur LinkedIn : 174&nbsp;802 impressions sur les 90 derniers jours (du 18/09 au 16/12/26), soit +5&nbsp;115&nbsp;% par rapport aux 90 jours précédents. {AC("chiffres PostHog : nombre de visiteurs et d'inscriptions sur le site, avec la période")}</p>""",
 competences={"E": "Participer à la valorisation de l'image de l'organisation sur les médias numériques en tenant compte du cadre juridique et des enjeux économiques ; Référencer les services en ligne de l'organisation et mesurer leur visibilité."},
 preuves=[("weecloz-site-public-historique-git.txt", "Historique du site public", 4,
           "CGU, confidentialité, bandeau de consentement, PostHog après accord (commits datés)."),
          ("linkedin-statistiques-90-jours.webp", "Statistiques LinkedIn sur 90 jours (capture du 16/12/26)", 1, "174&nbsp;802 impressions du 18/09 au 16/12/26, +5&nbsp;115&nbsp;% par rapport aux 90 jours précédents.")],
 bilan="""<p>Un site d'entreprise, ce n'est pas seulement une page jolie : il engage juridiquement (CGU, données personnelles) et il doit être mesuré pour savoir s'il sert. Prochaine étape : aligner la page d'accueil sur le produit actuel et suivre chaque semaine le taux d'inscription.</p>"""),

dict(slug="enquete-wireshark",
 titre="Enquête Wireshark — Analyser l'intrusion sur le poste qui parlait trop",
 periode="du 10/11/26 au 10/11/26", cadre="Formation · TP « Le poste qui parlait trop »",
 comps="D", resume="Reconstituer une attaque complète à partir d'une capture réseau : de la reconnaissance à l'exfiltration.",
 contexte="""<p>TP de cybersécurité de Nexa Digital School. Organisation fictive : le laboratoire <strong>GSB</strong>. Un poste a subi une intrusion ; on dispose d'une seule capture réseau, <code>gsb-incident.pcap</code>.</p>""",
 besoin="""<p>Répondre à l'incident : identifier l'attaquant, comprendre comment il est entré, ce qu'il a volé et où il l'a envoyé, pour savoir quoi corriger.</p>""",
 role="""<p>Seul, dans le rôle de l'enquêteur : analyse de la capture avec Wireshark, rédaction du carnet d'enquête. Le script casseur.py était fourni avec le TP : je ne l'ai pas écrit, je l'ai utilisé.</p>""",
 demarche="""<p>Cinq étapes, chacune avec sa preuve dans la capture : reconnaissance, intrusion, élévation, vol de données, exfiltration.</p>
<p><strong>Choix argumenté :</strong> commencer par les paquets SYN plutôt que lire la capture dans l'ordre, parce qu'un scan de ports laisse une signature nette (une rafale de SYN sans échange derrière) qui donne tout de suite l'adresse de l'attaquant.</p>""",
 difficultes=f"""<p>Ce qui m'a bloqué : l'interface de Wireshark, comprendre tout ce qui s'affiche. Je m'en suis sorti en testant : observer, cliquer partout, jusqu'à trouver les informations que je cherchais. C'est ma façon d'apprendre : je teste, je regarde si ça marche, et si ça ne marche pas, j'apprends quelque chose.</p>""",
 resultat="""<ul><li><strong>Reconnaissance :</strong> scan de 19 ports depuis 192.168.10.66.</li>
<li><strong>Intrusion :</strong> connexion réussie au 7e essai avec un mot de passe faible.</li>
<li><strong>Élévation :</strong> accès à la zone admin après un premier refus 401.</li>
<li><strong>Vol :</strong> identifiants FTP lisibles en clair, récupération d'un fichier de 6 comptes aux mots de passe hachés en MD5.</li>
<li><strong>Exfiltration :</strong> envoi vers un domaine trompeur (« backup-sync… »).</li></ul>
<p>Ce qu'il faudrait corriger : des protocoles chiffrés au lieu de FTP et HTTP en clair, des mots de passe robustes, un hachage adapté (bcrypt ou Argon2, pas MD5) et la surveillance des flux sortants.</p>""",
 competences={"D": "Traiter des demandes concernant les services réseau et système, applicatifs. Incident analysé avec un outil adapté, diagnostic étape par étape, compte rendu écrit."},
 preuves=[("carnet-enquete-wireshark.txt", "Carnet d'enquête", 3, "Les 5 étapes de l'attaque avec la preuve trouvée dans la capture et ce qu'elle révèle (fichier du 10/11/26)."),
          ("casseur.py", "Script casseur.py (fourni avec le TP)", 2, "Teste un dictionnaire contre les empreintes MD5 volées, pour montrer pourquoi MD5 ne protège pas des mots de passe.")],
 bilan="""<p>J'ai compris concrètement ce que « en clair » veut dire : tout ce qui passe en FTP ou en HTTP se lit dans Wireshark. Ça a changé ma façon de voir mes propres serveurs : dans mes projets, les mots de passe et jetons ne sont jamais stockés en clair (empreintes SHA-256 des jetons dans l'AP 1).</p>"""),

dict(slug="veille-securite-ia",
 titre="Veille technologique — Sécuriser des applications d'IA en production",
 periode="du 01/09/26 au 09/12/26", cadre="Formation · développement professionnel",
 comps="H", resume="Suivre la sécurité des applis d'IA et la transformer en actions sur mes projets.",
 contexte="""<p>Je construis des produits qui utilisent l'IA (Weecloz, les deux AP) et qui tournent sur des VPS exposés à Internet. Dans ce domaine, tout change chaque semaine.</p>""",
 besoin="""<p>Repérer à temps ce qui change la sécurité de mes projets, le vérifier, et le transformer en décisions concrètes.</p>""",
 role="""<p>Seul : je choisis les sources, je trie, je teste ce qui en vaut la peine et je décide ce que ça change pour mes projets.</p>""",
 demarche=f"""<p>Mes sources principales sont <strong>X</strong> et <strong>Reddit</strong>. Ma veille est organisée en cinq axes : nouveaux modèles d'IA, cybersécurité, méthodes et outils, politique et économie de l'IA, passion.</p>
<p><strong>Choix argumenté :</strong> X plutôt que la presse spécialisée comme source principale, parce que les annonces techniques (nouveaux modèles, failles) y sortent en premier. En contrepartie, je vérifie chaque information dans une seconde source avant de l'utiliser. Sources officielles : l'ANSSI (<a href="https://messervices.cyber.gouv.fr/documents-guides/transition_post_quantique_ssh_v2.pdf">fiche « Transition post-quantique de SSHv2 »</a>, 02/02/26) et l'OWASP (<a href="https://genai.owasp.org/llmrisk/llm01-prompt-injection/">LLM01:2025, l'injection de prompt</a>).</p>""",
 difficultes="""<p>Une erreur que j'ai corrigée en vérifiant : je croyais que la menace quantique visait SHA-256. En réalité, ce sont surtout les échanges de clés et signatures (RSA, courbes elliptiques) qui sont menacés ; SHA-256 et AES-256 restent solides. Cela a changé l'action à mener : migrer l'échange de clés SSH, pas les empreintes.</p>""",
 resultat="""<p>Une veille organisée en 5 axes et 16 sujets, chacun avec son statut (adopté, à tester, à suivre, écarté) et ce que ça change pour moi. Exemple : Jev de TypeSafe AI testé comme juge dans l'AP 2, ce qui a fait passer le taux de blocage des attaques de 47 % à 100 %. Le détail est sur la page <a href="../veille.html">Veille</a>.</p>""",
 competences={"H": "Mettre en œuvre des outils et stratégies de veille informationnelle ; Mettre en place son environnement d'apprentissage personnel ; Gérer son identité professionnelle (LinkedIn actif)."},
 preuves=[("../veille.html", "Page Veille : 16 sujets en 5 axes", 3, "Pour chaque sujet : son statut, ce que j'en fais ou ce que j'en pense, sa date et sa source."),
          ("ap2-rapport-attaques.txt", "Rapport d'attaques de l'AP 2 (09/12/26)", 4, "La veille sur Jev appliquée et mesurée : 15/32 bloquées avec les règles seules, 32/32 avec Jev.")],
 bilan="""<p>Une veille ne vaut que si elle change quelque chose : Jev est entré dans l'AP 2 et le post-quantique est devenu une tâche sur mes VPS. À améliorer : garder une trace datée de mes tests (date, outil, résultat) et des sources officielles en plus des réseaux sociaux.</p>"""),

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
 difficultes=f"""<p>Le plus difficile a été de choisir l'architecture. Trois options : donner à Hermes, l'agent du VPS, un accès au code ; lui ouvrir mon Mac par un tunnel SSH ; ou copier le code sur le VPS. J'ai écarté l'accès au code (trop risqué) et la copie (pas assez de place sur le VPS). Tout passe uniquement par un tunnel SSH : rapide, simple à mettre en place, à maintenir et à faire évoluer.</p>""",
 resultat="""<p>API fonctionnelle avec filtres (activité, branches, recommandations), transitions de statut contrôlées (409 si interdite), historique écrit par trigger. Un compte désactivé est refusé (401). 16 tests Jest + supertest et 3 tests pytest.</p>""",
 competences={"F": "Évaluer les indicateurs de suivi d'un projet et analyser les écarts : l'API donne l'activité par branche et l'agent compare l'avancement aux priorités.",
              "C": "Mettre en place et vérifier les niveaux d'habilitation associés à un service : rôles admin, développeur et agent, vérifiés par les tests."},
 preuves=[("ap1-historique-git.txt", "Historique Git de l'AP 1", 4, "Commits datés, une étape par commit."),
          ("ap1-rapport-tests.txt", "Rapport de tests", 2, "16 tests de l'API et 3 tests du collecteur, avec leurs résultats.")],
 bilan="""<p>Ce n'est pas si compliqué de créer de petits programmes qui peuvent vraiment changer la vie. J'imaginais que l'IA devait faire de gros projets complexes ; en fait, un petit outil très simple peut suffire.</p>"""),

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
<p><strong>Choix argumenté :</strong> Jev (TypeSafe AI), un modèle de <em>décision</em>, comme juge plutôt qu'un second LLM génératif, parce qu'il répond à une question fermée avec un score que l'on peut seuiller. Le choix est mesuré : règles seules, 15 attaques bloquées sur 32 ; règles + Jev, 32 sur 32, avec 0 faux positif sur 19 messages légitimes.</p>""",
 difficultes=f"""<p>Les règles seules laissaient passer le détournement de tâche (0 attaque bloquée sur 6) et l'injection indirecte. Je connaissais déjà l'injection de prompt et je l'avais expérimentée dans le TP « Le prompt n'est pas un mur ». Avant Jev, ma seule protection était des consignes de sécurité dans le prompt, qui peuvent quand même être contournées.</p>""",
 resultat="""<p>Chat et back-office fonctionnels avec deux rôles (admin, modérateur), états des conversations et des documents, sauvegarde et restauration de la base avec contrôle sha256 et rotation, jeu d'attaques rejouable.</p>""",
 competences={"C": "Mettre en place et vérifier les niveaux d'habilitation ; Gérer des sauvegardes (script avec contrôle sha256 et rotation).",
              "E": "Participer à l'évolution d'un site Web exploitant les données de l'organisation : l'assistant répond à partir des contenus du site Weecloz.",
              "G": "Réaliser les tests d'intégration et d'acceptation d'un service : jeu d'attaques rejouable et tests pytest."},
 preuves=[("ap2-historique-git.txt", "Historique Git de l'AP 2", 4, "Commits datés, de la base de données à la mesure finale."),
          ("ap2-rapport-attaques.txt", "Rapport du jeu d'attaques (09/12/26)", 4, "Taux de blocage par famille d'attaque, avant et après le juge Jev, faux positifs.")],
 bilan="""<p>Sur mon jeu d'attaques, Jev a fait passer le blocage de 15 à 32 attaques sur 32 : c'est une architecture très efficace, qui peut être mise en place dans beaucoup de chatbots.</p>"""),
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

# --------------------------------------------------------------------------- La veille (veille.html)
# Les 5 axes et les 16 sujets suivis. Les textes reprennent ce que Zeïlani a dit le 16/12/26 ;
# chaque fait ajouté vient d'une source liée dans la fiche (lue le 16/12/26). Les fiches de la page
# Veille en sont tirées (page_veille), et la liste des sujets du radar de l'accueil (sujets_json).
# Statut : (clé, libellé de la fiche, libellé court du radar de l'accueil, glyphe)
STATUTS = [("adopte", "adopté", "adopté", "●"), ("tester", "à tester", "à tester", "●"),
           ("suivre", "à suivre", "à suivre", "○"), ("ecarte", "écarté pour l'instant", "écarté", "×")]
STATUT = {cle: (fiche, anneau, glyphe) for cle, fiche, anneau, glyphe in STATUTS}
ORDRE_STATUT = [s[0] for s in STATUTS]

# Les axes. court : leur nom dans la barre de navigation.
AXES_VEILLE = [
    dict(num=1, nom="Nouveaux modèles d'IA", court="modèles d'ia",
         critere="<strong>L'efficience.</strong> Pour Weecloz : un nouveau modèle a-t-il un meilleur rapport rapidité / intelligence que Claude Haiku 5.5 ? Pour moi : quel modèle est le plus efficace pour quelle tâche ?",
         intro="Je suis de très près les sorties de nouveaux modèles, surtout celles d'Anthropic : j'utilise Claude."),
    dict(num=2, nom="Cybersécurité", court="cybersécurité",
         critere="<strong>Le risque est-il réel ?</strong> Pour mon app : peut-elle être piratée ? Pour mes serveurs : faut-il déjà passer au chiffrement post-quantique ?",
         intro='C\'est le sujet de ma réalisation <a href="realisations/veille-securite-ia.html">« Sécuriser des applications d\'IA en production »</a>.'),
    dict(num=3, nom="Méthodes de travail et outils", court="méthodes et outils",
         critere="<strong>Moins de tokens, moins de temps.</strong> Est-ce que ça me donne de meilleurs résultats avec l'IA, en consommant moins ?",
         intro="Je passe plus de temps à regarder ce que font les autres pour m'en inspirer qu'à appliquer chaque outil qui sort : c'est souvent une perte de temps."),
    dict(num=4, nom="Politique et économie de l'IA", court="politique, économie",
         critere="<strong>Rester informé.</strong> Que m'imposent les lois sur l'IA, pour ne pas prendre d'amende ? Où va le marché ?",
         intro=""),
    dict(num=5, nom="Passion", court="passion",
         critere="<strong>Le futur technologique.</strong> Interstellar, Iron Man, Cyberpunk, les augmentations : je regarde de loin, sans pratiquer. Pas le temps, et pas encore les compétences.",
         intro="Je le vois surtout en reels, sur TikTok et Instagram."),
]

# Les sujets. court : libellé du radar de l'accueil (minuscules, 22 caractères au plus, sans « · » ni
# guillemets : figures.js prendrait ce caractère pour le point) ; phrase : sa ligne pour les lecteurs d'écran.
SUJETS_VEILLE = [
    dict(cle="haiku", axe=1, statut="adopte", nom="Claude Haiku 5.5", qui="Anthropic", court="claude haiku 5.5",
         texte="Le modèle actuel de Weecloz. Un nouveau modèle doit faire mieux que lui en rapidité et en intelligence.",
         date="07/10/26", sources=[("anthropic.com", "https://www.anthropic.com/claude-haiku-5-5")], phrase="Le modèle actuel de Weecloz (Anthropic)"),
    dict(cle="jev", axe=1, statut="adopte", nom="Jev", qui="TypeSafe AI", court="juge jev",
         texte='Un modèle de <em>décision</em>, sorti en septembre 2026. C\'est le juge de la garde de mon AP 2 : 15 attaques bloquées sur 32 avec mes règles seules, 32 sur 32 avec Jev, sans faux positif (<a href="preuves/ap2-rapport-attaques.html">rapport du 09/12/26</a>).',
         date="sept. 2026", sources=[("typesafe.ai", "https://typesafe.ai")], phrase="Juge de la garde de l'AP 2 : 32 attaques bloquées sur 32"),
    dict(cle="deepseek", axe=1, statut="adopte", nom="DeepSeek", qui="", court="deepseek",
         texte="Pour les demandes « un peu touchy », je préfère DeepSeek : ses restrictions sont moins fortes.",
         date="", sources=[("deepseek.com", "https://www.deepseek.com")], phrase="Mon modèle pour les demandes sensibles"),
    dict(cle="abliterated", axe=1, statut="tester", nom="Modèles « abliterated »", qui="open source", court="modèles abliterated",
         texte="Des modèles open source dont on modifie les poids pour leur retirer la capacité de refuser une demande. « Abliterated » est un jeu de mots entre <em>ablation</em> (on retire du modèle la direction qui le fait refuser) et <em>obliterated</em>. C'est la tendance sur X et Reddit, les gens commencent à jouer avec : bien, et en même temps un peu dangereux. Je les testerai en local quand j'aurai un ordinateur capable de les faire tourner, juste pour le kiff.",
         date="", sources=[("la méthode, Hugging Face (13/06/24)", "https://huggingface.co/blog/mlabonne/abliteration"), ("l'article de recherche, arXiv", "https://arxiv.org/abs/2406.11717")], phrase="Modèles sans refus, à tester en local"),
    dict(cle="astra", axe=1, statut="suivre", nom="GPT-6.3 Astra", qui="OpenAI", court="gpt-6.3 astra",
         texte="Il fait beaucoup de bruit. Pas testé : je n'ai pas d'abonnement.",
         date="déc. 2026", sources=[("openai.com", "https://openai.com/index/introducing-gpt-6-3-astra/")], phrase="Nouveau modèle d'OpenAI, pas encore testé"),
    dict(cle="subq", axe=1, statut="suivre", nom="SubQ", qui="Subquadratic", court="subq (subquadratic)",
         texte="Sorti récemment, à suivre.",
         date="", sources=[("subq.ai", "https://subq.ai")], phrase="Nouveau modèle sorti récemment, à suivre"),
    dict(cle="strix", axe=2, statut="adopte", nom="Strix", qui="open source", court="strix",
         texte="Des agents IA de test d'intrusion, open source. Je teste souvent mon app avec. Je lance aussi souvent des revues de sécurité avec Claude Mythos 5.2, le modèle d'Anthropic.",
         date="", sources=[("github.com/usestrix/strix", "https://github.com/usestrix/strix")], phrase="Agents IA de test d'intrusion pour tester mon app"),
    dict(cle="ssh", axe=2, statut="tester", nom="Échange de clés SSH ML-KEM", qui="post-quantique", court="ssh ml-kem",
         texte="Un ordinateur quantique menacerait surtout les échanges de clés : du trafic enregistré aujourd'hui pourrait être déchiffré plus tard. OpenSSH propose par défaut l'échange hybride <code>mlkem768x25519-sha256</code> depuis sa version 10.0 (avril 2025), et l'ANSSI recommande l'hybridation. À tester : vérifier que mes deux VPS le proposent (<code>ssh -Q kex</code>) et l'imposer. Pas encore fait.",
         date="03/12/26", sources=[("ANSSI, fiche SSHv2 (02/02/26)", "https://messervices.cyber.gouv.fr/documents-guides/transition_post_quantique_ssh_v2.pdf"), ("openssh.org", "https://www.openssh.org/pq.html")], phrase="Échange de clés post-quantique sur mes VPS"),
    dict(cle="chiffrement", axe=2, statut="suivre", nom="Chiffrement des données des utilisateurs", qui="", court="chiffrer les données",
         texte="À terme, chiffrer les données des utilisateurs de Weecloz pour que même moi je ne puisse pas les lire.",
         date="", sources=[], phrase="Chiffrer les données des utilisateurs de Weecloz"),
    dict(cle="attaques", axe=2, statut="suivre", nom="La vague d'attaques", qui="", court="vague d'attaques",
         texte="Les attaques se multiplient en ce moment et beaucoup de sites officiels sont piratés ; à mon avis, la France est en retard. J'y vois un risque pour mon app, en lien avec les modèles abliterated. Deux exemples : une intrusion découverte le 06/12/26 sur une plateforme d'hébergement utilisée par des applications des ministères du Travail et de la Santé, et un système non classifié de la CIA, piraté selon Defense One.",
         date="", sources=[("Clubic (12/12/26)", "https://www.clubic.com/actualite-644101-cyberattaque-ministere-travail-sante-anssi.html"), ("Defense One (24/11/26)", "https://www.defenseone.com/threats/2026/11/cia-odni-unclassified-intelligence-system-hacked/417445/")], phrase="Sites officiels piratés : le risque pour mon app"),
    dict(cle="skills", axe=3, statut="adopte", nom="Skills", qui="Claude", court="skills",
         texte="J'utilise des skills faits par d'autres, ou je crée les miens selon mes usages.",
         date="", sources=[("documentation Claude Code", "https://code.claude.com/docs/en/skills")], phrase="Skills d'autres ou les miens : moins de tokens"),
    dict(cle="skydive", axe=3, statut="ecarte", nom="Skydive", qui="OpenAI", court="skydive",
         texte="Piloter son ordinateur à la voix : « clique là, tape ça ». C'est du <em>computer use</em>, qui existe depuis longtemps, poussé plus loin. Sans abonnement ChatGPT, j'ai testé un dépôt GitHub qui fait la même chose : pas convaincu. Je le mets de côté et je suis son évolution. Dépôt testé : Freefall, le 15/12/26.",
         date="14/12/26", sources=[("openai.com", "https://openai.com/index/meet-skydive/")], phrase="Piloter l'ordinateur à la voix : pas convaincu"),
    dict(cle="aiact", axe=4, statut="suivre", nom="AI Act", qui="règlement européen sur l'IA", court="ai act",
         texte="L'Europe veut contrôler l'usage de l'IA : je reste informé pour ne pas prendre d'amende. Dates utiles : interdictions et maîtrise de l'IA depuis le 02/02/25 ; modèles d'IA à usage général depuis le 02/08/25 ; règlement applicable, règles de transparence comprises, depuis le 02/08/26 ; systèmes à haut risque des domaines sensibles au 02/12/27 (date reportée). Pour mes projets, ça ne change pas grand-chose : la transparence demande surtout d'informer les gens qu'ils parlent à une IA, et ma communication dit clairement que Weecloz est un coach IA. Le contenu que je publie, je l'écris moi-même.",
         date="", sources=[("Commission européenne", "https://digital-strategy.ec.europa.eu/fr/policies/regulatory-framework-ai")], phrase="Règlement européen sur l'IA : éviter les amendes"),
    dict(cle="architectures", axe=4, statut="suivre", nom="Au-delà des Transformers", qui="", court="après les transformers",
         texte="Où va le marché : les technologies de rupture et les nouvelles architectures de modèles, au-delà des Transformers.",
         date="", sources=[], phrase="Nouvelles architectures de modèles"),
    dict(cle="neurones", axe=5, statut="suivre", nom="Neurones humains sur puce", qui="Cortical Labs", court="neurones sur puce",
         texte="Biotechnologies et bio-informatique : une startup australienne fait tourner des neurones humains sur des puces. Son ordinateur biologique, le CL1, est sorti en mars 2025.",
         date="mars 2025", sources=[("corticallabs.com", "https://corticallabs.com"), ("IEEE Spectrum (03/06/25)", "https://spectrum.ieee.org/biological-computer-for-sale")], phrase="Neurones humains sur puce (Cortical Labs)"),
    dict(cle="robots", axe=5, statut="suivre", nom="Robotique et impression 3D", qui="", court="robots, impression 3d",
         texte="Les petits robots et l'impression 3D : beaucoup de possibilités.",
         date="", sources=[], phrase="Petits robots et impression 3D"),
]


# --------------------------------------------------------------------------- Le graphe (realisations.html)
# Les notes centrales (« hubs ») : elles regroupent, elles ne s'ouvrent pas. Le stage est à venir
# (dessiné en pointillés, sans lien pour l'instant).
HUBS = [("h-weecloz", "Weecloz"), ("h-formation", "Formation"), ("h-veille", "Veille"), ("h-stage", "Stage · 2027")]
STAGE = "Stage de 1re année à venir : les réalisations en milieu professionnel seront ajoutées ici."

# Le dossier de chaque réalisation dans l'index des notes (une seule fois chacune) : son projet
# (« Weecloz — … ») ou son cadre (« Formation · TP / atelier … », « … développement professionnel »).
DOSSIER = {"weecloz-hackathon-coaching-direct": "h-weecloz", "weecloz-mise-en-production": "h-weecloz",
           "weecloz-presence-en-ligne": "h-weecloz", "enquete-wireshark": "h-formation",
           "ap1-agent-product-manager": "h-formation", "ap2-assistant-garde-anti-injection": "h-formation",
           "veille-securite-ia": "h-veille"}

# Les TP de formation : la liste du tiroir « TP réalisés en formation » de l'accueil (index.html),
# dans le même ordre. (nom, fait, réalisation) : fait=False → pas encore fait, absent du graphe ;
# réalisation = le TP EST cette réalisation (pas de doublon : c'est elle qui le représente).
TP = [("Installer Linux sur une VM", True, None), ("Docker : conteneurs et déploiement", True, None),
      ("Le ver en Rust : comprendre pour défendre", True, None), ("Découvrir le réseau : IP, ping et exploration", True, None),
      ("L'adressage IP", True, None), ("NetMapper : ton réseau prend forme", True, None),
      ("HTML : ta première page web", True, None), ("CSS : mettre en forme", True, None),
      ("Le prompt n'est pas un mur (injection de prompt)", True, None), ("SQL et bases de données", False, None),
      ("Sauvegarde et restauration", True, None), ("Enquête Wireshark : le poste qui parlait trop", True, "enquete-wireshark"),
      ("Enquête OSINT", True, None), ("Atelier terminal", True, None),
      ("Automatiser de petites tâches (scripts)", True, None), ("Gérer un parc avec GLPI", True, None),
      ("Hackathon startup : ta startup en une semaine", True, None)]
TP_ID = {nom: f"tp-{n:02d}" for n, (nom, fait, reel) in enumerate(TP, 1) if fait and not reel}

# Les liens du graphe. AUCUN n'est inventé : chacun s'appuie sur le cadre ou le texte d'une page.
LIENS = [
    # titre « Weecloz — … » : les trois réalisations de la startup
    ("weecloz-hackathon-coaching-direct", "h-weecloz"),
    ("weecloz-mise-en-production", "h-weecloz"),
    ("weecloz-presence-en-ligne", "h-weecloz"),
    # cadre « Formation · TP … » ou « Formation · atelier de professionnalisation … »
    ("weecloz-hackathon-coaching-direct", "h-formation"),
    ("enquete-wireshark", "h-formation"),
    ("ap1-agent-product-manager", "h-formation"),
    ("ap2-assistant-garde-anti-injection", "h-formation"),
    # AP 2 : « Assistant du site Weecloz avec garde anti-injection »
    ("ap2-assistant-garde-anti-injection", "h-weecloz"),
    # la réalisation « Veille technologique »
    ("veille-securite-ia", "h-veille"),
    # veille.html : « Réalisations modifiées par cette veille : AP 2 (juge Jev) et mise en production
    # de Weecloz (SSH du VPS) » ; accueil : « le juge Jev, découvert en veille, bloque […] mon AP 2 » ;
    # bilan de la mise en production : « sécuriser l'échange de clés SSH du VPS (voir ma veille) »
    ("ap2-assistant-garde-anti-injection", "h-veille"),
    ("weecloz-mise-en-production", "h-veille"),
    # bilan de l'enquête Wireshark : « (empreintes SHA-256 des jetons dans l'AP 1) »
    ("enquete-wireshark", "ap1-agent-product-manager"),
    # cadre du hackathon : « Formation · TP « Hackathon startup » · projet personnel »
    (TP_ID["Hackathon startup : ta startup en une semaine"], "weecloz-hackathon-coaching-direct"),
    # contexte de l'AP 2 : « Le TP « Le prompt n'est pas un mur » m'a montré qu'un chatbot se détourne facilement »
    (TP_ID["Le prompt n'est pas un mur (injection de prompt)"], "ap2-assistant-garde-anti-injection"),
] + [(i, "h-formation") for i in TP_ID.values()]        # chaque TP fait : réalisé en formation


def donnees_graphe():
    """Les notes et les liens du graphe, en JSON (lu par assets/graphe.js). Les compétences
    (bascule « compétences ») sont reliées aux réalisations qui les prouvent (colonne comps)."""
    noeuds = [{"id": h, "t": "hub", "nom": nom} for h, nom in HUBS]
    noeuds[-1].update(avenir=True, bulle=[STAGE])
    for r in R:
        noeuds.append({"id": r["slug"], "t": "real", "nom": NOM_COURT[r["slug"]], "hub": DOSSIER[r["slug"]],
                       "bulle": [r["titre"], r["periode"]]})
    for nom, fait, reel in TP:
        if nom in TP_ID:
            noeuds.append({"id": TP_ID[nom], "t": "tp", "nom": nom, "hub": "h-formation", "bulle": [nom, "TP réalisé en formation"]})
    for c in COMP:
        noeuds.append({"id": f"c-{c}", "t": "comp", "nom": COURT[c], "bulle": [COMP[c]]})
    liens = [[a, b, "base"] for a, b in LIENS] + [[f"c-{c}", r["slug"], "comp"] for r in R for c in r["comps"]]
    return json.dumps({"noeuds": noeuds, "liens": liens}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


def voisins_lisibles(slug):
    """Les notes reliées à une réalisation, en toutes lettres (pour les lecteurs d'écran, dans l'index)."""
    noms = {h: nom for h, nom in HUBS}
    noms.update({r["slug"]: NOM_COURT[r["slug"]] for r in R})
    noms.update({i: f"TP « {nom} »" for nom, i in TP_ID.items()})
    autres = [b if a == slug else a for a, b in LIENS if slug in (a, b)]
    return ", ".join(noms[x] for x in autres)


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


def page(fichier, titre, corps, section0, desc="Portfolio BTS SIO SLAM de Zeïlani Halilou", tete_extra=""):
    """Une page complète : en-tête (script anti-flash, styles, scripts), barre de navigation, corps, pied.
    tete_extra : styles et scripts propres à une page (le graphe de realisations.html), après les communs."""
    base = "../" if "/" in fichier else ""
    liens = ""
    for f, nom in NAV:
        courant = ' aria-current="page"' if f == fichier else \
                  ' aria-current="true"' if f == "realisations.html" and fichier.startswith(("realisations/", "preuves/")) else ""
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
<script src="{base}assets/essaim.js" defer></script>{tete_extra}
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
def index_notes():
    """L'index des notes, à la manière de l'explorateur de fichiers d'Obsidian : un dossier par hub,
    de vrais liens vers realisations/<slug>.html. Sans JavaScript, c'est tout ce qui s'affiche (et
    ça suffit) ; avec, il est posé à gauche du graphe et un clic ouvre la note dans le panneau.
    Chaque groupe est une pièce de l'essaim (« rang »)."""
    def note(r, nom=None):
        s = r["slug"]
        intitule = r["titre"].split(" — ", 1)[1]
        court = esc(nom) if nom else NOM_COURT[s]
        return (f'<li><a class="ix-note" href="realisations/{s}.html" data-note="{s}"><span class="ix-g" aria-hidden="true">●</span>'
                f'<span class="ix-nom"><span class="ix-court">{court}</span><span class="ix-sep"> — </span><span class="ix-intitule">{esc(intitule)}</span></span></a>'
                f'<span class="sr">, liée à : {esc(voisins_lisibles(s))}</span></li>')
    groupes = ""
    for h, nom in HUBS:
        notes = "".join(note(r) for r in R if DOSSIER[r["slug"]] == h)
        suite = f'<ul class="ix-notes">{notes}</ul>' if notes else f'<p class="ix-vide">{STAGE}</p>'
        if h == "h-formation":
            faits = [(n, reel) for n, fait, reel in TP if fait]
            tps = "".join(note(next(r for r in R if r["slug"] == reel), n) if reel else
                          f'<li class="ix-tp" data-note="{TP_ID[n]}"><span class="ix-g" aria-hidden="true">○</span>{esc(n)}</li>'
                          for n, reel in faits)
            suite += (f'<details class="ix-tiroir"><summary>TP réalisés en formation <span class="ix-n">({len(faits)})</span></summary>'
                      f'<ul class="ix-notes">{tps}</ul></details>')
        glyphe = "◌" if h == "h-stage" else "◉"
        groupes += f"""
      <li class="ix-groupe" data-piece="rang">
        <h3 class="ix-hub" data-note="{h}"><span class="ix-g" aria-hidden="true">{glyphe}</span>{nom}</h3>
        {suite}
      </li>"""
    return f"""<nav class="graphe-index" aria-labelledby="t-index">
    <h2 class="ix-titre" id="t-index" data-piece="texte">Index des notes</h2>
    <ul class="ix">{groupes}
    </ul>
  </nav>"""


def note_panneau(i, r):
    """La réalisation r lue dans le panneau de realisations.html (façon page Notion) : le même contenu
    que sa page seule (l'encart « En bref » devient les propriétés, puis les 9 rubriques, les preuves
    et précédente / suivante), généré par les mêmes fonctions. Un <template> inerte par réalisation,
    que graphe.js clone. Titres décalés d'un niveau (h2 l'intitulé, h3 les rubriques) et ancres
    préfixées par le slug : plusieurs notes peuvent vivre dans la même page."""
    s = r["slug"]
    textes = textes_rubriques(r, seule=False)
    rubriques = "\n".join(f"""<section class="rubrique" id="n-{s}-{k}" aria-labelledby="n-{s}-t-{k}">
  <p class="rubrique-num" aria-hidden="true">{n:02d}</p>
  <div class="rubrique-corps lecture">
    <h3 id="n-{s}-t-{k}">{t}</h3>
    {textes[k]}
  </div>
</section>""" for n, (k, t) in enumerate(RUBRIQUES + RUBRIQUES_FIN, 1))
    nb = len(r["preuves"])
    pastilles = "".join(f"<li>{COMP[c]}</li>" for c in r["comps"])
    prev = R[i - 1] if i > 0 else None
    suiv = R[i + 1] if i < len(R) - 1 else None
    pager = '<nav class="pager" aria-label="Autres réalisations">'
    pager += f'<a href="#{prev["slug"]}"><span>← réalisation précédente</span>{esc(prev["titre"])}</a>' if prev else "<span></span>"
    pager += f'<a href="#{suiv["slug"]}"><span>réalisation suivante →</span>{esc(suiv["titre"])}</a>' if suiv else "<span></span>"
    pager += "</nav>"
    return f"""<template id="note-{s}">
<article class="note" aria-labelledby="n-{s}-titre">
  <header class="note-tete">
    <h2 class="note-titre" id="n-{s}-titre" tabindex="-1">{esc(r["titre"])}</h2>
    <dl class="note-props">
      <div><dt>période</dt><dd>{r["periode"]}</dd></div>
      <div><dt>cadre</dt><dd>{r["cadre"]}</dd></div>
      <div><dt>compétences</dt><dd><ul class="pastilles">{pastilles}</ul></dd></div>
      <div><dt>preuves</dt><dd><a href="#n-{s}-preuves">{nb} document{"s" if nb > 1 else ""}, rubrique 08</a></dd></div>
    </dl>
    <a class="lien note-tableau" href="competences.html"><span class="lien-signe" aria-hidden="true">→</span>tableau de synthèse</a>
  </header>
  <div class="note-corps">
{rubriques}
  </div>
  {pager}
</article>
</template>"""


def page_realisations():
    """La page Réalisations : un graphe de notes à explorer (assets/graphe.js), l'index des notes à
    gauche, et la lecture d'une réalisation dans un panneau à droite. realisations.html#<slug> ouvre
    directement la note (lien profond de l'accueil). Le cadre du graphe est une pièce de l'essaim
    (« bloc ») : les agents le tracent, puis graphe.js fait sortir les notes des hubs."""
    intro = """<p class="paragraphe graphe-intro" data-piece="texte">Sept réalisations, toutes menées en cours de formation (pas encore de stage). Les intitulés sont identiques à ceux du <a href="competences.html">tableau de synthèse</a>.</p>"""
    entete = tete('<a href="index.html">accueil</a> / réalisations', "Réalisations", "réalisations", intro, serree=True)
    # Les commandes (boutons, légende, aide) n'existent que pour le graphe : sans JavaScript, le cadre est masqué.
    graphe = f"""<section class="graphe" aria-label="Graphe des réalisations">
<div class="conteneur">
<div class="graphe-scene" data-graphe>
  <div class="graphe-cadre" data-piece="bloc" role="group" aria-label="Commandes du graphe">
    <div class="graphe-barre">
      <div class="graphe-outils">
        <button type="button" class="g-bouton" data-zoom="-1" aria-label="Dézoomer">−</button>
        <button type="button" class="g-bouton" data-zoom="1" aria-label="Zoomer">+</button>
        <button type="button" class="g-bouton" data-recentrer>recentrer</button>
        <button type="button" class="g-bouton g-bascule" data-competences aria-pressed="false"><span class="g-case" aria-hidden="true"></span>compétences</button>
      </div>
      <p class="graphe-legende" aria-hidden="true"><span>◉ hub</span><span>● réalisation</span><span>○ tp</span><span class="lg-comp">◇ compétence</span></p>
    </div>
    <p class="graphe-aide" aria-hidden="true"><span class="aide-souris">glisser : déplacer · molette : zoomer · clic : lire</span><span class="aide-doigt">pincer : zoomer · toucher : lire</span></p>
    <div class="graphe-bulle" aria-hidden="true" hidden></div>
  </div>
  {index_notes()}
  <section class="panneau" id="panneau" aria-label="Note ouverte" hidden>
    <div class="panneau-barre">
      <button type="button" class="panneau-fermer" data-fermer aria-label="Fermer la note et revenir au graphe"><span class="pf-graphe" aria-hidden="true">← graphe</span><span class="pf-x" aria-hidden="true">×</span></button>
      <a class="panneau-seule" href="realisations.html">ouvrir la page seule <span aria-hidden="true">↗</span></a>
    </div>
    <div class="panneau-note" data-panneau-note></div>
  </section>
</div>
</div>
</section>
<script type="application/json" id="graphe-donnees">{donnees_graphe()}</script>"""
    notes = "\n".join(note_panneau(i, r) for i, r in enumerate(R))
    corps = f'<div class="graphe-ecran">\n{entete}\n{graphe}\n</div>\n{notes}'
    # graphe-js : posée avant le premier affichage (pas de saut de mise en page) ; graphe.js la retire s'il ne peut pas démarrer
    extra = ('\n<script>document.documentElement.classList.add("graphe-js");</script>'
             '\n<link rel="stylesheet" href="assets/graphe.css">'
             '\n<script src="assets/graphe.js" defer></script>')
    return page("realisations.html", "Réalisations", corps, "réalisations", tete_extra=extra)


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


def textes_rubriques(r, seule=True):
    """Le contenu des 9 rubriques d'une réalisation (clé → HTML), pour ses deux lectures :
    - seule=True  : sa page realisations/<slug>.html (liens en « ../ », pièces de l'essaim) ;
    - seule=False : le panneau de realisations.html (liens depuis la racine, aucune pièce :
      le panneau s'affiche d'un coup). Le texte est le même, mot pour mot."""
    piece = (lambda t: f' data-piece="{t}"') if seule else (lambda t: "")
    texte = pieces if seule else (lambda t: t.replace('href="../', 'href="'))
    # rubriques 01 à 06 : les textes de la réalisation
    textes = {k: texte(r[k]) for k, _ in RUBRIQUES}
    figure = FIGURES.get(r["slug"], "")
    textes["contexte"] += figure if seule else figure.replace(' data-piece="figure"', "")
    # 07 : compétences mobilisées (un <div> par couple compétence + justification : une pièce chacun)
    textes["competences"] = '<dl class="mobilisees">' + "".join(
        f'<div{piece("rang")}><dt>{COMP[c]}</dt><dd>{esc(r["competences"][c])}</dd></div>' for c in r["comps"]) + "</dl>"
    # 08 : preuves (liens vers leur page mise en forme, ../preuves/<nom>.html), une pièce par preuve
    pv = ""
    for f, nom, niv, d in r["preuves"]:
        if f and f.startswith(".."):
            href = f if seule else f[3:]
        elif f:
            href = ("../" if seule else "") + f"preuves/{page_de_preuve(f)}"
        lien = f'<a class="preuve-nom" href="{href}">{nom}</a>' if f else f'<span class="preuve-nom">{nom}</span>'
        pv += f'<li{piece("rang")}>{lien}<span class="preuve-niveau">niveau {niv}</span><p>{d}</p></li>'
    textes["preuves"] = (f'<ul class="preuves">{pv}</ul>'
                         f'<p class="meta"{piece("texte")}>Niveaux : 1 capture · 2 production · 3 production annotée · 4 trace datée.</p>')
    # 09 : bilan
    textes["bilan"] = texte(r["bilan"])
    return textes


def page_realisation(i, r):
    textes = textes_rubriques(r)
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


def sujets_json():
    """Les sujets, pour le radar de l'accueil (fichier JSON écrit à la demande, jamais dans le site)."""
    return [{"nom_court": s["court"], "statut": STATUT[s["statut"]][1], "axe": s["axe"], "phrase": s["phrase"],
             "source": s["sources"][0][1] if s["sources"] else None} for s in SUJETS_VEILLE]


def insecables(t):
    """Espaces insécables du français (avant ; : ! ? », après «) dans le texte de la page Veille."""
    for a, b in ((" :", " :"), (" ;", " ;"), (" !", " !"), (" ?", " ?"), (" »", " »"), ("« ", "« ")):
        t = t.replace(a, b)
    return t


def page_veille():
    """La page Veille : les 5 axes (leur question, puis une fiche par sujet), les sources et la
    synthèse, ces deux dernières sur toute la largeur (grille de colonnes). Pas de radar ici : on
    arrive depuis celui de l'accueil. Styles propres : assets/veille.css."""
    compte = {st: sum(1 for s in SUJETS_VEILLE if s["statut"] == st) for st in ORDRE_STATUT}
    pluriel = lambda n, mot: f"{n} {mot}" + ("s" if n > 1 and mot == "adopté" else "")
    stats = " · ".join([pluriel(compte[st], STATUT[st][0]) for st in ORDRE_STATUT if compte[st]] + ["mise à jour le 16/12/26"])
    intro = f"""<p class="paragraphe veille-intro" data-piece="texte">Je m'informe principalement sur X et Reddit. Je suis solo founder : j'applique peu de ce que je vois. J'analyse ce que les gens disent et font, puis je décide si ça vaut la peine de tester. Je ne garde que ce qui est efficient.</p>
    <p class="meta veille-compte" data-piece="texte">{stats}</p>"""

    # 01 · les axes : la question, puis une fiche par sujet (adoptés d'abord, écartés à la fin)
    def fiche(s):
        statut, _, glyphe = STATUT[s["statut"]]
        qui = f'<span class="sujet-qui"><span class="sr">, </span>{esc(s["qui"])}</span>' if s["qui"] else ""
        meta = (f'<span class="sujet-date">{s["date"]}</span>' if s["date"] else "") + "".join(
            f'<a href="{u}">{esc(nom)}<span class="sujet-ext" aria-hidden="true"> ↗</span></a>' for nom, u in s["sources"])
        meta = f'\n        <p class="sujet-meta">{meta}</p>' if meta else ""
        return f"""
      <li class="sujet s-{s["statut"]}" id="sujet-{s["cle"]}" data-piece="rang">
        <h4 class="sujet-nom">{esc(s["nom"])}{qui}</h4>
        <p class="sujet-statut"><span aria-hidden="true">{glyphe}</span> {statut}</p>
        <p class="sujet-texte">{s["texte"]}</p>{meta}
      </li>"""
    axes = ""
    for ax in AXES_VEILLE:
        siens = sorted((s for s in SUJETS_VEILLE if s["axe"] == ax["num"]), key=lambda s: ORDRE_STATUT.index(s["statut"]))
        n = ax["num"]
        intro_axe = f'\n      <p class="axe-intro" data-piece="texte">{ax["intro"]}</p>' if ax["intro"] else ""
        axes += f"""
  <article class="axe" id="axe-{n:02d}" data-section="01 {ax["court"]}" aria-labelledby="t-axe-{n:02d}">
    <header class="axe-tete">
      <p class="axe-num" data-piece="texte" aria-hidden="true">axe {n:02d} · {len(siens)} sujet{"s" if len(siens) > 1 else ""}</p>
      <h3 id="t-axe-{n:02d}" data-piece="titre">{esc(ax["nom"])}</h3>
      <p class="axe-critere" data-piece="texte"><span class="axe-etiquette">critère</span> {ax["critere"]}</p>{intro_axe}
    </header>
    <ul class="sujets">{"".join(fiche(s) for s in siens)}
    </ul>
  </article>"""
    axes = f"""<p class="sous-titre" data-piece="texte">Pour chaque axe : la question que je me pose, puis les sujets, du plus utilisé au plus lointain.</p>
<div class="axes">{axes}
</div>"""

    # 02 · sources et outils : trois colonnes (où je lis, pour vérifier, la méthode)
    sources = """<div class="colonnes">
      <section class="colonne" aria-labelledby="t-src-lire">
        <h3 class="colonne-titre" id="t-src-lire" data-piece="texte">où je lis</h3>
        <ul class="colonne-liste">
          <li data-piece="texte"><strong>X</strong> et <strong>Reddit</strong> : mes sources principales. J'y regarde ce que les gens disent et font avant de décider si un outil vaut la peine d'être testé.</li>
          <li data-piece="texte"><strong>Reels TikTok et Instagram</strong>, pour la passion : « comme tout le monde, je scrolle, mais c'est ça que je regarde ».</li>
          <li data-piece="texte"><strong>Un agent autonome</strong>, mais pour ma veille marketing (idées de contenu), pas pour la veille technique.</li>
        </ul>
      </section>
      <section class="colonne" aria-labelledby="t-src-verifier">
        <h3 class="colonne-titre" id="t-src-verifier" data-piece="texte">pour vérifier : sources officielles</h3>
        <ul class="colonne-liste">
          <li data-piece="texte"><strong>ANSSI</strong> : <a href="https://messervices.cyber.gouv.fr/documents-guides/transition_post_quantique_ssh_v2.pdf">fiche « Transition post-quantique de SSHv2 »</a> (02/02/26).</li>
          <li data-piece="texte"><strong>OWASP</strong> : <a href="https://genai.owasp.org/llmrisk/llm01-prompt-injection/">LLM01:2025, l'injection de prompt</a>.</li>
          <li data-piece="texte"><strong>Commission européenne</strong> : <a href="https://digital-strategy.ec.europa.eu/fr/policies/regulatory-framework-ai">le cadre réglementaire de l'IA</a>, pour l'AI Act.</li>
          <li data-piece="texte"><strong>Les annonces des éditeurs</strong> (Anthropic, OpenAI, TypeSafe AI), liées dans chaque fiche.</li>
        </ul>
      </section>
      <section class="colonne" aria-labelledby="t-src-methode">
        <h3 class="colonne-titre" id="t-src-methode" data-piece="texte">ma méthode</h3>
        <ol class="methode">
          <li data-piece="texte">collecter</li>
          <li data-piece="texte">vérifier dans une seconde source</li>
          <li data-piece="texte">résumer avec mes mots</li>
          <li data-piece="texte">décider ce que ça change pour mes projets</li>
        </ol>
      </section>
    </div>"""

    # 03 · synthèse : trois colonnes ; la première porte la répartition des statuts (1 case = 1 sujet)
    largeur = max(len(STATUT[st][1]) for st in ORDRE_STATUT) + 2
    barres = "\n".join(f'{STATUT[st][1]:<{largeur}}' + (f'<b>{"█" * compte[st]}</b>' if st == "adopte" else f'<i>{"█" * compte[st]}</i>' if st == "tester" else "█" * compte[st])
                       + " " * (max(compte.values()) - compte[st] + 2) + f"{compte[st]}" for st in ORDRE_STATUT)
    aria = f"Statuts des {len(SUJETS_VEILLE)} sujets : " + ", ".join(f"{pluriel(compte[st], STATUT[st][0])}" for st in ORDRE_STATUT) + ". Un caractère représente un sujet."
    figure = f"""<figure class="figure statuts" data-figure data-piece="figure" data-grille="non" data-cases="separees" data-ecrivains="1">
<pre role="img" aria-label="{esc(aria)}">{barres}</pre>
<figcaption><span>fig. 01</span> les {len(SUJETS_VEILLE)} sujets par statut · 1 case = 1 sujet</figcaption>
</figure>"""
    synthese = f"""<p class="meta synthese-date" data-piece="texte">Synthèse au 16/12/26</p>
    <div class="colonnes">
      <section class="colonne" aria-labelledby="t-syn-chiffres">
        <h3 class="colonne-titre" id="t-syn-chiffres" data-piece="texte">en chiffres</h3>
        {figure}
        <p data-piece="texte">Ma veille est large, mais j'applique peu : sur {len(SUJETS_VEILLE)} sujets, {compte["adopte"]} sont adoptés dans mes projets, {compte["tester"]} sont à tester, {compte["suivre"]} sont suivis de loin et {compte["ecarte"]} est écarté pour l'instant. Je ne garde que ce qui est efficient.</p>
      </section>
      <section class="colonne" aria-labelledby="t-syn-retiens">
        <h3 class="colonne-titre" id="t-syn-retiens" data-piece="texte">ce que j'en retiens</h3>
        <p data-piece="texte">La sécurité des applis d'IA se joue à deux niveaux. Côté modèle, filtrer ce qui entre (garde, juge) est indispensable, et un juge spécialisé fait mieux que des règles écrites à la main. Côté serveur, la menace post-quantique concerne l'échange de clés : c'est une configuration à changer dès maintenant, pas un problème lointain.</p>
      </section>
      <section class="colonne" aria-labelledby="t-syn-ensuite">
        <h3 class="colonne-titre" id="t-syn-ensuite" data-piece="texte">ce que ça a changé, ce qui reste à faire</h3>
        <p data-piece="texte">Ce que cette veille a changé : le juge Jev, adopté dans l'<a href="realisations/ap2-assistant-garde-anti-injection.html">AP 2</a>. Ce qu'elle va changer : l'échange de clés SSH du VPS de la <a href="realisations/weecloz-mise-en-production.html">mise en production de Weecloz</a>, à tester.</p>
        <p data-piece="texte">À améliorer : garder une trace datée de mes tests (date, outil, résultat).</p>
      </section>
    </div>"""
    corps = tete('<a href="index.html">accueil</a> / veille', "Veille technologique", "veille", intro)
    corps += "\n" + section("axes", 1, 3, "axes", f"{len(SUJETS_VEILLE)} sujets, {len(AXES_VEILLE)} axes", axes)
    corps += "\n" + section("sources", 2, 3, "sources et outils", "Sources et outils", sources)
    corps += "\n" + section("synthese", 3, 3, "synthèse", "Synthèse", synthese)
    desc = "Veille technologique de Zeïlani Halilou, BTS SIO SLAM : nouveaux modèles d'IA, cybersécurité, méthodes et outils, politique et économie de l'IA, passion."
    return page("veille.html", "Veille technologique", insecables(corps), "veille", desc=desc,
                tete_extra='\n<link rel="stylesheet" href="assets/veille.css">')


# --------------------------------------------------------------------------- Les preuves (preuves/*.html)
# Chaque fichier brut de preuves/ devient une page lisible : en-tête construit par l'essaim (titre,
# réalisation, période, niveau, ce que la preuve montre), puis le contenu mis en forme selon son type,
# affiché tout de suite (aucune pièce : des centaines de lignes ne doivent pas attendre les agents).
# Le texte vient du fichier, lu à chaque génération ; une ligne qu'on ne sait pas lire arrête la
# génération (rien n'est perdu en silence). Styles : assets/preuve.css.
NIVEAUX = {1: "capture", 2: "production", 3: "production annotée", 4: "trace datée"}
# Une preuve citée par deux réalisations : celle qui l'a produite passe en premier (fil d'Ariane)
PREUVE_DE = {"ap2-rapport-attaques.txt": "ap2-assistant-garde-anti-injection"}
JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]


def page_de_preuve(fichier):
    """preuves/<nom>.txt → <nom>.html (le nom de la page mise en forme, dans le même dossier)."""
    return fichier.rsplit(".", 1)[0] + ".html"


def preuves_du_site():
    """{fichier: [(réalisation, nom, niveau, description), …]} pour chaque fichier de preuves/ cité."""
    citees = {}
    for r in R:
        for f, nom, niv, d in r["preuves"]:
            if f and not f.startswith(".."):
                citees.setdefault(f, []).append((r, nom, niv, d))
    for f, liste in citees.items():
        if f in PREUVE_DE:
            liste.sort(key=lambda x: x[0]["slug"] != PREUVE_DE[f])
    return citees


def en_ligne(t):
    """Mise en forme d'une ligne de texte brut : échappée, puis `code` et **gras** (comme en markdown)."""
    t = esc(t)
    t = re.sub(r"`([^`]+)`", r"<code>\1</code>", t)
    return re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", t)


def git_vers_html(texte):
    """Historique Git (« JJ/MM/AA HH:MM  message », une ligne par commit) : résumé, index des jours,
    puis un bloc par jour (du plus récent au plus ancien), heure et message. La partie du message
    avant « : » (le lot, le sujet) est mise en évidence. Deux lignes identiques (même date, même
    message) sont montrées une fois, marquées « × 2 » ; le total compte toutes les lignes."""
    entetes, commits = [], []
    for ligne in texte.splitlines():
        m = re.match(r"(\d\d)/(\d\d)/(\d\d) (\d\d):(\d\d)  (.+)$", ligne)
        if ligne.startswith("#"):
            entetes.append(ligne.lstrip("#").strip())
        elif m:
            j, mo, a, h, mi, msg = m.groups()
            commits.append((datetime.datetime(2000 + int(a), int(mo), int(j), int(h), int(mi)), msg.strip()))
        elif ligne.strip():
            raise ValueError(f"historique Git : ligne illisible {ligne!r}")
    jours = {}
    for quand, msg in sorted(commits, key=lambda c: c[0], reverse=True):
        lignes = jours.setdefault(quand.date(), [])
        if lignes and lignes[-1][0] == quand and lignes[-1][1] == msg:
            lignes[-1][2] += 1
        else:
            lignes.append([quand, msg, 1])
    total = lambda lignes: sum(x[2] for x in lignes)
    date_fr = lambda d: d.strftime("%d/%m/%y")
    premier, dernier = min(c[0] for c in commits), max(c[0] for c in commits)
    export = "".join(f'<p class="pv-export">{en_ligne(e)}</p>' for e in entetes)
    resume = (f'<p class="pv-resume"><strong>{len(commits)} commit{"s" if len(commits) > 1 else ""}</strong> · '
              f'du {date_fr(premier)} au {date_fr(dernier)} · {len(jours)} jour{"s" if len(jours) > 1 else ""} avec des commits</p>')
    index = "".join(f'<li><a href="#j-{d.isoformat()}"><span class="pv-ix-date">{date_fr(d)}</span>'
                    f'<span class="pv-ix-barre" aria-hidden="true">{"▮" * total(l)}</span><span class="pv-ix-n">{total(l)}</span></a></li>'
                    for d, l in jours.items())
    blocs = ""
    for d, lignes in jours.items():
        n = total(lignes)
        items = ""
        for quand, msg, fois in lignes:
            m = re.match(r"(.{2,40}?) : (.+)$", msg)
            corps = (f'<span class="pv-portee">{esc(m.group(1))}<span class="sr"> : </span></span><span class="pv-msg">{esc(m.group(2))}</span>' if m
                     else f'<span class="pv-msg">{esc(msg)}</span>')
            double = (f' <span class="pv-double" aria-hidden="true">× {fois}</span><span class="sr"> ({fois} commits identiques dans l\'export)</span>'
                      if fois > 1 else "")
            items += f'<li><time datetime="{quand.isoformat(timespec="minutes")}">{quand.strftime("%H:%M")}</time><p>{corps}{double}</p></li>'
        blocs += f"""
<section class="pv-jour" id="j-{d.isoformat()}" aria-labelledby="t-j-{d.isoformat()}">
  <h2 class="pv-jour-titre" id="t-j-{d.isoformat()}"><span class="pv-jour-nom">{JOURS[d.weekday()]}</span> {date_fr(d)} <span class="pv-jour-n">{n} commit{"s" if n > 1 else ""}</span></h2>
  <ol class="pv-commits">{items}</ol>
</section>"""
    return f"""{resume}{export}
<nav class="pv-index" aria-label="Aller à un jour"><ol>{index}</ol></nav>{blocs}"""


def rapport_vers_html(texte):
    """Rapport en markdown (titres, paragraphes, listes, tableaux) → HTML. ✅ / ❌ deviennent ✓ / ✗ ;
    une case « a / b » reçoit une barre ASCII (1 case = 1 élément : █ compté, ░ le reste)."""
    def cellule(c):
        c = c.strip()
        m = re.fullmatch(r"(\*\*)?(\d+) / (\d+)(\*\*)?", c)
        if m and int(m.group(3)) <= 40:
            a, b = int(m.group(2)), int(m.group(3))
            plein = "complet" if a == b else "vide" if a == 0 else ""
            barre = f'<span class="pv-barre {plein}" aria-hidden="true">{"█" * a}<span class="pv-reste">{"░" * (b - a)}</span></span>'
            return f'{barre}<span class="pv-ratio">{en_ligne(c)}</span>'
        return en_ligne(c)
    sortie, lignes, i = [], texte.splitlines(), 0
    while i < len(lignes):
        l = lignes[i]
        if not l.strip():
            i += 1
        elif l.startswith("|"):
            bloc = []
            while i < len(lignes) and lignes[i].startswith("|"):
                bloc.append([c for c in lignes[i].strip().strip("|").split("|")])
                i += 1
            entete, rangs = bloc[0], [r for r in bloc[1:] if not all(re.fullmatch(r"\s*-+\s*", c) for c in r)]
            if not rangs:
                sortie.append('<p class="pv-vide">Tableau vide : aucune ligne.</p>')
                continue
            th = "".join(f'<th scope="col">{en_ligne(c.strip())}</th>' for c in entete)
            tr = "".join("<tr>" + "".join(f"<td>{cellule(c)}</td>" for c in r) + "</tr>" for r in rangs)
            sortie.append(f'<div class="pv-table" role="region" aria-label="Tableau, défilable horizontalement" tabindex="0"><table><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>')
        elif l.startswith("- "):
            items = []
            while i < len(lignes) and lignes[i].startswith("- "):
                items.append(f"<li>{en_ligne(lignes[i][2:])}</li>")
                i += 1
            sortie.append(f'<ul class="pv-liste">{"".join(items)}</ul>')
        elif m := re.match(r"(#{1,3}) (.+)$", l):
            niveau = 2 if len(m.group(1)) == 1 else 3
            sortie.append(f'<h{niveau} class="pv-titre{niveau}">{en_ligne(m.group(2))}</h{niveau}>')
            i += 1
        else:
            sortie.append(f"<p>{en_ligne(l)}</p>")
            i += 1
    # ✅ / ❌ (titres, tableaux) : ✓ / ✗ dans la palette du site, nommés pour les lecteurs d'écran
    return ("\n".join(sortie).replace("✅", '<span class="pv-ok" aria-hidden="true">✓</span><span class="sr">réussi</span>')
            .replace("❌", '<span class="pv-ko" aria-hidden="true">✗</span><span class="sr">échoué</span>'))


def carnet_vers_html(texte):
    """Carnet d'enquête (« N - étape », « Preuve : … », « Ce que ça révèle : … ») : la frise des
    étapes, puis une section par étape. Les commandes FTP (USER, PASS, RETR…) sont en bloc de code."""
    etapes, cle = [], None
    for ligne in texte.splitlines():
        if m := re.match(r"(\d+) - (.+)$", ligne.strip()):
            etapes.append({"num": int(m.group(1)), "titre": m.group(2).strip(), "preuve": [], "revele": []})
            cle = None
        elif ligne.startswith("Preuve :"):
            cle = "preuve"; reste = ligne[len("Preuve :"):].strip()
            if reste: etapes[-1][cle].append(reste)
        elif ligne.startswith("Ce que ça révèle :"):
            cle = "revele"; reste = ligne[len("Ce que ça révèle :"):].strip()
            if reste: etapes[-1][cle].append(reste)
        elif ligne.strip():
            if not etapes or not cle:
                raise ValueError(f"carnet : ligne hors d'une étape {ligne!r}")
            etapes[-1][cle].append(ligne.strip())
    def bloc(lignes):
        html_, cmd = [], []
        for l in lignes + [""]:
            if re.fullmatch(r"[A-Z]{3,4} \S.*", l):
                cmd.append(esc(l)); continue
            if cmd:
                html_.append(f'<pre class="pv-cmd"><code>{chr(10).join(cmd)}</code></pre>'); cmd = []
            if l:
                html_.append(f"<p>{esc(l)}</p>")
        return "".join(html_)
    frise = "".join(f'<li><a href="#etape-{e["num"]}"><span class="pv-frise-n">{e["num"]:02d}</span> {esc(e["titre"].lower())}</a></li>' for e in etapes)
    sections = "".join(f"""
<section class="pv-etape" id="etape-{e["num"]}" aria-labelledby="t-etape-{e["num"]}">
  <h2 class="pv-etape-titre" id="t-etape-{e["num"]}"><span class="pv-etape-n">{e["num"]:02d}</span> {esc(e["titre"])}</h2>
  <dl class="pv-etape-dl">
    <div><dt>preuve</dt><dd>{bloc(e["preuve"])}</dd></div>
    <div class="pv-revele"><dt>ce que ça révèle</dt><dd>{bloc(e["revele"])}</dd></div>
  </dl>
</section>""" for e in etapes)
    return f'<nav class="pv-frise" aria-label="Les {len(etapes)} étapes de l\'attaque"><ol>{frise}</ol></nav>{sections}'


def incidents_vers_html(texte, liens):
    """Commits de correction (« --- JJ/MM/AA HH:MM » puis le message complet) : un bloc par commit,
    la date, la 1re ligne en évidence, le détail dessous (listes « - composant : … » et paragraphes).
    Un incident raconté dans une réalisation (« Incident du JJ/MM/AA » dans ses difficultés) le dit."""
    entetes, blocs = [], []
    for ligne in texte.splitlines():
        if m := re.match(r"--- (\d\d/\d\d/\d\d) (\d\d:\d\d)$", ligne):
            blocs.append({"date": m.group(1), "heure": m.group(2), "lignes": []})
        elif ligne.startswith("#") and not blocs:
            entetes.append(ligne.lstrip("#").strip())
        elif blocs:
            blocs[-1]["lignes"].append(ligne)
        elif ligne.strip():
            raise ValueError(f"incidents : ligne illisible {ligne!r}")
    sortie = "".join(f'<p class="pv-export">{en_ligne(e)}</p>' for e in entetes)
    sortie += f'<p class="pv-resume"><strong>{len(blocs)} commits de correction</strong> · du {blocs[-1]["date"]} au {blocs[0]["date"]}</p>'
    for b in blocs:
        # paragraphes (lignes consécutives réunies), items « - … », signature Co-Authored-By
        paras, courant, signature = [], [], []
        for l in b["lignes"] + [""]:
            if l.startswith("Co-Authored-By:"):
                signature.append(l); continue
            if not l.strip() or l.startswith("- "):
                if courant: paras.append(("p", " ".join(courant))); courant = []
                if l.startswith("- "): paras.append(("li", l[2:]))
                continue
            courant.append(l.strip())
        titre, reste = paras[0][1], paras[1:]
        corps, liste = "", []
        for genre, t in reste + [("fin", "")]:
            if genre == "li":
                m = re.match(r"(.{2,30}?) : (.+)$", t)
                liste.append(f'<li><strong>{esc(m.group(1))}</strong> : {esc(m.group(2))}</li>' if m else f"<li>{esc(t)}</li>")
                continue
            if liste: corps += f'<ul class="pv-liste">{"".join(liste)}</ul>'; liste = []
            if genre == "p": corps += f"<p>{esc(t)}</p>"
        raconte = [r for r, *_ in liens if f"Incident du {b['date']}" in r.get("difficultes", "")]
        marque = "".join(f'<p class="pv-raconte"><a href="../realisations/{r["slug"]}.html#difficultes">incident raconté dans la réalisation, rubrique 05 · difficultés</a></p>' for r in raconte)
        sig = "".join(f'<p class="pv-signature">{esc(x)}</p>' for x in signature)
        jour = datetime.datetime.strptime(b["date"], "%d/%m/%y").date()
        blocs_html = f"""
<article class="pv-incident{" pv-incident-raconte" if raconte else ""}" aria-labelledby="t-inc-{jour.isoformat()}-{b["heure"].replace(":", "")}">
  <p class="pv-incident-date"><time datetime="{jour.isoformat()}T{b["heure"]}">{JOURS[jour.weekday()]} {b["date"]} · {b["heure"]}</time></p>
  <h2 class="pv-incident-titre" id="t-inc-{jour.isoformat()}-{b["heure"].replace(":", "")}">{esc(titre)}</h2>
  {corps}{marque}{sig}
</article>"""
        sortie += blocs_html
    return sortie


MOTS_PY = {"import", "def", "for", "in", "if", "else", "elif", "continue", "break", "return", "not", "and", "or", "is",
           "None", "True", "False", "while", "with", "as", "from", "class", "try", "except", "lambda", "pass"}


def code_vers_html(texte):
    """Un script Python : bloc de code aux lignes numérotées, coloration minimale faite maison
    (commentaires, chaînes, mots-clés, nombres). Le texte du code n'est pas modifié."""
    jeton = re.compile(r'(?P<com>#.*$)|(?P<str>[fbr]?"(?:\\.|[^"\\])*"|[fbr]?\'(?:\\.|[^\'\\])*\')|(?P<mot>\b[A-Za-z_]\w*\b)|(?P<num>\b\d+\b)')
    def colorer(ligne):
        out, pos = [], 0
        for m in jeton.finditer(ligne):
            out.append(esc(ligne[pos:m.start()]))
            t = esc(m.group())
            if m.lastgroup == "com": out.append(f'<span class="c-com">{t}</span>')
            elif m.lastgroup == "str": out.append(f'<span class="c-str">{t}</span>')
            elif m.lastgroup == "num": out.append(f'<span class="c-num">{t}</span>')
            elif m.group() in MOTS_PY: out.append(f'<span class="c-mot">{t}</span>')
            else: out.append(t)
            pos = m.end()
        out.append(esc(ligne[pos:]))
        return "".join(out)
    lignes = texte.rstrip("\n").split("\n")
    larg = len(str(len(lignes)))
    corps = "\n".join(f'<span class="pv-l"><span class="pv-ln" aria-hidden="true">{n:0{larg}d}</span>{colorer(l)}</span>' for n, l in enumerate(lignes, 1))
    return (f'<p class="pv-resume"><strong>{len(lignes)} lignes</strong> · Python 3</p>'
            f'<div class="pv-code-boite" role="region" aria-label="Code source, défilable horizontalement" tabindex="0"><pre class="pv-code"><code>{corps}</code></pre></div>')


# Texte alternatif de chaque capture (ce qu'on y voit, pour les lecteurs d'écran)
ALT_CAPTURE = {"linkedin-statistiques-90-jours.webp":
    "Capture des statistiques LinkedIn de Zeïlani Halilou, période de 90 jours : 174 802 impressions, "
    "en hausse de 5 115 % par rapport aux 90 jours précédents. La courbe cumulée, du 18 septembre au "
    "16 décembre 2026, reste presque plate jusqu'à fin octobre, monte début novembre, fait un grand saut "
    "vers la mi-novembre, puis continue de monter jusqu'à environ 175 000."}


def image_vers_html(fichier, nom, desc):
    """Une capture d'écran : l'image elle-même, à sa taille, avec son texte alternatif."""
    from PIL import Image
    l, h = Image.open(SORTIE / "preuves" / fichier).size
    return (f'<figure class="pv-capture"><img src="{fichier}" width="{l}" height="{h}" alt="{esc(ALT_CAPTURE[fichier])}" '
            f'loading="lazy" decoding="async"><figcaption>{desc}</figcaption></figure>')


def page_preuve(fichier, liens):
    """La page lisible d'un fichier de preuves/ : en-tête (construit par l'essaim), puis le contenu."""
    r, nom, niv, desc = liens[0]
    image = fichier.endswith((".webp", ".png", ".jpg"))
    brut = "" if image else (SORTIE / "preuves" / fichier).read_text(encoding="utf-8")
    if image:
        contenu, quoi = image_vers_html(fichier, nom, desc), "capture"
    elif fichier.endswith("historique-git.txt"):
        contenu, quoi = git_vers_html(brut), "commits"
    elif "rapport" in fichier:
        contenu, quoi = rapport_vers_html(brut), "rapport"
    elif fichier.startswith("carnet"):
        contenu, quoi = carnet_vers_html(brut), "carnet"
    elif "incidents" in fichier:
        contenu, quoi = incidents_vers_html(brut, liens), "incidents"
    elif fichier.endswith(".py"):
        contenu, quoi = code_vers_html(brut), "code"
    else:
        raise ValueError(f"preuve de type inconnu : {fichier}")
    lien_r = lambda x: f'<a href="../realisations.html#{x["slug"]}">{esc(x["titre"])}</a>'
    autres = "".join(f'<div><dt>aussi citée dans</dt><dd>{lien_r(x)}</dd></div>' for x, *_ in liens[1:])
    # le script fourni avec le TP : la phrase de la réalisation qui le dit
    fourni = ""
    if fichier.endswith(".py"):
        m = re.search(r"(Le script [^<]*fourni avec le TP[^<]*?\.)", r["role"])
        fourni = f'<p class="pv-fourni" data-piece="texte">{m.group(1)}</p>' if m else ""
    suite = f"""<dl class="pv-props" data-piece="liste">
      <div><dt>réalisation</dt><dd>{lien_r(r)}</dd></div>
      <div><dt>période</dt><dd>{r["periode"]}</dd></div>
      <div><dt>niveau</dt><dd>{niv} · {NIVEAUX[niv]}</dd></div>
      <div><dt>ce qu'elle prouve</dt><dd>{desc}</dd></div>{autres}
    </dl>{fourni}
    <p class="pv-brut" data-piece="texte"><a href="{fichier}" download>{"image d'origine" if image else "fichier brut"} <span aria-hidden="true">↓</span></a> <span class="pv-brut-nom">{fichier}</span></p>"""
    fil = (f'<a href="../index.html">accueil</a> / <a href="../realisations.html">réalisations</a> / '
           f'<a href="../realisations.html#{r["slug"]}">{NOM_COURT[r["slug"]]}</a> / preuve')
    corps = tete(fil, esc(nom), "preuve", suite, "titre-page titre-long")
    corps += f"""
<div class="conteneur pv-corps pv-type-{quoi}" data-section="01 {quoi}">
{contenu}
</div>"""
    return page(f"preuves/{page_de_preuve(fichier)}", nom, corps, "preuve", desc=re.sub(r"<[^>]+>", "", desc),
                tete_extra='\n<link rel="stylesheet" href="../assets/preuve.css">')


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
    for f, liens in preuves_du_site().items():
        pages[f"preuves/{page_de_preuve(f)}"] = page_preuve(f, liens)
    for nom, contenu in pages.items():
        (SORTIE / nom).write_text(contenu, encoding="utf-8")
    print("ok :", len(pages), "pages écrites dans", SORTIE, "(index.html n'est pas touché)")
