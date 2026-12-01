const json = (schema: unknown) => ({
  content: { 'application/json': { schema } },
})

const body = (schema: string) => ({
  required: true,
  ...json({ $ref: `#/components/schemas/${schema}` }),
})

const error = (description: string) => ({
  description,
  ...json({ $ref: '#/components/schemas/ApiError' }),
})

const secured = { security: [{ bearerAuth: [] }] }

export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Cours-Alygne — Auth API',
    version: '1.0.0',
    description:
      'API de formation : comptes, JWT, cours, inscriptions, lives vidéo LiveKit et activités pédagogiques.',
  },
  servers: [{ url: 'http://localhost:3000/api', description: 'Développement local' }],
  tags: [
    { name: 'System' },
    { name: 'Authentication' },
    { name: 'Profile' },
    { name: 'Sessions' },
    { name: 'Users administration' },
    { name: 'Authorization demos' },
    { name: 'Courses', description: 'Gestion des cours, modules et leçons' },
    { name: 'Enrollments', description: 'Inscriptions et progression des apprenants' },
    { name: 'Lives', description: 'Sessions vidéo en direct, invités et salles LiveKit' },
    { name: 'Live activities', description: 'Quiz, réponses et statistiques d’engagement' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ApiError: {
        type: 'object',
        required: ['success', 'error', 'request_id'],
        properties: {
          success: { type: 'boolean', const: false },
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string' },
              details: {},
            },
          },
          request_id: { type: 'string', format: 'uuid' },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          phone: { type: ['string', 'null'], example: '+221770000000' },
          role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
          is_active: { type: 'boolean' },
          email_verified: { type: 'boolean' },
          email_verified_at: { type: ['string', 'null'], format: 'date-time' },
          last_login_at: { type: ['string', 'null'], format: 'date-time' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      TokenPair: {
        type: 'object',
        properties: {
          access_token: { type: 'string' },
          refresh_token: { type: 'string' },
          token_type: { type: 'string', const: 'Bearer' },
          expires_in: { type: 'integer', example: 900 },
          session_id: { type: 'string', format: 'uuid' },
        },
      },
      Session: {
        type: 'object',
        properties: {
          session_id: { type: 'string', format: 'uuid' },
          ip_address: { type: ['string', 'null'] },
          user_agent: { type: ['string', 'null'] },
          last_used_at: { type: 'string', format: 'date-time' },
          expires_at: { type: 'string', format: 'date-time' },
          is_current: { type: 'boolean' },
        },
      },
      RegisterInput: {
        type: 'object',
        required: ['name', 'email', 'password', 'password_confirmation'],
        properties: {
          name: { type: 'string', example: 'Awa Ndiaye' },
          email: { type: 'string', format: 'email', example: 'awa@example.com' },
          password: { type: 'string', format: 'password', example: 'Secret123!' },
          password_confirmation: {
            type: 'string',
            format: 'password',
            example: 'Secret123!',
          },
          phone: {
            type: 'string',
            example: '+221770000000',
          },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' },
        },
      },
      RefreshInput: {
        type: 'object',
        required: ['refresh_token'],
        properties: { refresh_token: { type: 'string' } },
      },
      ForgotPasswordInput: {
        type: 'object',
        required: ['email'],
        properties: { email: { type: 'string', format: 'email' } },
      },
      ResetPasswordInput: {
        type: 'object',
        required: ['token', 'password', 'password_confirmation'],
        properties: {
          token: { type: 'string' },
          password: { type: 'string', format: 'password' },
          password_confirmation: { type: 'string', format: 'password' },
        },
      },
      VerifyEmailInput: {
        type: 'object',
        required: ['token'],
        properties: { token: { type: 'string' } },
      },
      UpdateProfileInput: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' } },
      },
      ChangePasswordInput: {
        type: 'object',
        required: ['current_password', 'password', 'password_confirmation'],
        properties: {
          current_password: { type: 'string', format: 'password' },
          password: { type: 'string', format: 'password' },
          password_confirmation: { type: 'string', format: 'password' },
        },
      },
      ChangeEmailInput: {
        type: 'object',
        required: ['email', 'current_password'],
        properties: {
          email: { type: 'string', format: 'email' },
          current_password: { type: 'string', format: 'password' },
        },
      },
      DeactivateAccountInput: {
        type: 'object',
        required: ['current_password', 'confirmation'],
        properties: {
          current_password: { type: 'string', format: 'password' },
          confirmation: { type: 'string', const: 'DESACTIVER' },
        },
      },
      UpdateUserRoleInput: {
        type: 'object',
        required: ['role'],
        properties: {
          role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
        },
      },
      UpdateUserActiveInput: {
        type: 'object',
        required: ['is_active'],
        properties: {
          is_active: { type: 'boolean' },
        },
      },
      CreateUserInput: {
        allOf: [
          { $ref: '#/components/schemas/RegisterInput' },
          {
            type: 'object',
            required: ['role'],
            properties: {
              role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
              is_active: { type: 'boolean', default: true },
              email_verified: { type: 'boolean', default: false },
            },
          },
        ],
      },
      Course: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          description: { type: ['string', 'null'] },
          price: { type: 'integer', minimum: 0, example: 15000 },
          status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] },
          is_deleted: { type: 'boolean' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      CreateCourseInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', example: 'Node.js & Express' },
          description: { type: 'string', example: 'Formation backend complète' },
          price: { type: 'integer', minimum: 0, default: 0, example: 15000 },
        },
      },
      UpdateCourseInput: {
        type: 'object',
        properties: {
          title: { type: 'string', example: 'Nouveau titre' },
          description: { type: 'string', example: 'Nouvelle description' },
          price: { type: 'integer', minimum: 0, example: 25000 },
          status: { type: 'string', enum: ['DRAFT', 'PUBLISHED', 'ARCHIVED'] },
        },
      },
      CreateModuleInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', example: 'Module 1 : Les bases' },
          description: { type: 'string', example: 'Introduction' },
        },
      },
      CreateLessonInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', example: 'Leçon 1 : Démarrage' },
          content: { type: 'string', example: 'Contenu détaillé' },
        },
      },
      CourseEnrollment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          user_id: { type: 'string', format: 'uuid' },
          course_id: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['ACTIVE', 'COMPLETED'] },
          enrolled_at: { type: 'string', format: 'date-time' },
          completed_at: { type: ['string', 'null'], format: 'date-time' },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      ManualEnrollInput: {
        type: 'object',
        required: ['user_id'],
        properties: {
          user_id: { type: 'string', format: 'uuid' },
        },
      },
      AdminUserSummary: {
        type: 'object', required: ['id', 'name', 'role', 'is_active'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          role: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
          is_active: { type: 'boolean' },
        },
      },
      UpdateProgressInput: {
        type: 'object',
        properties: {
          is_completed: { type: 'boolean', default: true },
        },
      },
      BulkEnrollInput: {
        type: 'object',
        required: ['idcours', 'etudiants'],
        properties: {
          idcours: { type: 'string', format: 'uuid', example: '123e4567-e89b-12d3-a456-426614174000' },
          etudiants: {
            type: 'array',
            items: { type: 'string', format: 'uuid' },
            example: ['123e4567-e89b-12d3-a456-426614174001', '123e4567-e89b-12d3-a456-426614174002'],
          },
        },
      },
      CreateLiveInput: {
        type: 'object', required: ['title', 'scheduled_at'],
        properties: {
          title: { type: 'string', minLength: 3, maxLength: 190 },
          description: { type: 'string', maxLength: 5000 },
          course_id: { type: ['string', 'null'], format: 'uuid' },
          scheduled_at: { type: 'string', format: 'date-time' },
          duration_minutes: { type: 'integer', minimum: 5, maximum: 480, default: 60 },
          is_public: { type: 'boolean', default: true },
          requires_auth: { type: 'boolean', default: false },
        },
      },
      GuestLiveJoinInput: {
        type: 'object', required: ['name', 'email'],
        properties: { name: { type: 'string', minLength: 2, maxLength: 120 }, email: { type: 'string', format: 'email' } },
      },
      ParticipantTokenInput: {
        type: 'object', required: ['participant_token'], properties: { participant_token: { type: 'string' } },
      },
      PresentationRequestInput: {
        type: 'object', required: ['participant_token'],
        properties: { participant_token: { type: 'string' }, note: { type: 'string', maxLength: 500 } },
      },
      CreateLiveActivityInput: {
        type: 'object', required: ['title', 'prompt', 'activity_type'],
        properties: {
          title: { type: 'string' }, prompt: { type: 'string' },
          activity_type: { type: 'string', enum: ['QUIZ', 'POLL', 'WORD_CLOUD', 'OPEN_QUESTION'] },
          options: { type: 'array', items: { type: 'object', required: ['id', 'label'], properties: { id: { type: 'string' }, label: { type: 'string' } } } },
          correct_answer: {},
        },
      },
      LiveActivityResponseInput: {
        type: 'object', required: ['participant_token', 'answer'],
        properties: { participant_token: { type: 'string' }, answer: {} },
      },
      PresentationReviewInput: {
        type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['APPROVED', 'DENIED'] } },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        operationId: 'health',
        summary: 'Vérifie le processus HTTP',
        responses: { '200': { description: 'API disponible' } },
      },
    },
    '/health/database': {
      get: {
        tags: ['System'],
        operationId: 'databaseHealth',
        summary: 'Vérifie la connexion MySQL',
        responses: { '200': { description: 'MySQL disponible' }, '500': error('MySQL indisponible') },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        operationId: 'register',
        summary: 'Crée un compte apprenant et une première session',
        requestBody: body('RegisterInput'),
        responses: {
          '201': { description: 'Compte créé' },
          '400': error('Données invalides'),
          '409': error('Email déjà utilisé'),
          '429': error('Trop de tentatives'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        operationId: 'login',
        summary: 'Ouvre une session',
        requestBody: body('LoginInput'),
        responses: {
          '200': { description: 'Utilisateur et paire de jetons' },
          '401': error('Identifiants invalides'),
          '429': error('Compte ou IP limité'),
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Authentication'],
        operationId: 'refresh',
        summary: 'Effectue la rotation du refresh token',
        requestBody: body('RefreshInput'),
        responses: {
          '200': { description: 'Nouvelle paire de jetons' },
          '401': error('Jeton invalide, expiré ou réutilisé'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Authentication'],
        operationId: 'logout',
        summary: 'Révoque la session du refresh token',
        requestBody: body('RefreshInput'),
        responses: { '200': { description: 'Déconnexion idempotente' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'forgotPassword',
        summary: 'Demande un lien sans révéler si le compte existe',
        requestBody: body('ForgotPasswordInput'),
        responses: { '202': { description: 'Demande acceptée' }, '429': error('Limite atteinte') },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Authentication'],
        operationId: 'resetPassword',
        summary: 'Consomme un token et remplace le mot de passe',
        requestBody: body('ResetPasswordInput'),
        responses: { '200': { description: 'Mot de passe modifié' }, '410': error('Token expiré ou utilisé') },
      },
    },
    '/auth/email/verify': {
      post: {
        tags: ['Authentication'],
        operationId: 'verifyEmail',
        summary: 'Vérifie une adresse avec un token à usage unique',
        requestBody: body('VerifyEmailInput'),
        responses: { '200': { description: 'Adresse vérifiée' }, '410': error('Token expiré ou utilisé') },
      },
    },
    '/auth/me': {
      get: {
        ...secured,
        tags: ['Profile'],
        operationId: 'me',
        summary: 'Retourne le profil courant',
        responses: { '200': { description: 'Profil' }, '401': error('Non authentifié') },
      },
    },
    '/auth/profile': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'updateProfile',
        summary: 'Modifie le nom du profil',
        requestBody: body('UpdateProfileInput'),
        responses: { '200': { description: 'Profil modifié' }, '401': error('Non authentifié') },
      },
    },
    '/auth/password': {
      patch: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changePassword',
        summary: 'Change le mot de passe et révoque toutes les sessions',
        requestBody: body('ChangePasswordInput'),
        responses: { '200': { description: 'Mot de passe modifié' }, '401': error('Mot de passe actuel incorrect') },
      },
    },
    '/auth/email/change': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'changeEmail',
        summary: 'Change l’email, révoque les sessions et demande une vérification',
        requestBody: body('ChangeEmailInput'),
        responses: { '200': { description: 'Adresse modifiée' }, '409': error('Adresse déjà utilisée') },
      },
    },
    '/auth/email/verification-notification': {
      post: {
        ...secured,
        tags: ['Profile'],
        operationId: 'resendVerification',
        summary: 'Renvoie le lien de vérification',
        responses: { '202': { description: 'Demande acceptée' }, '429': error('Limite atteinte') },
      },
    },
    '/auth/logout-all': {
      post: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'logoutAll',
        summary: 'Révoque toutes les sessions',
        responses: { '200': { description: 'Toutes les sessions sont révoquées' } },
      },
    },
    '/auth/sessions': {
      get: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'listSessions',
        summary: 'Liste les appareils connectés',
        responses: { '200': { description: 'Sessions actives' } },
      },
    },
    '/auth/sessions/{sessionId}': {
      delete: {
        ...secured,
        tags: ['Sessions'],
        operationId: 'revokeSession',
        summary: 'Révoque une session appartenant au compte',
        parameters: [{ name: 'sessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Session révoquée' }, '404': error('Session introuvable') },
      },
    },
    '/auth/account': {
      delete: {
        ...secured,
        tags: ['Profile'],
        operationId: 'deactivateAccount',
        summary: 'Désactive le compte après confirmation',
        requestBody: body('DeactivateAccountInput'),
        responses: {
          '200': { description: 'Compte désactivé' },
          '400': error('Confirmation invalide'),
          '401': error('Mot de passe actuel incorrect'),
          '403': error('Action interdite'),
        },
      },
    },
    '/users': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listUsers',
        summary: 'Liste, filtre et pagine les utilisateurs',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          {
            name: 'per_page',
            in: 'query',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
          {
            name: 'role',
            in: 'query',
            schema: { type: 'string', enum: ['admin', 'teacher', 'learner'] },
          },
          { name: 'is_active', in: 'query', schema: { type: 'boolean' } },
          { name: 'is_verified', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { '200': { description: 'Liste paginée' }, '403': error('Admin requis') },
      },
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'createUser',
        summary: 'Crée un utilisateur avec un rôle',
        requestBody: body('CreateUserInput'),
        responses: { '201': { description: 'Utilisateur créé' }, '409': error('Email utilisé') },
      },
    },
    '/users/{id}': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'showUser',
        summary: 'Affiche un utilisateur',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Utilisateur' }, '404': error('Introuvable') },
      },
    },
    '/users/{id}/role': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserRole',
        summary: 'Modifie le rôle et révoque les sessions',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('UpdateUserRoleInput'),
        responses: { '200': { description: 'Rôle modifié' }, '403': error('Dernier admin protégé') },
      },
    },
    '/users/{id}/active': {
      patch: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'updateUserStatus',
        summary: 'Active ou désactive un compte',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('UpdateUserActiveInput'),
        responses: { '200': { description: 'Statut modifié' }, '403': error('Action interdite') },
      },
    },
    '/users/{id}/revoke-sessions': {
      post: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'adminRevokeSessions',
        summary: 'Révoque toutes les sessions d’un utilisateur',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Sessions révoquées' } },
      },
    },
    '/users/{id}/security-events': {
      get: {
        ...secured,
        tags: ['Users administration'],
        operationId: 'listSecurityEvents',
        summary: 'Liste les derniers événements d’authentification',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Événements' } },
      },
    },
    '/demo/authenticated': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAuthenticated',
        summary: 'Démontre authenticate',
        responses: { '200': { description: 'Autorisé' }, '401': error('Non authentifié') },
      },
    },
    '/demo/verified': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoVerified',
        summary: 'Démontre requireVerifiedEmail',
        responses: { '200': { description: 'Autorisé' }, '403': error('Email non vérifié') },
      },
    },
    '/demo/admin': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoAdmin',
        summary: 'Démontre authorize(admin)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
    '/demo/teaching-team': {
      get: {
        ...secured,
        tags: ['Authorization demos'],
        operationId: 'demoTeachingTeam',
        summary: 'Démontre authorize(admin, teacher)',
        responses: { '200': { description: 'Autorisé' }, '403': error('Rôle insuffisant') },
      },
    },
    '/courses/catalogue': {
      get: {
        tags: ['Courses'],
        operationId: 'listCatalogueCourses',
        summary: 'Liste les cours publiés avec recherche et filtre par prix',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 6 } },
          { name: 'search', in: 'query', schema: { type: 'string', maxLength: 120 } },
          { name: 'price_filter', in: 'query', schema: { type: 'string', enum: ['free', 'paid'] } },
          { name: 'max_price', in: 'query', schema: { type: 'integer', minimum: 0 } },
        ],
        responses: { '200': { description: 'Catalogue paginé des cours publiés' } },
      },
    },
    '/courses': {
      get: {
        ...secured,
        tags: ['Courses'],
        operationId: 'listCourses',
        summary: 'Liste et pagine les cours',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, default: 10 } },
        ],
        responses: { '200': { description: 'Liste des cours' } },
      },
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'createCourse',
        summary: 'Crée un cours en brouillon (DRAFT)',
        requestBody: body('CreateCourseInput'),
        responses: {
          '201': { description: 'Cours créé' },
          '400': error('Données invalides'),
          '403': error('Enseignant ou admin requis'),
        },
      },
    },
    '/courses/{id}': {
      get: {
        tags: ['Courses'],
        operationId: 'showCourse',
        summary: 'Affiche un cours avec modules et leçons',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Détail du cours' }, '404': error('Cours introuvable') },
      },
      patch: {
        ...secured,
        tags: ['Courses'],
        operationId: 'updateCourse',
        summary: 'Modifie un cours (enseignant propriétaire ou admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('UpdateCourseInput'),
        responses: {
          '200': { description: 'Cours modifié' },
          '400': error('Données invalides'),
          '403': error('Action interdite'),
          '404': error('Cours introuvable'),
        },
      },
      delete: {
        ...secured,
        tags: ['Courses'],
        operationId: 'deleteCourseDraft',
        summary: 'Supprime un brouillon de cours (soft delete)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Brouillon supprimé' },
          '400': error('Impossible de supprimer un cours publié'),
          '403': error('Action interdite'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/{courseId}/learners': {
      get: {
        ...secured, tags: ['Enrollments'], operationId: 'searchAvailableLearners',
        summary: 'Recherche des apprenants disponibles par nom',
        parameters: [
          { name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'search', in: 'query', required: true, schema: { type: 'string', minLength: 2, maxLength: 120 } },
        ],
        responses: {
          '200': { description: 'Liste limitée aux noms des apprenants correspondants' },
          '403': error('Formateur propriétaire du cours ou admin requis'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/{id}/publish': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'publishCourse',
        summary: 'Publie un cours (enseignant propriétaire ou admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Cours publié' },
          '403': error('Action interdite'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/{id}/modules': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'addCourseModule',
        summary: 'Ajoute un module à un cours',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('CreateModuleInput'),
        responses: {
          '201': { description: 'Module créé' },
          '400': error('Données invalides'),
          '403': error('Action interdite'),
          '404': error('Cours introuvable'),
        },
      },
    },
    '/courses/modules/{moduleId}/lessons': {
      post: {
        ...secured,
        tags: ['Courses'],
        operationId: 'addModuleLesson',
        summary: 'Ajoute une leçon à un module',
        parameters: [{ name: 'moduleId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('CreateLessonInput'),
        responses: {
          '201': { description: 'Leçon créée' },
          '400': error('Données invalides'),
          '403': error('Action interdite'),
          '404': error('Module introuvable'),
        },
      },
    },
    '/courses/{courseId}/enroll': {
      post: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'selfEnrollCourse',
        summary: 'Auto-inscription de l’apprenant connecté',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '201': { description: 'Inscription réussie' },
          '400': error('Cours non publié'),
          '404': error('Cours introuvable'),
          '409': error('Déjà inscrit à ce cours'),
        },
      },
    },
    '/courses/{courseId}/enrollments': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'listCourseEnrollments',
        summary: 'Liste les inscrits d’un cours (enseignant ou admin)',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: {
          '200': { description: 'Liste des inscrits' },
          '403': error('Action interdite'),
          '404': error('Cours introuvable'),
        },
      },
      post: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'manualEnrollLearner',
        summary: 'Inscrit manuellement un apprenant au cours',
        parameters: [{ name: 'courseId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: body('ManualEnrollInput'),
        responses: {
          '201': { description: 'Apprenant inscrit' },
          '400': error('Cours non publié'),
          '403': error('Action interdite'),
          '404': error('Cours ou apprenant introuvable'),
          '409': error('Déjà inscrit'),
        },
      },
    },
    '/enrollments/me': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'myEnrollments',
        summary: 'Liste les inscriptions de l’apprenant connecté',
        responses: {
          '200': { description: 'Mes inscriptions' },
          '401': error('Authentification requise'),
        },
      },
    },
    '/enrollments/{enrollmentId}/lessons/{lessonId}/progress': {
      put: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'updateLessonProgress',
        summary: 'Met à jour la progression d’une leçon',
        parameters: [
          { name: 'enrollmentId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'lessonId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: body('UpdateProgressInput'),
        responses: {
          '200': { description: 'Progression mise à jour' },
          '403': error('Action interdite'),
          '404': error('Inscription ou leçon introuvable'),
        },
      },
    },
    '/test/courses/{idcours}/enrols': {
      get: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'listCourseEnrollmentsTest',
        summary: 'Liste les inscrits d’un cours (enseignant ou admin)',
        parameters: [
          { name: 'idcours', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': { description: 'Liste des inscrits' },
          '401': error('Non authentifié'),
          '403': error('Action interdite'),
          '404': error('Cours introuvable'),
        },
      },
      post: {
        ...secured,
        tags: ['Enrollments'],
        operationId: 'bulkEnrollStudents',
        summary: 'Inscrit en masse des étudiants à un cours (enseignant propriétaire ou admin)',
        parameters: [
          { name: 'idcours', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        requestBody: body('BulkEnrollInput'),
        responses: {
          '200': {
            description: 'Étudiants inscrits avec succès',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: '2 ajoutes au cours Node.js' },
                  },
                },
              },
            },
          },
          '400': error('Données invalides ou cours non publié'),
          '401': error('Non authentifié'),
          '403': error('Action interdite ou non propriétaire du cours'),
          '404': error('Cours ou étudiant introuvable'),
          '409': error('Un ou plusieurs étudiants sont déjà inscrits à un cours'),
        },
      },
    },
    '/lives': {
      get: {
        ...secured, tags: ['Lives'], operationId: 'listLives', summary: 'Liste les lives du formateur connecté',
        responses: { '200': { description: 'Liste des lives' }, '403': error('Formateur ou admin requis') },
      },
      post: {
        ...secured, tags: ['Lives'], operationId: 'createLive', summary: 'Planifie un live', requestBody: body('CreateLiveInput'),
        responses: { '201': { description: 'Live planifié et URL publique créée' }, '400': error('Données invalides'), '403': error('Formateur ou admin requis') },
      },
    },
    '/lives/public/{slug}/join': {
      post: {
        tags: ['Lives'], operationId: 'joinPublicLive', summary: 'Demande à rejoindre un live public comme invité',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }], requestBody: body('GuestLiveJoinInput'),
        responses: { '201': { description: 'Invité placé en salle d’attente; un jeton temporaire est retourné' }, '404': error('Live public introuvable'), '409': error('Live fermé ou demande déjà enregistrée'), '429': error('Trop de demandes') },
      },
    },
    '/lives/{liveSessionId}': {
      get: {
        ...secured, tags: ['Lives'], operationId: 'showLive', summary: 'Détail du live et participants en attente',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Détail du live' }, '403': error('Accès réservé au formateur propriétaire ou à un admin'), '404': error('Live introuvable') },
      },
    },
    '/lives/{liveSessionId}/start': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'startLive', summary: 'Crée la salle LiveKit et démarre le live',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'LiveKit URL, nom de salle et jeton formateur' }, '409': error('Live déjà démarré ou terminé'), '503': error('LiveKit non configuré'), '502': error('LiveKit indisponible') },
      },
    },
    '/lives/{liveSessionId}/end': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'endLive', summary: 'Termine le live',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Live terminé' }, '409': error('Le live n’est pas en cours') },
      },
    },
    '/lives/{liveSessionId}/participants/{participantId}/admit': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'admitLiveParticipant', summary: 'Admet un invité depuis la salle d’attente',
        parameters: [
          { name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'participantId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ], responses: { '200': { description: 'Participant admis et jeton temporaire retourné' }, '403': error('Accès interdit'), '404': error('Participant introuvable'), '409': error('Live non démarré ou participant déjà traité') },
      },
    },
    '/lives/{liveSessionId}/participants/{participantId}/deny': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'denyLiveParticipant', summary: 'Refuse un invité en salle d’attente',
        parameters: [
          { name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'participantId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ], responses: { '200': { description: 'Participant refusé' }, '403': error('Accès interdit'), '404': error('Participant introuvable'), '409': error('Participant déjà traité') },
      },
    },
    '/lives/public': {
      get: {
        tags: ['Lives'], operationId: 'listPublicLives', summary: 'Liste les lives publics ouverts sans authentification',
        responses: { '200': { description: 'Sessions publiques planifiées ou en cours' } },
      },
    },
    '/lives/public/{slug}': {
      get: {
        tags: ['Lives'], operationId: 'getPublicLiveBySlug', summary: 'Retourne les détails d’un live public par son slug',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Session publique' }, '404': error('Live introuvable') },
      },
    },
    '/lives/public/{slug}/activities': {
      get: {
        tags: ['Lives'], operationId: 'listPublicLiveActivities', summary: 'Liste les activités ouvertes d’un live public sans authentification',
        parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Activités ouvertes' }, '404': error('Live public introuvable') },
      },
    },
    '/lives/learner': {
      get: {
        ...secured, tags: ['Lives'], operationId: 'listLearnerLives', summary: 'Liste les lives visibles pour l’utilisateur connecté',
        responses: { '200': { description: 'Sessions live accessibles' }, '401': error('Authentification requise') },
      },
    },
    '/lives/{liveSessionId}/join': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'joinLiveAuthenticated', summary: 'Rejoint un live en tant qu’utilisateur connecté (email vérifié requis)',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '201': { description: 'Participant enregistré et jeton temporaire retourné' }, '401': error('Authentification requise'), '403': error('Accès interdit ou email non vérifié'), '404': error('Live introuvable'), '409': error('Live terminé ou annulé') },
      },
    },
    '/lives/{liveSessionId}/host-token': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'getLiveHostToken', summary: 'Renouvelle le jeton LiveKit du formateur pour un live en cours',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Jeton LiveKit formateur' }, '403': error('Action réservée au formateur propriétaire ou à un admin'), '404': error('Live introuvable'), '409': error('Live non en cours') },
      },
    },
    '/lives/{liveSessionId}/cancel': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'cancelLiveSession', summary: 'Annule un live planifié ou en cours et ferme la salle LiveKit si active',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Live annulé' }, '403': error('Action réservée au formateur propriétaire ou à un admin'), '404': error('Live introuvable'), '409': error('Live déjà terminé ou annulé') },
      },
    },
    '/lives/{liveSessionId}/chat': {
      get: {
        ...secured, tags: ['Lives'], operationId: 'listLiveHostChat', summary: 'Liste les 120 derniers messages du chat pour le formateur',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Messages du chat par ordre chronologique' }, '403': error('Accès interdit'), '404': error('Live introuvable') },
      },
      post: {
        ...secured, tags: ['Lives'], operationId: 'sendLiveHostChat', summary: 'Envoie un message dans le chat du live en tant que formateur',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: { required: true, ...json({ type: 'object', required: ['message'], properties: { message: { type: 'string', minLength: 1, maxLength: 1000 } } }) },
        responses: { '201': { description: 'Message publié' }, '400': error('Message invalide'), '403': error('Accès interdit'), '404': error('Live introuvable') },
      },
    },
    '/lives/{liveSessionId}/participants/{participantId}/presentation-requests/{requestId}': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'reviewLivePresentationRequest', summary: 'Autorise ou refuse une demande de partage d’écran',
        parameters: [
          { name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'participantId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'requestId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ], requestBody: body('PresentationReviewInput'),
        responses: { '200': { description: 'Demande traitée; le participant peut renouveler son jeton LiveKit' }, '403': error('Accès interdit'), '404': error('Demande introuvable'), '409': error('Demande déjà traitée') },
      },
    },
    '/lives/{liveSessionId}/participants/{participantId}/mute': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'muteLiveParticipant', summary: 'Coupe le microphone d’un participant admis dans la salle',
        parameters: [
          { name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'participantId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Microphone coupé' }, '403': error('Accès interdit'), '404': error('Participant introuvable'), '409': error('Live non actif') },
      },
    },
    '/lives/{liveSessionId}/participants/{participantId}/kick': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'kickLiveParticipant', summary: 'Expulse un participant du live et révoque son accès',
        parameters: [
          { name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'participantId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Participant expulsé' }, '403': error('Accès interdit'), '404': error('Participant introuvable') },
      },
    },
    '/lives/{liveSessionId}/participants/{participantId}/presence-check': {
      post: {
        ...secured, tags: ['Lives'], operationId: 'requestLivePresenceCheck', summary: 'Envoie une vérification de présence (« Tu es là ? », délai 1 minute)',
        parameters: [
          { name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'participantId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '201': { description: 'Vérification envoyée avec check_id et expires_at' }, '403': error('Accès interdit'), '404': error('Participant introuvable'), '409': error('Live non actif ou participant non admis') },
      },
    },
    '/lives/participant/presence-confirm': {
      post: {
        tags: ['Lives'], operationId: 'confirmLivePresence', summary: 'Confirme la présence d’un participant suite à un contrôle (« Oui »)',
        requestBody: {
          required: true,
          ...json({
            type: 'object',
            required: ['participant_token', 'check_id'],
            properties: {
              participant_token: { type: 'string' },
              check_id: { type: 'string', format: 'uuid' },
            },
          }),
        },
        responses: { '200': { description: 'Présence confirmée' }, '401': error('Jeton participant invalide'), '404': error('Vérification introuvable'), '409': error('Délai expiré (marqué absent)') },
      },
    },
    '/lives/participant/token': {
      post: {
        tags: ['Lives'], operationId: 'exchangeLiveParticipantToken', summary: 'Échange le jeton d’invité contre un jeton LiveKit court', requestBody: body('ParticipantTokenInput'),
        responses: { '200': { description: 'Jeton LiveKit et URL de la salle' }, '401': error('Jeton participant invalide'), '403': error('Le participant est encore en attente'), '409': error('Live non actif') },
      },
    },
    '/lives/participant/presentation-requests': {
      post: {
        tags: ['Lives'], operationId: 'requestLivePresentation', summary: 'Demande la permission de présenter son écran', requestBody: body('PresentationRequestInput'),
        responses: { '201': { description: 'Demande en attente de modération' }, '403': error('Participant non admis') },
      },
    },
    '/lives/participant/reactions': {
      post: {
        tags: ['Lives'], operationId: 'sendLiveReaction', summary: 'Enregistre une réaction pendant le live',
        requestBody: { required: true, ...json({ type: 'object', required: ['participant_token', 'reaction'], properties: { participant_token: { type: 'string' }, reaction: { type: 'string', enum: ['👏', '❤️', '🔥', '👍', '😂', '❓', '👋'] } } }) },
        responses: { '201': { description: 'Réaction ajoutée à la timeline d’engagement' }, '403': error('Participant non admis') },
      },
    },
    '/lives/participant/activities': {
      post: {
        tags: ['Live activities'], operationId: 'listParticipantLiveActivities', summary: 'Liste les activités ouvertes pour un participant admis',
        requestBody: body('ParticipantTokenInput'),
        responses: { '200': { description: 'Activités ouvertes du live' }, '401': error('Jeton participant invalide'), '403': error('Participant non admis') },
      },
    },
    '/lives/participant/chat': {
      post: {
        tags: ['Lives'], operationId: 'sendParticipantLiveChat', summary: 'Envoie un message dans le chat du live en tant que participant admis',
        requestBody: { required: true, ...json({ type: 'object', required: ['participant_token', 'message'], properties: { participant_token: { type: 'string' }, message: { type: 'string', minLength: 1, maxLength: 1000 } } }) },
        responses: { '201': { description: 'Message publié' }, '400': error('Message invalide'), '401': error('Jeton participant invalide'), '403': error('Participant non admis') },
      },
    },
    '/lives/participant/chat/list': {
      post: {
        tags: ['Lives'], operationId: 'listParticipantLiveChat', summary: 'Liste les 120 derniers messages du chat pour un participant admis',
        requestBody: body('ParticipantTokenInput'),
        responses: { '200': { description: 'Messages du chat par ordre chronologique' }, '401': error('Jeton participant invalide'), '403': error('Participant non admis') },
      },
    },
    '/live-sessions/{liveSessionId}/activities': {
      get: {
        ...secured, tags: ['Live activities'], operationId: 'listLiveActivities', summary: 'Liste les activités d’un live',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Activités du live' } },
      },
      post: {
        ...secured, tags: ['Live activities'], operationId: 'createLiveActivity', summary: 'Crée une activité pédagogique',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('CreateLiveActivityInput'),
        responses: { '201': { description: 'Activité ouverte' }, '400': error('Données invalides'), '403': error('Action réservée au formateur') },
      },
    },
    '/activities/{activityId}/responses': {
      post: {
        tags: ['Live activities'], operationId: 'submitLiveActivityResponse', summary: 'Enregistre ou met à jour la réponse du participant',
        parameters: [{ name: 'activityId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], requestBody: body('LiveActivityResponseInput'),
        responses: { '201': { description: 'Réponse enregistrée' }, '403': error('Participant non admis ou activité d’un autre live'), '409': error('Activité fermée') },
      },
    },
    '/activities/{activityId}/analytics': {
      get: {
        ...secured, tags: ['Live activities'], operationId: 'getLiveActivityAnalytics', summary: 'Retourne les statistiques, la courbe et les réponses',
        parameters: [{ name: 'activityId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Statistiques pédagogiques détaillées' }, '403': error('Accès réservé au formateur propriétaire ou à un admin') },
      },
    },
    '/activities/{activityId}/close': {
      post: {
        ...secured, tags: ['Live activities'], operationId: 'closeLiveActivity', summary: 'Ferme une activité pédagogique',
        parameters: [{ name: 'activityId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Activité fermée; les nouvelles réponses sont refusées' }, '403': error('Action réservée au formateur propriétaire ou à un admin'), '404': error('Activité introuvable'), '409': error('Activité déjà fermée') },
      },
    },
    '/live-sessions/{liveSessionId}/engagement': {
      get: {
        ...secured, tags: ['Live activities'], operationId: 'getLiveEngagement', summary: 'Retourne les réactions, participants et la timeline du live',
        parameters: [{ name: 'liveSessionId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Journal et statistiques d’engagement' }, '403': error('Accès réservé au formateur propriétaire ou à un admin') },
      },
    },
  },
} as const
