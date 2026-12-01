# Documentation Complète du Module Courses & Contenus Pédagogiques

Cette documentation détaille l'intégralité du module **Courses** (Cours, Modules et Leçons) implémenté dans le backend Node.js / Express / TypeScript / Sequelize.

---

## 1. Architecture Générale et Principes de Conception

Le module respecte une architecture en couches étanche et modulaire :

```
src/modules/courses/
├── course.model.ts          # Modèle Sequelize Course (cours)
├── course-module.model.ts   # Modèle Sequelize CourseModule (modules pédagogiques)
├── course-lesson.model.ts   # Modèle Sequelize CourseLesson (leçons au sein d'un module)
├── course.schema.ts         # Schémas de validation Zod (entrées body et params)
├── course.repository.ts     # Abstraction et requêtes Sequelize (avec filtrage is_deleted)
├── course.service.ts        # Règles métier, contrôles de rôle et d'appartenance (ownership)
├── course.controller.ts     # Contrôleur HTTP Express (statuts 200/201, en-tête Location)
├── course.routes.ts         # Routeur Express avec chaînage des middlewares de sécurité
└── course.service.test.ts   # Suite complète de tests unitaires (Vitest)
```

### Standards de l'API
- **Format de réponse unifié (`sendSuccess`)** :
  ```json
  {
    "success": true,
    "data": { ... },
    "meta": {
      "request_id": "c8d0a84e-3f65-4f4e-a10c-3d142d7657d4"
    }
  }
  ```
- **Gestion du `request_id`** : extrait de l'en-tête `x-request-id` généré par le middleware de traçabilité.
- **En-têtes HTTP REST** :
  - Chaque ressource créée (`POST`) renvoie le code HTTP `201 Created` ainsi que l'en-tête `Location` pointant sur l'URI canonique de la ressource.
- **Validation Zod** : Nettoyage (`trim()`), bornage de longueur, validation des UUIDv4 sur les paramètres d'URL.

---

## 2. Modèle de Données et Base de Données

### 2.1. Soft Delete (`is_deleted`)
La suppression est **logique** et non physique.
- La table `courses` dispose d'une colonne dédiée `is_deleted` de type `BOOLEAN` (défaut `false`), indexée pour maximiser les performances de filtrage.
- Toute requête de lecture (`findById`, `list`) applique automatiquement `where: { isDeleted: false }`.
- Les modules et leçons liés à un cours dont le parent est marqué `is_deleted = true` ne sont plus accessibles.
- **Règle de gestion stricte** : Seuls les cours à l'état de **brouillon** (`status: 'DRAFT'`) peuvent faire l'objet d'un soft delete. Tenter de supprimer un cours publié (`PUBLISHED`) ou archivé (`ARCHIVED`) déclenche une erreur `400 Bad Request`.

### 2.2. Exclusion de la colonne `order`
Conformément aux spécifications, ni la table `course_modules` ni la table `course_lessons` ne contiennent de colonne `order`.

---

### 2.3. Schéma Relationnel des Tables

```mermaid
erDiagram
    users ||--o{ courses : "teacher_id"
    courses ||--o{ course_modules : "course_id"
    course_modules ||--o{ course_lessons : "module_id"

    courses {
        UUID id PK
        VARCHAR(190) title
        TEXT description
        UUID teacher_id FK
        ENUM status
        BOOLEAN is_deleted
        DATETIME created_at
        DATETIME updated_at
    }

    course_modules {
        UUID id PK
        UUID course_id FK
        VARCHAR(190) title
        TEXT description
        DATETIME created_at
        DATETIME updated_at
    }

    course_lessons {
        UUID id PK
        UUID module_id FK
        VARCHAR(190) title
        TEXT content
        DATETIME created_at
        DATETIME updated_at
    }
```

#### Table `courses`
| Colonne | Type | Nullable | Valeur par défaut | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Non | UUIDv4 | Identifiant unique du cours |
| `title` | `VARCHAR(190)` | Non | - | Titre du cours |
| `description` | `TEXT` | Oui | `NULL` | Résumé / Description |
| `teacher_id` | `UUID` | Non | - | Clé étrangère vers `users.id` (ON DELETE RESTRICT) |
| `status` | `ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED')` | Non | `'DRAFT'` | Statut du cours (brouillon par défaut) |
| `is_deleted` | `BOOLEAN` | Non | `false` | Drapeau de suppression logique (**Soft delete**) |
| `created_at` | `DATETIME` | Non | NOW() | Date de création |
| `updated_at` | `DATETIME` | Non | NOW() | Dernière modification |

**Index** :
- `courses_teacher_id_idx` (`teacher_id`)
- `courses_status_idx` (`status`)
- `courses_is_deleted_idx` (`is_deleted`)

---

#### Table `course_modules`
| Colonne | Type | Nullable | Valeur par défaut | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Non | UUIDv4 | Identifiant unique du module |
| `course_id` | `UUID` | Non | - | Clé étrangère vers `courses.id` (ON DELETE CASCADE) |
| `title` | `VARCHAR(190)` | Non | - | Titre du module |
| `description` | `TEXT` | Oui | `NULL` | Objectifs ou description du module |
| `created_at` | `DATETIME` | Non | NOW() | Date de création |
| `updated_at` | `DATETIME` | Non | NOW() | Dernière modification |

**Index** :
- `course_modules_course_id_idx` (`course_id`)

---

#### Table `course_lessons`
| Colonne | Type | Nullable | Valeur par défaut | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Non | UUIDv4 | Identifiant unique de la leçon |
| `module_id` | `UUID` | Non | - | Clé étrangère vers `course_modules.id` (ON DELETE CASCADE) |
| `title` | `VARCHAR(190)` | Non | - | Titre de la leçon |
| `content` | `TEXT` | Oui | `NULL` | Contenu pédagogique / texte de la leçon |
| `created_at` | `DATETIME` | Non | NOW() | Date de création |
| `updated_at` | `DATETIME` | Non | NOW() | Dernière modification |

