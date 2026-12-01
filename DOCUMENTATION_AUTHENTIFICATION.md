# Authentification — Cours En Ligne

Ce document explique le fonctionnement de l’authentification tel qu’il est implémenté dans le dépôt : connexion React, stockage/restauration de session, renouvellement et déconnexion, vérifications backend, jetons, sécurité et routes disponibles.

## 1. Périmètre actuel

L’interface React utilise réellement ces opérations d’authentification :

- connexion avec e-mail et mot de passe;
- restauration d’une session au rechargement de l’application;
- renouvellement automatique d’une session lorsque l’access token expire;
- déconnexion de l’appareil courant.

Après la connexion, le rôle renvoyé par le serveur sert à rediriger vers l’espace correspondant : apprenant (`/learner/courses`), formateur (`/teacher/courses`) ou administrateur (`/admin/users`). Ces pages sont actuellement des vues JSX statiques : elles ne chargent pas les données des cours ou des utilisateurs. Leur navigation n’accorde aucun droit supplémentaire.

Le backend expose aussi d’autres opérations liées aux comptes (inscription, vérification e-mail, récupération du mot de passe, profil et sessions). Elles sont décrites ici pour expliquer le code serveur, mais elles ne sont pas toutes proposées par l’interface React actuelle.

## 2. Fichiers à connaître

| Fichier | Rôle dans le flux d’authentification |
|---|---|
| `frontend/src/pages/LoginPage.tsx` | Formulaire, validation de présentation, affichage d’erreurs et redirection après succès. |
| `frontend/src/App.tsx` | État global `user`, restauration au démarrage, orchestration login/logout et routeur. |
| `frontend/src/routes/routes.tsx` | Routes React et résolution des pages selon les paramètres d’URL. |
| `frontend/src/components/ProtectedRoute.tsx` | Attend la restauration puis redirige vers `/login` sans utilisateur. Il ne contrôle pas les rôles. |
| `frontend/src/components/AppShell.tsx` | Coque des espaces privés, profil de navigation et bouton de déconnexion. |
| `frontend/src/services/session.ts` | Stockage navigateur, appels login/me/refresh/logout et rotation locale des jetons. |
| `frontend/src/services/api.ts` | Client des appels API, bearer token, renouvellement automatique après `401`, destination de chaque rôle. |
| `frontend/src/types.ts` | Contrats TypeScript `User`, `UserRole` et `LoginResponse`. |
| `src/modules/auth/auth.routes.ts` | Déclare les routes Express publiques et privées du module auth. |
| `src/modules/auth/auth.controller.ts` | Convertit la requête HTTP en appel de service et forme la réponse. |
| `src/modules/auth/auth.service.ts` | Règles métier de connexion, émission/rotation/révocation des jetons et opérations de compte. |
| `src/modules/auth/auth.schema.ts` | Validation runtime des entrées HTTP avec Zod. |
| `src/middlewares/authenticate.ts` | Vérifie l’access token, le compte, la session, puis installe `request.auth`. |
| `src/shared/token.ts`, `src/shared/password.ts` | Signature/validation/hash des jetons et hash/comparaison des mots de passe. |
| `src/modules/auth/refresh-token.model.ts` et son repository | Persistance des sessions renouvelables et révocation atomique. |

## 3. Définitions utiles

| Terme | Définition dans ce projet |
|---|---|
| Authentification | Vérifier l’identité du compte qui envoie une requête. |
| Autorisation | Décider si cette identité a le droit de faire une action. Les rôles et permissions métier sont contrôlés dans l’API. |
| Session | Connexion persistante identifiée côté serveur par un `sessionId` (`sid`). Une même personne peut avoir plusieurs sessions. |
| JWT | Jeton signé qui transporte des claims. Le serveur peut vérifier sa signature et son expiration. Un JWT signé n’est pas automatiquement chiffré. |
| Access token | JWT de courte durée transmis dans `Authorization: Bearer ...` pour les routes privées. |
| Refresh token | JWT de plus longue durée utilisé pour demander une paire renouvelée. Il est associé à un enregistrement serveur. |
| Rotation | Remplacement du refresh token utilisé par un nouveau token; l’ancien est marqué comme remplacé et ne doit plus servir. |
| Révocation | Marquage côté serveur d’un token ou d’une session comme non valide avant son expiration. |
| Hash de mot de passe | Résultat bcrypt coûteux à calculer et non réversible, enregistré à la place du mot de passe. |
| Hash de token | SHA-256 du token brut. Le serveur compare le hash reçu au hash enregistré sans conserver le refresh token réutilisable en clair. |
| `sub` | Claim JWT représentant le sujet, ici l’ID de l’utilisateur. |
| `sid` | Claim de session, utilisé pour associer les requêtes et les jetons à une session serveur. |
| `jti` | Identifiant unique du JWT refresh, lié à un token précis. |
| `ver` / `authVersion` | Version de sécurité de l’utilisateur. Une différence invalide d’anciens jetons. |
| Middleware | Fonction Express exécutée avant le contrôleur. Ici, elle vérifie l’en-tête, le jeton et l’état de session. |

