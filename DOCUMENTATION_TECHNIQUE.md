# Documentation technique — Cours En Ligne

Ce document décrit le code présent dans le dépôt au 25 novembre 2026. Il explique les responsabilités des fichiers, les concepts employés, leur raison d’être et la circulation des données. Il couvre l’API Node.js et l’application React. Le dossier `viewstatic/` est également décrit comme interface HTML historique.

> Cette documentation ne reproduit aucune valeur de secret. Les secrets et mots de passe de déploiement doivent rester dans un fichier local `.env` ou dans le gestionnaire de secrets de l’environnement, jamais dans Git.

## 1. Vue d’ensemble

Le projet est une application de formation en ligne composée de deux parties :

1. **Backend** : API HTTP Node.js, TypeScript, Express et Sequelize. Elle gère les utilisateurs, les sessions, les cours, les inscriptions et la progression. MySQL conserve les données.
2. **Frontend React** : interface dans `frontend/`, qui appelle l’API avec `fetch`, affiche les pages et conserve l’état de connexion côté navigateur.

Le dépôt contient aussi `viewstatic/`, une ancienne interface HTML/CSS/JavaScript qui parle à l’API. Elle ne fait pas partie du routeur React.

```text
Navigateur (React ou pages HTML historiques)
        │ HTTP / JSON
        ▼
Express → middleware → routes → validation → contrôleur → service
                                                     │
                                                     ▼
                                             repository / Sequelize
                                                     │
                                                     ▼
                                                   MySQL
```

L’API est la source d’autorité pour l’identité et les permissions. Le frontend peut adapter son affichage au rôle reçu, mais cette adaptation visuelle ne protège aucune donnée : les routes backend contrôlent réellement les accès.

## 2. Technologies et vocabulaire

| Concept | Définition simple | Pourquoi ce projet l’utilise |
|---|---|---|
| Node.js | Environnement qui exécute JavaScript hors du navigateur. | Exécuter le serveur et les scripts du projet. |
| TypeScript | JavaScript avec des types vérifiés à la compilation. | Détecter certaines erreurs et décrire les contrats des fonctions et données. |
| Express | Bibliothèque de serveur HTTP et de routage. | Déclarer les URL, recevoir les requêtes et construire les réponses. |
| Middleware | Fonction appelée pendant le traitement d’une requête, avant ou après le contrôleur. | Authentifier, limiter, valider, journaliser et traiter les erreurs de façon cohérente. |
| Contrôleur | Adaptateur entre HTTP et logique applicative. Il lit la requête et forme la réponse. | Garder le protocole HTTP séparé des règles métier. |
| Service | Couche qui coordonne un scénario métier. | Centraliser les règles comme la connexion, la rotation d’un jeton ou l’inscription à un cours. |
| Repository | Couche d’accès aux données. | Regrouper les requêtes Sequelize et éviter de disperser les détails SQL dans les contrôleurs. |
| Modèle ORM | Représentation TypeScript d’une table et de ses relations. | Utiliser Sequelize pour lire et écrire dans MySQL. ORM signifie *Object-Relational Mapping*. |
| Migration | Script versionné qui crée, modifie ou supprime une structure de base de données. | Reproduire le même schéma dans plusieurs environnements et suivre son évolution. |
| Seeder | Script qui insère des données initiales ou de démonstration. | Préparer un environnement local sans créer les données manuellement. |
| API REST | Interface HTTP organisée en ressources, méthodes et chemins. | Faire communiquer le frontend et le backend avec un contrat prévisible. |
| JSON | Format texte structuré pour échanger des objets. | Format des corps de requête et des réponses de l’API. |
| Zod | Bibliothèque de validation de données à l’exécution. | Vérifier qu’un JSON, un paramètre d’URL ou une query respecte le format attendu. |
| JWT | Jeton signé contenant des claims (informations contrôlées par le serveur). | Prouver l’identité d’une requête sans envoyer le mot de passe à chaque fois. |
| Hash | Résultat à sens unique calculé à partir d’une valeur. | Vérifier un mot de passe ou comparer un jeton sans conserver la valeur initiale en clair. |
| CORS | Règle navigateur autorisant ou refusant des appels entre origines web. | Autoriser le frontend prévu à appeler l’API. Ce n’est pas un mécanisme d’authentification. |
| Rate limit | Limitation du nombre de requêtes pendant une fenêtre de temps. | Réduire les tentatives répétées et les abus sur la connexion et la récupération de compte. |
| React | Bibliothèque d’interface construite à partir de composants. | Composer des pages interactives à partir de blocs réutilisables. |
| Composant | Fonction React qui retourne un morceau d’interface. | Partager une structure et faire évoluer chaque page indépendamment. |
| Props | Valeurs transmises d’un composant parent à un enfant. | Transmettre l’utilisateur, l’état de chargement ou une action comme la déconnexion. |
| State (`useState`) | Valeur React dont les modifications déclenchent un nouvel affichage. | Suivre l’utilisateur courant, les formulaires et les états d’interface. |
| Effect (`useEffect`) | Travail synchronisé avec un système extérieur à l’affichage React. | Restaurer la session après le chargement initial et gérer certains événements navigateur. |
| SPA | Application à page unique, où le routeur change l’écran sans recharger un document complet. | Navigation fluide entre les pages React. |

## 3. Organisation des dossiers

### Backend

```text
src/
├── app.ts                  configuration Express et montage des routes
├── server.ts               démarrage du processus HTTP et arrêt propre
├── config/                 variables, journalisation, documentation OpenAPI
├── database/               connexion Sequelize et associations entre modèles
├── middlewares/            auth, validation, erreurs, limites, identifiant de requête
├── modules/
│   ├── auth/                connexion, jetons, vérification e-mail, sécurité de session
│   ├── users/               administration et gestion des utilisateurs
│   ├── courses/             cours, modules, leçons
│   ├── enrollments/         inscriptions et progression
│   └── demo/                routes utilitaires de démonstration
├── shared/                 réponses HTTP, erreurs, sécurité et utilitaires communs
├── tests/                  tests de services, schémas et routes
└── types/                  extensions de types Express
```

Un module métier suit autant que possible cette organisation : `*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.repository.ts`, `*.model.ts`, `*.schema.ts`. Ces suffixes signalent la responsabilité du fichier.

### Frontend React

```text
frontend/src/
├── main.tsx                point d’entrée React et imports CSS
├── App.tsx                 routeur, session globale, connexion/déconnexion
├── routes/routes.tsx       routes URL et résolution de page
├── components/             coque d’application et route protégée
├── pages/                  écrans métier
├── services/               communication API et gestion de session
├── styles/                 variables, base, disposition et composants
└── types.ts                contrats TypeScript côté navigateur
```

### Interface HTML historique

`viewstatic/` contient `index.html`, les pages par espace (`learner/`, `teacher/`, `admin/`, `account/`, `auth/`), les styles CSS et des scripts navigateur. Elle a son propre JavaScript et ne partage pas automatiquement les composants React. Lorsqu’une fonctionnalité existe dans les deux interfaces, il faut vérifier quelle interface est concernée avant de modifier le code.

## 4. Démarrage et configuration

### Démarrage local

Prérequis déclarés : Node.js `>=22.12.0`, MySQL disponible et npm. Le flux documenté dans le README est :

```bash
cp .env.example .env
npm ci
npm run db:create
npm run db:migrate
npm run db:seed
npm run dev
```

Dans un autre terminal, lancer le frontend avec `npm run frontend:dev`. Le frontend utilise Vite. La variable `VITE_API_URL` peut fournir l’origine de l’API ; si elle est vide, les appels utilisent des chemins relatifs.

L’API expose sa documentation interactive sur `/api/docs`, l’état du serveur sur `/api/health` et l’état de la connexion MySQL sur `/api/health/database`.

### Principales commandes racine