**Index** :
- `course_lessons_module_id_idx` (`module_id`)

---

## 3. Sécurité, Rôles et Middlewares

### Middlewares Appliqués
1. **`authenticate`** : Valide le jeton Bearer JWT (`sub`, `sid`, `ver`), vérifie que le compte utilisateur est toujours actif (`isActive: true`) et que la session n'a pas été révoquée.
2. **`requireVerifiedEmail`** : Vérifie que le compte possède `emailVerifiedAt != null`. Si l'email n'est pas encore confirmé, la requête est rejetée avec une erreur `403 EMAIL_NOT_VERIFIED`.
3. **`authorize('admin', 'teacher')`** : Restreint l'accès aux utilisateurs ayant le rôle `admin` ou `teacher`.
4. **Validation de propriété (Ownership)** :
   - Un utilisateur avec le rôle `teacher` ne peut modifier, supprimer, publier ou enrichir de modules/leçons que **les cours dont il est le créateur** (`course.teacherId === request.auth.userId`).
   - Un utilisateur avec le rôle `admin` dispose de privilèges globaux et peut agir sur n'importe quel cours.

---

## 4. Documentation Détaillée des 8 Endpoints

### Synthèse des Routes

| Méthode | URL | Description | Rôles Requis | Code Succès |
| :--- | :--- | :--- | :--- | :--- |
| **GET** | `/api/courses` | Liste de tous les cours actifs | Connecté (`authenticate`) | `200 OK` |
| **POST** | `/api/courses` | Crée un cours en brouillon | `admin`, `teacher` (email vérifié) | `201 Created` |
| **GET** | `/api/courses/:id` | Détail d'un cours (avec modules & leçons) | Public / Tous | `200 OK` |
| **PATCH** | `/api/courses/:id` | Modifie un cours | `admin` ou Enseignant propriétaire | `200 OK` |
| **DELETE**| `/api/courses/:id` | Supprime un brouillon (Soft Delete) | `admin` ou Enseignant propriétaire | `200 OK` |
| **POST** | `/api/courses/:id/publish` | Publie un cours | `admin` ou Enseignant propriétaire | `200 OK` |
| **POST** | `/api/courses/:id/modules` | Ajoute un module à un cours | `admin` ou Enseignant propriétaire | `201 Created` |
| **POST** | `/api/courses/modules/:moduleId/lessons` | Ajoute une leçon à un module | `admin` ou Enseignant propriétaire | `201 Created` |

---

### 4.1. `GET /api/courses` - Liste des cours

- **Objectif** : Retourne la liste ordonnée (du plus récent au plus ancien) des cours non supprimés (`is_deleted: false`).
- **Authentification** : Requise (`Bearer Token`).
- **Paramètres de requête** : Aucun (pas de filtre de recherche conformément aux spécifications).

#### Réponse `200 OK` :
```json
{
  "success": true,
  "data": [
    {
      "id": "11111111-2222-3333-4444-555555555551",
      "title": "Introduction à Node.js et Express",
      "description": "Apprenez les bases de Node.js, le routing avec Express et la création d'API REST robustes.",
      "teacher_id": "00000000-0000-0000-0000-000000000002",
      "status": "PUBLISHED",
      "is_deleted": false,
      "teacher": {
        "id": "00000000-0000-0000-0000-000000000002",
        "first_name": "Aly",
        "last_name": "Gueye",
        "email": "teacher@example.com",
        "role": "teacher"
      },
      "created_at": "2026-11-16T10:00:00.000Z",
      "updated_at": "2026-11-16T10:00:00.000Z"
    }
  ],
  "meta": {
    "request_id": "52fcf3e6-e91b-4892-9fe1-0985223ca87b"
  }
}
```

---

### 4.2. `POST /api/courses` - Créer un cours