## 4. Parcours de connexion complet

```text
LoginPage
   │ email + mot de passe
   ▼
App.handleLogin → loginSession
   │ POST /api/auth/login
   ▼
Express → loginLimiter → validateBody(loginSchema)
   ▼
AuthController.login → AuthService.login
   │ recherche utilisateur + vérification bcrypt
   ▼
création session + access JWT + refresh JWT hashé en base
   │ réponse user + jetons
   ▼
sessionStore.save → état React user → redirection selon rôle
```

### 4.1 Formulaire React — `LoginPage.tsx`

La page garde `email`, `password`, `submitting` et les messages d’erreur dans `useState`. Ce sont des valeurs de présentation; elles ne constituent pas une session avant le succès de l’API.

Dans `handleSubmit` :

1. `preventDefault()` empêche le navigateur de recharger le document HTML.
2. L’e-mail est nettoyé avec `trim()`.
3. L’interface contrôle les champs vides et le format e-mail pour montrer des messages propres à l’application. Cette validation améliore l’usage; elle ne remplace pas la validation backend.
4. `onLogin(cleanEmail, password)` délègue l’authentification à `App`.
5. En cas de succès, la page navigue vers `destination` renvoyée par `App`.
6. En cas d’échec, l’exception est convertie en message affiché dans le formulaire.
7. `finally` remet le bouton à l’état normal même si l’appel échoue.

Les boutons de comptes de démonstration préremplissent les deux champs. Ils ne créent pas de session locale et n’authentifient pas l’utilisateur eux-mêmes : il faut encore soumettre le formulaire, qui appelle l’API backend.

### 4.2 `App.tsx` orchestre la session

- `user: User | null` représente l’utilisateur reconnu par le serveur ou l’absence d’utilisateur.
- `isLoading` empêche les routes de décider trop tôt qu’une session persistée n’existe pas.
- L’effet de démarrage appelle `restoreSession()`. Son indicateur `cancelled` évite les mises à jour React après démontage.
- `handleLogin` appelle `loginSession`, affecte l’utilisateur reçu à l’état et retourne l’URL de son rôle via `ROLE_HOMES`.
- `handleLogout` vide l’état React immédiatement puis appelle `logoutSession()`.
- `BrowserRouter` fournit l’historique et le contexte de routage à `AppRoutes`.

`ROLE_HOMES` est une table de navigation : elle choisit l’espace d’arrivée. Elle n’est pas un contrôle de permission. Les pages peuvent être directement saisies dans l’URL; chaque permission sur une donnée réelle doit donc être contrôlée par le backend.

## 5. Stockage et session côté navigateur

Dans `frontend/src/services/session.ts`, la constante `SESSION_KEY` fixe la clé de stockage. La structure `StoredSession` est composée de :

```text
user + accessToken + refreshToken
```

### `sessionStore.read()`

Lit d’abord `sessionStorage`, puis `localStorage`. Elle parse le JSON, vérifie la présence d’un utilisateur, accepte uniquement les rôles connus (`learner`, `teacher`, `admin`) et exige un access token. Une erreur de stockage ou de JSON donne `null` plutôt que de faire planter l’application.

Cette vérification locale sert à reconnaître la forme attendue. Elle ne prouve pas que la session est encore valide : seul `/api/auth/me` permet de la revalider côté serveur.

