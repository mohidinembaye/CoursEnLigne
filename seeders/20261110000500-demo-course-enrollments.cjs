'use strict'

const { randomUUID } = require('node:crypto')

module.exports = {
  async up(queryInterface) {
    // Récupérer le premier cours disponible
    const courses = await queryInterface.sequelize.query(
      `SELECT id, title FROM courses WHERE is_deleted = false AND status = 'PUBLISHED' LIMIT 1;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )

    if (courses.length === 0) {
      console.warn('⚠️ Aucun cours publié trouvé pour associer les inscriptions du seeder.')
      return
    }

    const courseId = courses[0].id

    // Récupérer student4 et student5
    const users = await queryInterface.sequelize.query(
      `SELECT id, email FROM users WHERE email IN ('student4@cours-alygne.test', 'student5@cours-alygne.test');`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )

    const student4 = users.find((u) => u.email === 'student4@cours-alygne.test')
    const student5 = users.find((u) => u.email === 'student5@cours-alygne.test')

    if (!student4 && !student5) {
      return
    }

    const now = new Date()
    const oneMonthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const userIds = [student4?.id, student5?.id].filter(Boolean)

    // Nettoyage idempotent
    await queryInterface.bulkDelete('course_enrollments', {
      user_id: userIds,
    })

    const enrollments = []

    // student4 : Cours terminé (COMPLETED) => libéré pour s'inscrire à un nouveau cours
    if (student4) {
      enrollments.push({
        id: randomUUID(),
        user_id: student4.id,
        course_id: courseId,
        status: 'COMPLETED',
        enrolled_at: oneMonthAgo,
        completed_at: oneWeekAgo,
        created_at: oneMonthAgo,
        updated_at: oneWeekAgo,
      })
    }

    // student5 : Cours actif en cours (ACTIVE) => bloque toute nouvelle inscription concurrente
    if (student5) {
      enrollments.push({
        id: randomUUID(),
        user_id: student5.id,
        course_id: courseId,
        status: 'ACTIVE',
        enrolled_at: now,
        completed_at: null,
        created_at: now,
        updated_at: now,
      })
    }

    if (enrollments.length > 0) {
      await queryInterface.bulkInsert('course_enrollments', enrollments)
    }
  },

  async down(queryInterface) {
    const users = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE email IN ('student4@cours-alygne.test', 'student5@cours-alygne.test');`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const userIds = users.map((u) => u.id)
    if (userIds.length > 0) {
      await queryInterface.bulkDelete('course_enrollments', {
        user_id: userIds,
      })
    }
  },
}
