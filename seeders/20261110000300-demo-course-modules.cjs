'use strict'

const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    // Récupérer les cours créés par le seeder précédent
    const courses = await queryInterface.sequelize.query(
      `SELECT id, title FROM courses;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )

    const nodeCourse = courses.find((c) => c.title.includes('Node.js & Express'))
    const securityCourse = courses.find((c) => c.title.includes('Sécurité Web'))
    const dbCourse = courses.find((c) => c.title.includes('Sequelize & MySQL'))

    if (!nodeCourse && !securityCourse) {
      console.warn('⚠️ Aucun cours trouvé en base pour associer les modules du seeder.')
      return
    }

    const now = new Date()

    const moduleTitles = [
      "Module 1 : Prise en main de l'environnement Node.js",
      'Module 2 : Créer une API REST avec Express',
      'Module 1 : Cryptographie et Gestion des Mots de Passe',
      'Module 2 : Authentification par Tokens JWT & Refresh Tokens',
      'Module 1 : Modélisation et Migrations avec Sequelize',
    ]

    // Nettoyage idempotent
    await queryInterface.bulkDelete('course_modules', {
      title: moduleTitles,
    })

    const modulesToInsert = []

    if (nodeCourse) {
      modulesToInsert.push(
        {
          id: randomUUID(),
          course_id: nodeCourse.id,
          title: "Module 1 : Prise en main de l'environnement Node.js",
          description:
            'Comprendre l’écosystème Node.js, npm, le runtime V8 et l’architecture événementielle.',
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          course_id: nodeCourse.id,
          title: 'Module 2 : Créer une API REST avec Express',
          description:
            'Routing, middlewares d’authentification, validation Zod et gestion centralisée des erreurs.',
          created_at: now,
          updated_at: now,
        },
      )
    }

    if (securityCourse) {
      modulesToInsert.push(
        {
          id: randomUUID(),
          course_id: securityCourse.id,
          title: 'Module 1 : Cryptographie et Gestion des Mots de Passe',
          description:
            'Fonctions de hachage robustes avec bcrypt, gestion du salage et mitigation des attaques par force brute.',
          created_at: now,
          updated_at: now,
        },
        {
          id: randomUUID(),
          course_id: securityCourse.id,
          title: 'Module 2 : Authentification par Tokens JWT & Refresh Tokens',
          description:
            'Signature et vérification des JWT, rotation des refresh tokens et détection du vol de session.',
          created_at: now,
          updated_at: now,
        },
      )
    }

    if (dbCourse) {
      modulesToInsert.push({
        id: randomUUID(),
        course_id: dbCourse.id,
        title: 'Module 1 : Modélisation et Migrations avec Sequelize',
        description:
          'Définition des modèles TypeScript, associations 1:N et N:M, migrations et seeders automatisés.',
        created_at: now,
        updated_at: now,
      })
    }

    if (modulesToInsert.length > 0) {
      await queryInterface.bulkInsert('course_modules', modulesToInsert)
    }
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('course_modules', null, {})
  },
}