- **Objectif** : Initialise un nouveau cours. Il est **systématiquement créé en état de brouillon** (`status: 'DRAFT'`) et actif (`is_deleted: false`).
- **Authentification** : Requise (`admin` ou `teacher`, avec email vérifié). L'enseignant assigné est automatiquement l'utilisateur connecté (`request.auth.userId`).
- **Validation Body (`createCourseSchema`)** :
  - `title` : chaîne (2 à 190 caractères, obligatoire).
  - `description` : chaîne (jusqu'à 5000 caractères, optionnel).
  - *(Note : Le cours démarre toujours avec le statut `'DRAFT'`)*.

#### En-têtes de Réponse :
- `Location`: `/api/courses/{courseId}`

#### Exemple de Requête :
```http
POST /api/courses HTTP/1.1
Host: localhost:3000
Authorization: Bearer <token_professeur>
Content-Type: application/json

{
  "title": "Maîtriser Docker et Kubernetes",
  "description": "Guide pratique pour conteneuriser vos microservices et orchestrer en production."
}
```

#### Réponse `201 Created` :
```json
{
  "success": true,
  "data": {
    "id": "e9b1d14c-8975-4309-8472-3c22421f6492",
    "title": "Maîtriser Docker et Kubernetes",
    "description": "Guide pratique pour conteneuriser vos microservices et orchestrer en production.",
    "teacher_id": "00000000-0000-0000-0000-000000000002",
    "status": "DRAFT",
    "is_deleted": false,
    "created_at": "2026-11-16T11:15:00.000Z",
    "updated_at": "2026-11-16T11:15:00.000Z"
  },
  "meta": {
    "request_id": "848d5b12-922e-4cb8-8c10-8b17173cf6d0"
  }
}
```

---

### 4.3. `GET /api/courses/:id` - Consulter le détail d'un cours

- **Objectif** : Affiche les informations complètes d'un cours non supprimé, incluant l'enseignant (`teacher`), l'ensemble de ses modules (`modules`) et pour chaque module, ses leçons associées (`lessons`).
- **Paramètre URL** : `id` (UUIDv4 valide).

#### Réponse `200 OK` :
```json
{
  "success": true,
  "data": {
    "id": "e9b1d14c-8975-4309-8472-3c22421f6492",
    "title": "Maîtriser Docker et Kubernetes",
    "description": "Guide pratique pour conteneuriser vos microservices et orchestrer en production.",
    "teacher_id": "00000000-0000-0000-0000-000000000002",
    "status": "DRAFT",
    "is_deleted": false,
    "teacher": {
      "id": "00000000-0000-0000-0000-000000000002",
      "first_name": "Aly",
      "last_name": "Gueye",
      "email": "teacher@example.com",
      "role": "teacher"
    },
    "modules": [
      {
        "id": "b3e5a741-2c9e-4f16-92f7-789a1023cdef",
        "course_id": "e9b1d14c-8975-4309-8472-3c22421f6492",
        "title": "Module 1 : Les Fondamentaux de Docker",
        "description": "Images, conteneurs, volumes et Dockerfile.",
        "lessons": [
          {
            "id": "f5a2b109-1d4e-4f76-85e2-0987654321ab",
            "module_id": "b3e5a741-2c9e-4f16-92f7-789a1023cdef",
            "title": "Leçon 1 : Écrire son premier Dockerfile",
            "content": "Syntaxe FROM, WORKDIR, COPY, RUN, CMD...",
            "created_at": "2026-11-16T11:20:00.000Z",
            "updated_at": "2026-11-16T11:20:00.000Z"
          }
        ],
        "created_at": "2026-11-16T11:18:00.000Z",
        "updated_at": "2026-11-16T11:18:00.000Z"
      }
    ],
    "created_at": "2026-11-16T11:15:00.000Z",
    "updated_at": "2026-11-16T11:15:00.000Z"
  },
  "meta": {
    "request_id": "91a82f34-118c-4a3d-a773-f112e4f0148a"
  }
}
```

#### Erreur si non trouvé ou supprimé (`404 Not Found`) :
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Cours introuvable."
  }
}
```

---

### 4.4. `PATCH /api/courses/:id` - Modifier un cours

- **Objectif** : Met à jour les informations d'un cours ou son statut de publication.
- **Autorisation** : `admin` ou enseignant propriétaire du cours.
- **Validation Body (`updateCourseSchema`)** : Au moins un champ requis parmi :
  - `title` : string (2 à 190 car.).
  - `description` : string (max 5000 car.).
  - `status` : `'DRAFT' | 'PUBLISHED' | 'ARCHIVED'`.

#### Exemple de Requête :
```http
PATCH /api/courses/e9b1d14c-8975-4309-8472-3c22421f6492 HTTP/1.1
Host: localhost:3000
Authorization: Bearer <token_professeur>
Content-Type: application/json

{
  "title": "Maîtriser Docker, Kubernetes et Helm"
}
```

#### Réponse `200 OK` :
```json
{
  "success": true,
  "data": {
    "id": "e9b1d14c-8975-4309-8472-3c22421f6492",
    "title": "Maîtriser Docker, Kubernetes et Helm",
    "description": "Guide pratique pour conteneuriser vos microservices et orchestrer en production.",
    "teacher_id": "00000000-0000-0000-0000-000000000002",
    "status": "DRAFT",
    "is_deleted": false,
    "created_at": "2026-11-16T11:15:00.000Z",
    "updated_at": "2026-11-16T11:25:00.000Z"
  },
  "meta": {
    "request_id": "673f8a02-53b0-46eb-a43b-6f8d488e3321"
  }
}
```

---

### 4.5. `DELETE /api/courses/:id` - Supprimer un brouillon (Soft Delete)

- **Objectif** : Réalise une suppression logique en basculant le champ `is_deleted` à `true`.
- **Règle métier obligatoire** : **Seuls les brouillons (`status === 'DRAFT'`) sont supprimables**.
- **Autorisation** : `admin` ou enseignant propriétaire.

#### Réponse `200 OK` :
```json
{
  "success": true,
  "data": {
    "message": "Le brouillon a été supprimé avec succès."
  },
  "meta": {
    "request_id": "18cf082a-0a2b-4229-873b-eb82855f41dc"
  }
}
```

#### Erreur si tentative de supprimer un cours déjà publié (`400 Bad Request`) :
```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Seuls les brouillons peuvent être supprimés."
  }
}
```

---

### 4.6. `POST /api/courses/:id/publish` - Publier un cours

- **Objectif** : Bascule un cours de l'état brouillon à l'état publié (`status = 'PUBLISHED'`).
- **Autorisation** : `admin` ou enseignant propriétaire.

#### Réponse `200 OK` :
```json
{
  "success": true,
  "data": {
    "id": "e9b1d14c-8975-4309-8472-3c22421f6492",
    "title": "Maîtriser Docker, Kubernetes et Helm",
    "description": "...",
    "teacher_id": "00000000-0000-0000-0000-000000000002",
    "status": "PUBLISHED",
    "is_deleted": false,
    "created_at": "2026-11-16T11:15:00.000Z",
    "updated_at": "2026-11-16T11:30:00.000Z"
  },
  "meta": {
    "request_id": "93b4a2f8-740e-4dd4-91fa-4cb299695029"
  }
}
```

---

### 4.7. `POST /api/courses/:id/modules` - Ajoute un module

- **Objectif** : Crée un module pédagogique rattaché directement au cours `{id}`.
- **Autorisation** : `admin` ou enseignant propriétaire du cours parent.
- **Validation Body (`createModuleSchema`)** :
  - `title` : string (min 2, max 190 car., obligatoire).
  - `description` : string (max 5000 car., optionnel).
  - *(Aucune colonne ni champ `order`)*.

#### En-têtes de Réponse :
- `Location`: `/api/courses/{courseId}/modules/{moduleId}`

#### Exemple de Requête :
```http
POST /api/courses/e9b1d14c-8975-4309-8472-3c22421f6492/modules HTTP/1.1
Host: localhost:3000
Authorization: Bearer <token_professeur>
Content-Type: application/json

