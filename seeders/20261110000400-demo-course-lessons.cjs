'use strict'

const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    // Récupérer les modules créés par le seeder précédent
    const modules = await queryInterface.sequelize.query(
      `SELECT id, title FROM course_modules;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )

    if (!modules || modules.length === 0) {
      console.warn('⚠️ Aucun module trouvé en base pour associer les leçons du seeder.')
      return
    }

    const nodeModule1 = modules.find((m) => m.title.includes("Prise en main de l'environnement Node.js"))
    const nodeModule2 = modules.find((m) => m.title.includes('Créer une API REST avec Express'))
    const secModule1 = modules.find((m) => m.title.includes('Cryptographie et Gestion des Mots de Passe'))
    const secModule2 = modules.find((m) => m.title.includes('Authentification par Tokens JWT'))

    const now = new Date()

    const lessonTitles = [
      'Installation et configuration du runtime Node.js',
      "L'Event Loop et la gestion de l'asynchronisme",
      "Structure d'un projet Express et chaînage des middlewares",
      'Validation déclarative des requêtes avec Zod',
      'Principes du hachage à sens unique et algorithme bcrypt',
      'Stockage sécurisé et mitigation des failles d’injection',
      'Structure d’un token JWT : Header, Payload et Signature',
      'Rotation des Refresh Tokens et révocation de session',
    ]

    await queryInterface.bulkDelete('course_lessons', {
      title: lessonTitles,
    })

    const lessonsToInsert = []

    if (nodeModule1) {
      lessonsToInsert.push(
        {
          id: randomUUID(),
          module_id: nodeModule1.id,
          title: 'Installation et configuration du runtime Node.js',
          content:
            'Guide pas à pas pour installer Node.js 22 LTS, configurer package.json et utiliser le mode ESM natif.',
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          module_id: nodeModule1.id,
          title: "L'Event Loop et la gestion de l'asynchronisme",
          content:
            'Comprendre la pile d’appels, la boucle d’événements, les microtâches (Promises) et les macrotâches (setTimeout/I/O).',
          created_at: now,
          updated_at: now,
        },
      )
    }

    if (nodeModule2) {
      lessonsToInsert.push(
        {
          id: randomUUID(),
          module_id: nodeModule2.id,
          title: "Structure d'un projet Express et chaînage des middlewares",
          content:
            'Mise en place d’un routeur modulaire, journalisation Pino, gestion des CORS et sécurisation avec Helmet.',
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          module_id: nodeModule2.id,
          title: 'Validation déclarative des requêtes avec Zod',
          content:
            'Définition de schémas stricts pour le corps de la requête (body), les paramètres d’URL (params) et la chaîne de requête (query).',
          created_at: now,
          updated_at: now,
        },
      )
    }

    if (secModule1) {
      lessonsToInsert.push(
        {
          id: randomUUID(),
          module_id: secModule1.id,
          title: 'Principes du hachage à sens unique et algorithme bcrypt',
          content:
            'Différence entre chiffrement et hachage. Importance du facteur de coût (work factor) et du sel aléatoire.',
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          module_id: secModule1.id,
          title: 'Stockage sécurisé et mitigation des failles d’injection',
          content:
            'Politique de complexité des mots de passe et protection contre le credential stuffing.',
          created_at: now,
          updated_at: now,
        },
      )
    }

    if (secModule2) {
      lessonsToInsert.push(
        {
          id: randomUUID(),
          module_id: secModule2.id,
          title: 'Structure d’un token JWT : Header, Payload et Signature',
          content:
            'Déchiffrer les 3 parties d’un JWT, choisir un algorithme asymétrique ou HMAC SHA256 et définir une courte durée de validité (access token).',
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          module_id: secModule2.id,
          title: 'Rotation des Refresh Tokens et révocation de session',
          content:
            'Générer un refresh token opaque à usage unique en base et détecter la réutilisation frauduleuse pour invalider la session.',
          created_at: now,
          updated_at: now,
        },
      )
    }

    if (lessonsToInsert.length > 0) {
      await queryInterface.bulkInsert('course_lessons', lessonsToInsert)
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('course_lessons', null, {})
  },
}