| Commande | Effet |
|---|---|
| `npm run dev` | Exécute `src/server.ts` avec `tsx watch` et redémarre lors des changements. |
| `npm run build` | Nettoie `dist/` puis compile le backend avec TypeScript. |
| `npm start` | Démarre le JavaScript compilé depuis `dist/src/server.js`. |
| `npm run typecheck` | Vérifie les types sans émettre les fichiers compilés. |
| `npm test` | Lance Vitest une fois. |
| `npm run test:watch` | Lance Vitest en mode surveillance. |
| `npm run test:coverage` | Lance Vitest avec couverture V8. |
| `npm run validate` | Enchaîne vérification TypeScript, tests et compilation. |
| `npm run db:create` | Crée la base configurée. |
| `npm run db:migrate` | Applique les migrations non encore exécutées. |
| `npm run db:migrate:undo` | Annule la migration/lot précédent selon Sequelize CLI. |
| `npm run db:seed` | Charge les données de démonstration. |
| `npm run db:reset` | Supprime puis recrée la base, migre et réinsère les seeds. À utiliser uniquement sur une base jetable. |
| `npm run auth:cleanup:dev` | Exécute le nettoyage des données d’authentification avec `tsx`. |
| `npm run frontend:dev` | Démarre Vite dans `frontend/`. |
| `npm run frontend:build` | Compile et construit le frontend. |

Les tests ne nécessitent pas nécessairement MySQL : les tests de services peuvent utiliser les fakes du dossier `src/tests/fakes/`. Les tests n’ont pas été exécutés pour produire ce document.

### Familles de variables d’environnement

La liste de référence est `.env.example` et le chargement/contrôle se fait dans `src/config/env.ts`. Les noms sont regroupés par fonction :

| Famille | Variables typiques | Utilité |
|---|---|---|
| Application | `NODE_ENV`, `PORT`, `APP_URL`, `FRONTEND_URL`, `TRUST_PROXY` | Mode, port, URLs publiques, origine autorisée et nombre de proxies fiables. |
| MySQL | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_TEST_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_LOGGING`, `DB_SSL` | Connexion et options de base de données. Les valeurs réelles ne doivent pas être copiées dans la documentation. |
| JWT | secrets et durées d’accès/renouvellement | Signature et durée de vie des jetons. Employer des secrets aléatoires distincts en production. |
| Authentification | durées des jetons e-mail/reset, tentatives et verrouillage de connexion | Durées de sécurité et défense contre les essais répétés. |
| E-mail | `MAIL_DRIVER`, `MAIL_FROM`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASSWORD` | Livraison SMTP ou journalisation locale des liens en développement. |
| Debug | `AUTH_EXPOSE_DEBUG_TOKENS` | Exposition contrôlée de jetons en environnement de développement pour faciliter l’intégration. Le démarrage production refuse cette option. |
| Limitation | fenêtre et plafond globaux | Limiteur de requêtes global. Les routes sensibles possèdent aussi leurs propres plafonds. |

`TRUST_PROXY` doit correspondre à l’infrastructure réelle : une valeur trop large peut rendre l’IP fournie par des en-têtes proxy non fiable. En développement, le mode de mail `log` écrit les liens de vérification/reset dans les logs plutôt que de les envoyer.

## 5. Cycle d’une requête backend

1. `src/server.ts` vérifie la configuration de production, se connecte à MySQL, puis démarre le serveur HTTP.
2. `src/app.ts` construit l’application Express et installe les couches globales.
3. `requestId` attribue un identifiant à la requête. `pino-http` enregistre les événements; `logger.ts` configure le logger et la protection/redaction de données sensibles.
4. Helmet ajoute des en-têtes HTTP de sécurité. CORS vérifie l’origine web. Les parseurs lisent JSON et formulaires, avec une taille JSON limitée à 1 Mo.
5. Le limiteur général contrôle le volume de requêtes.
6. Express choisit le routeur correspondant (`/api/auth`, `/api/users`, `/api/courses`, etc.).
7. Les middlewares de route peuvent authentifier, vérifier l’adresse e-mail, contrôler le rôle et valider les entrées.
8. `asyncHandler` transmet les erreurs asynchrones au gestionnaire d’erreurs commun.
9. Le contrôleur appelle le service, qui applique les règles métier. Le repository utilise le modèle Sequelize pour lire/écrire en base.
10. `sendSuccess` produit l’enveloppe standard de succès. Une route inconnue passe dans `notFound`; les exceptions finissent dans `errorHandler`.

Cette séparation facilite la maintenance : une règle métier ne dépend pas directement de la forme d’un objet Express, et un contrôleur ne construit pas des requêtes SQL à la main.

### Fichiers transversaux importants

- `src/shared/api-response.ts` : forme les réponses de succès standardisées.
- `src/shared/async-handler.ts` : enveloppe un gestionnaire asynchrone pour propager les erreurs.
- `src/shared/errors.ts` : erreurs applicatives communes, avec statuts et codes.
- `src/middlewares/validate.ts` : exécute les schémas Zod sur le corps, les paramètres ou la query.
- `src/middlewares/request-id.ts` : identifiant de corrélation pour retrouver une requête dans les logs.
- `src/middlewares/error-handler.ts` : traduit les erreurs connues/inconnues en réponse HTTP contrôlée.
- `src/middlewares/not-found.ts` : réponse pour chemin non monté.
- `src/middlewares/rate-limit.ts` : limiteurs généraux et par identité réseau/compte.

## 6. Authentification et sécurité

### Différence entre authentification et autorisation

- **Authentification** : « qui fait cette requête ? » `authenticate` vérifie le jeton et retrouve un utilisateur actif.
- **Autorisation** : « cet utilisateur peut-il faire cette opération ? » `authorize('admin', ...)` vérifie la permission liée au rôle dans le backend.
- **Vérification e-mail** : `requireVerifiedEmail` ajoute une condition d’état de compte sur certaines opérations sensibles.

La protection des routes est côté serveur. Cacher un bouton ou un lien dans React ne constitue jamais un contrôle de sécurité.

### Parcours de connexion

1. L’utilisateur saisit e-mail et mot de passe dans `LoginPage`.
2. `App.tsx` reçoit le formulaire et appelle `loginSession` de `frontend/src/services/session.ts`.
3. Le service envoie `POST /api/auth/login`.
4. Le backend valide la forme avec `loginSchema`, applique le limiteur, compare le mot de passe hashé et crée/associe une session.
5. La réponse contient les informations utilisateur et les jetons. Le frontend sauvegarde une session dans `sessionStorage` et `localStorage` via `sessionStore`.
6. `App.tsx` actualise son état `user`, puis choisit la destination selon le rôle retourné. Cette destination est une aide à la navigation, pas une autorisation.

`LoginPage` peut proposer des boutons de préremplissage de comptes de démo. Ils facilitent la démonstration, mais la connexion passe toujours par l’API et les utilisateurs proviennent de la base seedée. Ce ne sont pas des utilisateurs frontend simulés.

### Restauration d’une session

À l’initialisation, l’effet dans `App.tsx` appelle `restoreSession()` et montre un chargement jusqu’à la fin. La fonction lit le stockage, appelle `GET /api/auth/me`, et met à jour les données utilisateur renvoyées par le serveur. En cas de `401`, elle tente `POST /api/auth/refresh`, puis réessaie `/me`. Si la session n’est plus valide, elle est supprimée du stockage.

Le booléen `cancelled` dans l’effet empêche de modifier l’état après le démontage du composant. `useEffect` avec `[]` correspond ici à une synchronisation de démarrage, exécutée au montage du composant.

### Access token et refresh token

- **Access token** : jeton de courte durée envoyé dans `Authorization: Bearer ...` pour appeler les routes privées.
- **Refresh token** : jeton de durée plus longue utilisé pour obtenir une paire renouvelée quand l’access token expire.
- **Rotation** : le refresh token consommé est remplacé; le nouveau est renvoyé. Cela limite la réutilisation d’un ancien jeton.
- **Révocation** : la base permet de marquer une session ou une famille de jetons comme non valide.
- **`auth_version`** : compteur/version utilisateur comparé aux claims du jeton; son changement invalide les anciens jetons.
- **`sid`** : identifiant de session associé aux jetons et vérifié côté backend.
- **`jti`** : identifiant unique d’un jeton, utile pour suivre sa rotation/révocation.
- **`sub`** : sujet du JWT, ici l’identité utilisateur.

Le backend ne conserve que le SHA-256 du refresh token, pas sa valeur réutilisable en clair. Un refresh token ancien réutilisé peut entraîner la révocation de sa famille. Les tokens de vérification e-mail et de reset de mot de passe sont à usage limité et liés au contexte de compte par un hash de contexte.

### Stockage navigateur : implications