{
  "title": "Module 2 : Orchestration avec Kubernetes",
  "description": "Pods, Deployments, Services, Ingress et ConfigMaps."
}
```

#### Réponse `201 Created` :
```json
{
  "success": true,
  "data": {
    "id": "b3e5a741-2c9e-4f16-92f7-789a1023cdef",
    "course_id": "e9b1d14c-8975-4309-8472-3c22421f6492",
    "title": "Module 2 : Orchestration avec Kubernetes",
    "description": "Pods, Deployments, Services, Ingress et ConfigMaps.",
    "created_at": "2026-11-16T11:32:00.000Z",
    "updated_at": "2026-11-16T11:32:00.000Z"
  },
  "meta": {
    "request_id": "a90184c2-0fcb-4890-a544-a14138e9d351"
  }
}
```

---

### 4.8. `POST /api/courses/modules/:moduleId/lessons` - Ajoute une leçon

- **Objectif** : Crée une leçon rattachée directement au module pédagogique `{moduleId}`.
- **Autorisation** : `admin` ou enseignant propriétaire du cours auquel appartient le module.
- **Validation Body (`createLessonSchema`)** :
  - `title` : string (min 2, max 190 car., obligatoire).
  - `content` : string (texte ou markdown de la leçon, optionnel).
  - *(Aucune colonne ni champ `order` ou `duration_minutes`)*.

#### En-têtes de Réponse :
- `Location`: `/api/courses/modules/{moduleId}/lessons/{lessonId}`

#### Exemple de Requête :
```http
POST /api/courses/modules/b3e5a741-2c9e-4f16-92f7-789a1023cdef/lessons HTTP/1.1
Host: localhost:3000
Authorization: Bearer <token_professeur>
Content-Type: application/json

{
  "title": "Leçon 1 : Créer son premier Deployment",
  "content": "Description du manifest deployment.yaml et stratégie de rolling update."
}
```

#### Réponse `201 Created` :
```json
{
  "success": true,
  "data": {
    "id": "f5a2b109-1d4e-4f76-85e2-0987654321ab",
    "module_id": "b3e5a741-2c9e-4f16-92f7-789a1023cdef",
    "title": "Leçon 1 : Créer son premier Deployment",
    "content": "Description du manifest deployment.yaml et stratégie de rolling update.",
    "created_at": "2026-11-16T11:35:00.000Z",
    "updated_at": "2026-11-16T11:35:00.000Z"
  },
  "meta": {
    "request_id": "5cb19e28-40a1-432a-bc91-9e8a705e4df1"
  }
}
```

---

## 5. Détails des Composants de Code Implémentés

### 5.1. Routeur Express (`course.routes.ts`)
```typescript
courseRouter.get('/', authenticate, asyncHandler(CourseController.index))

courseRouter.post(
  '/',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateBody(createCourseSchema),
  asyncHandler(CourseController.create),
)

courseRouter.get('/:id', validateParams(courseIdParamsSchema), asyncHandler(CourseController.show))

courseRouter.patch(
  '/:id',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  validateBody(updateCourseSchema),
  asyncHandler(CourseController.update),
)

courseRouter.delete(
  '/:id',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.deleteDraft),
)

courseRouter.post(
  '/:id/publish',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  asyncHandler(CourseController.publish),
)

courseRouter.post(
  '/:id/modules',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(courseIdParamsSchema),
  validateBody(createModuleSchema),
  asyncHandler(CourseController.addModule),
)

courseRouter.post(
  '/modules/:moduleId/lessons',
  authenticate,
  requireVerifiedEmail,
  authorize('admin', 'teacher'),
  validateParams(moduleIdParamsSchema),
  validateBody(createLessonSchema),
  asyncHandler(CourseController.addLesson),
)
```

### 5.2. Couche Métier (`course.service.ts`)
Toutes les règles d'intégrité sont vérifiées unitairement :
- **Vérification d'existence** : Si la ressource est absente ou marquée `is_deleted: true`, levée systématique de `NotFoundError('Cours introuvable.')` ou `NotFoundError('Module introuvable.')`.
- **Contrôle d'autorisation** : Si l'utilisateur n'est ni `admin` ni le propriétaire désigné dans `teacherId`, levée immédiate de `ForbiddenError`.
- **Soft delete des brouillons** :
  ```typescript
  async deleteDraft(courseId: string, actor: { userId: string; role: string }) {
    const course = await this.courses.findById(courseId)
    if (!course) throw new NotFoundError('Cours introuvable.')
    if (actor.role !== 'admin' && course.teacherId !== actor.userId) {
      throw new ForbiddenError('Vous n’avez pas l’autorisation de supprimer ce cours.')
    }
    if (course.isPublished) {
      throw new BadRequestError('Seuls les brouillons peuvent être supprimés.')
    }
    await this.courses.update(courseId, { isDeleted: true })
    return { message: 'Le brouillon a été supprimé avec succès.' }
  }
  ```

---

## 6. Validation et Tests

Une suite de tests unitaires dédiée a été développée dans [src/modules/courses/course.service.test.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.test.ts) couvrant l'intégralité des flux :

1. `crée un cours en brouillon (is_published = false, is_deleted = false)` : vérifie la création et l'association au bon professeur.
2. `liste uniquement les cours non supprimés` : vérifie le filtrage `is_deleted: false`.
3. `autorise le professeur propriétaire à mettre à jour son cours` : valide les modifications par le créateur.
4. `interdit à un autre professeur de modifier le cours` : vérifie la levée de `ForbiddenError`.
5. `supprime en soft-delete un cours brouillon (is_deleted = true)` : valide le passage à `is_deleted: true`.
6. `refuse la suppression d'un cours publié` : vérifie la levée de `BadRequestError`.
7. `permet au propriétaire ou admin de publier un cours` : vérifie le passage à `is_published: true`.
8. `ajoute un module lié au cours sans colonne order` : valide la persistance du module.
9. `ajoute une leçon liée au module sans colonne order` : valide la persistance de la leçon.
10. `interdit d'ajouter une leçon si l'utilisateur n'est pas le professeur du cours parent` : valide la protection en cascade.