### `sessionStore.save()` et `clear()`

`save()` sérialise l’objet puis écrit la même valeur dans les deux stockages. `clear()` retire la clé dans les deux. `sessionStorage` survit au rechargement de l’onglet mais pas à sa fermeture; `localStorage` persiste après fermeture. Comme le code écrit dans les deux, la session peut rester persistée via `localStorage`.

### Note de sécurité sur le stockage

Ces jetons sont accessibles au JavaScript de la page. Une faille XSS pourrait donc les lire. C’est la stratégie actuelle du frontend; ce n’est pas un cookie `HttpOnly`. Une migration vers des cookies `HttpOnly`, `Secure`, `SameSite` nécessiterait une adaptation coordonnée frontend/backend et une politique CSRF appropriée.

## 6. Restaurer une session au chargement

`restoreSession()` suit ces étapes :

1. Lire `sessionStore`; sans session locale, retourner `null`.
2. Envoyer `GET /api/auth/me` avec l’access token.
3. Si le serveur répond, sauvegarder le profil courant renvoyé par l’API et retourner ce profil.
4. Si la réponse est `401`, appeler `refreshSession()`.
5. Après renouvellement, relire les jetons et refaire `/me` avec le nouvel access token.
6. Si le renouvellement ou le second `/me` échoue, vider les données locales et retourner `null`.

Si l’erreur est une panne réseau (`status === 0`), le code retourne `null` sans supprimer les jetons. L’application se présente alors comme déconnectée pour ce rendu, mais les données locales peuvent rester et être réessayées au prochain chargement.

`ProtectedRoute` affiche un écran d’attente tant que `isLoading` est vrai. Ensuite, il redirige vers `/login` s’il n’y a aucun utilisateur; sinon il affiche son enfant. Ce composant contrôle l’existence d’une identité côté interface, pas le rôle ni les permissions de l’API.

## 7. Requête HTTP de session — `requestData<T>()`

Le helper privé de `session.ts` :

1. crée des en-têtes à partir des options fournies;
2. ajoute `Content-Type: application/json` si nécessaire (sauf `FormData`);
3. ajoute `Authorization: Bearer <accessToken>` quand un access token est passé;
4. fait le `fetch` vers `API_BASE + path`;
5. transforme une panne réseau en `SessionRequestError` de statut `0`;
6. tente de parser JSON;
7. lève une erreur si HTTP échoue ou si `success` n’est pas vrai;
8. retourne le champ `data` de l’enveloppe.

`API_BASE` vient de `VITE_API_URL` et vaut une chaîne vide quand cette variable n’est pas configurée. Les chemins de session incluent déjà `/api`, par exemple `/api/auth/login`.

## 8. Renouvellement et rotation des jetons

### Client — `refreshSession()`

Le client lit le refresh token local puis envoie :

```http
POST /api/auth/refresh
Content-Type: application/json

{ "refresh_token": "…" }
```

À succès, il remplace les deux jetons en stockage tout en conservant le profil local. En cas d’erreur, il efface le stockage et retourne `false`.

`refreshPromise` est un verrou partagé : si plusieurs requêtes rencontrent un `401` simultanément, elles attendent la même opération de renouvellement au lieu de présenter en parallèle le même refresh token à usage unique.

### Backend — vérification et rotation

`AuthService.refresh()` :

1. vérifie la signature et les claims du refresh JWT;
2. calcule son SHA-256 et recherche cet enregistrement en base;
3. compare le sujet (`sub`), la session (`sid`) et l’identifiant du jeton (`jti`);
4. refuse un token révoqué ou expiré;
5. vérifie que le compte existe, est actif et possède la même `authVersion`;
6. génère le prochain refresh token et son hash;
7. `RefreshTokenRepository.rotate()` utilise une transaction SQL et un verrou de ligne pour marquer l’ancien token révoqué/remplacé et créer le nouveau;
8. renvoie l’access token et le refresh token suivants.

Si un ancien refresh token déjà remplacé est présenté, `handleRefreshReuse()` révoque toute la famille de session, augmente la version de sécurité du compte, écrit un événement d’audit et renvoie `TOKEN_REUSE_DETECTED`.

### Renouvellement transparent des appels métier