`sessionStore` écrit actuellement la même session dans `sessionStorage` et `localStorage`. `sessionStorage` survit à un rafraîchissement de l’onglet mais se ferme avec celui-ci; `localStorage` persiste davantage. Le code lit d’abord `sessionStorage`, puis `localStorage`. Comme des jetons accessibles au JavaScript sont exposés en cas de faille XSS, la protection contre les injections reste importante. Une évolution vers des cookies `HttpOnly`, `Secure` et `SameSite` demande une adaptation coordonnée du backend et du frontend.

`refreshPromise` mutualise les tentatives de renouvellement simultanées : plusieurs requêtes `401` peuvent attendre la même opération au lieu de consommer concurremment le même refresh token.

### Déconnexion

`logoutSession()` efface d’abord les données locales, puis tente `POST /api/auth/logout` avec le refresh token pour révoquer la session côté backend. `App.tsx` vide aussi son état React et `AppShell` redirige vers l’accueil. L’effacement local immédiat évite de garder l’interface connectée si l’API est momentanément indisponible.

## 7. Routes React et paramètres d’URL

Le routeur est dans `frontend/src/routes/routes.tsx` et reçoit le contexte depuis `App.tsx`.

| URL | Écran |
|---|---|
| `/` | `HomePage` |
| `/login` | `LoginPage` |
| `/learner/courses` | `LearnerCoursesPage` |
| `/teacher/courses` | `TeacherCoursesPage` |
| `/admin/users` | `AdminUsersPage` |
| `/account/profile` | `ProfilePage` |
| toute autre URL | redirection vers `/` |

La route dynamique `/:space/:page` extrait ses segments grâce à `useParams()`. `resolvePage(space, page)` associe ensuite les paramètres à un composant connu. C’est une fonction de résolution contrôlée : elle n’importe ni n’exécute un composant arbitraire fourni dans l’URL. `RouteDefinition`/une table de configuration n’est donc pas nécessaire dans la version actuelle.

Exemple : pour `/teacher/courses`, `space === 'teacher'` et `page === 'courses'`; le résolveur retourne `TeacherCoursesPage`.

`ProtectedRoute` vérifie seulement le chargement et la présence d’un utilisateur. Sans session, il redirige vers `/login`. Il ne compare pas le rôle : la permission est validée par les routes backend. Si un utilisateur authentifié saisit une URL d’un autre espace, le rendu frontend seul n’est pas une barrière d’accès; toute donnée protégée demeure contrôlée par l’API.

### Shell et navigation

`AppShell` offre la structure persistante des pages connectées : identité visuelle, navigation, espace courant, profil, responsive et déconnexion. Il adapte les liens visibles au rôle reçu (`learner`, `teacher`, `admin`) afin de rendre les parcours compréhensibles. Le menu est une aide UX seulement; le backend reste la référence de permission.

## 8. Pages et services React

| Fichier | Responsabilité |
|---|---|
| `pages/HomePage.tsx` | Accueil public, présentation et accès aux actions selon présence d’une session. |
| `pages/LoginPage.tsx` | Formulaire de connexion, erreurs et aides de démonstration. |
| `pages/LearnerCoursesPage.tsx` | Catalogue côté apprenant, recherche/filtrage, inscriptions et cours suivis. |
| `pages/TeacherCoursesPage.tsx` | Liste et gestion des cours côté formateur, notamment brouillons/publication. |
| `pages/AdminUsersPage.tsx` | Consultation et administration des utilisateurs via l’API. |
| `pages/ProfilePage.tsx` | Affichage et gestion du profil utilisateur connecté. |
| `components/ProtectedRoute.tsx` | Écran d’attente de restauration et redirection si non connecté. |
| `components/AppShell.tsx` | Cadre commun des espaces privés et menu latéral. |
| `services/session.ts` | Stockage, connexion, restauration, renouvellement et déconnexion. |
| `services/api.ts` | Client HTTP générique, ajout du bearer token, traitement des erreurs et retry après renouvellement. |
| `types.ts` | Types partagés côté UI : utilisateur, rôle, cours, modules, leçons, inscriptions, pagination. |

### Contrat de réponse API consommé par le client

`apiRequestFull<T, M>()` attend l’enveloppe standard de succès (`success`, `data`, éventuellement `meta`) et produit des `ApiError` en cas d’échec. `apiFetch<T>()` est un raccourci qui ne retourne que `data`. Le client ajoute le bearer token s’il existe et fait au plus une tentative de renouvellement après un `401`, hors routes de connexion et de renouvellement.

`ApiError` contient le statut HTTP et un code d’erreur. Les pages peuvent donc afficher un message utilisateur sans analyser manuellement chaque réponse HTTP.

## 9. API HTTP

Les routes sont montées dans `src/app.ts`. Les exemples ci-dessous décrivent les chemins principaux et les protections visibles dans les routeurs; les schémas OpenAPI sur `/api/docs` donnent le contrat détaillé.

### Santé et documentation

| Méthode et chemin | Usage | Accès |
|---|---|---|
| `GET /api/health` | Vérifier que le serveur répond, obtenir uptime et horodatage. | Public |
| `GET /api/health/database` | Vérifier qu’une authentification Sequelize à MySQL fonctionne. | Public |
| `GET /api/docs` | Interface Swagger/OpenAPI. | Selon configuration de déploiement |

### Authentification (`/api/auth`)

| Méthode et chemin | Usage | Accès |
|---|---|---|
| `POST /register` | Créer un compte. | Public, limite dédiée, validation |
| `POST /login` | Connexion et émission de session/jetons. | Public, limite par identité |
| `POST /refresh` | Tourner les jetons de session. | Public avec refresh token valide |
| `POST /logout` | Révoquer la session par refresh token. | Public avec refresh token |
| `POST /forgot-password` | Demander un lien de réinitialisation. | Public, limite de récupération |
| `POST /reset-password` | Changer le mot de passe via jeton de reset. | Public, validation/limite |
| `POST /email/verify` | Vérifier l’e-mail via jeton. | Public, validation/limite |
| `GET /me` | Lire l’utilisateur et état de session actuels. | Authentifié |
| `PATCH /profile` | Modifier les champs de profil autorisés. | Authentifié |
| `PATCH /password` | Changer le mot de passe. | Authentifié |
| `POST /email/change` | Initier un changement d’adresse e-mail. | Authentifié |
| `POST /email/verification-notification` | Renvoyer la vérification. | Authentifié |
| `POST /logout-all` | Fermer toutes les sessions de l’utilisateur. | Authentifié |
| `GET /sessions` | Consulter les sessions. | Authentifié |
| `DELETE /sessions/:sessionId` | Révoquer une session. | Authentifié |
| `DELETE /account` | Désactiver le compte selon les données de confirmation. | Authentifié |

Dans `auth.routes.ts`, `authRouter.use(authenticate)` est placé après les routes publiques. Toutes les routes déclarées ensuite héritent de l’authentification.

### Utilisateurs (`/api/users`)

Le routeur applique globalement `authenticate`, `requireVerifiedEmail`, puis `authorize('admin')`. Ainsi, toutes les routes ci-dessous nécessitent un administrateur authentifié dont l’e-mail est vérifié.

| Méthode et chemin | Usage |
|---|---|
| `GET /api/users` | Liste paginée/filtrée des utilisateurs. |
| `POST /api/users` | Créer un utilisateur. |
| `GET /api/users/:id` | Lire un utilisateur. |
| `PATCH /api/users/:id/role` | Modifier son rôle. |
| `PATCH /api/users/:id/active` | Modifier son état actif. |
| `POST /api/users/:id/revoke-sessions` | Révoquer les sessions de cet utilisateur. |
| `GET /api/users/:id/security-events` | Consulter des événements d’audit de sécurité. |

### Cours (`/api/courses`)