**Résultats de la commande de tests (`npx vitest run`)** :
- **Test Files** : 8 passed (8)
- **Tests** : 63 passed (63)
- **Erreurs** : 0

---

## 7. Rôle et Justification de Chaque Fonction Native et Méthode Utilisée

Ce chapitre explicite le rôle exact de chaque fonction native (Node.js, Express, Sequelize, Zod) utilisée dans le code et les raisons impératives de sa présence.

### 7.1. Fonctions Natives Node.js (`node:crypto`)

#### 1. `randomUUID()`
- **Fichier(s)** : Modèles Sequelize (`defaultValue: DataTypes.UUIDV4`), seeders et tokens.
- **Rôle** : Génère un identifiant unique universel conforme à la norme RFC 4122 version 4 (ex. `e9b1d14c-8975-4309-8472-3c22421f6492`).
- **Pourquoi sa présence ?**
  - **Sécurité anti-énumération** : Empêche un attaquant de deviner les identifiants d'autres cours ou utilisateurs (ce qui serait trivial avec des IDs numériques auto-incrémentés `1, 2, 3...`).
  - **Génération distribuée et sans collision** : Permet de générer des identifiants côté applicatif avant même l'écriture en base, facilitant les transactions et les architectures distribuées.

#### 2. `createHash('sha256')`
- **Fichier(s)** : [src/shared/token.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/shared/token.ts).
- **Rôle** : Calcule l'empreinte cryptographique SHA-256 (256 bits) d'un jeton opaque ou d'un refresh token.
- **Pourquoi sa présence ?**
  - **Protection contre les fuites de base de données** : Le serveur ne stocke **jamais** les refresh tokens en clair dans MySQL. Si la base est compromise, un attaquant ne peut pas réutiliser les empreintes hashées pour s'authentifier.

#### 3. `randomBytes(length)`
- **Fichier(s)** : [src/shared/token.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/shared/token.ts).
- **Rôle** : Génère des octets aléatoires cryptographiquement sûrs (via le générateur d'entropie du système d'exploitation).
- **Pourquoi sa présence ?**
  - Obligatoire pour les jetons de réinitialisation de mot de passe et de validation d'email afin de garantir une entropie maximale contre les attaques statistiques.

---

### 7.2. Fonctions et Méthodes Express / HTTP

#### 1. `Router()`
- **Fichier(s)** : [src/modules/courses/course.routes.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.routes.ts).
- **Rôle** : Instancie un sous-routeur Express modulaire et autonome.
- **Pourquoi sa présence ?**
  - Isole les routes du module `Courses` du reste de l'application et permet de monter l'ensemble du module en une seule ligne dans `src/app.ts` via `app.use('/api/courses', courseRouter)`.

#### 2. `request.header('authorization')`
- **Fichier(s)** : [src/middlewares/authenticate.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/middlewares/authenticate.ts).
- **Rôle** : Récupère la valeur de l'en-tête HTTP `Authorization` envoyé par le client de manière insensible à la casse.
- **Pourquoi sa présence ?**
  - Selon la norme HTTP, les noms d'en-têtes sont insensibles à la casse (`Authorization`, `authorization`). Cette méthode garantit une extraction fiable du jeton Bearer.

#### 3. `response.setHeader('Location', url)`
- **Fichier(s)** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts).
- **Rôle** : Renseigne l'en-tête HTTP `Location` dans la réponse envoyée au client (ex. `Location: /api/courses/{id}`).
- **Pourquoi sa présence ?**
  - **Conformité stricte REST (RFC 7231 / RFC 9110)** : Toute création de ressource renvoyant un code `201 Created` DOIT fournir l'URL canonique permettant de consulter immédiatement la ressource nouvellement créée.

#### 4. `sendSuccess(response, data, statusCode)`
- **Fichier(s)** : [src/shared/api-response.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/shared/api-response.ts).
- **Rôle** : Formate uniformément toutes les réponses HTTP positives au format standardisé `{ success: true, data, meta: { request_id } }` et applique le code HTTP approprié (200 ou 201).
- **Pourquoi sa présence ?**
  - Évite la duplication de code dans chaque contrôleur et garantit une structure de réponse rigoureusement identique pour les clients front-end ou mobiles.

#### 5. `next()` et `next(error)`
- **Fichier(s)** : Middlewares et contrôleurs.
- **Rôle** :
  - `next()` sans paramètre : cède l'exécution au middleware ou au contrôleur suivant dans la chaîne de traitement.
  - `next(error)` avec une erreur : interrompt immédiatement la chaîne courante et délègue la gestion de l'incident au gestionnaire global d'erreurs Express (`errorHandler`).
- **Pourquoi sa présence ?**
  - Fondement même du modèle d'exécution d'Express pour garantir un contrôle d'accès séquentiel et un traitement centralisé des erreurs.

#### 6. `asyncHandler(fn)`
- **Fichier(s)** : [src/shared/async-handler.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/shared/async-handler.ts).
- **Rôle** : Fonction d'ordre supérieur qui enveloppe une fonction asynchrone pour intercepter automatiquement les promesses rejetées (`Promise.catch(next)`).
- **Pourquoi sa présence ?**
  - Dans Express, une exception non interceptée dans une fonction asynchrone entraîne une "Unhandled Promise Rejection" et bloque la requête. `asyncHandler` garantit qu'aucune erreur ne passe sous silence et redirige toute exception vers `next(err)`.

---

### 7.3. Méthodes de l'ORM Sequelize

#### 1. `Model.init(attributes, options)`
- **Fichier(s)** : `course.model.ts`, `course-module.model.ts`, `course-lesson.model.ts`.
- **Rôle** : Enregistre la structure de la table, les types de données SQL, les contraintes de non-nullité, les valeurs par défaut et le mapping des colonnes (`underscored: true`, `field: 'is_published'`).
- **Pourquoi sa présence ?**
  - Permet à Sequelize de mapper les objets JavaScript (camelCase) avec les colonnes de la base MySQL (snake_case).