`frontend/src/services/api.ts` ajoute le bearer token à une requête API. Lors d’un `401`, sauf pour les routes login et refresh, il appelle `refreshSession()`, puis rejoue la requête une seule fois (`allowRefresh = false` au second passage). Si le retry échoue, l’erreur est présentée à l’appelant comme `ApiError`.

## 9. Déconnexion

`AppShell` appelle `onLogout`, reçu de `App.tsx`. Celui-ci met immédiatement `user` à `null` puis exécute `logoutSession()`.

`logoutSession()` :

1. lit le refresh token local;
2. efface les données des deux stockages immédiatement;
3. si un refresh token existait, envoie `POST /api/auth/logout` avec ce token;
4. ignore l’erreur réseau de révocation côté client, puisque la déconnexion locale a déjà été effectuée.

Le serveur calcule le hash du refresh token, trouve la session puis révoque sa famille. Sans refresh token connu, l’endpoint répond quand même avec un succès idempotent. Une déconnexion globale de toutes les sessions est une autre opération backend (`POST /api/auth/logout-all`), distincte du bouton actuel.

## 10. Vérifications backend d’une requête protégée

`authenticate` dans `src/middlewares/authenticate.ts` est le garde d’identité :

1. exige l’en-tête `Authorization` avec le préfixe `Bearer `;
2. vérifie le JWT access (signature, expiration, type, sujet, version et session);
3. charge en parallèle l’utilisateur et cherche une session active par utilisateur + `sid`;
4. refuse un compte absent ou désactivé;
5. refuse une session révoquée ou une version `authVersion` différente;
6. place les informations contrôlées par le backend dans `request.auth`;
7. appelle `next()` pour autoriser l’exécution du middleware/contrôleur suivant.

`authorize('admin')` est un contrôle de rôle distinct. `requireVerifiedEmail` est un contrôle d’état du compte distinct. Ils sont utilisés sur les routes métier concernées; il ne faut pas les confondre avec `ProtectedRoute` React.

Lors d’une opération de connexion, le serveur reçoit l’IP et le user-agent via `sessionContext()` dans `auth.controller.ts`. Les valeurs sont bornées à 45 et 255 caractères avant stockage.

## 11. Mots de passe, validation et verrouillage

### Hash bcrypt

`src/shared/password.ts` utilise `bcryptjs` avec 12 tours (`HASH_ROUNDS = 12`).

- `hashPassword(password)` produit le hash stockable;
- `verifyPassword(password, hash)` compare un candidat au hash sans jamais déchiffrer le hash.

Le modèle utilisateur conserve `passwordHash`, jamais le mot de passe brut. `User.toSafeJSON()` ne renvoie ni `passwordHash`, ni `authVersion`, ni compteur d’échecs.

### Schéma de connexion

`loginSchema` valide l’e-mail normalisé (trim, minuscules, format e-mail, limite de longueur) et un mot de passe non vide. Les règles de complexité plus strictes (longueur, majuscule, minuscule, chiffre) servent à créer/changer un mot de passe; la connexion vérifie une valeur déjà créée.

La validation frontend est uniquement destinée à afficher tôt un message utile. La validation Zod du backend est le contrôle d’exécution pour les requêtes réseau.

### Limitation et verrouillage

Le limiteur login est configuré à 10 tentatives par fenêtre de 15 minutes, avec `skipSuccessfulRequests: true`. Sa clé combine une clé réseau et un hash de l’identité normalisée plutôt que de conserver l’e-mail brut dans le store. Le compte peut aussi être verrouillé après le seuil configuré par `LOGIN_MAX_ATTEMPTS`; la durée vient de `LOGIN_LOCK_MINUTES`.

La limite générale est configurée par `RATE_LIMIT_WINDOW_MS` et `RATE_LIMIT_MAX`. La configuration par défaut du code est une fenêtre de 60 secondes et un plafond de 600 requêtes. Les routes d’inscription utilisent un plafond séparé (60/15 minutes); les opérations de récupération/vérification partagent un plafond de 5/15 minutes.

Pour une identité inconnue, `AuthService.login()` vérifie un hash factice au lieu de s’arrêter avant bcrypt. Cela réduit la différence de temps de réponse qui pourrait révéler si l’adresse possède un compte.

## 12. Routes backend d’authentification