| Méthode et chemin | Usage | Accès déclaré |
|---|---|---|
| `GET /api/courses` | Lister les cours (filtres/pagination traités par le module). | Authentifié |
| `GET /api/courses/:id` | Lire un cours. | Route sans middleware `authenticate` explicite dans le routeur actuel; vérifier le comportement du service et le besoin produit. |
| `POST /api/courses` | Créer un cours. | Authentifié, e-mail vérifié, admin ou teacher |
| `PATCH /api/courses/:id` | Modifier un cours. | Authentifié, e-mail vérifié, admin ou teacher |
| `DELETE /api/courses/:id` | Supprimer un brouillon (soft delete selon le service). | Authentifié, e-mail vérifié, admin ou teacher |
| `POST /api/courses/:id/publish` | Publier un cours. | Authentifié, e-mail vérifié, admin ou teacher |
| `POST /api/courses/:id/modules` | Ajouter un module. | Authentifié, e-mail vérifié, admin ou teacher |
| `POST /api/courses/modules/:moduleId/lessons` | Ajouter une leçon. | Authentifié, e-mail vérifié, admin ou teacher |
| `POST /api/courses/:courseId/enroll` | Auto-inscrire l’utilisateur courant. | Authentifié |
| `GET /api/courses/:courseId/enrollments` | Lister les inscriptions d’un cours. | Authentifié, admin ou teacher |
| `POST /api/courses/:courseId/enrollments` | Inscription manuelle. | Authentifié, e-mail vérifié, admin ou teacher |

L’autorisation enseignant/propriétaire d’un cours peut aussi être une règle métier du service. Le middleware de rôle dans le routeur établit uniquement les garde-fous globaux déclarés ici.

### Inscriptions (`/api/enrollments`)

Le routeur ajoute `authenticate` à toutes les routes. Il expose notamment `GET /me`, la mise à jour de progression, ainsi que des routes de gestion d’inscriptions par cours protégées pour admin/teacher. `app.ts` monte aussi ce routeur sur `/enrollments`, `/api/test` et `/test` pour compatibilité/test. Certains chemins `/test/...` sont aussi déclarés dans `enrollment.routes.ts`.

Ces alias ne sont pas nécessaires au parcours API canonique et méritent une décision de maintenance avant suppression : une ancienne page, un script ou un client externe peut encore les utiliser.

## 10. Modèle de données

`src/database/models.ts` initialise les modèles et leurs associations Sequelize. Les migrations correspondantes sont dans `migrations/`.

| Entité/table conceptuelle | Rôle |
|---|---|
| `User` | Identité, e-mail, mot de passe hashé, rôle, état actif, vérification e-mail, version de sécurité. |
| `RefreshToken` | Session/jeton renouvelable, hash du refresh token, expiration, révocation et remplacement. |
| `OneTimeToken` | Jeton temporaire de vérification d’e-mail ou de récupération. |
| `AuthAuditEvent` | Événements liés à la sécurité/authentification. |
| `Course` | Cours et état (`DRAFT`, `PUBLISHED`, `ARCHIVED`), auteur/formateur. |
| `CourseModule` | Regroupement ordonné ou logique de leçons dans un cours. |
| `CourseLesson` | Contenu pédagogique d’un module. |
| `CourseEnrollment` | Relation entre utilisateur apprenant et cours, état et dates. |
| `LessonProgress` | Progression d’une inscription sur une leçon. |

Relations principales :

```text
User 1 ─── N RefreshToken
User 1 ─── N OneTimeToken
User 1 ─── N AuthAuditEvent
User (teacher) 1 ─── N Course 1 ─── N CourseModule 1 ─── N CourseLesson
User (learner) 1 ─── N CourseEnrollment N ─── 1 Course
CourseEnrollment 1 ─── N LessonProgress N ─── 1 CourseLesson
```

Une relation `1 ─── N` signifie qu’une ligne peut être associée à plusieurs lignes enfants. Les associations définissent également des suppressions en cascade à certains endroits : supprimer un cours peut entraîner ses modules et leçons; supprimer une inscription peut entraîner sa progression. Les règles exactes de contrainte doivent être lues dans chaque migration et modèle avant toute modification de données.

### Migrations et seeds actuellement présentes

Les neuf migrations créent les tables utilisateurs, refresh tokens, tokens à usage unique, audit, cours, modules, leçons, inscriptions et progression. Les seeds insèrent les comptes de démonstration et les exemples de cours, modules, leçons et inscriptions. Les seeds représentent des données d’environnement; ils ne simulent pas la réponse HTTP du backend.

## 11. Contrôles de sécurité déclarés

- `bcryptjs` est utilisé pour le hash des mots de passe, avec coût configuré dans `src/shared/password.ts`.
- Les access et refresh tokens sont signés; leurs claims incluent des identifiants de session et de version.
- Les refresh tokens persistés sont stockés sous forme de SHA-256.
- Les validations Zod s’exécutent au moment de la requête; les types TypeScript seuls ne valident pas un JSON réseau.
- Helmet, CORS limité, limites de taille des corps et rate limits réduisent plusieurs classes de risque HTTP.
- `pino`/`pino-http` fournissent des journaux structurés; les valeurs sensibles (mots de passe, en-têtes d’autorisation, jetons/cookies) sont redigées selon la configuration du logger.
- La production refuse une configuration dangereuse : secrets par défaut/identiques, jetons de debug et mode mail non adapté, selon `assertSafeProductionConfiguration()`.
- La connexion est limitée par identité et réseau afin de réduire les essais sans pénaliser excessivement plusieurs utilisateurs partageant le même réseau.

Ces protections se complètent; aucune ne remplace une autre. Par exemple, CORS ne bloque pas un appel effectué par un outil serveur, et cacher une route dans l’interface ne remplace pas `authorize`.

## 12. Tests et qualité

Vitest exécute les fichiers `*.test.ts`. Supertest peut exercer une application HTTP sans ouvrir un navigateur. Les fakes dans `src/tests/fakes/` remplacent certaines dépendances pour tester le comportement métier de manière isolée.

Les tests présents couvrent notamment l’authentification, le rate limiting, les schémas, les services utilisateurs/cours/inscriptions, des utilitaires de sécurité et le health check. Une bonne lecture d’un échec suit généralement cet ordre : assertion, entrée fournie, couche appelée, fake utilisé, règle métier attendue.

`npm run validate` regroupe vérification TypeScript, tests et build backend. Pour le frontend, `npm --prefix frontend run build` compile les types et construit Vite; `npm --prefix frontend run lint` lance ESLint. Ces commandes ne sont pas lancées lors de la rédaction de ce document.

## 13. Limites et points à connaître dans l’état actuel

1. **Deux interfaces** : React est sous `frontend/`; `viewstatic/` constitue une seconde interface, avec ses propres scripts et styles. Une correction dans l’une ne met pas automatiquement l’autre à jour.
2. **Rôle dans l’interface** : le rôle pilote des destinations et liens de navigation; cela aide l’usage mais ne sécurise pas l’API. Les contrôles backend restent obligatoires.
3. **Stockage des jetons** : les jetons sont lisibles par JavaScript dans le stockage web. Cela simplifie le client actuel, mais une XSS peut les exposer.
4. **Routes d’essai/compatibilité** : `/test`, `/api/test` et certains chemins `/test/...` d’inscriptions sont encore montés. Il faut vérifier les consommateurs avant de les retirer.
5. **Liste des cours** : `GET /api/courses` exige une session selon le routeur, tandis que le détail `GET /api/courses/:id` n’a pas de middleware d’authentification explicite. Confirmer si c’est volontaire et documenter le périmètre public attendu.
6. **Échelle du rate limit** : le store décrit dans le README est en mémoire. Pour plusieurs instances backend, un store partagé (par exemple Redis) est nécessaire pour un plafond cohérent.
7. **Transactions et e-mails** : le README identifie comme pistes de durcissement les transactions multi-tables et une outbox persistante pour fiabiliser l’envoi différé d’e-mails.
8. **Sessions en deux stockages** : l’écriture dans sessionStorage et localStorage augmente la durée de persistance par rapport à sessionStorage seul; vérifier si ce comportement correspond au niveau de persistance voulu.

Ces points sont des observations de maintenance et ne changent pas le comportement du code par eux-mêmes.

## 14. Méthode pratique pour suivre une fonctionnalité

Pour comprendre une action de l’écran jusqu’à MySQL :

1. Repérer le bouton/formulaire dans `frontend/src/pages/`.
2. Identifier la fonction appelée et le chemin transmis à `apiFetch`/`apiRequestFull`.
3. Retrouver le chemin dans `src/modules/<module>/<module>.routes.ts`.
4. Lire les middlewares de la route : authentification, rôle, validation.
5. Suivre le contrôleur, qui extrait les paramètres et appelle le service.
6. Lire le service pour les règles métier et les contrôles de propriété/état.
7. Lire le repository et le modèle pour comprendre la requête et les données persistées.
8. Vérifier la migration pour les contraintes réelles de la table.
9. Chercher les tests du service/schema afin de comprendre les cas attendus.