#### 2. `Course.hasMany(CourseModule)` & `CourseModule.belongsTo(Course)`
- **Fichier(s)** : [src/database/models.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/database/models.ts).
- **Rôle** : Déclare les associations relationnelles bidirectionnelles entre les entités (`Course 1:N CourseModule 1:N CourseLesson`).
- **Pourquoi sa présence ?**
  - Permet à Sequelize de construire automatiquement les jointures SQL (`JOIN`) lors de l'utilisation de `include`.

#### 3. `Model.findOne({ where: { id, isDeleted: false }, include: [...] })`
- **Fichier(s)** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts).
- **Rôle** : Exécute un `SELECT ... FROM courses ... LEFT JOIN ... WHERE id = ? AND is_deleted = false LIMIT 1`.
- **Pourquoi sa présence ?**
  - Garantit l'eager loading des relations imbriquées (cours + modules + leçons) en une seule opération et filtre automatiquement les enregistrements marqués comme supprimés.

#### 4. `Model.findAll({ where: { isDeleted: false }, order: [...] })`
- **Fichier(s)** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts).
- **Rôle** : Récupère la collection de tous les cours actifs ordonnés par date de création décroissante (`[['createdAt', 'DESC']]`).
- **Pourquoi sa présence ?**
  - Assure que les cours les plus récents apparaissent toujours en tête de liste pour l'utilisateur.

#### 5. `Model.create(data)`
- **Fichier(s)** : Repositories.
- **Rôle** : Insère un nouvel enregistrement dans MySQL (`INSERT INTO ...`) en appliquant automatiquement les valeurs par défaut (`UUIDv4`, `is_published: false`, `is_deleted: false`) et les horodatages `created_at` et `updated_at`.
- **Pourquoi sa présence ?**
  - Sécurise la persistance des données sans devoir rédiger de requêtes SQL brutes sujettes aux injections.

#### 6. `modelInstance.update(data)`
- **Fichier(s)** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts).
- **Rôle** : Exécute un `UPDATE courses SET ... WHERE id = ?` uniquement sur les champs modifiés (dirty tracking) et met à jour `updated_at`.
- **Pourquoi sa présence ?**
  - Optimise les écritures en base en n'écrivant que les colonnes réellement modifiées.

#### 7. `toSafeJSON()`
- **Fichier(s)** : Tous les modèles Sequelize (`course.model.ts`, etc.).
- **Rôle** : Transforme l'instance Sequelize complexe en un objet JSON brut épuré (`plain object`) respectant les conventions de nommage de l'API (snake_case).
- **Pourquoi sa présence ?**
  - **Principe de moindre privilège** : Empêche la fuite d'informations sensibles (comme `password_hash`, métadonnées internes de Sequelize ou versions de sécurité) dans les réponses envoyées aux clients.

---

### 7.4. Fonctions et Méthodes de Validation Zod

#### 1. `z.object({ ... })`
- **Fichier(s)** : [src/modules/courses/course.schema.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.schema.ts).
- **Rôle** : Définit le contrat d'interface et le schéma de validation strict pour les objets JSON entrants.
- **Pourquoi sa présence ?**
  - Rejette immédiatement les structures malformées ou contenant des types erronés avant même qu'elles n'atteignent les couches métier ou la base de données.

