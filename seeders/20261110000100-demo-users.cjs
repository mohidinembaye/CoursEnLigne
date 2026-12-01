'use strict'

const bcrypt = require('bcryptjs')
const { randomUUID } = require('node:crypto')

const demoEmails = [
  'admin@cours-alygne.test',
  'teacher@cours-alygne.test',
  'learner@cours-alygne.test',
  'student1@cours-alygne.test',
  'student2@cours-alygne.test',
  'student3@cours-alygne.test',
  'student4@cours-alygne.test',
  'student5@cours-alygne.test',
]

module.exports = {
  async up(queryInterface) {
    const now = new Date()
    const passwordHash = await bcrypt.hash('Password123!', 12)

    await queryInterface.bulkDelete('users', {
      email: demoEmails,
    })

    await queryInterface.bulkInsert('users', [
      {
        id: randomUUID(),
        name: 'Administrateur Démo',
        email: 'admin@cours-alygne.test',
        password_hash: passwordHash,
        role: 'admin',
        phone: '+221770000001',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Professeur Démo',
        email: 'teacher@cours-alygne.test',
        password_hash: passwordHash,
        role: 'teacher',
        phone: '+221770000002',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        name: 'Apprenant Démo',
        email: 'learner@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        phone: '+221770000003',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      // Étudiant 1 : Libre (sans aucun cours actif)
      {
        id: 'a0000000-0000-4000-8000-000000000001',
        name: 'Awa Diop',
        email: 'student1@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        phone: '+221770000011',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      // Étudiant 2 : Libre (sans aucun cours actif)
      {
        id: 'a0000000-0000-4000-8000-000000000002',
        name: 'Moussa Fall',
        email: 'student2@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        phone: '+221770000012',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      // Étudiant 3 : Libre (sans aucun cours actif)
      {
        id: 'a0000000-0000-4000-8000-000000000003',
        name: 'Fatou Sow',
        email: 'student3@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        phone: '+221770000013',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      // Étudiant 4 : Déjà inscrit à un cours terminé (COMPLETED) => Peut s'inscrire à un nouveau cours
      {
        id: 'a0000000-0000-4000-8000-000000000004',
        name: 'Ibrahima Ndiaye',
        email: 'student4@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        phone: '+221770000014',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
      // Étudiant 5 : Déjà inscrit à un cours en cours (ACTIVE) => Doit être refusé (409 Conflict)
      {
        id: 'a0000000-0000-4000-8000-000000000005',
        name: 'Aminata Ba',
        email: 'student5@cours-alygne.test',
        password_hash: passwordHash,
        role: 'learner',
        phone: '+221770000015',
        is_active: true,
        email_verified_at: now,
        auth_version: 1,
        failed_login_attempts: 0,
        locked_until: null,
        last_login_at: null,
        password_changed_at: null,
        created_at: now,
        updated_at: now,
      },
    ])
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: demoEmails,
    })
  },
}