Cette démarche évite de confondre l’affichage React avec la règle métier ou la protection backend.

## 15. Glossaire complémentaire

- **DTO** (*Data Transfer Object*) : forme de données échangée entre deux couches ou entre client et serveur. Elle n’est pas nécessairement identique au modèle de base.
- **Claim** : propriété incluse dans un JWT, comme le sujet, la session ou l’expiration.
- **Soft delete** : marquer un enregistrement supprimé sans effacer immédiatement sa ligne. Le modèle cours contient un indicateur `is_deleted`; il faut examiner le service pour connaître les filtres associés.
- **Pagination** : découpage d’une longue liste en pages; `PaginationMeta` décrit page, taille, total et nombre total de pages.
- **Validation d’exécution** : contrôle réellement effectué sur les données reçues. Un type TypeScript est supprimé à la compilation et ne protège pas à lui seul une API.
- **Graceful shutdown** : arrêt qui cesse d’accepter les requêtes, ferme les connexions puis termine le processus proprement. `server.ts` traite `SIGINT` et `SIGTERM`.
- **OpenAPI/Swagger** : description structurée des routes, paramètres et réponses d’une API, affichable dans une interface interactive.
- **Seed de démonstration** : données initiales destinées à rendre une installation locale testable. Les comptes démo sont des comptes backend créés par seed, pas une authentification fictive dans React.

## 16. Lecture guidée du code, fichier par fichier

Cette partie suit les fichiers réellement présents. Les extraits sont volontairement courts : ils servent à repérer le rôle de chaque instruction dans le dépôt sans recopier chaque ligne de code en double. Pour une référence exacte, ouvrir le fichier indiqué.

### 16.1 `frontend/src/main.tsx` — démarrer React

```tsx
createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
```

- `document.getElementById('root')` retrouve le conteneur vide déclaré dans le HTML Vite.
- `!` est une assertion TypeScript : l’auteur affirme que cet élément existe. Elle ne crée pas l’élément et n’ajoute pas de vérification à l’exécution.
- `createRoot(...).render(...)` demande à React de gérer ce sous-arbre du DOM.
- `StrictMode` active en développement des vérifications React supplémentaires. Certains effets peuvent être rejoués pour révéler des effets de bord; ce n’est pas un double démarrage attendu en production.
- `App` est la racine fonctionnelle de l’application.
- Les imports CSS précédant ce bloc chargent les variables et styles globaux dans l’ordre indiqué.

### 16.2 `frontend/src/App.tsx` — état global et orchestration

```tsx
const [user, setUser] = useState<User | null>(null)
const [isLoading, setIsLoading] = useState(true)
```

`user` contient l’utilisateur renvoyé par l’API, ou `null` quand aucune session n’a été restaurée. `isLoading` démarre à `true`, car le navigateur ne sait pas encore si une session persistée fonctionne. Les setters déclenchent un nouveau rendu React.

```tsx
useEffect(() => {
  let cancelled = false
  restoreSession().then(...).finally(...)
  return () => { cancelled = true }
}, [])
```

Le tableau vide signifie « lancer l’effet au montage ». `restoreSession()` est asynchrone : pendant son attente, les pages privées ne doivent pas conclure trop tôt que l’utilisateur est déconnecté. Le callback `then` met l’utilisateur dans l’état si le composant est toujours vivant; `finally` termine l’indicateur de chargement, que la restauration réussisse ou échoue. Le nettoyage positionne `cancelled` pour ignorer une réponse tardive après démontage.

```tsx
const handleLogin = async (email, password) => {
  const currentUser = await loginSession(email, password)
  setUser(currentUser)
  return { destination: ROLE_HOMES[currentUser.role] }
}
```

La fonction attend la réponse backend. Elle ne fabrique pas un utilisateur. Après succès, elle met à jour l’état global et retourne à la page de connexion la destination d’interface associée au rôle. `ROLE_HOMES` est une commodité de navigation, pas une règle d’accès.

`handleLogout` vide d’abord l’état React pour actualiser l’écran, puis demande au service de session de nettoyer/révoquer les jetons. Le `return` JSX entoure `AppRoutes` avec `BrowserRouter`, qui fournit l’historique de navigation à tous les composants descendants.

### 16.3 `frontend/src/routes/routes.tsx` — lire les paramètres et choisir l’écran

```tsx
function resolvePage(space?: string, page?: string) {
  if (space === 'learner' && page === 'courses') return LearnerCoursesPage
  ...
  return null
}
```

Cette fonction reçoit deux morceaux de chemin URL. Elle compare des valeurs explicitement acceptées et renvoie une référence vers un composant importé. Elle renvoie `null` quand la combinaison n’existe pas. Le `ComponentType<PageProps>` indique que le résultat est un composant React qui accepte les props déclarées.

```tsx
const { space, page } = useParams<{ space: string; page: string }>()
const Page = resolvePage(space, page)
```

Avec `/teacher/courses`, le routeur fournit `space = 'teacher'` et `page = 'courses'`. `useParams` lit les segments nommés par `/:space/:page`; il n’interroge ni le backend ni un tableau de données.

```tsx
if (!Page) return <Navigate to="/" replace />
```

Une URL inconnue est redirigée vers `/`. `replace` remplace l’entrée invalide dans l’historique, de sorte que le bouton retour ne reboucle pas immédiatement sur la même URL.

`ProjectRoute` passe ensuite par `ProtectedRoute`. Quand la session est valide, la fonction enfant reçoit le `user` non nul et le transmet à la page. Les routes littérales `/` et `/login` sont définies avant le motif générique `/:space/:page`; `*` attrape les chemins qui ne correspondent à aucune route.

### 16.4 `frontend/src/components/ProtectedRoute.tsx` — état de session requis

Le composant a trois cas dans cet ordre :

1. Si `isLoading`, il rend un écran « Vérification de votre session ». Cette étape évite une redirection prématurée pendant l’appel `/me`.
2. Si `user` est `null`, `<Navigate to="/login" replace />` demande au routeur de changer d’URL.
3. Sinon, il appelle `children(user)`. Le type de `children` est une fonction recevant `User`, ce qui garantit dans cette branche que l’écran enfant a bien un utilisateur.

Il n’y a volontairement pas de test `user.role === ...` ici : les droits sont contrôlés par l’API. La page et le menu aident à naviguer; ils ne remplacent pas le contrôle backend.

### 16.5 `frontend/src/services/session.ts` — le cycle de vie des jetons

#### Constantes et types

- `API_BASE` lit `VITE_API_URL`; l’opérateur `?? ''` choisit une chaîne vide si la variable est absente ou `null`.
- `SESSION_KEY` est le nom unique utilisé dans les deux stockages du navigateur.
- `VALID_ROLES` rejette une session locale dont le rôle ne fait pas partie du contrat connu. Cette validation évite de faire confiance à un objet local mal formé; elle n’autorise aucune opération métier.
- `StoredSession` définit la forme locale : utilisateur et deux jetons.
- `ApiEnvelope<T>` décrit l’enveloppe HTTP; `<T>` permet de préciser le type de `data` à chaque appel.
- `RefreshedTokens` décrit les noms exacts renvoyés par la route de renouvellement.

#### `SessionRequestError`

La classe étend `Error` et ajoute `status`. Cela permet à `restoreSession` de distinguer un `401` (jeton refusé, renouvellement pertinent) d’un problème réseau (`0`) ou d’une autre réponse HTTP. `readonly` interdit de réassigner `status` dans le code TypeScript après construction.

#### `sessionStore.read()`

1. Essaie d’abord `sessionStorage`, puis `localStorage` avec `??`.
2. Retourne `null` si aucune chaîne n’existe.
3. Parse le JSON. `as StoredSession` ne valide pas le JSON à l’exécution; les contrôles suivants ne vérifient qu’une partie des champs.
4. Refuse l’objet si l’utilisateur, son rôle ou l’access token est absent/invalide.
5. Capture une erreur JSON ou stockage dans `catch` et renvoie `null` au lieu de faire planter l’application.

#### `sessionStore.save(session)` et `clear()`

