'use strict'

const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    // Récupération de l'enseignant de démo (ou du premier enseignant / admin disponible)
    const teachers = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE role = 'teacher' LIMIT 1;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )

    let teacherId = teachers[0]?.id

    // Fallback sur un administrateur si aucun professeur n'est trouvé
    if (!teacherId) {
      const admins = await queryInterface.sequelize.query(
        `SELECT id FROM users WHERE role = 'admin' LIMIT 1;`,
        { type: queryInterface.sequelize.QueryTypes.SELECT },
      )
      teacherId = admins[0]?.id
    }

    if (!teacherId) {
      console.warn('⚠️ Aucun professeur ou administrateur trouvé en base pour associer les cours du seeder.')
      return
    }

    const now = new Date()

    await queryInterface.bulkDelete('courses', {
      title: [
        'Introduction à Node.js & Express',
        'Sécurité Web & Authentification JWT',
        'Bases de Données Relationnelles avec Sequelize & MySQL',
        'Architecture Logicielle Backend (Clean Architecture)',
      ],
    })

    await queryInterface.bulkInsert('courses', [
      {
        id: randomUUID(),
        title: 'Introduction à Node.js & Express',
        description:
          'Apprenez à concevoir des API REST robustes et modulaires avec Node.js, Express et TypeScript.',
        teacher_id: teacherId,
        status: 'PUBLISHED',
        is_deleted: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        title: 'Sécurité Web & Authentification JWT',
        description:
          'Maîtrisez les concepts avancés : hashage de mots de passe, tokens JWT, refresh tokens, protection CSRF et Rate Limiting.',
        teacher_id: teacherId,
        status: 'PUBLISHED',
        is_deleted: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        title: 'Bases de Données Relationnelles avec Sequelize & MySQL',
        description:
          'Modélisation, migrations, seeders, contraintes d’intégrité et optimisation des requêtes avec l’ORM Sequelize.',
        teacher_id: teacherId,
        status: 'PUBLISHED',
        is_deleted: false,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        title: 'Architecture Logicielle Backend (Clean Architecture)',
        description:
          'Cours avancé en cours de rédaction sur la séparation en couches : Repository, Service, Contrôleur et DTOs.',
        teacher_id: teacherId,
        status: 'DRAFT',
        is_deleted: false,
        created_at: now,
        updated_at: now,
      },
    ])
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('courses', null, {})
  },
}
