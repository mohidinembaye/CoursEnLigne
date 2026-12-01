'use strict'

const bcrypt = require('bcryptjs')
const { randomUUID } = require('node:crypto')

const teachers = [
  { name: 'Mariama Diallo', email: 'mariama.diallo@cours-alygne.test', phone: '+221770001001' },
  { name: 'Ousmane Sarr', email: 'ousmane.sarr@cours-alygne.test', phone: '+221770001002' },
  { name: 'Khady Ndiaye', email: 'khady.ndiaye@cours-alygne.test', phone: '+221770001003' },
]

const learners = [
  ['Cheikh Ba', 'cheikh.ba@cours-alygne.test'],
  ['Aissatou Kane', 'aissatou.kane@cours-alygne.test'],
  ['Mamadou Diallo', 'mamadou.diallo@cours-alygne.test'],
  ['Ndeye Fall', 'ndeye.fall@cours-alygne.test'],
  ['Abdoulaye Seck', 'abdoulaye.seck@cours-alygne.test'],
  ['Rokhaya Gueye', 'rokhaya.gueye@cours-alygne.test'],
  ['Ibrahima Cisse', 'ibrahima.cisse@cours-alygne.test'],
  ['Sokhna Faye', 'sokhna.faye@cours-alygne.test'],
]

const demoEmails = [...teachers.map(({ email }) => email), ...learners.map(([, email]) => email)]

module.exports = {
  async up(queryInterface) {
    const now = new Date()
    const passwordHash = await bcrypt.hash('Password123!', 12)
    const existingUsers = await queryInterface.sequelize.query(
      'SELECT email FROM users WHERE email IN (:emails);',
      { replacements: { emails: demoEmails }, type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const existingEmails = new Set(existingUsers.map(({ email }) => email))

    const teacherRows = teachers
      .filter(({ email }) => !existingEmails.has(email))
      .map(({ name, email, phone }) => ({
        id: randomUUID(), name, email, phone, password_hash: passwordHash,
        role: 'teacher', is_active: true, email_verified_at: now, auth_version: 1,
        failed_login_attempts: 0, locked_until: null, last_login_at: null,
        password_changed_at: null, created_at: now, updated_at: now,
      }))
    const learnerRows = learners
      .filter(([, email]) => !existingEmails.has(email))
      .map(([name, email], index) => ({
        id: randomUUID(), name, email, phone: `+2217700010${String(index + 11).padStart(2, '0')}`,
        password_hash: passwordHash, role: 'learner', is_active: true,
        email_verified_at: now, auth_version: 1, failed_login_attempts: 0,
        locked_until: null, last_login_at: null, password_changed_at: null,
        created_at: now, updated_at: now,
      }))

    if (teacherRows.length) await queryInterface.bulkInsert('users', teacherRows)
    if (learnerRows.length) await queryInterface.bulkInsert('users', learnerRows)

    const allTeachers = await queryInterface.sequelize.query(
      `SELECT id FROM users
       WHERE role = 'teacher' AND is_active = true
       ORDER BY email ASC;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const courses = await queryInterface.sequelize.query(
      'SELECT id FROM courses WHERE is_deleted = false ORDER BY created_at ASC, id ASC;',
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    if (!allTeachers.length || !courses.length) return

    for (const [index, course] of courses.entries()) {
      const teacher = allTeachers[index % allTeachers.length]
      await queryInterface.bulkUpdate(
        'courses',
        { teacher_id: teacher.id, updated_at: now },
        { id: course.id },
      )
    }
  },

  async down(queryInterface) {
    const demoTeachers = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email IN (:emails);',
      { replacements: { emails: teachers.map(({ email }) => email) }, type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    const fallback = await queryInterface.sequelize.query(
      `SELECT id FROM users WHERE role = 'teacher' AND email NOT IN (:emails)
       ORDER BY email ASC LIMIT 1;`,
      { replacements: { emails: teachers.map(({ email }) => email) }, type: queryInterface.sequelize.QueryTypes.SELECT },
    )
    if (fallback[0] && demoTeachers.length) {
      await queryInterface.bulkUpdate(
        'courses',
        { teacher_id: fallback[0].id, updated_at: new Date() },
        { teacher_id: demoTeachers.map(({ id }) => id) },
      )
    }
    await queryInterface.bulkDelete('users', { email: demoEmails })
  },
}
