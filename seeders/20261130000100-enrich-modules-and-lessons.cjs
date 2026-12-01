'use strict'

const { randomUUID } = require('node:crypto')

const ENRICHED_CATALOG = [
  {
    courseTitle: 'Introduction à Node.js & Express',
    modules: [
      {
        title: "Module 1 : Prise en main de l'environnement Node.js",
        description:
          'Comprendre l’écosystème Node.js, la configuration ESM/TypeScript, npm et le modèle d’exécution asynchrone non bloquant.',
        lessons: [
          {
            title: 'Installation et configuration du runtime Node.js',
            content:
              'Objectif : préparer un socle Node.js moderne et reproductible.\n\n' +
              '1. Choisir une version LTS (Node.js 22+) avec nvm ou fnm afin d’éviter les écarts entre postes.\n' +
              '2. Initialiser package.json avec "type": "module" pour utiliser les imports ES natifs (import/export) et configurer TypeScript avec moduleResolution: "NodeNext".\n' +
              '3. Séparer la configuration sensible (.env) du code source et valider chaque variable au démarrage (PORT, DATABASE_URL, JWT_SECRET).\n\n' +
              'Mise en pratique : créez un script de démarrage qui vérifie la version de Node et affiche un message structuré dès que le serveur écoute.',
          },
          {
            title: "L'Event Loop et la gestion de l'asynchronisme",
            content:
              'Objectif : comprendre pourquoi Node.js reste réactif sous forte charge.\n\n' +
              '1. Pile d’appels et file d’événements : les opérations I/O (réseau, fichiers, base de données) sont déléguées au système pendant que le thread principal traite d’autres requêtes.\n' +
              '2. Microtâches vs macrotâches : les promesses (Promise.then / async-await) s’exécutent avant les timers (setTimeout).\n' +
              '3. Bonnes pratiques : ne jamais bloquer la boucle avec des boucles synchrones lourdes ou fs.readFileSync dans une route HTTP ; utiliser Promise.all pour paralléliser des appels indépendants.',
          },
        ],
      },
      {
        title: 'Module 2 : Créer une API REST avec Express',
        description:
          'Concevoir une architecture modulaire : routeurs, middlewares de sécurité, validation Zod et gestion centralisée des erreurs.',
        lessons: [
          {
            title: "Structure d'un projet Express et chaînage des middlewares",
            content:
              'Objectif : organiser un backend maintenable par domaine métier.\n\n' +
              '1. Chaîne de middlewares : Helmet (en-têtes HTTP), CORS contrôlé, express.json() avec limite de taille, journalisation HTTP (Pino) puis routeurs métier.\n' +
              '2. Séparation des responsabilités : Route -> Contrôleur (lecture req / réponse res) -> Service (règles métier) -> Repository (accès base de données).\n' +
              '3. Gestionnaire d’erreurs global : capturer les erreurs typées (400, 401, 403, 404, 409) dans un middleware final unique afin de garantir un format JSON homogène.',
          },
          {
            title: 'Validation déclarative des requêtes avec Zod',
            content:
              'Objectif : rejeter toute donnée invalide avant qu’elle n’atteigne la logique métier.\n\n' +
              '1. Déclarer des schémas Zod distincts pour req.body, req.params (ex. UUID) et req.query (pagination).\n' +
              '2. Normaliser les entrées dès la validation : .trim(), .toLowerCase() sur les emails, bornes min/max sur les chaînes.\n' +
              '3. Transformer les erreurs Zod en réponses 400 lisibles indiquant précisément le champ concerné et la règle non respectée.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Sécurité Web & Authentification JWT',
    modules: [
      {
        title: 'Module 1 : Cryptographie et Gestion des Mots de Passe',
        description:
          'Protéger les identifiants utilisateurs avec un hachage adaptatif, un salage unique et des limites anti-force brute.',
        lessons: [
          {
            title: 'Principes du hachage à sens unique et algorithme bcrypt',
            content:
              'Objectif : comprendre pourquoi un mot de passe ne doit jamais être chiffré mais haché.\n\n' +
              '1. Chiffrement vs hachage : le chiffrement est réversible avec une clé ; le hachage est à sens unique.\n' +
              '2. Sel aléatoire : bcrypt génère un sel unique par mot de passe pour neutraliser les tables arc-en-ciel (rainbow tables).\n' +
              '3. Facteur de coût (cost factor) : un coût de 10 à 12 ralentit volontairement chaque tentative d’attaque hors ligne sans pénaliser l’utilisateur légitime.',
          },
          {
            title: 'Stockage sécurisé et mitigation des failles d’injection',
            content:
              'Objectif : défendre le point d’entrée de l’authentification.\n\n' +
              '1. Politique de mot de passe : exiger au moins 8 caractères combinant majuscules, minuscules et chiffres, et borner à 72 octets pour bcrypt.\n' +
              '2. Limitation de débit (Rate Limiting) : bloquer temporairement les rafales de tentatives sur /login et /forgot-password.\n' +
              '3. Messages neutres : ne jamais révéler si une adresse email existe lors d’une erreur de connexion ou d’une demande de réinitialisation.',
          },
        ],
      },
      {
        title: 'Module 2 : Authentification par Tokens JWT & Refresh Tokens',
        description:
          'Concevoir un cycle de session robuste avec access tokens courts et rotation sécurisée des refresh tokens.',
        lessons: [
          {
            title: 'Structure d’un token JWT : Header, Payload et Signature',
            content:
              'Objectif : maîtriser le fonctionnement interne d’un JSON Web Token.\n\n' +
              '1. Trois segments encodés en Base64URL : Header (algorithme), Payload (claims sub, role, jti, exp) et Signature cryptographique.\n' +
              '2. Le JWT est signé, pas chiffré : ne jamais placer de secret ou de mot de passe dans le payload.\n' +
              '3. Durée de vie courte : limiter l’access token à 10-15 minutes pour réduire l’impact en cas de fuite.',
          },
          {
            title: 'Rotation des Refresh Tokens et révocation de session',
            content:
              'Objectif : permettre de rester connecté sans sacrifier la sécurité.\n\n' +
              '1. Stocker uniquement le hash (SHA-256) du refresh token en base de données, associé à la session.\n' +
              '2. Rotation à chaque rafraîchissement : l’ancien refresh token est immédiatement révoqué et remplacé par un nouveau.\n' +
              '3. Détection de réutilisation : si un token déjà révoqué est présenté à nouveau, invalider toute la famille de session par précaution.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Bases de Données Relationnelles avec Sequelize & MySQL',
    modules: [
      {
        title: 'Module 1 : Modélisation et Migrations avec Sequelize',
        description:
          'Définir des modèles typés, écrire des migrations versionnées et garantir l’intégrité référentielle.',
        lessons: [
          {
            title: 'Définir des modèles TypeScript et des contraintes SQL',
            content:
              'Objectif : faire correspondre les entités métier aux tables MySQL sans ambiguïté.\n\n' +
              '1. Utiliser des UUID comme clés primaires et activer underscored: true pour mapper camelCase (TypeScript) vers snake_case (SQL).\n' +
              '2. Poser les contraintes directement en base : NOT NULL, ENUM, index uniques (ex. unique(user_id, course_id) sur les inscriptions).\n' +
              '3. Exposer des méthodes toSafeJSON() sur les modèles pour ne jamais renvoyer de champs internes ou sensibles.',
          },
          {
            title: 'Écrire des migrations réversibles et des seeders idempotents',
            content:
              'Objectif : faire évoluer le schéma de base de données sans perte de données.\n\n' +
              '1. Chaque migration implémente up() et down() pour appliquer ou annuler proprement une modification.\n' +
              '2. Déclarer les clés étrangères avec onDelete: CASCADE ou RESTRICT selon la règle métier.\n' +
              '3. Concevoir des seeders idempotents capables d’être rejoués sans créer de doublons.',
          },
        ],
      },
      {
        title: 'Module 2 : Associations, Transactions et Optimisation',
        description:
          'Relier les tables (1:N, N:M), sécuriser les écritures critiques avec des transactions et éviter les requêtes N+1.',
        lessons: [
          {
            title: 'Associations Sequelize et prévention du problème N+1',
            content:
              'Objectif : charger les données liées efficacement en une seule requête.\n\n' +
              '1. Déclarer explicitement hasMany / belongsTo avec des alias clairs (as: "modules", as: "lessons").\n' +
              '2. Utiliser include pour récupérer un cours et son programme complet sans boucler en SQL.\n' +
              '3. Sélectionner uniquement les colonnes nécessaires (attributes) sur les listes paginées.',
          },
          {
            title: 'Transactions ACID pour les opérations critiques',
            content:
              'Objectif : garantir que les écritures multiples réussissent ensemble ou s’annulent ensemble.\n\n' +
              '1. Encapsuler les inscriptions en masse ou les créations multi-tables dans sequelize.transaction(...).\n' +
              '2. En cas d’exception, le rollback automatique évite tout état partiel incohérent en base.\n' +
              '3. Combiner transactions et contraintes d’unicité pour gérer sereinement la concurrence.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Architecture Logicielle Backend (Clean Architecture)',
    modules: [
      {
        title: 'Module 1 : Séparation en couches et inversion de dépendances',
        description:
          'Isoler le domaine métier des détails techniques (Express, Sequelize, SMTP) pour faciliter les tests.',
        lessons: [
          {
            title: 'Rôle des couches Contrôleur, Service et Repository',
            content:
              'Objectif : éviter les contrôleurs obèses et le couplage fort à l’ORM.\n\n' +
              '1. Contrôleur : extrait les données HTTP, appelle le service et formate la réponse HTTP.\n' +
              '2. Service : porte toutes les règles métier, les vérifications de droits et la logique applicative.\n' +
              '3. Repository : encapsule les requêtes SQL/Sequelize derrière une interface TypeScript.',
          },
          {
            title: 'Tester la logique métier avec des dépôts en mémoire (Fakes)',
            content:
              'Objectif : exécuter une suite de tests complète en quelques millisecondes.\n\n' +
              '1. Injecter les interfaces IUserRepository ou IEnrollmentRepository dans les constructeurs de services.\n' +
              '2. Fournir des implémentations InMemory dans src/tests/ pour tester tous les cas limites (403, 404, 409) sans base MySQL.\n' +
              '3. Réserver les tests d’intégration pour valider les requêtes réelles et les migrations.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Créer des sites web modernes avec HTML, CSS et JavaScript',
    modules: [
      {
        title: 'Structurer une page web accessible',
        description: 'Organiser le contenu avec HTML sémantique et intégrer les bases de l’accessibilité.',
        lessons: [
          {
            title: 'Les éléments HTML et la structure sémantique',
            content:
              'Objectif : donner du sens à chaque zone d’une page web.\n\n' +
              '1. Utiliser <header>, <nav>, <main>, <section>, <article> et <footer> plutôt que des <div> génériques.\n' +
              '2. Respecter une hiérarchie logique des titres (<h1> unique suivi de <h2>, <h3>).\n' +
              '3. Renseigner des attributs alt pertinents sur les images porteuses d’information et aria-hidden="true" sur les icônes décoratives.',
          },
          {
            title: 'Formulaires et accessibilité au clavier',
            content:
              'Objectif : rendre chaque formulaire utilisable sans souris et avec un lecteur d’écran.\n\n' +
              '1. Associer systématiquement chaque <label htmlFor="..."> à son champ via id.\n' +
              '2. Utiliser les bons types d’entrée (email, tel, password, search) et autocomplete.\n' +
              '3. Annoncer les erreurs avec role="alert" et conserver un contour :focus-visible bien contrasté.',
          },
        ],
      },
      {
        title: 'Mettre en forme et dynamiser une interface',
        description: 'Créer une mise en page responsive avec CSS et des interactions utiles en JavaScript.',
        lessons: [
          {
            title: 'Mise en page responsive avec Flexbox et Grid',
            content:
              'Objectif : concevoir des interfaces fluides du mobile au grand écran.\n\n' +
              '1. Flexbox excelle pour aligner des éléments sur un axe (barres d’outils, en-têtes, boutons).\n' +
              '2. CSS Grid permet de structurer des grilles à deux dimensions avec repeat(auto-fit, minmax(260px, 1fr)).\n' +
              '3. Utiliser clamp() pour des espacements et tailles typographiques proportionnels sans multiplier les media queries.',
          },
          {
            title: 'Interactions de base en JavaScript',
            content:
              'Objectif : manipuler le DOM proprement en réponse aux actions utilisateur.\n\n' +
              '1. Attacher des écouteurs avec addEventListener("submit" | "click" | "input").\n' +
              '2. Toujours appeler event.preventDefault() lors d’un envoi de formulaire géré en AJAX/fetch.\n' +
              '3. Mettre à jour les attributs ARIA (aria-expanded, aria-current) en même temps que les classes CSS.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Développer une interface avec React et TypeScript',
    modules: [
      {
        title: 'Construire ses premiers composants React',
        description: 'Découper une interface en composants et transmettre les données avec les props.',
        lessons: [
          {
            title: 'JSX, composants et props',
            content:
              'Objectif : créer des briques d’interface réutilisables et prévisibles.\n\n' +
              '1. Un composant reçoit des props en lecture seule et retourne du JSX.\n' +
              '2. Découper les pages longues en sous-composants spécialisés (carte, barre de progression, pagination).\n' +
              '3. Toujours fournir une clé stable (key={item.id}) lors du rendu de listes avec .map().',
          },
          {
            title: 'État local et interactions',
            content:
              'Objectif : gérer les formulaires et les transitions d’interface avec useState.\n\n' +
              '1. Contrôler les champs de formulaire via value et onChange.\n' +
              '2. Utiliser la forme fonctionnelle setState((prev) => ...) lorsque le nouvel état dépend de l’ancien.\n' +
              '3. Gérer explicitement les états busy/loading pour éviter les doubles soumissions.',
          },
        ],
      },
      {
        title: 'Fiabiliser une application avec TypeScript',
        description: 'Décrire les données affichées et les propriétés attendues par les composants.',
        lessons: [
          {
            title: 'Types des props et des événements',
            content:
              'Objectif : détecter les erreurs de contrat dès la compilation.\n\n' +
              '1. Définir des interfaces claires pour les props et les modèles API (User, Course, Enrollment).\n' +
              '2. Typer les gestionnaires d’événements avec FormEvent<HTMLFormElement> et ChangeEvent<HTMLInputElement>.\n' +
              '3. Utiliser des unions littérales (type UserRole = "learner" | "teacher" | "admin") pour sécuriser les aiguillages.',
          },
          {
            title: 'Afficher des données provenant d’une API',
            content:
              'Objectif : orchestrer chargement, succès et erreur proprement dans useEffect.\n\n' +
              '1. Utiliser un drapeau alive / AbortController dans la fonction de nettoyage de useEffect pour éviter les mises à jour après démontage.\n' +
              '2. Afficher un état de chargement lisible, un état vide explicite et un message d’erreur actionnable.\n' +
              '3. Centraliser les appels HTTP dans un service dédié gérant l’en-tête Authorization et le rafraîchissement de session.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Git et GitHub pour travailler en équipe',
    modules: [
      {
        title: 'Suivre les changements avec Git',
        description: 'Créer un historique clair et retrouver les versions importantes de son projet.',
        lessons: [
          {
            title: 'Dépôt, commit et historique',
            content:
              'Objectif : bâtir un historique propre et exploitable.\n\n' +
              '1. Vérifier les fichiers modifiés avec git status et git diff avant de préparer l’index (git add).\n' +
              '2. Rédiger des messages de commit courts à l’impératif décrivant le pourquoi du changement.\n' +
              '3. Utiliser .gitignore pour exclure node_modules, dist et les fichiers .env.',
          },
          {
            title: 'Branches et résolution de conflits',
            content:
              'Objectif : développer de nouvelles fonctionnalités sans casser la branche principale.\n\n' +
              '1. Créer une branche dédiée par fonctionnalité ou correctif (git switch -c feat/...).\n' +
              '2. Lors d’un conflit de fusion, inspecter les marqueurs <<<<<<<, ======= et >>>>>>>, conserver le comportement voulu puis valider.\n' +
              '3. Relancer les tests après chaque résolution de conflit.',
          },
        ],
      },
      {
        title: 'Collaborer sur GitHub',
        description: 'Partager un dépôt et faire relire des changements avant leur intégration.',
        lessons: [
          {
            title: 'Dépôts distants et synchronisation',
            content:
              'Objectif : travailler efficacement entre le dépôt local et GitHub.\n\n' +
              '1. Récupérer les nouveautés de l’équipe avec git fetch / git pull --rebase.\n' +
              '2. Pousser sa branche de travail avec git push -u origin ma-branche.\n' +
              '3. Ne jamais réécrire l’historique d’une branche partagée sans coordination.',
          },
          {
            title: 'Pull requests et revue de code',
            content:
              'Objectif : sécuriser la qualité du code avant la fusion dans main.\n\n' +
              '1. Ouvrir une Pull Request ciblée avec un résumé clair et les vérifications effectuées.\n' +
              '2. Relire le diff ligne par ligne pour vérifier la lisibilité, les cas limites et les tests.\n' +
              '3. Fusionner uniquement lorsque les retours sont traités et que la CI est au vert.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Mathématiques pour la programmation',
    modules: [
      {
        title: 'Raisonner comme un programmeur',
        description: 'Traduire un problème concret en étapes logiques, expressions et structures simples.',
        lessons: [
          {
            title: 'Variables et expressions',
            content:
              'Objectif : manipuler des valeurs, des conditions booléennes et des opérations avec précision.\n\n' +
              '1. Comprendre la différence entre affectation (=) et comparaison stricte (===).\n' +
              '2. Combiner des conditions avec && (ET), || (OU) et ! (NON) en respectant la priorité des opérateurs.\n' +
              '3. Utiliser le modulo (%) pour gérer les cycles, la parité et le découpage en pages.',
          },
          {
            title: 'Décomposer un problème en étapes',
            content:
              'Objectif : passer d’un énoncé flou à un algorithme clair.\n\n' +
              '1. Identifier les entrées, les contraintes et la sortie attendue avant d’écrire la moindre ligne de code.\n' +
              '2. Découper le problème en petites fonctions pures faciles à vérifier.\n' +
              '3. Tester d’abord les cas limites : liste vide, valeur nulle, doublons.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Concevoir des interfaces accessibles',
    modules: [
      {
        title: 'Rendre une interface accessible',
        description: 'Appliquer les critères WCAG essentiels pour garantir le confort de lecture et de navigation.',
        lessons: [
          {
            title: 'Contraste et lisibilité',
            content:
              'Objectif : garantir un texte lisible pour tous les utilisateurs.\n\n' +
              '1. Respecter un ratio de contraste minimal de 4.5:1 pour le texte courant (3:1 pour les grands titres).\n' +
              '2. Ne jamais transmettre une information uniquement par la couleur : associer un libellé ou une icône.\n' +
              '3. Prévoir un interlignage confortable (1.5 à 1.6) et limiter la largeur des paragraphes.',
          },
          {
            title: 'Navigation au clavier',
            content:
              'Objectif : permettre de parcourir toute l’application avec Tab, Entrée et Échap.\n\n' +
              '1. Préférer les éléments natifs (<button>, <a href>, <details>) qui gèrent déjà le clavier.\n' +
              '2. Fermer les tiroirs et menus avec la touche Échap et restaurer le focus proprement.\n' +
              '3. Ne jamais supprimer outline sans fournir une alternative :focus-visible nette.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'JavaScript : les fondamentaux',
    modules: [
      {
        title: 'Les bases du langage',
        description: 'Maîtriser les types, les fonctions, les tableaux et la gestion des événements.',
        lessons: [
          {
            title: 'Variables et types',
            content:
              'Objectif : choisir entre const et let et comprendre les types JavaScript.\n\n' +
              '1. Privilégier const par défaut et réserver let aux variables réaffectées.\n' +
              '2. Distinguer types primitifs (string, number, boolean, null, undefined) et références (objets, tableaux).\n' +
              '3. Éviter les conversions implicites grâce à === et aux méthodes explicites (Number(), String()).',
          },
          {
            title: 'Fonctions et événements',
            content:
              'Objectif : structurer le code en fonctions réutilisables et réagir aux interactions.\n\n' +
              '1. Utiliser les fonctions fléchées pour les callbacks courts (.map, .filter, .reduce).\n' +
              '2. Comprendre la propagation des événements et la délégation sur un conteneur parent.\n' +
              '3. Manipuler les données de manière immuable plutôt que de muter les tableaux existants.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Créer des API REST avec Express',
    modules: [
      {
        title: 'Construire une API REST',
        description: 'Structurer des endpoints cohérents, sécurisés et documentés.',
        lessons: [
          {
            title: 'Routes et verbes HTTP',
            content:
              'Objectif : appliquer les conventions REST de manière prévisible.\n\n' +
              '1. Utiliser des noms de ressources au pluriel (/api/courses, /api/users) et les verbes adaptés : GET, POST, PATCH, DELETE.\n' +
              '2. Renvoyer les codes de statut justes : 200 OK, 201 Created, 204 No Content, 400, 401, 403, 404, 409.\n' +
              '3. Paginer les collections volumineuses avec ?page=1&limit=10.',
          },
          {
            title: 'Contrôleurs et réponses JSON',
            content:
              'Objectif : normaliser toutes les réponses renvoyées aux clients.\n\n' +
              '1. Envelopper les réponses dans un format homogène ({ success: true, data, meta }).\n' +
              '2. Déléguer les erreurs asynchrones grâce à un wrapper asyncHandler.\n' +
              '3. Documenter chaque route avec OpenAPI/Swagger pour faciliter l’intégration frontend.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Découvrir l’UX et le prototypage',
    modules: [
      {
        title: 'Du besoin au prototype',
        description: 'Passer de la compréhension des utilisateurs à des parcours clairs et testables.',
        lessons: [
          {
            title: 'Comprendre les utilisateurs',
            content:
              'Objectif : concevoir des écrans adaptés aux tâches réelles des apprenants et formateurs.\n\n' +
              '1. Cartographier les objectifs principaux de chaque rôle avant de dessiner les écrans.\n' +
              '2. Réduire la charge cognitive : une action principale claire par écran ou étape.\n' +
              '3. Rédiger des libellés et messages d’erreur concrets, en langage naturel.',
          },
          {
            title: 'Créer un parcours et un prototype',
            content:
              'Objectif : valider la fluidité d’un flux avant son développement complet.\n\n' +
              '1. Découper les saisies longues en formulaires multistep avec barre de progression.\n' +
              '2. Prévoir systématiquement les états vides, les chargements et les confirmations.\n' +
              '3. Tester le parcours sur mobile et ordinateur pour repérer les frictions.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Déployer une application web',
    modules: [
      {
        title: 'Préparer la mise en production',
        description: 'Configurer l’environnement, compiler les livrables et superviser le service.',
        lessons: [
          {
            title: 'Variables et configuration',
            content:
              'Objectif : séparer strictement le code de la configuration d’environnement.\n\n' +
              '1. Ne jamais commiter de secrets (.env) dans Git ; documenter uniquement .env.example.\n' +
              '2. Configurer NODE_ENV=production, les origines CORS autorisées et la durée des tokens.\n' +
              '3. Vérifier la connexion base de données et les migrations avant de basculer le trafic.',
          },
          {
            title: 'Déploiement et surveillance',
            content:
              'Objectif : assurer la disponibilité et diagnostiquer rapidement les incidents.\n\n' +
              '1. Générer les builds optimisés (npm run build et frontend:build) dans le pipeline CI/CD.\n' +
              '2. Exposer un endpoint /health vérifiant le serveur et la base de données.\n' +
              '3. Centraliser les logs structurés (Pino JSON) sans jamais logguer de mots de passe ou tokens.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Tests automatisés avec Vitest',
    modules: [
      {
        title: 'Écrire des tests utiles',
        description: 'Sécuriser les règles métier et les non-regressions grâce à des tests rapides.',
        lessons: [
          {
            title: 'Tests unitaires',
            content:
              'Objectif : vérifier chaque comportement critique de façon isolée.\n\n' +
              '1. Suivre le modèle Arrange / Act / Assert pour garder des tests courts et lisibles.\n' +
              '2. Nommer chaque test par la règle métier vérifiée (ex. refuse une double inscription 409).\n' +
              '3. Utiliser beforeEach pour repartir d’un état propre entre deux tests.',
          },
          {
            title: 'Tester les cas limites',
            content:
              'Objectif : anticiper les erreurs avant qu’elles n’arrivent en production.\n\n' +
              '1. Tester systématiquement les autorisations (401/403), ressources absentes (404) et conflits (409).\n' +
              '2. Vérifier les bornes de validation : chaînes vides, espaces, longueurs minimales et maximales.\n' +
              '3. Lancer npm test avant chaque commit pour garantir zéro régression.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Git : maîtriser les branches et les commits',
    modules: [
      {
        title: 'Collaborer avec Git',
        description: 'Structurer ses commits et maintenir un historique propre en équipe.',
        lessons: [
          {
            title: 'Commits lisibles',
            content:
              'Objectif : faire de chaque commit une unité logique compréhensible.\n\n' +
              '1. Éviter les commits fourre-tout : regrouper uniquement les fichiers liés à un même sujet.\n' +
              '2. Utiliser git add -p pour trier les modifications avant de valider.\n' +
              '3. Relire son diff avec git diff --staged avant de commiter.',
          },
          {
            title: 'Branches et revue de code',
            content:
              'Objectif : travailler en parallèle sans bloquer les autres développeurs.\n\n' +
              '1. Créer des branches courtes dédiées à une tâche précise.\n' +
              '2. Mettre à jour sa branche régulièrement par rapport à main.\n' +
              '3. Supprimer les branches fusionnées pour garder le dépôt propre.',
          },
        ],
      },
    ],
  },
  {
    courseTitle: 'Prendre en main SQL et MySQL',
    modules: [
      {
        title: 'Interroger une base de données',
        description: 'Écrire des requêtes SQL fiables pour filtrer, joindre et agréger des données.',
        lessons: [
          {
            title: 'Sélectionner et filtrer',
            content:
              'Objectif : extraire précisément les enregistrements utiles.\n\n' +
              '1. Lister explicitement les colonnes dans SELECT plutôt que d’abuser de SELECT *.\n' +
              '2. Filtrer avec WHERE, IN, BETWEEN et LIKE en s’appuyant sur des requêtes paramétrées.\n' +
              '3. Trier et paginer les résultats avec ORDER BY, LIMIT et OFFSET.',
          },
          {
            title: 'Relier et regrouper des données',
            content:
              'Objectif : croiser plusieurs tables et calculer des indicateurs.\n\n' +
              '1. Utiliser INNER JOIN pour les correspondances obligatoires et LEFT JOIN pour inclure les lignes sans correspondance.\n' +
              '2. Compter et agréger avec COUNT(), GROUP BY et HAVING.\n' +
              '3. Poser des index sur les colonnes fréquemment filtrées ou jointes.',
          },
        ],
      },
    ],
  },
]

module.exports = {
  async up(queryInterface) {
    const courses = await queryInterface.sequelize.query(
      `SELECT id, title FROM courses;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )

    if (!courses.length) {
      console.warn('⚠️ Aucun cours trouvé en base pour enrichir les modules et leçons.')
      return
    }

    const courseByTitle = new Map(courses.map((course) => [course.title, course]))
    const now = new Date()

    for (const entry of ENRICHED_CATALOG) {
      const course = courseByTitle.get(entry.courseTitle)
      if (!course) continue

      const existingModules = await queryInterface.sequelize.query(
        `SELECT id, title FROM course_modules WHERE course_id = :courseId;`,
        {
          replacements: { courseId: course.id },
          type: queryInterface.sequelize.QueryTypes.SELECT,
        },
      )
      const moduleByTitle = new Map(existingModules.map((mod) => [mod.title, mod]))

      for (const moduleDef of entry.modules) {
        let moduleRecord = moduleByTitle.get(moduleDef.title)

        if (moduleRecord) {
          await queryInterface.bulkUpdate(
            'course_modules',
            { description: moduleDef.description, updated_at: now },
            { id: moduleRecord.id },
          )
        } else {
          const moduleId = randomUUID()
          await queryInterface.bulkInsert('course_modules', [
            {
              id: moduleId,
              course_id: course.id,
              title: moduleDef.title,
              description: moduleDef.description,
              created_at: now,
              updated_at: now,
            },
          ])
          moduleRecord = { id: moduleId, title: moduleDef.title }
          moduleByTitle.set(moduleDef.title, moduleRecord)
        }

        const existingLessons = await queryInterface.sequelize.query(
          `SELECT id, title FROM course_lessons WHERE module_id = :moduleId;`,
          {
            replacements: { moduleId: moduleRecord.id },
            type: queryInterface.sequelize.QueryTypes.SELECT,
          },
        )
        const lessonByTitle = new Map(existingLessons.map((lesson) => [lesson.title, lesson]))

        for (const lessonDef of moduleDef.lessons) {
          const existingLesson = lessonByTitle.get(lessonDef.title)
          if (existingLesson) {
            await queryInterface.bulkUpdate(
              'course_lessons',
              { content: lessonDef.content, updated_at: now },
              { id: existingLesson.id },
            )
          } else {
            await queryInterface.bulkInsert('course_lessons', [
              {
                id: randomUUID(),
                module_id: moduleRecord.id,
                title: lessonDef.title,
                content: lessonDef.content,
                created_at: now,
                updated_at: now,
              },
            ])
          }
        }
      }
    }
  },

  async down() {
    // Seeder idempotent d'enrichissement de contenu : pas de suppression destructive au rollback.
  },
}