Toutes les routes sont préfixées par `/api/auth`, car `app.ts` monte `authRouter` sur ce chemin.

### Routes publiques dans l’interface actuelle

| Méthode et chemin | Fonction |
|---|---|
| `POST /api/auth/login` | Vérifier les identifiants et créer une session. |
| `POST /api/auth/refresh` | Renouveler/faire tourner une paire de jetons. |
| `POST /api/auth/logout` | Révoquer la session indiquée par son refresh token. |

### Autres routes backend disponibles

| Méthode et chemin | Fonction |
|---|---|
| `POST /api/auth/register` | Créer un compte apprenant et démarrer la vérification e-mail. |
| `POST /api/auth/forgot-password` | Demander un lien de réinitialisation. La réponse ne révèle pas si l’e-mail existe. |
| `POST /api/auth/reset-password` | Consommer un lien et changer le mot de passe. |
| `POST /api/auth/email/verify` | Consommer un lien de vérification d’adresse. |
| `GET /api/auth/me` | Lire le profil courant; exige un access token valide. |
| `PATCH /api/auth/profile` | Modifier le profil; authentifié. |
| `PATCH /api/auth/password` | Changer le mot de passe; authentifié et confirmation de l’ancien mot de passe. |
| `POST /api/auth/email/change` | Demander le changement d’adresse; authentifié. |
| `POST /api/auth/email/verification-notification` | Renvoyer un lien de vérification; authentifié. |
| `POST /api/auth/logout-all` | Révoquer toutes les sessions du compte courant; authentifié. |
| `GET /api/auth/sessions` | Lister les sessions du compte courant; authentifié. |
| `DELETE /api/auth/sessions/:sessionId` | Révoquer une session appartenant au compte courant; authentifié. |
| `DELETE /api/auth/account` | Désactiver le compte après confirmation; authentifié. |

Dans `auth.routes.ts`, les routes déclarées avant `authRouter.use(authenticate)` sont publiques (mais certaines ont une limitation de débit et toutes ont une validation). Les routes déclarées après ce middleware héritent de l’authentification.

## 13. Vérification e-mail et jetons à usage unique

`OneTimeToken` sert aux usages tels que `verify_email` et `reset_password`. Le token brut n’est pas conservé : sa valeur est hachée, une date d’expiration et une date de consommation sont stockées, et le token est lié à un contexte de compte via `contextHash`.

Le serveur refuse un token absent, expiré, déjà consommé, lié à un autre état de compte ou utilisé pour une autre finalité. La consommation atomique empêche deux requêtes concurrentes de réutiliser le même lien.

Le mode mail `log` sert au développement : les liens sont journalisés au lieu d’être envoyés via un vrai serveur. La production exige `MAIL_DRIVER=smtp`.

## 14. Modèle des données de session et audit

### `users`

Le modèle `User` conserve notamment l’e-mail, le hash de mot de passe, le rôle, `isActive`, `emailVerifiedAt`, `authVersion`, les échecs de connexion, le verrouillage et la dernière connexion.

### `refresh_tokens`

Une ligne est associée à l’utilisateur et au `sessionId`; elle conserve le hash du token, son `jti`, sa date d’expiration, révocation/remplacement, une date de détection de réutilisation et les métadonnées IP/user-agent. La relation `replacedById` crée le lien entre ancien et nouveau token.

### `auth_audit_events`

Enregistre les événements comme connexion réussie/échouée, renouvellement, déconnexion ou réutilisation détectée. L’adresse e-mail est représentée par un hash dans le champ `emailHash`. L’adresse IP, le user-agent et les métadonnées d’événement servent au suivi de sécurité.

## 15. Rôle des jetons JWT

### Access token

Émis par `signAccessToken()` avec `JWT_ACCESS_SECRET`. Ses claims incluent l’ID sujet, l’e-mail, le rôle, `type: 'access'`, `sid`, `ver` et son expiration. Le middleware vérifie la signature puis relit l’état actuel en base; il ne se fie pas au rôle du token comme seul contrôle durable.

### Refresh token

Émis par `signRefreshToken()` avec un secret séparé. Ses claims incluent `sub`, `sid`, `jti`, `ver`, `type: 'refresh'` et son expiration. Le token brut est transmis au navigateur, tandis que SHA-256 est enregistré dans MySQL.