`save` sérialise l’objet avec `JSON.stringify`, puis écrit exactement la même valeur dans `sessionStorage` et `localStorage`. `clear` supprime la clé dans les deux. Une exception de quota ou de navigateur n’est pas absorbée par `save`; les appels concernés peuvent donc échouer.

#### `requestData<T>(path, options, accessToken)`

Cette fonction est le petit client HTTP réservé aux opérations de session :

1. Copie les en-têtes optionnels dans `Headers`.
2. Ajoute `Content-Type: application/json` s’il n’existe pas et si le corps n’est pas un `FormData` (les envois de fichiers doivent garder leur boundary multipart générée par le navigateur).
3. Ajoute `Authorization: Bearer ...` si un access token a été fourni.
4. Appelle `fetch(API_BASE + path, ...)`.
5. Une panne de transport est convertie en `SessionRequestError(0, ...)`.
6. Essaie de lire JSON; une réponse non JSON devient `null`.
7. Si le statut HTTP échoue ou si l’enveloppe n’indique pas `success`, lève une erreur avec le message du backend si disponible.
8. Sinon retourne `json.data` typé `T`.

#### `refreshSession()`

`refreshPromise` est une promesse partagée. Si un renouvellement est déjà en cours, l’appel retourne cette promesse au lieu d’en créer une seconde. La tâche lit la session; sans refresh token, elle nettoie le stockage et renvoie `false`. Sinon elle poste le refresh token à `/api/auth/refresh`, sauvegarde les jetons tournés tout en conservant l’objet `user`, et renvoie `true`. Toute erreur nettoie la session et renvoie `false`. `finally` remet le verrou à `null`, qu’il y ait réussite ou échec.

#### `loginSession(email, password)`

Envoie `POST /api/auth/login` avec un corps JSON. La réponse typée `LoginResponse` est stockée avec les deux jetons. La fonction retourne uniquement `result.user`, ce qui évite aux composants UI de manipuler les secrets de session.

#### `restoreSession()`

1. Lit la session locale; sans session, retourne immédiatement `null`.
2. Appelle `/api/auth/me` avec l’access token afin de revalider l’identité auprès du backend et récupérer le profil courant.
3. En cas de succès, remplace le `user` local par celui de l’API et retourne cet utilisateur.
4. Si la requête échoue pour une raison autre qu’un `401`, la fonction retourne `null`; si c’est une erreur HTTP non réseau, elle supprime aussi les jetons. Pour une panne réseau (`status === 0`), le code retourne `null` sans les effacer.
5. Sur `401`, appelle `refreshSession`. Si le renouvellement réussit, relit la session et retente `/me` avec le nouvel access token.
6. Si cette seconde vérification échoue, efface la session et retourne `null`.

#### `logoutSession()`

Lit la session, efface immédiatement les copies locales puis, si un refresh token existait, envoie `POST /api/auth/logout`. L’erreur de révocation réseau est ignorée ici : l’utilisateur est quand même déconnecté dans son navigateur. Le backend peut alors conserver une session jusqu’à expiration si le serveur n’a pas reçu la demande.

### 16.6 `frontend/src/services/api.ts` — client des fonctionnalités

#### `ROLE_HOMES`

Objet typé `Record<UserRole, string>` : chaque valeur autorisée du type `UserRole` doit avoir une route de destination. Le compilateur signale un rôle manquant lors de l’édition. Ce mapping sert au retour post-connexion.

#### `ApiError`

Erreur applicative frontend avec `status` HTTP, `code` backend et `message` affichable. Une page peut afficher le message et, si besoin, adapter son comportement à `status` sans reparcourir la réponse brute.

#### `apiRequestFull<T, M>()`

1. Construit les headers, lit le stockage et ajoute l’access token actuel.
2. Ajoute le type JSON si le corps n’est pas un `FormData`.
3. Envoie `fetch`. Une erreur réseau devient `ApiError` de statut `0` et code `NETWORK_ERROR`.
4. Pour une réponse `401`, si `allowRefresh` et si la route n’est ni login ni refresh, tente `refreshSession()`. Si cela réussit, rejoue la requête une seule fois avec `allowRefresh = false`.
5. Parse la réponse. Une erreur HTTP ou une enveloppe sans succès devient `ApiError`.
6. Retourne `{ data, meta }`. Le test `json.data !== undefined` permet de gérer l’enveloppe habituelle et un format de réponse sans champ `data`.

Le paramètre générique `T` décrit les données et `M` les métadonnées; il n’effectue pas de validation runtime. C’est le backend qui valide les entrées; côté frontend, ces génériques améliorent le typage et l’autocomplétion.

`apiFetch<T>()` appelle le client complet, puis retourne seulement `response.data`. Utiliser `apiRequestFull` est nécessaire lorsqu’une page a aussi besoin de `meta` (par exemple les totaux de pagination).

### 16.7 `src/middlewares/authenticate.ts` — identité et rôle côté serveur

#### `createAuthenticate(users, sessions)`

La fonction reçoit deux dépôts par défaut : `UserRepository` et `RefreshTokenRepository`. Les paramètres injectables rendent le middleware remplaçable dans les tests avec des fakes. Elle renvoie un `RequestHandler` Express.

Au passage d’une requête :

1. Lit l’en-tête `authorization` et exige le préfixe exact `Bearer `.
2. Passe la partie après le préfixe à `verifyAccessToken`. Une signature invalide ou une expiration provoque `401`.
3. En parallèle (`Promise.all`), charge l’utilisateur par `sub` et vérifie la session `sid` active.
4. Refuse un utilisateur absent/inactif.
5. Refuse si `authVersion` ne correspond pas au claim `ver` ou si la session a été révoquée.
6. Ajoute à `request.auth` les champs de confiance nécessaires aux routes suivantes : id, e-mail, rôle, session et date de vérification.
7. Appelle `next()` pour continuer; `.catch(next)` envoie une erreur inattendue au middleware d’erreur Express.

Le token seul ne suffit donc pas : la requête confirme aussi que l’utilisateur et sa session sont encore actifs en base.

#### `authorize(...roles)`

Retourne un middleware configuré avec une liste de rôles autorisés. Il refuse sans `request.auth` (401), refuse avec un rôle non présent (403), et continue sinon. Exemple d’usage dans le routeur : `authorize('admin', 'teacher')`.

#### `requireVerifiedEmail`

Vérifie qu’une identité authentifiée existe et que `emailVerifiedAt` est renseigné. Sans identité, réponse 401; sans vérification e-mail, réponse 403 avec le code `EMAIL_NOT_VERIFIED`; sinon, la requête continue.

### 16.8 `frontend/src/types.ts` — contrats de données UI

- `UserRole` est une union littérale : seul `admin`, `teacher` ou `learner` est accepté statiquement.
- `User` décrit les champs que les pages utilisent et distingue propriétés optionnelles (`?`) et nullable (`| null`). Un champ nullable peut être explicitement vide; un champ optionnel peut être absent.
- `LoginResponse` décrit la réponse de connexion, incluant les jetons et informations d’expiration.
- `CourseStatus` et `EnrollmentStatus` limitent les statuts possibles à des valeurs connues.
- `Course`, `CourseModule`, `CourseLesson`, `Enrollment` expriment la structure métier et les relations chargées en option (`teacher?`, `modules?`, `course?`). Une relation optionnelle peut ne pas avoir été incluse dans cette réponse réseau.
- `PaginationMeta` décrit les champs de pagination affichés par les listes.

Ces interfaces facilitent la programmation, mais disparaissent à la compilation. Elles ne nettoient pas et ne valident pas automatiquement les réponses d’un serveur.

### 16.9 `src/app.ts` et `src/server.ts` — assembler puis démarrer

Dans `app.ts`, `initializeModels()` déclare les relations avant usage. `express()` crée l’application. `disable('x-powered-by')` retire un en-tête de version. `trust proxy` configure l’interprétation des adresses proxy. Les `app.use(...)` successifs enregistrent les middlewares dans leur ordre d’exécution : identifiant, logs, Helmet, CORS, parseurs, rate limit, puis routeurs. Les gestionnaires `notFound` et `errorHandler` sont placés à la fin pour recevoir les chemins non trouvés et erreurs non traitées.

`server.ts` contient `bootstrap()` : contrôle de sécurité de configuration, connexion SQL, création du serveur HTTP et `listen(PORT)`. `SIGINT` et `SIGTERM` appellent `shutdown`, qui ferme le serveur, déconnecte Sequelize, puis termine le processus. Le `catch` final journalise une erreur fatale et quitte avec le code 1.