#### 2. `z.string().uuid(...)`
- **Fichier(s)** : `courseIdParamsSchema`, `moduleIdParamsSchema`.
- **Rôle** : Vérifie que le paramètre d'URL est une chaîne de caractères correspondant strictement à un UUIDv4 valide.
- **Pourquoi sa présence ?**
  - **Barrière anti-injection SQL** : Évite d'envoyer des valeurs arbitraires ou malicieuses (`' OR 1=1 --`) à la base de données.

#### 3. `z.string().trim()`
- **Fichier(s)** : `title`, `description`, `content`.
- **Rôle** : Supprime automatiquement les espaces superflus au début et à la fin des chaînes reçues.
- **Pourquoi sa présence ?**
  - Évite la création de cours ou modules dont le titre serait uniquement composé d'espaces invisibles (`"   "`), ce qui contournerait une simple vérification de longueur.

#### 4. `z.string().min(2).max(190)`
- **Fichier(s)** : `title`.
- **Rôle** : Impose une longueur minimale (2 caractères) et maximale (190 caractères).
- **Pourquoi sa présence ?**
  - **Intégrité et performance** : 190 caractères correspond exactement à la limite d'indexation sécurisée en UTF-8 multioctet (`utf8mb4`) dans MySQL, évitant les erreurs de dépassement de colonne (`Data too long for column`).

#### 5. `.refine((data) => Object.keys(data).length > 0, ...)`
- **Fichier(s)** : `updateCourseSchema`.
- **Rôle** : Vérifie qu'au moins un champ valide est présent dans le corps de la requête `PATCH`.
- **Pourquoi sa présence ?**
  - Empêche l'exécution de requêtes `PATCH` vides (`{}`) qui exécuteraient inutilement une transaction SQL sans aucune modification.

---

## 8. Rôle et Justification de Chaque Fonction Applicative Créée

Ce chapitre documente en détail toutes les fonctions et méthodes créées sur mesure dans l'application pour le module Courses (Contrôleurs, Services, Repositories, Modèles et Middlewares).

---

### 8.1. Fonctions du Contrôleur HTTP (`CourseController`)

#### 1. `CourseController.index(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour l'endpoint `GET /api/courses`. Récupère la liste de tous les cours non supprimés et renvoie un statut `200 OK`.
- **Pourquoi sa présence ?**
  - Sépare la gestion du protocole HTTP (extraction de requête, envoi de réponse) de la logique métier gérée par le service.

#### 2. `CourseController.show(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour `GET /api/courses/:id`. Extrait l'UUID validé depuis `request.validated.params`, appelle `service.show(id)` et renvoie le cours détaillé.
- **Pourquoi sa présence ?**
  - Fournit au client l'arbre hiérarchique complet du cours (avec modules et leçons imbriqués).

#### 3. `CourseController.create(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour `POST /api/courses`. Récupère l'ID du professeur depuis le token (`request.auth.userId`), crée le brouillon, ajoute l'en-tête `Location: /api/courses/:id` et renvoie un statut `201 Created`.
- **Pourquoi sa présence ?**
  - Garantit que seul l'utilisateur authentifié est assigné comme enseignant créateur du cours et respecte la norme REST pour les créations de ressources.

#### 4. `CourseController.update(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour `PATCH /api/courses/:id`. Transmet les données validées et l'identité de l'appelant (`userId`, `role`) au service.
- **Pourquoi sa présence ?**
  - Permet la modification partielle sécurisée des informations du cours.

#### 5. `CourseController.deleteDraft(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour `DELETE /api/courses/:id`. Demande la suppression logique du cours au service et retourne un message de confirmation en `200 OK`.
- **Pourquoi sa présence ?**
  - Expose l'action de suppression logique (soft-delete) aux clients autorisés.

#### 6. `CourseController.publish(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour `POST /api/courses/:id/publish`. Déclenche le passage du cours à l'état publié (`is_published: true`).
- **Pourquoi sa présence ?**
  - Offre un endpoint dédié explicite pour publier un cours en un seul clic sans passer un objet complexe en `PATCH`.

#### 7. `CourseController.addModule(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour `POST /api/courses/:id/modules`. Crée un module pédagogique lié au cours `:id`, définit l'en-tête `Location: /api/courses/:id/modules/:moduleId` et renvoie `201 Created`.
- **Pourquoi sa présence ?**
  - Permet d'enrichir la structure pédagogique d'un cours en lui ajoutant des chapitres/modules.

#### 8. `CourseController.addLesson(request, response)`
- **Fichier** : [src/modules/courses/course.controller.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.controller.ts)
- **Rôle exact** : Point d'entrée HTTP pour `POST /api/courses/modules/:moduleId/lessons`. Crée une leçon liée au module `:moduleId`, définit l'en-tête `Location: /api/courses/modules/:moduleId/lessons/:lessonId` et renvoie `201 Created`.
- **Pourquoi sa présence ?**
  - Permet d'ajouter du contenu pédagogique unitaire (leçons) au sein d'un module donné.

---

### 8.2. Méthodes du Service Métier (`CourseService`)

#### 1. `CourseService.list()`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Récupère la liste des cours depuis le repository et applique `toSafeJSON()` sur chaque élément.
- **Pourquoi sa présence ?**
  - Formate les données pour la consommation externe et garantit que seuls les cours non supprimés sont renvoyés.

#### 2. `CourseService.create(teacherId, input)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Force `isPublished: false` et `isDeleted: false`, lie le cours au `teacherId` fourni par le token et persiste l'enregistrement.
- **Pourquoi sa présence ?**
  - **Règle de sécurité métier** : Empêche un utilisateur malveillant de créer directement un cours dans l'état "publié" en contournant le statut brouillon.

#### 3. `CourseService.show(courseId)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Recherche le cours par son identifiant. Lève une exception `NotFoundError('Cours introuvable.')` si le cours n'existe pas ou a été soft-deleted.
- **Pourquoi sa présence ?**
  - Centralise la vérification d'existence et assure la non-divulgation des entités supprimées.

#### 4. `CourseService.update(courseId, actor, input)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Vérifie l'existence du cours, valide que l'acteur est soit `admin` soit l'enseignant créateur (`course.teacherId === actor.userId`), puis applique les modifications.
- **Pourquoi sa présence ?**
  - **Contrôle d'accès horizontal (Ownership)** : Empêche un enseignant de modifier les cours d'un collègue.

#### 5. `CourseService.deleteDraft(courseId, actor)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Vérifie la propriété du cours, contrôle que le cours est bien un brouillon (`course.isPublished === false`), puis bascule `isDeleted = true`. Si le cours est publié, lève `BadRequestError('Seuls les brouillons peuvent être supprimés.')`.
- **Pourquoi sa présence ?**
  - **Protection de l'intégrité des cours publiés** : Évite qu'un enseignant ne supprime un cours déjà suivi par des apprenants inscrits.

#### 6. `CourseService.publish(courseId, actor)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Vérifie la propriété du cours puis met à jour `isPublished = true`.
- **Pourquoi sa présence ?**
  - Formalise l'action métier de mise à disposition publique d'un cours.

#### 7. `CourseService.addModule(courseId, actor, input)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Vérifie que le cours parent existe et n'est pas supprimé, valide les droits de l'enseignant, puis insère le module sans colonne `order`.
- **Pourquoi sa présence ?**
  - Empêche l'ajout de modules à des cours fantômes ou appartenant à d'autres professeurs.

#### 8. `CourseService.addLesson(moduleId, actor, input)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts)
- **Rôle exact** : Retrouve le module et son cours parent, vérifie que le cours n'est pas soft-deleted, contrôle que l'acteur est bien l'enseignant propriétaire du cours parent, puis persiste la leçon (sans `order` ni `durationMinutes`).
- **Pourquoi sa présence ?**
  - **Sécurité relationnelle en cascade** : Vérifie l'habilitation de l'utilisateur jusqu'au sommet de la hiérarchie (`Course -> Module -> Lesson`).

#### 9. `assertCanManageCourse(course, actor, errorMessage)`
- **Fichier** : [src/modules/courses/course.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.service.ts) (exportée et réutilisée dans [src/modules/enrollments/enrollment.service.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/enrollments/enrollment.service.ts))
- **Signature** :
  ```typescript
  export function assertCanManageCourse(
    course: { teacherId: string },
    actor: { userId: string; role: string },
    errorMessage = 'Vous n’avez pas l’autorisation d’effectuer cette action sur ce cours.',
  ): void {
    if (actor.role !== 'admin' && course.teacherId !== actor.userId) {
      throw new ForbiddenError(errorMessage)
    }
  }
  ```
- **Rôle exact** : Centralise la règle métier d'autorisation : autorise l'administrateur (`role: 'admin'`) ou l'enseignant propriétaire (`course.teacherId === actor.userId`), et lève immédiatement une `ForbiddenError (403)` dans tous les autres cas.
- **Pourquoi sa présence ?**
  - Évite la duplication du bloc `if (actor.role !== 'admin' && course.teacherId !== actor.userId)` à travers toutes les opérations sur les cours et les inscriptions (DRY).
  - Assure une cohérence stricte des permissions sur l'ensemble de l'application.

---

### 8.3. Méthodes du Repository (`CourseRepository`)

#### 1. `CourseRepository.findById(id)`
- **Fichier** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts)
- **Rôle exact** : Exécute la requête Sequelize `findOne` avec le filtre automatique `where: { id, isDeleted: false }` et l'inclusion complète (`include: [teacher, modules -> lessons]`).
- **Pourquoi sa présence ?**
  - Isole les détails d'implémentation de la base de données et garantit l'application uniforme de la règle de soft-delete.