Les noms de secrets ne sont pas leurs valeurs. Les deux secrets doivent être aléatoires, longs et distincts en production. La configuration refuse les valeurs par défaut/exemple, des secrets identiques, l’exposition de tokens de debug et un mode mail autre que SMTP.

## 16. Erreurs et journaux

`session.ts` produit `SessionRequestError` avec un statut HTTP. `api.ts` produit `ApiError` avec `status`, `code` et `message`. L’interface de connexion affiche les erreurs de formulaire ou le message transmis par l’API.

Les cas courants comprennent :

- `401` : identifiants incorrects, access token invalide/expiré, session révoquée;
- `403` : rôle/permission refusé, ou adresse e-mail non vérifiée sur une opération qui l’exige;
- `429` : limite d’essais atteinte ou compte temporairement verrouillé;
- `0` côté client : problème réseau empêchant d’obtenir une réponse HTTP.

Le logger Pino masque notamment `Authorization`, les champs de mot de passe, refresh token, token ponctuel et cookies. Les secrets, mots de passe bruts et tokens reçus ne doivent jamais être ajoutés dans des logs ou dans ce document.

## 17. Variables liées à l’authentification

Les valeurs réelles doivent venir de `.env` ou de l’environnement de déploiement; elles ne doivent pas être copiées ici.

| Variable | Effet |
|---|---|
| `JWT_ACCESS_SECRET` | Clé de signature et vérification des access tokens. |
| `JWT_REFRESH_SECRET` | Clé distincte des refresh tokens. |
| `JWT_ACCESS_EXPIRES_IN` | Durée de vie d’un access token. Défaut de code : `15m`. |
| `JWT_REFRESH_EXPIRES_IN` | Durée de vie d’un refresh token. Défaut de code : `7d`. |
| `LOGIN_MAX_ATTEMPTS` | Nombre d’échecs avant verrouillage. Défaut de code : 5. |
| `LOGIN_LOCK_MINUTES` | Durée du verrouillage. Défaut de code : 15 minutes. |
| `EMAIL_VERIFICATION_TTL_MINUTES` | Durée d’un lien de vérification. Défaut de code : 1440 minutes. |
| `PASSWORD_RESET_TTL_MINUTES` | Durée d’un lien de réinitialisation. Défaut de code : 30 minutes. |
| `MAIL_DRIVER` | `log` pour le mode local ou `smtp` pour un serveur de mail. |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASSWORD`, `MAIL_FROM` | Paramètres de livraison mail. Les identifiants SMTP sont secrets. |
| `AUTH_EXPOSE_DEBUG_TOKENS` | Autorise l’exposition contrôlée de jetons de debug hors production; refusé par le contrôle de configuration en production. |

## 18. Démonstration locale

Les boutons de la page login permettent de préremplir les adresses démo. Les comptes sont insérés par les seeders backend; la page React ne crée pas de faux utilisateur et ne contourne pas l’API. Le mot de passe démo doit correspondre à celui préparé par le seeder de l’environnement.

Commandes usuelles depuis la racine du dépôt :

```bash
cp .env.example .env
npm ci
npm run db:create
npm run db:migrate
npm run db:seed
npm run dev
```

Dans un autre terminal :

```bash
npm run frontend:dev
```

La documentation OpenAPI du backend est servie sur `/api/docs`.

## 19. Limites et pistes de sécurité

- Les jetons navigateur sont accessibles au JavaScript, donc une XSS pourrait les lire. Une stratégie cookie `HttpOnly` réduirait cette exposition, avec les changements CSRF/cookies correspondants.
- Le store de rate limit est en mémoire selon le README : plusieurs instances backend demandent un store partagé pour appliquer une limite uniforme.
- Les autorisations restent exclusivement au backend; masquer les liens ou rediriger par rôle ne sécurise pas une API.
- Le front stocke actuellement la même session dans `sessionStorage` et `localStorage`; cette persistance longue est un choix à réévaluer selon le besoin produit.
- Les opérations sensibles devraient garder des logs dépourvus de données d’authentification brutes; la redaction Pino doit être conservée lors de l’ajout de nouveaux champs.