### 16.10 Comment commenter les autres fichiers métier

Pour lire, par exemple, `course.routes.ts`, lire chaque déclaration comme une chaîne de fonctions exécutées dans l’ordre : le chemin matche, `authenticate` remplit l’identité, `requireVerifiedEmail` ajoute une condition, `authorize` contrôle le rôle, `validateBody` valide le JSON, puis `asyncHandler(CourseController.create)` appelle le contrôleur. Un middleware absent de cette chaîne n’est pas implicitement exécuté par le nom du fichier.

Dans un contrôleur, repérer successivement `request.params`, `request.query`, `request.body` et `request.auth`; ils correspondent respectivement aux paramètres d’URL, filtres de query, contenu envoyé et identité authentifiée. Le contrôleur appelle ensuite une méthode de service et transforme son résultat en réponse HTTP. Dans un service, suivre les validations métier et les appels repository. Dans un repository, suivre les méthodes Sequelize comme `findByPk`, `findAndCountAll`, `create`, `update` ou `destroy`, qui correspondent à des opérations de lecture/écriture.

Pour une explication littérale de chaque fonction d’un autre fichier (par exemple chaque page, service ou modèle), appliquer la même méthode : lire la fonction complète, commenter les entrées, les branches, les appels sortants, l’effet persistant et les erreurs. Le présent guide détaille les chemins centraux utilisés par la session et le routage; il ne remplace pas les commentaires ligne à ligne de toutes les pages du dépôt.

### 16.11 Services métier : lecture des méthodes principales

#### Authentification — `src/modules/auth/auth.service.ts`

Le constructeur reçoit des repositories, un transport d’e-mail et des dépendances configurables. Les implémentations réelles sont utilisées par défaut; les tests peuvent injecter des fakes.

| Méthode | Ce que fait la fonction dans le code |
|---|---|
| `register(input, context)` | Recherche un e-mail existant, hash le mot de passe, crée un compte apprenant, crée un token de vérification, envoie le mail, émet une session et écrit un événement d’audit. La réponse contient `toSafeJSON()` et les jetons. |
| `login(input, context)` | Charge le compte et vérifie le hash. Pour un e-mail inconnu, utilise un hash factice afin de rendre le temps de traitement plus uniforme. Refuse les comptes verrouillés, invalides ou inactifs; incrémente les échecs et calcule éventuellement `lockedUntil`; en cas de succès, enregistre la date de connexion, crée les jetons et audite. |
| `refresh(rawToken, context)` | Vérifie le JWT, recherche sa version hashée, compare `sub`, `sid`, `jti`, puis vérifie expiration, révocation, état du compte et `authVersion`. Crée un nouveau refresh token et remplace l’ancien. Un refresh token déjà remplacé déclenche le traitement de réutilisation. |
| `logout(rawToken, context)` | Cherche l’enregistrement par hash, révoque toute la famille de session et audite. Si aucun token ne correspond, la fonction termine sans erreur, donc la déconnexion peut être répétée. |
| `logoutAll(userId, context)` | Exige un compte existant, révoque toutes les sessions, incrémente `authVersion` et audite. |
| `me(userId)` | Charge l’utilisateur avec `requireUser` et retourne sa projection publique `toSafeJSON()`. |
| `updateProfile(userId, name)` | Change le nom; transforme un résultat absent en erreur 404; retourne la version publique. |
| `changePassword(...)` | Vérifie l’ancien mot de passe, refuse le même mot de passe, hash le nouveau, invalide les liens de reset, révoque les sessions et enregistre l’audit. |
| `forgotPassword(email, context)` | Pour un compte actif, génère un token temporaire et lance l’envoi du mail sans attendre le SMTP. La réponse reste générique même si l’e-mail n’existe pas, afin de ne pas révéler les comptes. |
| `resetPassword(input, context)` | Recherche le token par hash; contrôle type, consommation, date, compte et contexte; refuse un nouveau mot de passe identique; consomme le token via `claim`, change le hash et révoque les sessions. |
| `resendVerification(userId, context)` / `verifyEmail(...)` | Le premier regénère un lien si l’adresse n’est pas vérifiée. Le second valide un token temporaire, marque l’adresse vérifiée et consomme le token. |
| `changeEmail(...)` | Contrôle le compte et le nouvel e-mail, change l’adresse, la marque comme non vérifiée, envoie un lien de confirmation, invalide les anciennes sessions/liens selon le flux et audite. |
| `listSessions(...)` / `revokeSession(...)` | Liste les sessions du compte et permet de révoquer une session appartenant à cet utilisateur. La vérification de propriété empêche de révoquer une session arbitraire par son seul ID. |
| `deactivateAccount(...)` | Vérifie la confirmation de désactivation, désactive le compte, révoque les sessions et invalide les tokens temporaires. |
| `issueTokens`, `tokenPair`, `buildRefreshRecord` | Helpers privés qui construisent les claims JWT, identifiant de session, durée, token brut à renvoyer et enregistrement hashé à persister. |
| `issueOneTimeToken(...)` | Génère un token éphémère, ne stocke que son hash, sa date d’expiration, son usage et le hash de contexte. |
| `handleRefreshReuse(...)` | Traite le rejeu d’un token déjà remplacé en révoquant la famille et en écrivant un audit de sécurité. |
| `requireUser(...)`, `recordAudit(...)` | Helpers communs de recherche avec 404 et d’écriture d’audit. L’échec d’audit est journalisé pour ne pas transformer une mutation déjà appliquée en réponse HTTP faussement échouée. |

`context` désigne les informations de la requête utiles à la sécurité (ex. IP et user-agent); ce n’est pas l’objet utilisateur. La fonction d’audit facilite l’analyse après coup, tandis que `toSafeJSON()` évite d’envoyer le hash du mot de passe ou des champs internes au navigateur.

#### Utilisateurs — `src/modules/users/user.service.ts`

- `create(actorId, input)` refuse un e-mail déjà utilisé, hash le mot de passe, persiste rôle/état/vérification demandés par l’admin, puis audite l’acteur.
- `show(userId)` et `requireUser(id)` font la recherche et produisent une erreur 404 si rien n’existe.
- `list(input)` demande les résultats paginés au repository, convertit chaque User en JSON sûr et calcule `total_pages = ceil(total / perPage)`.
- `updateRole(...)` interdit à l’admin de retirer son propre rôle, protège le dernier admin actif, révoque les sessions de la cible et journalise ancien/nouveau rôle.
- `updateActive(...)` interdit de se désactiver soi-même, protège le dernier admin; une désactivation révoque les sessions.
- `revokeSessions(...)` révoque toutes les sessions, augmente la version de sécurité et audite.
- `securityEvents(userId)` transforme les modèles d’audit en objets destinés à l’API.
- `recordAudit(...)` écrit l’audit; en cas d’erreur, Pino reçoit un avertissement avec événement et cible.

#### Cours — `src/modules/courses/course.service.ts`

- `assertCanManageCourse(course, actor)` autorise un administrateur ou le formateur propriétaire du cours. C’est le contrôle de propriété qui complète le middleware de rôle.
- `list(page, limit)` transmet la pagination au repository et convertit les modèles en objets publics.
- `show(id)` retourne 404 si le cours est absent.
- `create(teacherId, input)` crée un cours en `DRAFT`; le formateur provient de la session, la description absente devient `null`.
- `update(...)` charge et autorise le cours, puis ne transmet à Sequelize que les propriétés réellement présentes. Ainsi un `PATCH` ne vide pas les champs omis.
- `deleteDraft(...)` exige que le statut soit `DRAFT`, puis place `isDeleted` à vrai : c’est une suppression logique, pas nécessairement un `DELETE` SQL.
- `publish(...)` change le statut en `PUBLISHED` après contrôle de propriété.
- `addModule(...)` contrôle l’accès au cours puis crée son module.
- `addLesson(...)` charge le module et son cours, refuse les données absentes/supprimées, contrôle le propriétaire puis crée la leçon.

#### Inscriptions — `src/modules/enrollments/enrollment.service.ts`