#### 2. `CourseRepository.create(data)`
- **Fichier** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts)
- **Rôle exact** : Exécute `Course.create(data)`.
- **Pourquoi sa présence ?**
  - Encapsule l'insertion d'un cours en base.

#### 3. `CourseRepository.update(id, data)`
- **Fichier** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts)
- **Rôle exact** : Recherche le cours actif via `findById(id)` puis appelle `course.update(data)`.
- **Pourquoi sa présence ?**
  - Empêche la modification accidentelle d'un cours qui aurait déjà été marqué comme supprimé.

#### 4. `CourseRepository.list()`
- **Fichier** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts)
- **Rôle exact** : Exécute `Course.findAll` avec `where: { isDeleted: false }`, eager-loading du professeur et tri décroissant.
- **Pourquoi sa présence ?**
  - Fournit une vue d'ensemble propre de tous les cours disponibles sur la plateforme.

#### 5. `CourseRepository.createModule(data)`
- **Fichier** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts)
- **Rôle exact** : Exécute `CourseModule.create(data)`.
- **Pourquoi sa présence ?**
  - Persiste un module rattaché à son cours.

#### 6. `CourseRepository.findModuleByIdWithCourse(moduleId)`
- **Fichier** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts)
- **Rôle exact** : Exécute `CourseModule.findByPk` en incluant le modèle `Course` parent (`include: [{ model: Course, as: 'course' }]`).
- **Pourquoi sa présence ?**
  - Nécessaire lors de l'ajout d'une leçon pour vérifier l'appartenance du cours parent sans devoir exécuter plusieurs requêtes manuelles successives.

#### 7. `CourseRepository.createLesson(data)`
- **Fichier** : [src/modules/courses/course.repository.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/modules/courses/course.repository.ts)
- **Rôle exact** : Exécute `CourseLesson.create(data)`.
- **Pourquoi sa présence ?**
  - Persiste une leçon rattachée à son module.

---

### 8.4. Méthodes des Modèles de Données

#### 1. `Course.toSafeJSON()` / `CourseModule.toSafeJSON()` / `CourseLesson.toSafeJSON()`
- **Fichier(s)** : `course.model.ts`, `course-module.model.ts`, `course-lesson.model.ts`
- **Rôle exact** : Transforme l'instance de modèle Sequelize en un DTO JSON propre avec conversion des champs en snake_case (`teacher_id`, `is_published`, `is_deleted`) et exclusion des propriétés internes de Sequelize.
- **Pourquoi sa présence ?**
  - Garantit l'étanchéité entre la représentation interne de l'ORM et le contrat d'API public exposé aux consommateurs.

---

### 8.5. Middlewares de Validation et Sécurité Créés

#### 1. `validateBody(schema)`
- **Fichier** : [src/middlewares/validate.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/middlewares/validate.ts)
- **Rôle exact** : Intercepte `request.body`, le soumet à `schema.safeParse` et stocke le résultat nettoyé dans `request.validated.body`. Si invalide, lève immédiatement une `ValidationError`.
- **Pourquoi sa présence ?**
  - Protège l'application contre les données corrompues ou injectées et fournit des messages d'erreurs clairs champ par champ au client.

#### 2. `validateParams(schema)`
- **Fichier** : [src/middlewares/validate.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/middlewares/validate.ts)
- **Rôle exact** : Intercepte les paramètres d'URL (`request.params`, ex: `:id`, `:moduleId`), vérifie leur conformité UUIDv4 et les place dans `request.validated.params`.
- **Pourquoi sa présence ?**
  - Bloque les requêtes comportant des identifiants mal formés avant même l'appel aux repositories.

#### 3. `requireVerifiedEmail`
- **Fichier** : [src/middlewares/authenticate.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/middlewares/authenticate.ts)
- **Rôle exact** : Vérifie la présence de `request.auth.emailVerifiedAt`. Si nul, rejette avec une erreur `403 Forbidden` (`EMAIL_NOT_VERIFIED`).
- **Pourquoi sa présence ?**
  - Empêche les utilisateurs dont l'adresse n'a pas été confirmée de créer des cours, des modules ou des leçons.

#### 4. `authorize(...roles)`
- **Fichier** : [src/middlewares/authenticate.ts](file:///home/pape-mohidine-mbaye/authAly/backend-socle-auth-node/src/middlewares/authenticate.ts)
- **Rôle exact** : Vérifie que le rôle de l'utilisateur connecté (`request.auth.role`) figure dans la liste des rôles autorisés (ex. `authorize('admin', 'teacher')`). Si non autorisé, lève une `ForbiddenError` (403).
- **Pourquoi sa présence ?**
  - Assure le contrôle d'accès basé sur les rôles (RBAC) au niveau de chaque route.