- `selfEnroll(courseId, actor)` inscrit l’utilisateur de la session et gère les vérifications de disponibilité/doublon prévues dans la méthode.
- `listEnrollmentsByCourse(...)` charge les inscriptions du cours et applique les contrôles d’accès présents au service/repository.
- `manualEnroll(...)` inscrit un utilisateur cible en contrôlant cours et cible.
- `myEnrollments(actor)` ne demande que les inscriptions de l’utilisateur courant, avec les informations nécessaires à la page apprenant.
- `updateProgress(...)` vérifie l’inscription et la leçon, écrit la progression puis actualise éventuellement l’état d’achèvement de l’inscription.
- `bulkEnroll(...)` traite plusieurs utilisateurs, évite les doublons et renvoie un bilan des lignes traitées.

Pour une modification de règle, lire la méthode entière et ses appels repository/tests : le tableau résume l’intention, mais la condition exacte réside dans les branches du code.

### 16.12 Lire contrôleurs, schémas, repositories et modèles

#### Contrôleurs

Les contrôleurs convertissent HTTP en appel métier. `request.params` vient des segments `:id`; `request.query` contient les filtres d’URL après `?`; `request.body` contient le JSON posté; `request.auth` est l’identité établie par `authenticate`.

- `AuthController` transmet les données de connexion et construit le `SessionContext`; pour les routes privées, il passe l’ID authentifié au service.
- `UserController` passe aussi l’ID de l’administrateur acteur pour permettre les règles contre l’auto-révocation et pour l’audit.
- `CourseController` passe le formateur de `request.auth` à la création; le client ne peut donc pas choisir le propriétaire en envoyant un autre `teacherId`.
- `EnrollmentController` prend l’apprenant courant dans `request.auth` pour `/me`, auto-inscription et progression.

Le contrôleur appelle un service puis `sendSuccess(...)`. S’il lève une erreur, `asyncHandler` la propage au gestionnaire d’erreur; le contrôleur n’a pas besoin de répéter un `try/catch` sur chaque méthode.

#### Schémas Zod

`validateBody`, `validateParams` et `validateQuery` exécutent les schémas sur le JSON, les segments d’URL et les paramètres de recherche respectivement. `.email()` vérifie une adresse; `.min()`/`.max()` imposent des limites; `.enum()` restreint une valeur; `z.coerce.number()` convertit une query string en nombre; `.optional()` autorise l’absence; `.default()` donne une valeur par défaut; `.trim()` retire les espaces en bordure. Une validation croisée peut comparer deux champs, comme le mot de passe et sa confirmation.

Les types TypeScript décrivent les données pour le compilateur. C’est `parse`/la validation Zod au runtime qui contrôle effectivement les octets reçus par le serveur.

#### Repositories

Les repositories encapsulent les appels Sequelize. `findByPk` cherche une clé primaire; `findOne` cherche une ligne selon `where`; `findAndCountAll` récupère la page et son nombre total; `create` insère; `update` modifie; `destroy` supprime. `include` charge des relations, `attributes` sélectionne les colonnes. Les interfaces `I...Repository` permettent d’injecter des fakes en test plutôt que de se connecter à MySQL.

#### Modèles

`initModel(sequelize)` déclare table, colonnes, types SQL, contraintes et valeurs par défaut. `hasMany`/`belongsTo` déclarent les relations après initialisation. L’option `as` fixe le nom de la relation utilisé par `include`. `toSafeJSON()` construit explicitement la forme exportable et doit exclure hash, tokens et autres colonnes privées.

### 16.13 Lire les pages React et leurs événements

Les écrans suivent généralement le circuit : props → états locaux (`useState`) → chargement initial (`useEffect`) → client API → mise à jour d’état → nouveau rendu.

| Fichier | Ce que ses blocs font |
|---|---|
| `HomePage.tsx` | Reçoit l’utilisateur et le callback logout; affiche l’accueil et les CTA adaptés à l’état de connexion. |
| `LoginPage.tsx` | Garde les champs/erreurs dans des états; `onSubmit` empêche le rechargement HTML, appelle `onLogin`; les boutons démo ne font que préremplir les champs. |
| `LearnerCoursesPage.tsx` | L’effet initial charge cours et inscriptions; les états gardent recherche, filtres, listes et erreurs; un clic d’inscription appelle l’API puis met à jour l’affichage. |
| `TeacherCoursesPage.tsx` | Charge les cours et déclenche création/édition/publication/suppression de brouillon par appels API; les erreurs serveur doivent être affichées à l’écran. |
| `AdminUsersPage.tsx` | Charge les utilisateurs, garde les filtres/formulaires et appelle les routes d’administration; les règles de dernier administrateur sont appliquées au backend. |
| `ProfilePage.tsx` | Affiche l’utilisateur courant et envoie les modifications du profil au serveur; un changement de texte local ne persiste pas sans requête API. |

En JSX, `{condition && <Bloc />}` rend conditionnellement; `items.map(...)` convertit chaque item en élément; `key={item.id}` stabilise l’identité des lignes pour React. `onClick`/`onSubmit` associent une fonction à un événement; `preventDefault()` désactive le rechargement classique du formulaire.

### 16.14 `AppShell.tsx` et SVG du menu

`useLocation()` lit le chemin actif; `useNavigate()` permet une navigation déclenchée par une fonction; `sidebarOpen` suit l’ouverture mobile du menu. Les objets `ROLE_LABELS` et `roleItems` servent à choisir les libellés/liens visibles selon le rôle reçu. Ce sont des choix d’affichage.

`SidebarIcon` retourne un SVG suivant son `switch`. `viewBox` définit le repère vectoriel; `path`, `circle`, `rect` décrivent les traits; `stroke="currentColor"` reprend la couleur CSS du texte. Les SVG restent nets quelle que soit la taille et `aria-hidden` évite de répéter vocalement une icône décorative déjà accompagnée d’un libellé.

Un effet applique les classes CSS du rôle au `body` et les retire en cleanup. Un autre synchronise `sidebar-open`. Le dernier écoute `Escape` puis retire son event listener au démontage. `initials` coupe le nom en mots et compose un avatar de deux lettres; `handleLogout` ferme le menu, attend la déconnexion puis navigue vers `/`.

### 16.15 CSS, helpers, scripts et syntaxe fréquente

`variables.css` définit les tokens CSS; `base.css` les règles générales; `layout.css` les grilles et zones; `components.css` les styles des boutons, cartes, tableaux et formulaires. `var(--token)` réutilise une variable; une media query adapte le rendu à la largeur d’écran.

Dans `src/shared`, `password.ts` centralise hash/comparaison, `token.ts` centralise signature/vérification/hash des tokens, `errors.ts` fournit les erreurs avec statut/code, `api-response.ts` uniformise les réponses, et `async-handler.ts` relie les rejets de promesses au flux d’erreurs Express.

Une migration expose en général `up` (appliquer le changement) et `down` (l’annuler). Changer le modèle TypeScript seul ne modifie pas une base déjà créée. Un seeder insère des données de démonstration. `db:reset` détruit la base configurée avant de la recréer.

Pour lire les expressions :

- `await fn()` suspend la fonction `async`; un rejet saute au `catch` ou au handler Express.
- `a ?? b` utilise `b` uniquement si `a` est `null` ou `undefined` (contrairement à `a || b`, qui traite aussi chaîne vide, zéro et faux).
- `{ ...(condition ? { field: value } : {}) }` compose un objet partiel; les propriétés omises d’un `PATCH` restent inchangées.
- `Promise.all([a(), b()])` attend plusieurs opérations lancées en parallèle; il rejette si une opération échoue.
- `try/catch/finally` permet respectivement d’exécuter, traiter l’erreur et toujours libérer une ressource/variable de verrou.
- `value!` est une assertion non nulle TypeScript; elle rassure le compilateur, mais ne vérifie rien à l’exécution.
- `as SomeType` est une assertion de type, pas une conversion/validation des données.

## 17. Portée de l’explication du code

Le guide explique maintenant instruction par instruction les points d’entrée React, routes, session, client API, middleware d’authentification et la structure d’appel métier, puis détaille les méthodes principales des services et pages. Il ne recopie pas le commentaire littéral de chaque ligne de tous les fichiers CSS, chaque attribut de toutes les migrations et chaque requête SQL Sequelize : cela ferait un duplicata du dépôt difficile à maintenir. Pour les autres fonctions, les sections ci-dessus donnent la méthode de lecture et indiquent les responsabilités exactes par couche.

